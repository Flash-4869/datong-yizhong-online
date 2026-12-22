import {API_BASE} from './config.js';

const MiB = 1024 * 1024;
const maxBytes = 3 * MiB;
const localOnly = () => API_BASE === 'local' || !/^https?:$/.test(location.protocol);
const base = () => API_BASE.replace(/\/+$/, '');
const cleanImages = new WeakMap();
const places = new Set(['gate','teaching','badge','corridor','courtyard','track','court','field','overview','library','bike','hall','boshi','tennis','pavilion','canteen','dorm-south','dorm-north']);
const directions = new Set(['front','left','right','back','detail','other']);
let online = false, admin = false, attempted = false;
const onPages = () => location.origin==='https://flash-4869.github.io' && !!base() && !localOnly();
let relayed=false, connecting=null, failure='';
const offlineMessage = '照片服务暂时无法连接，当前只能查看本机草稿。';

function hex(bytes) {
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}
const randomKey = () => hex(crypto.getRandomValues(new Uint8Array(32)));

// Decode once with the browser's EXIF-orientation handling. Only the newly encoded
// pixels are kept, never the source file, filename, GPS data or thumbnail.
function imageFromFile(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('这张照片无法读取，请换一张重试。')); };
    img.src = url;
  });
}
export async function prepare(file) {
  if (!(file instanceof Blob) || !file.size) throw new Error('请选择照片。');
  if (file.size > 32 * MiB) throw new Error('原图超过 32 MB，请先缩小照片。');
  const header = hex(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
  const expected = header.startsWith('ffd8ff') ? 'image/jpeg'
    : header.startsWith('89504e470d0a1a0a') ? 'image/png'
    : /^52494646.{8}57454250$/.test(header) ? 'image/webp' : null;
  if (!expected || (file.type && file.type !== expected)) throw new Error('请选择 JPG、PNG 或 WebP 照片。');
  const img = await imageFromFile(file);
  const w = img.naturalWidth, h = img.naturalHeight;
  if (!w || !h || w * h > 64000000) throw new Error('照片像素过大或无效，请先缩小照片。');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', {alpha: false});
  if (!ctx) throw new Error('浏览器暂时无法处理图片，请更换浏览器重试。');
  try {
    let scale = Math.min(1, 2560 / Math.max(w, h));
    for (const quality of [.9, .79, .75, .7]) {
      const width = canvas.width = Math.max(1, Math.round(w * scale));
      const height = canvas.height = Math.max(1, Math.round(h * scale));
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, width, height);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, width, height);
      const blob = await new Promise(done => canvas.toBlob(done, 'image/jpeg', quality));
      if (!blob?.size || blob.type !== 'image/jpeg') throw new Error('图片转换失败，请换一张照片。');
      if (blob.size <= maxBytes) {
        cleanImages.set(blob, {width, height});
        return {blob, width, height};
      }
      scale *= .84;
    }
    throw new Error('压缩后仍超过 3 MB，请裁剪后重试。');
  } finally {
    canvas.width = canvas.height = 0;
  }
}

