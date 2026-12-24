import test from 'node:test';
import assert from 'node:assert/strict';
import { mockStorage } from './mock-storage.mjs';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { api } from './api.js';

const read = path => readFileSync(new URL(path,import.meta.url));
const jpeg = read('../web/thumb/gate.jpg');
const panorama = read('../web/pano-court.jpg');
const base = 'https://archive.example.chatgpt.site';
const pages = 'https://example.github.io';
const owner = {'X-Device-Key':'a'.repeat(64)};
const other = {'X-Device-Key':'b'.repeat(64)};
const moderator = {'oai-authenticated-user-email':'review@example.test'};
const pose = {x:1,y:3,z:78,pitch:0.4,yaw:-1.3,fov:55};

function fixture() {
  const {env,sql,objects} = mockStorage();
  function call(path,headers={},method='GET',body) {
    return api(new Request(base+'/api/'+path,{headers,method,body}),env);
  }
  function send(image=jpeg,fields={},headers=owner) {
    const form = new FormData();
    form.append('image',new Blob([image],{type:'image/jpeg'}),'never-preserve-filename.jpg');
    for(const [k,v] of Object.entries({place:'gate',direction:'front',consent:'1',...fields})) form.append(k,v);
    return call('photos',headers,'POST',form);
  }
  function status(id,status,headers=moderator,reviewNote) {
    return call('photos/'+id+'/status',{...headers,'Content-Type':'application/json'},'POST',
      JSON.stringify({status,reviewNote}));
  }
  return {call,send,status,objects,sql,env};
}

test('JPEG upload strips EXIF and trailing metadata, binds device and hides unapproved photos',async()=>{
  const {call,send,objects}=fixture();
  const marker = Buffer.from([255,225,0,11,...Buffer.from('ExifGPS42')]);
  const raw=Buffer.concat([jpeg.subarray(0,2),marker,jpeg.subarray(2),marker]);
  const submitted = await send(raw,{year:2019,note:'窗框颜色',pose:JSON.stringify({...pose,unneeded:42})});
  assert.equal(submitted.status,201);
  const {item}=await submitted.json();
  assert.equal(item.status,'pending');
  assert.equal(item.public,false);
  assert.equal(item.allowPublic,false);
  assert.equal(item.year,2019);
  assert.deepEqual(item.pose,pose);
  assert.equal(item.width,300);
  assert.equal(item.height,180);
  assert.equal(objects.size,1);
  assert.deepEqual((await (await call('photos')).json()).items,[]);
  assert.equal((await call('photos?scope=mine')).status,401);
  const mine = await (await call('photos?scope=mine',owner)).json();
  assert.deepEqual(mine.items,[item]);
  assert(!JSON.stringify(mine).includes(owner['X-Device-Key']));
  assert(!JSON.stringify(mine).includes('owner_hash'));
  assert.deepEqual((await (await call('photos?scope=mine',other)).json()).items,[]);
  const url='photos/'+item.id+'/image';
  for(const who of [{},other])assert.equal((await call(url,who)).status,404);
  for(const who of [moderator,owner]){
    const response = await call(url,who);
    assert.equal(response.status,200);
    assert.equal(response.headers.get('Content-Type'),'image/jpeg');
    assert.match(response.headers.get('Cache-Control'),/no-store/);
    const sanitized=Buffer.from(await response.arrayBuffer());
    assert(!sanitized.includes('ExifGPS42'));
    assert.equal(createHash('sha256').update(sanitized).digest('hex'),item.sha256);
  }
  const dup=await send(jpeg);
  assert.equal(dup.status,409);
  assert.equal((await dup.json()).code,'duplicate');
  assert.equal(objects.size,1);
  assert.equal((await send(jpeg,{},other)).status,201);
});

test('review is gated, opt-in is binding, publication hides moderator notes, withdrawal erases blob',async()=>{
  const {call,send,status,objects}=fixture();
  const a=(await (await send()).json()).item;
  const b=(await (await send(panorama,{allowPublic:'1'})).json()).item;
  assert.equal((await call('photos?scope=review',owner)).status,403);
  assert.equal((await status(a.id,'published')).status,409);
  assert.equal((await status(b.id,'published',owner)).status,403);
  assert.equal((await status(b.id,'unexpected')).status,400);
  assert.equal((await status(b.id,'approved')).status,200);
  assert.equal((await call('photos/'+b.id+'/image')).status,404);
  assert.equal((await status(b.id,'published',moderator,'待复核')).status,200);
  const pub = await (await call('photos?scope=public')).json();
  assert.equal(pub.items.length,1);
  assert.equal(pub.items[0].reviewNote,'');
  assert.equal(pub.items[0].id,b.id);
  assert.equal((await call('photos/'+b.id+'/image')).status,200);
  const used=(await (await status(b.id,'used')).json()).item;
  assert.equal(used.public,true);
  assert.equal(used.reviewNote,'待复核');
  assert.equal((await status(b.id,'rejected')).status,200);
  assert.equal((await call('photos/'+b.id+'/image')).status,404);
  assert.equal((await call('photos/'+b.id,other,'DELETE')).status,404);
  assert.equal((await call('photos/'+b.id,owner,'DELETE')).status,200);
  assert.equal((await call('photos/'+b.id+'/image',owner)).status,404);
  assert.equal((await call('photos/'+a.id,moderator,'DELETE')).status,200);
  assert.equal(objects.size,0);
});

