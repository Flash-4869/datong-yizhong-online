import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {mockStorage} from '../server/mock-storage.mjs';
import worker from '../server/worker.js';

const base='https://campus.example.chatgpt.site';
const identity={'oai-authenticated-user-email':'review@example.test','oai-authenticated-user-id':'reviewer'};
const jpeg=readFileSync(new URL('../web/thumb/gate.jpg',import.meta.url));
const listName='list_approved_photos', readName='read_approved_photo';
const target=({id,revision})=>({id,revision});

function setup(){
  const {env,sql,objects}=mockStorage();
  const request=(path,init)=>worker.fetch(new Request(base+path,init),env);
  const post=(data,auth=identity)=>request('/mcp',{method:'POST',
    headers:{'Content-Type':'application/json',...auth},body:JSON.stringify(data)});
  const rpc=async(method,params,auth)=>{
    const res=await post({jsonrpc:'2.0',id:'test',method,params},auth);
    assert.match(res.headers.get('Cache-Control'),/no-store/);
    const msg=await res.json();
    assert.equal(msg.id,'test');
    return msg;
  };
  const call=async(name,args,auth)=>(await rpc('tools/call',{name,arguments:args},auth)).result;
  const list=(args,auth)=>call(listName,args,auth);
  const page=async args=>(await list(args)).structuredContent;
  const read=(row,auth)=>call(readName,target(row),auth);
  let i=0;
  const device={'X-Device-Key':'a'.repeat(64)};
  async function upload(place='teaching',photo=jpeg){
    const body=new FormData();
    body.set('image',new Blob([photo],{type:'image/jpeg'}),'test.jpg');
    for(const [k,v] of Object.entries({place,direction:'front',year:'2018',consent:'1',
      note:'untrusted upload note',allowPublic:'1'}))body.set(k,v);
    device['X-Device-Key']=(++i).toString(16).padStart(64,'0');
    const res=await request('/api/photos',{method:'POST',body,headers:device});
    assert.equal(res.status,201);
    return (await res.json()).item.id;
  }
  async function review(id,status='approved',data={}) {
    const res=await request('/api/photos/'+id+'/status',{method:'POST',
      headers:{...identity,'Content-Type':'application/json'},body:JSON.stringify({status,reviewNote:'internal note',...data})});
    assert.equal(res.status,200);
  }
  const remove=id=>request('/api/photos/'+id,{method:'DELETE',headers:identity});
  return {env,sql,objects,request,post,rpc,call,list,page,read,upload,review,remove};
}

test('Sites discovery exposes exactly two read-only operations, with no record access for visitors',async()=>{
  const s=setup();
  const {result}=await s.rpc('server/discover',{},{});
  assert.ok(result.supportedVersions.includes('2026-07-28'));
  assert.deepEqual(result.capabilities,{tools:{}});
  assert.equal((await s.rpc('initialize',{protocolVersion:'2025-03-26'},{})).result.protocolVersion,'2025-03-26');
  const {tools}=(await s.rpc('tools/list',{},{})).result;
  assert.deepEqual(tools.map(t=>t.name),[listName,readName]);
  assert.ok(tools.every(t=>t.annotations.readOnlyHint&&!t.annotations.destructiveHint));
  assert.equal((await s.rpc('tools/call',{name:'approve_photo',arguments:{}})).error.code,-32602);
  assert.equal((await s.post({jsonrpc:'2.0',method:'notifications/initialized'})).status,202);
  assert.equal((await s.request('/mcp')).status,405);
  assert.equal((await s.post({jsonrpc:'2.0',id:1,method:'tools/list'},{...identity,Origin:s.env.PAGES_ORIGIN})).status,403);
  assert.equal((await s.post({value:'a'.repeat(16384)})).status,413);
  const id=await s.upload(); await s.review(id);
  const [row]=(await s.page()).items;
  s.env.ADMIN_KEY='a'.repeat(64);
  for(const auth of [{},{'X-Admin-Key':s.env.ADMIN_KEY},{'X-Studio-Key':s.env.ADMIN_KEY},
      {'X-Device-Key':'1'.padStart(64,'0')},{'oai-authenticated-user-email':s.env.MODERATOR_EMAIL},
      {...identity,'oai-authenticated-user-email':'viewer@example.test'}]){
    for(const result of [await s.list({},auth),await s.read(row,auth)]){
      assert.equal(result.isError,true);
      assert.ok(!JSON.stringify(result).includes(id));
      assert.equal(result.content.length,1);
    }
  }
  delete s.env.MODERATOR_EMAIL;
  assert.equal((await s.list()).isError,true);
});