// The device key is scoped to this deployment and backend, and never enters a URL.
// Separate stores let history load without reading all of the photos.
function openDB() {
  return new Promise((resolve, reject) => {
    const path = new URL('.', location.href).pathname;
    const req = indexedDB.open('datong-yizhong:photos:' + path, 1);
    req.onupgradeneeded = () => {
      for (const name of ['keys', 'items', 'images']) req.result.createObjectStore(name);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('IndexedDB blocked'));
  });
}
async function transaction(stores, mode, run) {
  let db;
  try {
    db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(stores, mode);
      let value;
      tx.oncomplete = () => resolve(value);
      tx.onabort = () => reject(tx.error);
      try {
        run(name => tx.objectStore(name), result => { value = result; });
      } catch (error) {
        tx.abort();
        reject(error);
      }
    });
  } catch (error) {
    if (error?.name === 'QuotaExceededError') throw new Error('浏览器空间不足，请先清理不需要的草稿。');
    throw new Error('无法使用本机存储，请允许此网站保存数据后再试。');
  } finally {
    db?.close();
  }
}
function read(store, id) {
  return transaction([store], 'readonly', (get, done) => {
    const request = id == null ? get(store).getAll() : get(store).get(id);
    request.onsuccess = () => done(request.result);
  });
}
function deviceKey() {
  return transaction(['keys'], 'readwrite', (get, done) => {
    const keys = get('keys'), name = base() || location.origin;
    const request = keys.get(name);
    request.onsuccess = () => {
      let key = request.result;
      if (!key) { key = randomKey(); keys.put(key, name); }
      done(key);
    };
  });
}
async function saveDraft(meta, blob) {
  const digest = crypto.subtle ? hex(new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()))) : '';
  const item = {...meta, id: 'local-' + randomKey(), createdAt: new Date().toISOString(),
    sha256: digest, status: 'local', public: false, local: true, reviewNote: ''};
  await transaction(['items', 'images'], 'readwrite', get => {
    get('items').put(item, item.id);
    get('images').put(blob, item.id);
  });
  return item;
}
function discardDraft(id) {
  return transaction(['items', 'images'], 'readwrite', get => {
    get('items').delete(id);
    get('images').delete(id);
  });
}