test('CORS restricts origins and never gives Pages the signed-in Sites identity',async()=>{
  const {call,env,send}=fixture();
  assert.deepEqual(await (await call('session',moderator)).json(),{admin:true});
  const relay={...moderator,'X-Photo-Relay':'1'};
  assert.deepEqual(await (await call('session',relay)).json(),{admin:false});
  assert.equal((await call('photos?scope=review',relay)).status,403);
  assert.equal((await call('studio/queue',relay)).status,403);
  const cross={Origin:pages,...moderator};
  const preflight=await call('photos',cross,'OPTIONS');
  assert.equal(preflight.status,204);
  assert.equal(preflight.headers.get('Access-Control-Allow-Origin'),pages);
  assert(!preflight.headers.has('Access-Control-Allow-Credentials'));
  assert(!preflight.headers.get('Access-Control-Allow-Headers').includes('oai-'));
  assert.equal((await call('photos?scope=review',cross)).status,403);
  assert.equal((await send(jpeg,{}, {Origin:pages,...owner})).status,201);
  for(const origin of ['null',pages+'.untrusted.test','https://untrusted.test']){
    const r=await call('session',{Origin:origin,...moderator});
    assert.equal(r.status,403);
    assert(!r.headers.has('Access-Control-Allow-Origin'));
  }
  delete env.MODERATOR_EMAIL;
  assert.equal((await (await call('session',moderator)).json()).admin,false);
  env.ADMIN_KEY='too-short';
  assert.equal((await (await call('session',{'X-Admin-Key':env.ADMIN_KEY})).json()).admin,false);
  env.ADMIN_KEY=crypto.randomUUID();
  assert.equal((await (await call('session',{'X-Admin-Key':env.ADMIN_KEY})).json()).admin,true);
});

test('invalid bodies, dimensions, permissions and consent fail closed',async()=>{
  const {call,send,objects}=fixture();
  assert.equal((await send(jpeg,{},{})).status,401);
  assert.equal((await send(jpeg,{}, {'X-Device-Key':'invalid'})).status,401);
  for(const fields of [{consent:0},{allowPublic:2},{place:'unknown'},{year:1800},{year:2100},
    {note:'x'.repeat(301)},{direction:'bad'},{pose:'invalid'},{pose:'{}'}]){
    assert.equal((await send(jpeg,fields)).status,400);
  }
  assert.equal((await send(new Uint8Array(3*1024*1024+1))).status,413);
  assert.equal((await send(new Uint8Array(4*1024*1024))).status,413);
  for(const invalid of [jpeg.subarray(0,100),jpeg.subarray(0,-12),Buffer.from('<svg/>'),Buffer.from([255,216,255,217])]){
    assert.equal((await send(invalid)).status,400);
  }
  const huge = Buffer.from(jpeg);
  const sof = Math.max(huge.indexOf(Buffer.from([255,192])),huge.indexOf(Buffer.from([255,194])));
  assert(sof>0);
  huge.writeUInt16BE(9000,sof+5);
  assert.equal((await send(huge)).status,413);
  for(const path of ['photos?limit=101','photos?cursor=--','photos?scope=all'])assert.equal((await call(path)).status,400);
  assert.equal(objects.size,0);
});

test('cursor pagination is stable and duplicate submissions are atomic',async()=>{
  const {call,send,objects}=fixture();
  const concurrent=await Promise.all([send(),send(),send()]);
  assert.deepEqual(concurrent.map(r=>r.status).sort(),[201,409,409]);
  assert.equal(objects.size,1);
  const second=(await (await send(panorama)).json()).item;
  const list=await (await call('photos?scope=mine&limit=1',owner)).json();
  assert.equal(list.items[0].id,second.id);
  assert(list.nextCursor);
  const next=await (await call('photos?scope=mine&limit=1&cursor='+list.nextCursor,owner)).json();
  assert.equal(next.items.length,1);
  assert.notEqual(next.items[0].id,second.id);
  assert.equal(next.nextCursor,null);
});

