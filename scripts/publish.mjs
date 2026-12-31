#!/usr/bin/env node
// Node.js 20+. No dependencies. Dry-run unless --publish is explicit.
import {execFileSync} from 'node:child_process';
import {readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {verifyRoutes} from '../model/route-cache.mjs';
import {inspectBuildings,serialize} from '../model/buildings.mjs';
import {readUpdates,validateUpdates,checkRelease,checkContext} from './updates.mjs';


process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const fail = message => { throw new Error(message); };
const projectFile = /^(?:(?:README|PROJECT_CONTEXT|AGENTS)\.md|LICENSE(?:\.md)?|\.gitignore|package(?:-lock)?\.json|wrangler\.(?:toml|jsonc)|(?:server|model|scripts|tests|docs|drizzle)\/(?:[\w-]+\/)*[\w.-]+\.(?:js|mjs|py|ts|md|sql|json|sh|toml|jsonc)|web\/(?:[\w-]+\/)*[\w.-]+\.(?:js|mjs|html|css|jpg|jpeg|png|webp|glb|mp3|json|svg|woff2|ico|txt))$/;
const sensitive = /(?:^|[\/_.-])(?:secrets?|credentials?|keys?|tokens?|backups?|private|uploads|submissions|evidence-pack|node_modules|\.env|\.dev\.vars|__pycache__)(?:[\/.\-_]|$)/i;
const approved = file => file==='web/updates/campus-day.mp4'||file==='web/.nojekyll'||file==='web/README.md' || (projectFile.test(file) && !sensitive.test(file));
function collect(dir='', files=[]) {
  for (const d of readdirSync(dir || '.', {withFileTypes:true})) {
    const path = dir ? dir+'/'+d.name : d.name;
    if (d.isDirectory() && /^(?:web|server|model|scripts|tests|docs|drizzle|\.github)(?:\/.*)?$/.test(path) &&
        !sensitive.test(path) && (!d.name.startsWith('.') || path==='.github')) collect(path, files);
    else if (d.isFile() && approved(path)) files.push(path);
    else if (path.startsWith('web/')) fail('网页目录有待检查的文件或子目录，请移出后重试 '+path);
  }
  return files;
}
function run(cmd,args,optional=false){
  try {
    return execFileSync(cmd,args,{encoding:'utf8',stdio:['ignore','pipe','pipe'],
      env:{...process.env,GH_HOST:'github.com',GH_PROMPT_DISABLED:'1',GIT_TERMINAL_PROMPT:'0'}}).trim();
  } catch(e) {
    if (optional) return null;
    const message=e.code==='ENOENT' ? '未找到 '+cmd : (e.stderr||'命令执行失败').trim();
    fail(message);
  }
}
const git=(...args)=>run('git',args);

function checkLog(rows,publishing){
  // Dry runs compare the working copy with local tracking refs, without fetching.
  const main=run('git',['rev-parse','--verify','refs/remotes/origin/main'],!publishing);
  if(!main)return;
  const paths=['web','server','model','drizzle'];
  const changed=git('diff','--name-only',main,'--',...paths).split('\n');
  if(!publishing)changed.push(...git('ls-files','--others','--exclude-standard','--',...paths).split('\n'));
  const before=(ref,path)=>git('ls-tree',ref,'--',path)?JSON.parse(git('show',ref+':'+path)):[];
  checkRelease(rows,before(main,'web/updates.json'),changed);
  if(publishing){
    // Also catch changes already pushed to main but not yet published on Pages.
    const pages='refs/remotes/origin/gh-pages';
    const files=git('diff','--name-only',pages,'HEAD:web').split('\n').filter(Boolean);
    checkRelease(rows,before(pages,'updates.json'),files.map(f=>'web/'+f));
  }
}

const repo='Flash-4869/datong-yizhong-online';
const remote='https://github.com/'+repo+'.git';
function publish(files,rows){
  if(resolve(git('rev-parse','--show-toplevel'))!==process.cwd()||
      git('branch','--show-current')!=='main'||git('remote','get-url','--push','--all','origin')!==remote||
      git('remote','get-url','origin')!==remote) fail('请使用项目原仓库与 main 分支。');
  const tracked=git('ls-files','-z').split('\0').filter(Boolean);
  if(tracked.some(f=>!approved(f))||files.some(f=>!tracked.includes(f))||git('status','--porcelain'))
    fail('请核对项目文件并提交更改，避免误传私有数据。');
  if(git('ls-files','-s').split('\n').some(line=>!/^100(644|755) /.test(line)))fail('拒绝上传符号链接与子模块。');
  git('fetch','origin','gh-pages','main');
  checkLog(rows,true);
  const base=git('rev-parse','refs/remotes/origin/gh-pages');
  const tree=git('rev-parse','HEAD:web');
  const args=['push','--atomic','origin','HEAD:refs/heads/main'];
  if(tree!==git('rev-parse',base+'^{tree}')){
    const head=git('commit-tree',tree,'-p',base,'-m','Publish campus tour '+git('rev-parse','--short','HEAD'));
    args.push(head+':refs/heads/gh-pages');
  }
  git(...args);
  console.log('已推送，等待 GitHub Pages 构建。https://github.com/'+repo+'/actions');
}
try{
  const files=collect();
  for(const f of ['web/index.html','web/config.js','web/campus.glb','web/.nojekyll','web/README.md'])
    if(!files.includes(f)) fail('缺少必需文件 '+f);
  const rows=readUpdates();
  validateUpdates(rows);
  checkContext(rows);
  serialize(inspectBuildings());
  const {indoor,exteriorOnRoute,targets}=await verifyRoutes();
  console.log('南门往返通过，覆盖 '+(indoor+exteriorOnRoute)+' 个步行网格点、'+targets+' 项检查。');
  if(process.argv.length===3&&process.argv[2]==='--publish')publish(files,rows);
  else{
    checkLog(rows,false);
    console.log('仅检查，未联网，也未改动仓库。更新日志 '+rows.length+' 条。拟公开 '+files.length+' 个文件于 '+repo+'\n'+files.join('\n'));
  }
}catch(e){
  console.error(e.message);process.exitCode=1;
}
