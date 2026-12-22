import {layout,samePanel} from '../web/panel.js';

const eligible="status IN ('approved','published','used') AND place='teaching'";
const linked='studio_jobs j JOIN photos p ON p.id=j.photo';
const live='studio_runner r JOIN studio_jobs j ON r.active=j.id JOIN photos p ON p.id=j.photo';
const key=(lease,side)=>'studio/'+lease+'/'+side+'.jpg';
const token=()=>crypto.randomUUID().replaceAll('-','')+crypto.randomUUID().replaceAll('-','');
const response=data=>Response.json(data);
const fail=(status,error)=>{throw Response.json({error},{status})};
const decode=s=>{try{return Uint8Array.from(atob(s),ch=>ch.charCodeAt(0))}catch{fail(400,'渲染图编码无效')}};
const sides=['before','after'];
async function clearImages(env,lease){
  if(lease)await Promise.all(sides.map(s=>env.BUCKET.delete(key(lease,s))));
}
export async function forgetJob(env,photo){
  const row=await env.DB.prepare('DELETE FROM studio_jobs WHERE photo=? RETURNING id,lease').bind(photo).first();
  if(row){
    await env.DB.prepare('UPDATE studio_runner SET active=NULL WHERE active=?').bind(row.id).run();
    await clearImages(env,row.lease);
  }
}

function cleanReport(data){
  const panel=layout(data);
  if(!panel||samePanel(panel)||!Number.isFinite(data.support)||data.support<.78||data.support>1||
     !Number.isInteger(data.width)||data.width<100||data.width>2400||
     !Number.isInteger(data.height)||data.height<24||data.height>2400||
     !['front','plaza'].includes(data.view))fail(400,'窗格数据缺失或没有可复核的修改');
  return {...panel,width:data.width,height:data.height,support:Math.round(data.support*1000)/1000,view:data.view};
}