test('rolling device and global quotas precede storage and expire',async()=>{
  const {send,sql,objects}=fixture();
  const hash=createHash('sha256').update(owner['X-Device-Key']).digest('hex');
  const reserve=sql.prepare('INSERT INTO photo_slots(at_ms,owner_hash) VALUES (?,?)');
  for(let n=0;n<20;n++)reserve.run(Date.now(),hash);
  assert.equal((await send()).status,429);
  for(let n=0;n<180;n++)reserve.run(Date.now(),hash);
  assert.equal((await send(jpeg,{},other)).status,429);
  assert.equal(objects.size,0);
  sql.exec('UPDATE photo_slots SET at_ms=1');
  assert.equal((await send()).status,201);
});

test('database errors after storage do not leave image objects',async()=>{
  const {send,sql,objects}=fixture();
  sql.exec("CREATE TRIGGER noinsert BEFORE INSERT ON photos BEGIN SELECT RAISE(ABORT, 'failure'); END;");
  assert.equal((await send()).status,503);
  assert.equal(objects.size,0);
});

test('facility suggestions preserve the model-grid note and stay private pending review',async()=>{
  const note='【建议位置 · 校园图 X -3，Z 0】 门口';
  for(const place of ['library','bike','hall','boshi','tennis','pavilion','canteen','dorm-south','dorm-north']){
    const {send}=fixture();
    const response=await send(jpeg,{place,note});
    assert.equal(response.status,201,place);
    const {item}=await response.json();
    assert.equal(item.note,note);
    assert.equal(item.place,place);
    assert.equal(item.status,'pending');
    assert.equal(item.public,false);
    assert.ok(!item.pose);
  }
});

test('photo annotations stay private, survive review and disappear on withdrawal',async()=>{
  const {call,send,status,objects}=fixture();
  const proposal={v:1,view:'gate',coverage:.92,correlation:.68,transform:{x:3,y:-4,zoom:1,angle:0},
    issues:[{kind:'manual',box:[.1,.1,.7,.4],text:'检查校牌'}]};
  const submit=s=>send(jpeg,{allowPublic:'1',proposal:JSON.stringify(s)});
  assert.equal((await submit({...proposal,view:'library'})).status,400);
  assert.equal((await submit({...proposal,view:['gate']})).status,400);
  assert.equal((await submit({...proposal,issues:[{...proposal.issues[0],box:[0,0,1,2]}]})).status,400);
  assert.equal(objects.size,0);
  const {item}=await (await submit({...proposal,privateURL:'untrusted'})).json();
  assert.deepEqual(item.proposal,proposal);
  const write=(reviewSheet,auth=moderator)=>call('photos/'+item.id+'/status',
    {...auth,'Content-Type':'application/json'},'POST',JSON.stringify({status:'published',reviewSheet}));
  const reviewSheet={...proposal,issues:[{...proposal.issues[0],text:'内部批注'}]};
  assert.equal((await write(reviewSheet,owner)).status,403);
  assert.equal((await write(false)).status,400);
  assert.equal((await write({...reviewSheet,view:'door'})).status,400);
  assert.equal((await write(reviewSheet)).status,200);
  assert.equal((await status(item.id,'used')).status,200);
  const list=async(scope,auth)=>(await (await call('photos?scope='+scope,auth)).json()).items;
  const [mine]=await list('mine',owner),[pub]=await list('public'),[row]=await list('review',moderator);
  assert.deepEqual(mine.proposal,proposal);
  assert.equal(mine.reviewSheet,undefined);
  assert.deepEqual(row.reviewSheet,reviewSheet);
  assert.deepEqual(row.proposal,proposal);
  assert.equal(pub.proposal,undefined);
  assert.equal(pub.reviewSheet,undefined);
  assert.equal((await call('photos/'+item.id,owner,'DELETE')).status,200);
  assert.equal(objects.size,0);
  assert.deepEqual(await list('review',moderator),[]);
  assert.equal((await write(reviewSheet)).status,409);
});

test('indoor references keep valid floors but discard non-integral or unknown levels',async()=>{
  for(const level of [1,5,0,6,2.5,'3']){
    const {send}=fixture();
    const body={...pose,level};
    const {item}=await (await send(jpeg,{place:'teaching',pose:JSON.stringify(body)})).json();
    assert.deepEqual(item.pose,level===1||level===5?body:pose);
  }
});
