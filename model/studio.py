"""Local CPU worker. No inbound port, no cloud Blender, no photo in the .blend."""
import argparse
import base64
import getpass
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import time
import urllib.request
import urllib.error
import uuid
from zipfile import ZipFile

from measure_window import measure, Uncertain

HERE=Path(__file__).resolve().parent
SERVICE='https://datong-campus-archive.misty-pika-6829.chatgpt.site'


def write(path,data):
    path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf8')


def from_package(path, index, place='teaching'):
    if place not in ('teaching','gate'):raise ValueError('该地点暂不支持自动试修')
    with ZipFile(path) as z:
        if len(set(z.namelist()))!=len(z.namelist()):raise ValueError('压缩包中有重名文件')
        if z.getinfo('manifest.json').file_size>8*1024**2:raise ValueError('清单过大')
        manifest=json.loads(z.read('manifest.json'))
        if manifest.get('schema')!=1:raise ValueError('校对包版本不支持')
        rows=[r for r in manifest['items'] if r.get('place')==place and
              r.get('status') in ('approved','published','used')]
        if not 1<=index<=len(rows):raise ValueError('没有对应地点的已收录照片')
        row=rows[index-1]
        if place=='gate' and row.get('direction')!='front':
            raise ValueError('南门试修需要选择正面照')
        name=row['path']
        if not re.fullmatch(rf'photos/{place}/[0-9]+\.jpg',name) or z.getinfo(name).file_size>3*1024**2:
            raise ValueError('附件无效')
        data=z.read(name)
        if hashlib.sha256(data).hexdigest()!=row['sha256']:raise ValueError('照片与清单不符')
        return data


def build(data,root,source=None,fine=False,place='teaching'):
    if place=='gate':
        if not source:raise ValueError('南门试修需要原始工程副本')
        from measure_gate import measure as detect
    elif place=='teaching':
        detect=measure
    else:
        raise ValueError('该地点暂不支持自动试修')
    root=root.resolve()
    root.mkdir(mode=0o700,parents=True,exist_ok=False)
    try:
        obs=detect(data)
    except (Uncertain,OSError,ValueError) as error:
        result={'state':'uncertain','reason':str(error)}
        write(root/'report.json',result)
        return result
    write(root/'observation.json',obs)
    if fine:(root/'fine').touch()
    if source and not source.is_file():raise FileNotFoundError(source)
    with (root/'build.log').open('wb') as logs:
        if place=='gate':
            script, component = 'gate_scene.py', 'plaque.glb'
            report={k:v for k,v in obs.items() if k!='glyphs'}
            report['boxes']=[g['box'] for g in obs['glyphs']]
            details={'camera':'gate-sign','referenceOnly':True,
                     'review':'仅供私下核对。外框尺寸沿用原模型，浮雕厚度和边饰为示意。需核对年代和其他角度。'}
        else:
            script, component = 'window_scene.py', 'panel.glb'
            args=['node',str(HERE/'panel.mjs'),'prepare',str(root)]
            if not source:args.append('--from-web')
            subprocess.run(args,check=True,timeout=90,stdout=logs,stderr=logs)
            recipe=json.loads((root/'recipe.json').read_text())
            x,y,r,b=obs['box']
            report={**recipe['proposal'],'view':obs['view'],'support':obs['support'],'width':r-x,'height':b-y}
            if recipe['unchanged']:
                write(root/'report.json',dict(state='unchanged',report=report))
                return {'state':'unchanged'}
            details={'base':recipe['base'],'parts':len(recipe['parts']),'camera':'teaching-front',
                     'review':'只推断窗框和下沿深色区域，实物用途、厚度和玻璃材质请人工核对。'}
        args=[os.environ.get('BLENDER','blender'),'-b','--factory-startup','--disable-autoexec',
              '-t',str(min(8,os.cpu_count() or 1)),'--python-exit-code','1',
              '-P',str(HERE/script),'--',str(root)]
        if source:args.append(str(source.resolve()))
        # Never pass a pairing secret to Blender or child add-ons.
        subprocess.run(args,check=True,timeout=690,stdout=logs,stderr=logs,cwd=root)
    expected=['before.jpg','after.jpg','review.blend',component]
    if place=='gate':expected.extend(['gate-before.jpg','gate-after.jpg'])
    if any(not (root/f).is_file() or not (root/f).stat().st_size for f in expected):
        raise ValueError('Blender 产物不完整')
    if (root/'before.jpg').read_bytes()==(root/'after.jpg').read_bytes():
        raise ValueError('没有可见变化，请核对相机与构件坐标')
    notes={'state':'ready','report':report,**details,'component':component,'scene':'review.blend'}
    write(root/'report.json',notes)
    return {'state':'ready','report':report}


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):return None


