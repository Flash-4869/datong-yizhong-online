import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {mkdtemp,readFile,readdir,rm,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {mockStorage} from '../server/mock-storage.mjs';
import worker from '../server/worker.js';
import {collect} from '../model/collect.mjs';

const base='https://example.chatgpt.site';
const jpg=await readFile(new URL('../web/thumb/gate.jpg',import.meta.url));
async function fixture(t){
  const out=await mkdtemp(join(tmpdir(),'campus-collector-'));
  t.after(()=>rm(out,{recursive:true,force:true}));
  const {env}=mockStorage();
  const auth={'oai-authenticated-user-id':'test','oai-authenticated-user-email':env.MODERATOR_EMAIL,'Content-Type':'application/json'};
  const request=(path,body,headers=auth)=>worker.fetch(new Request(base+path,{method:'POST',headers,body}),env);
  const calls=[];
  async function call(name,args) {
    calls.push(name);
    const msg={id:1,jsonrpc:'2.0',method:'tools/call',params:{name,arguments:args}};
    const res=await request('/mcp',JSON.stringify(msg));
    return (await res.json()).result;
  }
  let n=0;
  async function add(image=jpg,place='teaching'){
    const body=new FormData();
    body.set('image',new Blob([image],{type:'image/jpeg'}),'image.jpg');
    for(const [k,v] of Object.entries({place,direction:'front',year:2020,consent:1}))body.set(k,v);
    const res=await request('/api/photos',body,{'X-Device-Key':(++n).toString(16).padStart(64,'0')});
    const id=(await res.json()).item.id;
    assert.equal((await request('/api/photos/'+id+'/status',JSON.stringify({status:'approved'}))).status,200);
    return id;
  }
  return {out,call,calls,add};
}

test('on-demand collection checks page boundaries, deduplicates and resumes without downloading old photos',async t=>{
  const {out,call,calls,add}=await fixture(t);
  for(let i=0;i<21;i++)await add();
  await add(await readFile(new URL('../web/thumb/library.jpg',import.meta.url)),'library');
  const first=await collect(call,out);
  assert.equal(first.records,22);
  assert.equal(first.files,2);
  assert.equal(first.unique,2);
  assert.deepEqual(calls,['list_approved_photos','read_approved_photo','list_approved_photos','read_approved_photo']);
  const path=join(first.run,'review-1.zip');
  assert.equal((await stat(path)).mode&0o077,0);
  const zip=await readFile(path);
  assert.ok(zip.includes(Buffer.from('photos/teaching/0001.jpg')));
  const next=await collect(call,out);
  assert.equal(next.files,0);
  assert.equal(next.checkpoint,first.checkpoint);
  assert.equal(calls.length,5);
  await add();
  const third=await collect(async(...args)=>({structuredContent:await call(...args)}),out);
  assert.equal(third.records,1);
  assert.ok(third.checkpoint>first.checkpoint);
  await assert.rejects(collect(call,out,{place:'library'}),/筛选条件不同/);
});

test('an invalid photo, revocation, or failed read aborts the batch without losing the old checkpoint',async t=>{
  const {out,call,add}=await fixture(t);
  const empty=await collect(call,out);
  assert.equal(empty.records,0);
  const prior=await readFile(join(out,'progress.json'),'utf8');
  await add();
  for(const damage of [r=>{r.content[1].data='AAAA';},r=>{r.structuredContent.status='pending';},
      r=>{r.isError=true;},r=>{r.structuredContent.revision+=1;}]){
    await assert.rejects(collect(async(name,args)=>{
      const r=await call(name,args);
      if(name==='read_approved_photo')damage(r);
      return r;
    },out));
    assert.equal(await readFile(join(out,'progress.json'),'utf8'),prior);
    assert.equal((await readdir(out)).length,2);
  }
  const ok=await collect(call,out);
  assert.equal(ok.files,1);
  assert.ok(existsSync(join(ok.run,'review-1.zip')));
});