function unavailable(reason='network') {
  online = admin = false;
  failure=reason;
  return Object.assign(new Error(offlineMessage), {offline:true,reason});
}
async function request(path, {device = false, image = false, json, method = 'GET', body, via=relayed, timeout} = {}) {
  if (localOnly()) throw unavailable('local');
  const headers = {};
  if (device) headers['X-Device-Key'] = await deviceKey();
  if (json) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(json); }
  const controller = new AbortController();
  const signal=controller.signal;
  const timer = setTimeout(() => controller.abort(), timeout ?? (method==='POST'?60000:30000));
  try {
    let response;
    try {
      if(via){
        const {relay}=await import('./photo-relay.js?v=16');
        response=await relay(base(),path,{method,headers,body,signal});
      }else{
        response = await fetch(base() + '/api' + path, {
          method, headers, body, signal, credentials: 'same-origin',
          redirect: 'error', cache: 'no-store', referrerPolicy: 'strict-origin'
        });
      }
    } catch {
      throw unavailable(signal.aborted?'timeout':'network');
    }
    const type = response.headers.get('Content-Type') || '';
    if (response.ok && image && type.startsWith('image/jpeg')) return await response.blob();
    if (response.status >= 500) throw unavailable('service');
    if (!type.includes('application/json')) throw unavailable('response');
    const data = await response.json().catch(() => { throw unavailable(signal.aborted?'timeout':'response'); });
    if (!response.ok) {
      throw Object.assign(new Error(data.error || '服务暂时无法完成此操作。'),
        {code: data.code, status: response.status, item: data.item});
    }
    if (image) throw new Error('照片数据无法读取。');
    return data;
  } finally {
    clearTimeout(timer);
  }
}
async function probe(onRetry) {
  attempted = true;
  // Only a read-only handshake may be retried. A lost upload receipt must
  // not cause the browser to submit the file again.
  for(let attempt=0;attempt<2;attempt++){
    const via=onPages() && attempt===0;
    try {
      const session=await request('/session',{via,timeout:attempt===0?6000:12000});
      if(typeof session?.admin!=='boolean')throw unavailable('response');
      online=true;
      relayed=via;
      admin=!onPages() && session.admin;
      failure='';
      break;
    } catch(error) {
      online=admin=relayed=false;
      if(!error.offline){failure='denied';break;}
      if(localOnly()||globalThis.navigator?.onLine===false||attempt===1)break;
      onRetry?.();
    }
  }
  return {online, admin};
}
function connect(onRetry) {
  if(!connecting)connecting=probe(onRetry).finally(()=>{connecting=null});
  return connecting;
}
async function remoteList(scope) {
  const results = [];
  let cursor;
  do {
    const q = new URLSearchParams({scope, limit: 100});
    if (cursor) q.set('cursor', cursor);
    const page = await request('/photos?' + q, {device: scope === 'mine'});
    if (!Array.isArray(page.items)) throw unavailable();
    results.push(...page.items);
    if (cursor && cursor === page.nextCursor) throw new Error('读取照片记录失败，请刷新重试。');
    cursor = page.nextCursor;
  } while (cursor);
  return results;
}
async function list(scope = 'mine') {
  if (!['mine','public','review','local'].includes(scope)) throw new Error('未知的照片分类。');
  if (!attempted && scope !== 'local') await connect();
  const items = scope === 'local' || scope === 'mine' ? await read('items') : [];
  if (scope !== 'local') {
    try {
      if (!online) throw unavailable();
      items.push(...await remoteList(scope));
    } catch (error) {
      if (scope !== 'mine' || !error.offline) throw error;
    }
  }
  return items.sort((a,b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}
async function upload(meta, blob) {
  const body = new FormData();
  body.append('image', blob, 'campus.jpg');
  for (const field of ['place', 'direction', 'year', 'note']) {
    if (meta[field] != null) body.append(field, String(meta[field]));
  }
  body.append('allowPublic', meta.allowPublic ? '1' : '0');
  body.append('consent', '1');
  if (meta.proposal) body.append('proposal',JSON.stringify(meta.proposal));
  if (meta.pose) body.append('pose', JSON.stringify(meta.pose));
  const data = await request('/photos', {method:'POST', device:true, body});
  if (!data.item?.id) throw unavailable();
  return data.item;
}
async function add({blob, place, year, direction, note, allowPublic, pose, consent, proposal,draftOnly=false}) {
  if (consent !== true) throw new Error('请确认你有权提交照片并同意用于校园建模。');
  if (!places.has(place) || !directions.has(direction)) throw new Error('请选择拍摄地点与角度。');
  if (year && (!/^\d{4}$/.test(year) || +year < 1900 || +year > new Date().getUTCFullYear()))
    throw new Error('请检查拍摄年份。');
  if (Array.from(String(note || '').trim()).length > 300) throw new Error('照片说明最多 300 字。');
  if (!cleanImages.has(blob)) ({blob} = await prepare(blob));
  const meta = {place, direction, year: year ? Number(year) : null, note: String(note || '').trim(),
    allowPublic: allowPublic === true, pose: pose || null, ...(proposal?{proposal}:{}), ...cleanImages.get(blob)};
  if (!attempted&&!draftOnly) await connect();
  if (online&&!draftOnly) {
    try { return await upload(meta, blob); }
    catch (error) { if (!error.offline) throw error; }
  }
  return saveDraft(meta, blob);
}
async function sync(id) {
  const item = await read('items', id), blob = await read('images', id);
  if (!item?.local || !blob) throw new Error('这份草稿已不存在。');
  if (!online && !(await connect()).online) throw unavailable();
  // A duplicate may carry a different caption or consent. Keep the local copy
  // until the user explicitly deletes it or receives a fresh upload receipt.
  const result = await upload(item, blob);
  await discardDraft(id);
  return result;
}
const path = item => '/photos/' + encodeURIComponent(item.id);
async function image(item) {
  if (item.local) {
    const blob = await read('images', item.id);
    if (!blob) throw new Error('本机照片已不存在。');
    return blob;
  }
  return request(path(item) + '/image', {device: !item.public && !admin, image: true});
}
async function remove(item) {
  if (item.local) return discardDraft(item.id);
  await request(path(item), {device: !admin, method: 'DELETE'});
}
async function review(item, status, reviewNote, reviewSheet) {
  if (item.local) throw new Error('草稿需先提交才能审核。');
  const data = await request(path(item) + '/status', {method:'POST', json:{status, reviewNote, reviewSheet}});
  return data.item;
}
export const photos = {connect, list, add, sync, image, remove, review,
  get failure(){return failure;},get relayed(){return relayed && online;},
  get directUpload(){return onPages()?base()+'/?upload':'';},
  get online() { return online; }, get admin() { return admin; }};
