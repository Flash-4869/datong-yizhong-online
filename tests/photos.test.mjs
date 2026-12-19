// Run with node --test tests/photos.test.mjs. Use isolated browser API test doubles.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const source = await readFile(new URL('../web/photos.js', import.meta.url), 'utf8');
function client(base) {
  const js = source.replace("import {API_BASE} from './config.js';", 'const API_BASE=' + JSON.stringify(base) + ';');
  return import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
}
function mockIDB() {
  const stores = {};
  const db = {
    createObjectStore(name) { stores[name] = new Map(); },
    close() {},
    transaction() {
      const tx = {
        objectStore(name) {
          const store = stores[name];
          function read(result) {
            const request = {result};
            queueMicrotask(() => request.onsuccess());
            return request;
          }
          return {
            get(key) { return read(store.get(key)); },
            getAll() { return read([...store.values()]); },
            put(value,key) { store.set(key, structuredClone(value)); },
            delete(key) { store.delete(key); }
          };
        }
      };
      setImmediate(() => tx.oncomplete());
      return tx;
    }
  };
  return {open() {
    const request = {result:db};
    queueMicrotask(() => {
      if (!stores.keys) request.onupgradeneeded();
      request.onsuccess();
    });
    return request;
  }};
}
const bytes = new Uint8Array([255,216,255,224,88,99]);
const image = new Blob([bytes], {type:'image/jpeg'});
const original = new File([bytes,'gps'], 'private.jpg', {type:'image/jpeg'});
const fields = {place:'gate',direction:'front',year:'2011',note:' 校门 ',allowPublic:false,consent:true};
globalThis.location = new URL('https://example.test/yizhong/');
globalThis.Image = class {
  naturalWidth=4000;
  naturalHeight=3000;
  set src(url) {
    assert.match(url,/^blob:/);
    queueMicrotask(() => this.onload());
  }
};
globalThis.document = {createElement() {return {
  getContext: () => ({fillRect(){}, drawImage(){}}),
  toBlob: (done,type,quality) => done(quality > .8 ? new Blob([new Uint8Array(3300000)],{type}) : image)
}}};
globalThis.indexedDB = mockIDB();

