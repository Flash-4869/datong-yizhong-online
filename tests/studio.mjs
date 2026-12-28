import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mockStorage} from '../server/mock-storage.mjs';
import {api} from '../server/api.js';
import {makeComponent} from '../web/patch.js';
import {existing,layout,samePanel,panelParts} from '../web/panel.js';
import * as T from '../web/three.js';

const sample=name=>readFileSync(new URL('../web/studio/'+name,import.meta.url));
const report=JSON.parse(sample('measurement.json'));
const preview={state:'ready',report,before:sample('before.jpg').toString('base64'),after:sample('after.jpg').toString('base64')};
function setup(){
  const {env,sql,objects}=mockStorage();
  const owner={'X-Device-Key':'b'.repeat(64)},moderator={'oai-authenticated-user-email':env.MODERATOR_EMAIL};
  function call(path,headers={},data){
    const json=data!==undefined;
    return api(new Request('https://archive.example.test/api/'+path,{
      method:json?'POST':'GET',headers:{...headers,...(json?{'Content-Type':'application/json'}:{})},
      body:json?JSON.stringify(data):undefined}),env);
  }
  const admin=(route,body)=>call('studio/'+route,moderator,body);
  const worker=(secret,route='claim',body={})=>call('studio/'+route,{'X-Studio-Key':secret},body);
  const live=async()=>(await (await call('studio/active')).json()).panel;
  const pair=async()=>(await (await admin('pair',{})).json()).secret;
  const approve=(id,status='approved')=>call('photos/'+id+'/status',moderator,{status});
  const job=async id=>(await (await admin('enqueue',{id})).json()).id;
  async function submit(place='teaching'){
    const body=new FormData();
    for(const [k,v] of Object.entries({place,direction:'front',consent:'1'}))body.append(k,v);
    body.append('image',new Blob([sample('before.jpg')],{type:'image/jpeg'}),'a.jpg');
    const res=await api(new Request('https://archive.example.test/api/photos',{method:'POST',headers:owner,body}),env);
    return (await res.json()).item.id;
  }
  const remove=id=>api(new Request('https://archive.example.test/api/photos/'+id,{method:'DELETE',headers:owner}),env);
  return {owner,moderator,admin,call,worker,submit,pair,approve,job,live,objects,remove,sql};
}

test('queue accepts reviewed teaching photographs only, pairing is scoped and never grants publishing',async()=>{
  const s=setup(),id=await s.submit();
  assert.equal((await s.call('studio/pair',s.owner,{})).status,403);
  assert.equal((await s.call('studio/queue',{...s.moderator,Origin:'https://example.github.io'})).status,403);
  assert.equal((await s.admin('enqueue',{id})).status,409);
  assert.equal((await s.call('studio/enqueue',s.owner,{id})).status,403);
  await s.approve(id);
  const task=await s.job(id);
  assert.equal(await s.job(id),task);
  const k=await s.pair();
  assert.equal((await s.worker(k,'queue')).status,403);
  assert.equal((await s.worker(k,'decide',{id:task,action:'publish'})).status,403);
  assert.equal((await s.worker(k,'claim')).status,200);
  assert.equal((await s.worker(k)).status,204);
  assert.equal((await s.admin('revoke',{})).status,200);
  assert.equal((await s.worker(k)).status,403);
  const other=setup(),gate=await other.submit('gate');
  await other.approve(gate);
  assert.equal((await other.admin('enqueue',{id:gate})).status,409);
});

test('artifacts remain private, only reviewed geometry appears in real mode and withdrawal removes every object',async()=>{
  const s=setup(),id=await s.submit();
  await s.approve(id);
  const task=await s.job(id),k=await s.pair(),claim=await s.worker(k);
  assert.equal(claim.headers.get('X-Job'),task);
  const send=p=>s.worker(k,'finish',{...preview,id:task,lease:claim.headers.get('X-Lease'),...p});
  const decide=(action,previous)=>s.admin('decide',{id:task,action,previous});
  assert.equal((await decide('publish')).status,409);
  assert.equal((await send({lease:'b'.repeat(64)})).status,409);
  assert.equal((await send({report:{...report,columns:1000}})).status,400);
  assert.equal((await send({after:preview.before})).status,400);
  assert.equal(s.objects.size,1);
  assert.equal((await send({report:{...report,privateText:'excluded',uri:'excluded'}})).status,200);
  assert.equal((await send({})).status,409);
  assert.equal(s.objects.size,3);
  assert.equal((await s.call('studio/'+task+'/after',s.owner)).status,403);
  assert.equal((await s.admin(task+'/before')).status,200);
  assert.equal((await (await s.admin('queue')).json()).jobs[0].report.privateText,undefined);
  assert.equal(await s.live(),null);
  assert.equal((await decide('publish')).status,200);
  assert.deepEqual(await s.live(),layout(report));
  assert.equal((await decide('publish','stale')).status,409);
  await decide('retract');
  assert.equal(await s.live(),null);
  await decide('publish');
  await s.remove(id);
  assert.equal(s.objects.size,0);
  assert.equal(await s.live(),null);
  assert.deepEqual((await (await s.admin('queue')).json()).jobs,[]);
});

test('expired leases are reclaimed, a revoked photograph blocks even a previously leased result',async()=>{
  const s=setup(),id=await s.submit();
  await s.approve(id);
  const task=await s.job(id),k=await s.pair(),first=await s.worker(k);
  s.sql.exec('UPDATE studio_jobs SET deadline=1');
  const second=await s.worker(k);
  const finish=r=>s.worker(k,'finish',{state:'failed',id:task,lease:r.headers.get('X-Lease')});
  assert.equal((await finish(first)).status,409);
  await s.approve(id,'rejected');
  assert.equal((await finish(second)).status,409);
  assert.equal((await s.worker(k)).status,204);
  s.sql.exec('UPDATE studio_runner SET expires=1');
  assert.equal((await s.worker(k)).status,403);
});

test('published layout is bounded and matches the actual Blender GLB component vertex by vertex',async()=>{
  for(const bad of [null,{}, {...report,columns:20.5},{...report,cuts:[.4,.38]},{...report,dark:[0,2]},{...report,dark:[2,2]}]){
    assert.equal(makeComponent(bad),null);
  }
  assert.equal(samePanel({...existing,cuts:[.21,.53,.82]}),true);
  assert.equal(samePanel(report),false);
  assert.deepEqual(report.dark,[3,7,12,16]);
  assert.equal(panelParts(report).length,94);
  const raw=sample('panel.glb');
  const json=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)));
  for(const key of ['images','textures','animations','cameras'])assert.equal(json[key],undefined);
  assert.equal(json.buffers[0].uri,undefined);
  const {scene}=await new T.GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'');
  const generated=makeComponent(report);
  assert.equal(generated.getObjectByName('Bridge.back').visible,false);
  for(const type of ['pane','blue','slate','shade']){
    const m=generated.getObjectByName('Bridge.'+type).material;
    assert.ok(m.transparent&&m.opacity<.5&&!m.depthWrite);
  }
  function allVertices(root){
    const map={};root.updateMatrixWorld(true);
    for(const o of root.children){
      const points=new Set(),p=o.geometry.attributes.position;
      for(let i=0;i<p.count;i++){
        const v=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
        points.add(v.toArray().map(k=>Math.round(k*10000)).join(','));
      }
      map[o.name.replace('.','')]=[...points].sort();
    }
    return map;
  }
  const a=allVertices(scene),b=allVertices(generated);
  assert.equal(Object.keys(a).length,8);
  for(const name of Object.keys(a))assert.deepEqual(a[name],b[name],name);
});