def request(site,secret,route,body):
    # A redirected request must never carry the pairing credential.
    req=urllib.request.Request(site+'/api/studio/'+route,json.dumps(body).encode(),
        headers={'Content-Type':'application/json','X-Studio-Key':secret})
    with urllib.request.build_opener(NoRedirect).open(req,timeout=50) as resp:
        return resp.status,resp.headers,resp.read(3*1024**2+1)


def work(send,args):
    status,headers,data=send('claim',{})
    if status==204:return False
    job=headers.get('X-Job','')
    if status!=200 or not re.fullmatch(r'[a-f0-9-]{36}',job):raise ValueError('任务编号无效')
    root=args.out/(job+'-'+uuid.uuid4().hex[:8])
    try:
        if hashlib.sha256(data).hexdigest()!=headers.get('X-Photo-Digest'):raise ValueError('照片校验失败')
        result=build(data,root,args.source,args.fine)
        if result['state']=='ready':
            for side in ['before','after']:
                result[side]=base64.b64encode((root/(side+'.jpg')).read_bytes()).decode()
    except (OSError,ValueError,subprocess.SubprocessError) as e:
        print('处理失败，请检查本机目录',root,type(e).__name__,flush=True)
        result={'state':'failed'}
    print(job,result['state'],root,flush=True)
    send('finish',dict(id=job,lease=headers['X-Lease'],**result))
    return True


def main():
    p=argparse.ArgumentParser(description=__doc__)
    entry=p.add_mutually_exclusive_group(required=True)
    entry.add_argument('--photo',type=Path)
    entry.add_argument('--archive',type=Path)
    entry.add_argument('--worker',action='store_true')
    p.add_argument('--place',choices=('teaching','gate'),default='teaching')
    p.add_argument('--index',type=int,default=1,help='1-based index of a reviewed photo at the selected place')
    p.add_argument('--out',type=Path,required=True)
    p.add_argument('--source',type=Path,help='trusted local master .blend, otherwise uses public campus.glb')
    p.add_argument('--fine',action='store_true',help='40 instead of 10 Cycles samples')
    p.add_argument('--once',action='store_true')
    p.add_argument('--site',default=SERVICE)
    args=p.parse_args()
    os.umask(0o077)
    if not shutil.which(os.environ.get('BLENDER','blender')) or not shutil.which('node'):
        p.error('需要 Node.js 和 Blender，可用 BLENDER 环境变量指定 Blender 程序')
    if args.source and not args.source.is_file():p.error('找不到指定的校园工程')
    if args.place=='gate':
        if args.worker or not args.archive or not args.source:
            p.error('南门仅支持离线试修，需要 --archive 已收录校对包和 --source 本地校园工程')
        if args.out.resolve().is_relative_to(HERE.parent):p.error('南门试修应保存在仓库外的私有目录')
    if args.out.resolve().is_relative_to(HERE.parent/'web'):p.error('输出目录应位于公开网页之外')
    if args.worker:
        if not re.fullmatch(r'https://[A-Za-z0-9.-]+|http://127\.0\.0\.1:[0-9]+',args.site):
            p.error('仅允许 HTTPS 服务来源或本机回环测试地址')
        secret=os.environ.pop('DT_STUDIO_KEY','') or getpass.getpass('审核后台配对码（不回显） ')
        if not re.fullmatch(r'[a-f0-9]{64}',secret):p.error('配对码格式错误')
        def send(route,data):return request(args.site,secret,route,data)
        print('等待主楼修模任务，按 Ctrl+C 停止。',flush=True)
        while True:
            try:
                active=work(send,args)
            except urllib.error.HTTPError as e:
                if e.code==403:sys.exit('配对已过期或撤销，请重新配对')
                if args.once:raise
                print('服务返回',e.code,flush=True)
                active=False
            except (urllib.error.URLError,TimeoutError):
                if args.once:raise
                print('连接中断，稍后重试',flush=True)
                active=False
            if args.once:break
            if not active:time.sleep(18)
    else:
        if args.photo and args.photo.stat().st_size>32*1024**2:p.error('照片超过 32 MiB')
        data=args.photo.read_bytes() if args.photo else from_package(args.archive,args.index,args.place)
        result=build(data,args.out,args.source,args.fine,args.place)
        print(json.dumps(result,ensure_ascii=False,indent=2))


if __name__=='__main__':
    try:main()
    except KeyboardInterrupt:pass