test('Canvas 转换删除原文件名与源元数据，校验文件签名和尺寸', async () => {
  const {prepare} = await client('local');
  const prepared = await prepare(original);
  assert.equal(prepared.width,2150);
  assert.equal(prepared.height,1613);
  assert.deepEqual(new Uint8Array(await prepared.blob.arrayBuffer()),bytes);
  await assert.rejects(prepare(new File(['<svg>'], 'spoof.jpg', {type:'image/jpeg'})), /JPG/);
  await assert.rejects(prepare(new File([bytes], 'spoof.png', {type:'image/png'})), /JPG/);
  await assert.rejects(prepare(new File([], 'empty')), /选择/);
});
test('本机模式不发网络请求，保留独立草稿与照片，可删除', async () => {
  const {photos,prepare} = await client('local');
  globalThis.fetch = () => assert.fail('No network allowed');
  assert.deepEqual(await photos.connect(),{online:false,admin:false});
  const prepared = await prepare(original);
  await assert.rejects(photos.add({...prepared,...fields,consent:false}), /同意/);
  const item = await photos.add({...prepared,...fields});
  assert.equal(item.local,true);
  assert.equal(item.status,'local');
  assert.equal(item.note,'校门');
  assert.equal(item.year,2011);
  assert.equal((await photos.image(item)).size,bytes.length);
  assert.deepEqual(await photos.list('mine'),[item]);
  await assert.rejects(photos.list('public'),/本机草稿/);
  await assert.rejects(photos.sync(item.id),/本机草稿/);
  await photos.remove(item);
  assert.deepEqual(await photos.list('local'),[]);
});
test('断网时保留草稿，恢复后手动重试；分页、权限、删除与审核',async () => {
  const {photos,prepare} = await client('https://api.example.test');
  let connected=true, key='', calls=0, duplicates=false,admin=false;
  const saved = {...fields,id:'123',createdAt:'2026-02-15T09:22:11.000Z',status:'pending',public:false};
  globalThis.fetch = async (url,options) => {
    assert.equal(options.redirect,'error');
    assert.equal(options.referrerPolicy,'strict-origin');
    assert.equal(options.credentials,'same-origin');
    const path = new URL(url);
    assert.equal(path.origin,'https://api.example.test');
    if (!connected) throw Error('offline');
    const device = options.headers['X-Device-Key'];
    if (path.pathname === '/api/session') return Response.json({admin});
    if (path.pathname === '/api/photos/123/status') {
      assert.equal(options.method,'POST');
      return Response.json({item:{...saved,...JSON.parse(options.body)}});
    }
    if (path.searchParams.get('scope') === 'public') {
      assert.equal(device,undefined);
      return Response.json({items:[{...saved,public:true}],nextCursor:null});
    }
    assert.match(device,/^[a-f0-9]{64}$/);
    if (key) assert.equal(key,device);
    key=device;
    if (path.pathname === '/api/photos/123/image') return new Response(image);
    if (options.method === 'DELETE') return Response.json({ok:true});
    if (options.method === 'POST') {
      calls++;
      assert.equal(options.body.get('allowPublic'),'0');
      assert.equal(options.body.get('consent'),'1');
      assert.equal(options.body.get('image').name,'campus.jpg');
      if (duplicates) return Response.json({error:'重复',code:'duplicate',item:saved},{status:409});
      return Response.json({item:saved});
    }
    if (!path.searchParams.has('cursor')) return Response.json({items:[saved],nextCursor:'123 +='});
    assert.equal(path.searchParams.get('cursor'),'123 +=');
    return Response.json({items:[{...saved,id:'456'}],nextCursor:null});
  };
  assert.deepEqual(await photos.connect(),{online:true,admin:false});
  const prepared = await prepare(original);
  connected=false;
  const draft = await photos.add({...prepared,...fields});
  assert.equal(photos.online,false);
  assert.equal(draft.local,true);
  await assert.rejects(photos.sync(draft.id), /本机草稿/);
  assert.deepEqual(await photos.list('local'),[draft]);
  connected=true;
  await photos.connect();
  assert.equal(calls,0);
  assert.equal((await photos.list('mine')).length,3);
  duplicates=true;
  await assert.rejects(photos.sync(draft.id),error=>error.code==='duplicate');
  assert.deepEqual(await photos.list('local'),[draft]);
  assert.equal((await photos.image(draft)).size,bytes.length);
  duplicates=false;
  assert.deepEqual(await photos.sync(draft.id),saved);
  assert.equal((await photos.list('local')).length,0);
  assert.equal((await photos.list('public'))[0].public,true);
  assert.equal((await photos.image(saved)).type,'image/jpeg');
  const again=await client('https://api.example.test/');
  assert.equal((await again.photos.list('mine')).length,2);
  duplicates=true;
  await assert.rejects(photos.add({...fields,...prepared}),error=>error.code==='duplicate');
  assert.equal((await photos.list('local')).length,0);
  await photos.remove(saved);
  admin=true;
  assert.equal((await photos.connect()).admin,true);
  assert.equal((await photos.review(saved,'approved','已核对')).reviewNote,'已核对');
});
test('静态站点返回 HTML 也不会把草稿当作服务器上传成功',async()=>{
  const {photos}=await client('');
  globalThis.fetch=async()=>new Response('<html></html>',{headers:{'Content-Type':'text/html'}});
  assert.equal((await photos.connect()).online,false);
  const draft=await photos.add({...fields,blob:original});
  assert.equal(draft.status,'local');
  await photos.remove(draft);
});
test('使用真实接口和样本 JPEG 走完投稿、审核、公开展示与撤回', async () => {
  const {mockStorage} = await import('../server/mock-storage.mjs');
  const {api} = await import('../server/api.js');
  const {env,sql} = mockStorage();
  const apiURL='https://gallery.example.test';
  const jpeg = new Blob([await readFile(new URL('../web/thumb/gate.jpg',import.meta.url))],{type:'image/jpeg'});
  globalThis.indexedDB=mockIDB();
  globalThis.location=new URL(env.PAGES_ORIGIN + '/yizhong/');
  globalThis.Image=class { naturalWidth=300; naturalHeight=180; set src(v) { this.onload(); } };
  globalThis.document={createElement() { return {getContext:()=>({drawImage(){},fillRect(){}}),toBlob:cb=>cb(jpeg)}; }};
  let admin=false;
  globalThis.fetch=(url,options)=>api(new Request(url,{...options,headers:{
    ...options.headers,
    Origin:admin ? apiURL : env.PAGES_ORIGIN,
    ...admin && {'oai-authenticated-user-email':env.MODERATOR_EMAIL}
  }}),env);
  const {photos}=await client(apiURL);
  assert.deepEqual(await photos.connect(),{online:true,admin:false});
  const data={...fields,blob:jpeg,allowPublic:true,pose:{x:-15.3,y:2.7,z:163.5,yaw:0,pitch:.174,fov:44}};
  const a=await photos.add(data);
  assert.equal(a.status,'pending');
  assert.deepEqual(a.pose,data.pose);
  assert.deepEqual(await photos.list('mine'),[a]);
  assert.equal((await photos.image(a)).type,'image/jpeg');
  await assert.rejects(photos.add(data), e=>e.code==='duplicate');
  assert.deepEqual(await photos.list('public'),[]);
  await assert.rejects(photos.list('review'),e=>e.status===403);
  admin=true;
  assert.deepEqual(await photos.connect(),{online:true,admin:true});
  assert.deepEqual(await photos.list('review'),[a]);
  const reviewed=await photos.review(a,'published','可作为建模依据');
  assert.equal(reviewed.public,true);
  admin=false;
  await photos.connect();
  const [b]=await photos.list('public');
  assert.equal(b.id,a.id);
  assert.equal(b.reviewNote,'');
  assert.equal((await photos.image(b)).type,'image/jpeg');
  await photos.remove(a);
  assert.deepEqual(await photos.list('public'),[]);
  sql.close();
});