// A runner can only read one explicitly queued source at a time. Its credential
// never grants album, account, publication or arbitrary object storage access.
export async function studio(req,env,path,auth,{limited,cleanJPEG,digest,objectKey}){
  const db=env.DB,method=req.method,now=Date.now();
  const sql=(stmt,...args)=>args.length?db.prepare(stmt).bind(...args):db.prepare(stmt);
  const hash=k=>digest(new TextEncoder().encode(k));
  if(path==='active'&&method==='GET'){
    const row=await sql("SELECT j.report FROM "+live+" WHERE j.state='ready' AND "+eligible).first();
    return response({panel:row?layout(JSON.parse(row.report)):null});
  }
  const worker=path==='claim'||path==='finish';
  if(worker){
    const secret=req.headers.get('X-Studio-Key')||'';
    if(!/^[0-9a-f]{64}$/.test(secret)||!await sql('UPDATE studio_runner SET seen=? WHERE key_hash=? AND expires>? RETURNING id',
        now,await hash(secret),now).first())fail(403,'请在审核后台重新配对 Blender');
  }else if(!auth.admin)fail(403,'需要审核权限');
  if(method==='GET'&&path==='queue'){
    const runner=await sql('SELECT active,expires,seen FROM studio_runner WHERE id=1').first();
    const {results}=await sql("SELECT j.id,j.photo,j.state,j.created,j.report,p.year FROM "+linked+
      " WHERE "+eligible+" ORDER BY j.created DESC").all();
    return response({runner:runner||{},jobs:results.map(r=>({...r,report:r.report&&JSON.parse(r.report)}))});
  }
  const show=/^([a-f0-9-]{36})\/(before|after)$/.exec(path);
  if(method==='GET'&&show){
    const row=await sql("SELECT lease FROM "+linked+" WHERE j.id=? AND j.state='ready' AND "+eligible,show[1]).first();
    const img=row&&await env.BUCKET.get(key(row.lease,show[2]));
    if(!img)fail(404,'渲染图已撤回');
    return new Response(img.body,{headers:{'Content-Type':'image/jpeg'}});
  }
  if(method!=='POST')fail(404,'找不到该操作');
  if(!/^application\/json(?:;|$)/i.test(req.headers.get('Content-Type')))fail(415,'请使用 JSON');
  const data=await (await limited(req,path==='finish'?5*1024*1024:2048)).json().catch(()=>null);
  if(!data||typeof data!=='object')fail(400,'请求格式有误');
  if(path==='pair'||path==='revoke'){
    const secret=path==='pair'?token():null,expires=secret?now+86400000:0;
    await sql('INSERT INTO studio_runner(id,key_hash,expires) VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET key_hash=excluded.key_hash,expires=excluded.expires,seen=NULL',
      secret?await hash(secret):null,expires).run();
    await sql("UPDATE studio_jobs SET state='queued',lease=NULL,deadline=NULL WHERE state='running'").run();
    return response({secret,expires});
  }
  if(path==='claim'){
    const lease=token();
    const job=await sql("UPDATE studio_jobs SET state='running', lease=?, deadline=? WHERE id=("+
      "SELECT j.id FROM "+linked+" WHERE "+eligible+" AND (state='queued' OR (state='running' AND deadline<?)) ORDER BY created LIMIT 1) RETURNING id,photo",
      lease,now+900000,now).first();
    if(!job)return new Response(null,{status:204});
    const meta=await sql('SELECT sha256 FROM photos WHERE id=? AND '+eligible,job.photo).first();
    const photo=meta&&await env.BUCKET.get(objectKey(job.photo));
    if(!photo)fail(409,'照片已撤回');
    return new Response(photo.body,{headers:{'Content-Type':'image/jpeg','X-Job':job.id,'X-Lease':lease,'X-Photo-Digest':meta.sha256}});
  }
  const id=data.id;
  if(typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id))fail(400,'编号无效');
  if(path==='enqueue'){
    if(!await sql('SELECT id FROM photos WHERE id=? AND '+eligible,id).first())fail(409,'请先收录主教学楼的照片');
    const prior=await sql('SELECT id FROM studio_jobs WHERE photo=?',id).first();
    if(prior)return response(prior);
    const created=await sql("INSERT OR IGNORE INTO studio_jobs(id,photo,state,created) SELECT ?,id,'queued',? FROM photos WHERE id=? AND "+eligible+" RETURNING id",
      crypto.randomUUID(),now,id).first();
    if(!created)fail(409,'任务已存在或照片已撤回');
    return response(created);
  }
  if(path==='finish'){
    const {state,lease}=data;
    if(!['ready','failed','uncertain','unchanged'].includes(state)||typeof lease!=='string'||!/^[0-9a-f]{64}$/.test(lease))fail(400,'任务参数有误');
    const valid="id=? AND state='running' AND lease=? AND deadline>? AND photo IN (SELECT id FROM photos WHERE "+eligible+')';
    if(!await sql('SELECT id FROM studio_jobs WHERE '+valid,id,lease,now).first())fail(409,'任务已失效');
    let report=null;
    if(state==='ready'){
      report=JSON.stringify(cleanReport(data.report));
      const images=sides.map(side=>{
        if(typeof data[side]!=='string'||data[side].length>2350000)fail(400,'渲染图不完整');
        const jpeg=cleanJPEG(decode(data[side]));
        if(jpeg.width!==1440||jpeg.height!==760)fail(400,'渲染尺寸不一致');
        return jpeg.bytes;
      });
      if(await digest(images[0])===await digest(images[1]))fail(400,'两张渲染图完全一致');
      try{
        for(let i=0;i<2;i++)await env.BUCKET.put(key(lease,sides[i]),images[i],{httpMetadata:{contentType:'image/jpeg'}});
      }catch(e){await clearImages(env,lease);throw e}
    }
    const updated=await sql('UPDATE studio_jobs SET state=?,report=?,deadline=NULL WHERE '+valid+' RETURNING id',state,report,id,lease,now).first();
    if(!updated){await clearImages(env,lease);fail(409,'任务已被撤回')}
    return response({ok:true});
  }
  if(path==='decide'){
    const row=await sql('SELECT j.photo,j.state FROM '+linked+' WHERE j.id=? AND '+eligible,id).first();
    if(!row)fail(404,'找不到该任务');
    if(data.action==='discard')await forgetJob(env,row.photo);
    else if(data.action==='retract')await sql('UPDATE studio_runner SET active=NULL WHERE active=?',id).run();
    else if(data.action==='publish'&&row.state==='ready'){
      const updated=await sql('UPDATE studio_runner SET active=? WHERE id=1 AND coalesce(active,\'\')=? RETURNING id',id,
        typeof data.previous==='string'?data.previous:'').first();
      if(!updated)fail(409,'线上版本已变化，请刷新核对');
    }else fail(409,'当前状态无法执行');
    return response({ok:true});
  }
  fail(404,'找不到该操作');
}