test('approved images stay private and checksummed, reviewed marks survive, operations have no side effects',async()=>{
  const s=setup();
  const blocked=await s.upload('track'), refused=await s.upload('hall');
  const id=await s.upload('teaching',readFileSync(new URL('../web/pano-court.jpg',import.meta.url)));
  const second=await s.upload('pavilion'),third=await s.upload('gate');
  const reviewSheet={v:1,view:'front',issues:[],coverage:1,correlation:0.6,transform:{x:0,y:0,zoom:1,angle:0}};
  await s.review(refused,'rejected');
  await s.review(id,'approved',{reviewSheet}); await s.review(second,'published');await s.review(third,'used');
  const before=s.sql.prepare('SELECT total_changes() AS n').get().n;
  const page=await s.page();
  assert.deepEqual(page.items.map(p=>p.id),[id,second,third]);
  assert.equal(page.items[1].place,'bike');
  assert.deepEqual((await s.page({place:'bike'})).items,[page.items[1]]);
  assert.equal((await s.request('/api/photos/'+id+'/image')).status,404);
  const photo=await s.read(page.items[0]);
  assert.equal(photo.structuredContent.reviewSheet.view,'front');
  assert.equal(photo.content[1].mimeType,'image/jpeg');
  const bytes=Buffer.from(photo.content[1].data,'base64');
  assert.ok(bytes.length>24576);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),page.items[0].sha256);
  assert.deepEqual(bytes,Buffer.from(s.objects.get('photos/'+id+'.jpg')));
  assert.doesNotMatch(JSON.stringify([page,photo.structuredContent]),/owner|allow_public|untrusted upload note|internal note|blob|https:\/\//i);
  assert.equal(s.sql.prepare('SELECT total_changes() AS n').get().n,before);
  for(const id of [blocked,refused]){
    const {rev}=s.sql.prepare('SELECT coalesce(model_revision,seq) rev FROM photos WHERE id=?').get(id);
    assert.equal((await s.read({id,revision:rev})).isError,true);
  }
});

test('late approvals, simultaneous edits and withdrawals cannot cause skipped or stale versions',async()=>{
  const s=setup();
  const old=await s.upload(), a=await s.upload(), b=await s.upload(), c=await s.upload();
  s.sql.prepare("UPDATE photos SET status='approved',created_at='2008-01-01T00:00:00.000Z' WHERE id=?").run(a);
  const legacy=await s.page();
  assert.equal(legacy.items[0].reviewedAt,null);
  assert.equal((await s.read(legacy.items[0])).content[1].type,'image');
  // Force the next revisions to share a wall-clock interval.
  s.sql.prepare('INSERT INTO model_clock VALUES(1,?)').run(Date.now()+60000);
  await s.review(b);await s.review(c);
  const first=await s.page({limit:1,after:legacy.checkpoint});
  assert.equal(first.items[0].id,b);
  assert.equal(first.checkpoint,null);
  await s.review(old);
  const last=await s.page(first.next);
  assert.equal(last.items[0].id,c);
  assert.equal(last.next,null);
  assert.equal(last.checkpoint,first.next.through);
  const after=await s.page({after:last.checkpoint});
  assert.deepEqual(after.items.map(p=>p.id),[old]);
  assert.deepEqual((await s.page({after:after.checkpoint})).items,[]);
  assert.deepEqual((await s.page({since:first.items[0].reviewedAt})).items.map(p=>p.id),[b,c,old]);
  await s.remove(old);
  assert.equal((await s.read(after.items[0])).isError,true);
  await s.review(b,'rejected'); await s.review(c,'pending');
  assert.equal((await s.read(first.items[0])).isError,true);
  assert.equal((await s.read(last.items[0])).isError,true);
  await s.review(b);
  const fresh=await s.page({after:after.checkpoint});
  assert.deepEqual(fresh.items.map(p=>p.id),[b]);
  assert.equal((await s.read(first.items[0])).isError,true);
  assert.equal((await s.read(fresh.items[0])).content[1].type,'image');
});

test('no stale bytes returned when an object changes or the reviewer unlists it during a download',async()=>{
  const s=setup(),id=await s.upload();
  await s.review(id);
  const [row]=(await s.page()).items;
  const original=s.env.BUCKET.get;
  s.env.BUCKET.get=async()=>({body:'changed'});
  assert.equal((await s.read(row)).isError,true);
  s.env.BUCKET.get=async key=>{
    const file=await original(key);
    await s.review(id,'pending');
    return file;
  };
  assert.equal((await s.read(row)).isError,true);
  assert.deepEqual((await s.page()).items,[]);
});

test('invalid calendar, cursor, scope, extra fields and arbitrary paths are refused',async()=>{
  const s=setup();
  for(const args of [{after:-1},{after:1.5},{limit:41},{through:1,after:7},{place:'all'},
    {since:'yesterday'},{since:'2026-02-30T00:00:00Z'},{since:null},{status:'pending'},{scope:'review'},{limit:'1'},null,[]])
    assert.equal((await s.list(args)).isError,true);
  for(const args of [{id:'../foo',revision:1},{id:crypto.randomUUID()},{id:crypto.randomUUID(),revision:1,includePrivate:true}])
    assert.equal((await s.call(readName,args)).isError,true);
});
