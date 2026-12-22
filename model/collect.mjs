// One user-triggered pass. An authenticated host supplies MCP tool results,
// never a password, token, photo URL or browser session.
import {mkdir,mkdtemp,readFile,realpath,rename,rm,stat,writeFile} from 'node:fs/promises';
import {join,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {createInterface} from 'node:readline';
import {exportEvidence,planEvidence} from '../web/evidence.js';

const repo=fileURLToPath(new URL('..',import.meta.url));
const places=new Set(planEvidence([]).map(p=>p.place));
const counter=n=>Number.isSafeInteger(n)&&n>=0;
const check=ok=>{if(!ok)throw new Error('读取结果不完整或版本不符，请重新获取这一批。');};
const options={mode:0o600,flag:'wx'};

function unpack(result) {
  check(result&&!result.isError);
  // Some MCP hosts wrap the original result inside their structured output.
  const inner=Array.isArray(result.structuredContent?.content)?result.structuredContent:result;
  check(!inner.isError);
  const meta=inner.structuredContent??JSON.parse(inner.content.find(b=>b.type==='text').text);
  return {meta,content:inner.content??[]};
}

async function download(call,row) {
  const {id,revision}=row;
  const {meta,content}=unpack(await call('read_approved_photo',{id,revision}));
  check(Object.entries(row).every(([key,value])=>value===meta[key]));
  const block=content.find(b=>b.type==='image'&&b.mimeType==='image/jpeg');
  check(block?.data && block.data.length<=4*1024*1024);
  const blob=new Blob([Buffer.from(block.data,'base64')],{type:'image/jpeg'});
  // exportEvidence also checks the JPEG header, byte count and SHA-256.
  return {item:{...row,pose:meta.pose,reviewSheet:meta.reviewSheet},blob};
}

export async function collect(call,directory,{place,since}={}) {
  if(!directory||place!==undefined&&!places.has(place))throw new Error('请指定私有目录和有效地点。');
  await mkdir(directory,{mode:0o700,recursive:true});
  const root=await realpath(directory);
  if((root+sep).startsWith(repo)||((await stat(root)).mode & 0o077))
    throw new Error('校对包须放在项目外、仅当前用户可访问的目录。');
  const filter={...(place!==undefined?{place}:{}),...(since!==undefined?{since}:{})};
  const scope=JSON.stringify(filter);
  const state=join(root,'progress.json');
  let after=0;
  try {
    const prev=JSON.parse(await readFile(state,'utf8'));
    if(prev.scope!==scope||!counter(prev.checkpoint))throw new Error('筛选条件不同，请使用另一目录。');
    after=prev.checkpoint;
  } catch(e){if(e.code!=='ENOENT')throw e;}
  const run=await mkdtemp(join(root,'batch-'));
  const seen=new Set();
  let through,files=0,records=0;
  try {
    while(true) {
      const args={after,limit:20,...filter,...(through!==undefined?{through}:{})};
      const {meta:page}=unpack(await call('list_approved_photos',args));
      check(Array.isArray(page.items)&&page.items.length<=20);
      through??=page.next?.through??page.checkpoint;
      check(counter(through)&&through>=after);
      const refs=new Map();
      for(const p of page.items){
        check(counter(p.revision)&&p.revision>after&&p.revision<=through&&
          ['approved','published','used'].includes(p.status)&&places.has(p.place)&&(!place||place===p.place)&&
          /^[0-9a-f]{64}$/.test(p.sha256)&&/^[0-9a-f-]{36}$/.test(p.id));
        records++;
        after=p.revision;
        if(seen.has(p.sha256))continue;
        refs.set(p.id,await download(call,p));
        seen.add(p.sha256);
      }
      if(refs.size) {
        const rows=Array.from(refs.values(),r=>r.item);
        check(planEvidence(rows).reduce((n,g)=>n+g.accepted,0)===rows.length);
        const zip=await exportEvidence(rows,p=>refs.get(p.id).blob);
        await writeFile(join(run,'review-'+(++files)+'.zip'),new Uint8Array(await zip.arrayBuffer()),options);
      }
      if(page.next===null) {
        check(page.checkpoint===through);
        break;
      }
      check(page.items.length&&page.next.after===after&&page.next.through===through&&after<through);
    }
    const summary={records,unique:seen.size,files,checkpoint:through};
    // A crash, withdrawal or bad hash never advances the last good cursor.
    const tmp=join(run,'progress.tmp');
    await writeFile(tmp,JSON.stringify({scope,...summary})+'\n',options);
    await rename(tmp,state);
    return {...summary,run};
  } catch(e) {
    await rm(run,{recursive:true,force:true});
    throw e;
  }
}

// JSON lines over private pipes. The host dispatches only the two named tools.
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const {values}=parseArgs({options:{out:{type:'string'},place:{type:'string'},since:{type:'string'}}});
  const input=createInterface({input:process.stdin,terminal:false});
  const lines=input[Symbol.asyncIterator]();
  const send=data=>process.stdout.write(JSON.stringify(data)+'\n');
  try {
    const result=await collect(async(name,args)=>{
      send({name,arguments:args});
      const line=await lines.next();
      check(!line.done);
      return JSON.parse(line.value);
    },values.out,values);
    send({done:result});
  } catch {
    console.error('本次未完成，进度未更新。请检查连接、私有目录、筛选条件及照片版本。');
    process.exitCode=1;
  } finally {
    input.close();
    process.stdin.pause();
  }
}
