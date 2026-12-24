import {studio,forgetJob} from './studio.js';
import {checkSheet} from '../web/worksheet.js';
import {modelReader} from './model-reader.js';
// Sites injects its authenticated identity headers. Never enable MODERATOR_EMAIL
// on an independent host that forwards untrusted client headers as identity.
const PLACES = ['gate','teaching','badge','corridor','courtyard','track','court','field','overview','library','bike','hall','boshi','tennis','pavilion','canteen','dorm-south','dorm-north'];
const DIRECTIONS = ['front','left','right','back','detail','other'];
const STATUSES = ['pending','approved','published','rejected','used'];
const FILE_LIMIT = 3 * 1024 * 1024;
const encoder = new TextEncoder();
const fail = (status, error) => { throw Response.json({error}, {status}); };

async function digest(input) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', input));
  return Array.from(bytes, x => x.toString(16).padStart(2,'0')).join('');
}

async function identity(request, env, sameOrigin) {
  const read = name => request.headers.get(name) || '';
  const key = read('X-Device-Key');
  const owner = /^[a-f0-9]{64}$/.test(key) ? await digest(encoder.encode(key)) : '';
  // A Pages submission must never inherit an archive moderator's privileges,
  // even if the hosting platform supplies a signed-in identity on the frame.
  if (read('X-Photo-Relay')) return {owner,admin:false};
  const email = env.MODERATOR_EMAIL?.trim().toLowerCase();
  const siteAdmin = sameOrigin && email && read('oai-authenticated-user-email').trim().toLowerCase() === email;
  const secret = read('X-Admin-Key');
  const keyAdmin = secret.length >= 32 && env.ADMIN_KEY && secret === env.ADMIN_KEY;
  return {owner, admin: Boolean(siteAdmin || keyAdmin)};
}

// Bound streamed bodies even when Content-Length is unavailable.
async function limited(request, max) {
  if (Number(request.headers.get('content-length')) > max) fail(413,'上传内容太大，请压缩后重试。');
  const reader = request.body?.getReader();
  if (!reader) fail(400,'请求内容为空。');
  const chunks = [];
  let total = 0;
  for (;;) {
    const {value, done} = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) {
      await reader.cancel();
      fail(413,'上传内容太大，请压缩后重试。');
    }
    chunks.push(value);
  }
  return new Response(new Blob(chunks),{headers:{'Content-Type':request.headers.get('Content-Type') || ''}});
}

// Walk JPEG marker lengths, including progressive scans. Discard APPn (EXIF,
// GPS, previews, ICC), comments and any trailing payload without decoding pixels.
function cleanJPEG(src) {
  const invalid = () => fail(400,'图片不是有效的 JPEG，请重新导出。');
  const word = pos => src[pos]*256 + src[pos+1];
  if (word(0) !== 0xffd8) invalid();
  const out = new Uint8Array(src.length);
  out.set(src.subarray(0,2));
  let pos = 2, write = 2, width, height, components, scans = 0, tables = 0;
  function keep(start, end) {
    out.set(src.subarray(start,end),write);
    write += end - start;
  }
  while (pos < src.length) {
    if (src[pos] !== 0xff) invalid();
    while (src[pos] === 0xff) pos++;
    const start = pos-1;
    const marker = src[pos++];
    if (marker === 0xd9) {
      if (!scans) invalid();
      keep(start,pos);
      return {width,height,bytes:out.slice(0,write)};
    }
    const size = word(pos), end = pos + size;
    if (pos+2 > src.length || size < 2 || end > src.length) invalid();
    if ((marker >= 0xe0 && marker <= 0xef) || marker === 0xfe) {
      pos = end;
      continue;
    }
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      if (width || src[pos+2] !== 8) invalid();
      height = word(pos+3);
      width = word(pos+5);
      components = src[pos+7];
      if (![1,3].includes(components) || size !== 8 + 3*components || !width || !height) invalid();
      if (Math.max(width,height) > 8192 || width*height > 32000000)
        fail(413,'图片像素过多，请缩小后重试。');
    } else if (marker === 0xdb) {
      if (size < 67) invalid();
      tables |= 1;
    } else if (marker === 0xc4) {
      if (size < 20) invalid();
      tables |= 2;
    } else if (marker === 0xda) {
      const channels = src[pos+2];
      if (!width || tables !== 3 || ++scans > 128 || !channels ||
          channels > components || size !== 6 + 2*channels) invalid();
    } else if (marker !== 0xdd || size !== 4) invalid();
    keep(start,end);
    pos = end;
    if (marker === 0xda) {
      while (pos < src.length) {
        if (src[pos] !== 0xff) { pos++; continue; }
        const next = src[pos+1];
        if (next === 0 || (next >= 0xd0 && next <= 0xd7)) pos += 2;
        else break;
      }
      if (pos === end) invalid();
      keep(end,pos);
    }
  }
  invalid();
}

function parsePose(raw) {
  if (!raw) return null;
  let pose;
  try { pose = JSON.parse(raw); } catch { fail(400,'视角信息格式错误。'); }
  const names = ['x','y','z','yaw','pitch','fov'];
  if (!pose || names.some(name => !Number.isFinite(pose[name]) || Math.abs(pose[name]) > 1e5) ||
      pose.fov <= 0 || pose.fov >= 180) fail(400,'视角信息无效。');
  if (Number.isInteger(pose.level) && pose.level >= 1 && pose.level <= 5) names.push('level');
  return JSON.stringify(Object.fromEntries(names.map(name => [name,pose[name]])));
}

function sheetJSON(value,place){
  const sheet=checkSheet(value,place);
  if(!sheet)fail(400,'请检查校模地点、视角和标记。');
  return JSON.stringify(sheet);
}

function item(row, publicList=false, reviewing=false) {
  return {
    id:row.id, place:row.place, year:row.year, direction:row.direction, note:row.note,
    width:row.width, height:row.height, sha256:row.sha256, createdAt:row.created_at,
    allowPublic:Boolean(row.allow_public), status:row.status, public:Boolean(row.is_public),
    pose:row.pose ? JSON.parse(row.pose) : null, reviewNote:publicList ? '' : row.review_note,
    ...(!publicList&&row.proposal?{proposal:JSON.parse(row.proposal)}:{}),
    ...(reviewing&&row.review_sheet?{reviewSheet:JSON.parse(row.review_sheet)}:{})
  };
}

function objectKey(id) { return 'photos/' + id + '.jpg'; }
function duplicate(row) {
  return Response.json({error:'这张照片已经提交过了。',code:'duplicate',item:item(row)},{status:409});
}

async function upload(request, env, owner) {
  if (!owner) fail(401,'需要有效的投稿设备凭证。');
  if (!/^multipart\/form-data;/i.test(request.headers.get('Content-Type'))) fail(415,'请用图片表单投稿。');
  const body = await limited(request,FILE_LIMIT+16384);
  const form = await body.formData().catch(() => fail(400,'投稿表单无法读取。'));
  const read = key => {
    const value = form.get(key) ?? '';
    if (typeof value !== 'string' || form.getAll(key).length > 1) fail(400,'投稿信息格式有误。');
    return value.trim();
  };
  const file = form.get('image');
  if (!file || form.getAll('image').length !== 1 || file.type !== 'image/jpeg')
    fail(415,'请提供一张 JPEG 图片。');
  if (file.size > FILE_LIMIT) fail(413,'每张照片不能超过 3 MiB。');
  const place = read('place'), year = read('year'), direction = read('direction');
  const note = read('note'), allow = read('allowPublic') || '0';
  if (read('consent') !== '1') fail(400,'请先确认你有权提供这张照片用于建模。');
  if (!PLACES.includes(place) || !DIRECTIONS.includes(direction)) fail(400,'请选择有效的地点和角度。');
  if (year && (!/^\d{4}$/.test(year) || +year < 1900 || +year > new Date().getUTCFullYear()))
    fail(400,'请检查拍摄年份。');
  if (Array.from(note).length > 300 || !['0','1'].includes(allow)) fail(400,'请检查照片说明和公开选项。');
  const pose = parsePose(read('pose'));
  let proposal=null;
  if(read('proposal')){
    let parsed;
    try { parsed=JSON.parse(read('proposal')); } catch { fail(400,'校模记录格式有误。'); }
    proposal=sheetJSON(parsed,place);
  }
  const {width,height,bytes} = cleanJPEG(new Uint8Array(await file.arrayBuffer()));
  const sha = await digest(bytes);
  const db = env.DB;
  const findDuplicate = () => db.prepare('SELECT * FROM photos WHERE owner_hash=? AND sha256=?').bind(owner,sha).first();
  const existing = await findDuplicate();
  if (existing) return duplicate(existing);

  // Reserve in one transaction, independent of later withdrawals. No IP log.
  const now = Date.now();
  const [,slot] = await db.batch([
    db.prepare('DELETE FROM photo_slots WHERE at_ms <= ?').bind(now-86400000),
    db.prepare(`INSERT INTO photo_slots (owner_hash,at_ms)
      SELECT ?,? WHERE (SELECT COUNT(*) FROM photo_slots WHERE owner_hash=?) < 20
       AND (SELECT COUNT(*) FROM photo_slots) < 200`).bind(owner,now,owner)
  ]);
  if (!slot.meta.changes) fail(429,'今日投稿次数已达上限，请稍后再试。');
  const id = crypto.randomUUID();
  const key = objectKey(id);
  await env.BUCKET.put(key,bytes,{httpMetadata:{contentType:'image/jpeg'}});
  let saved;
  try {
    saved = await db.prepare(`INSERT OR IGNORE INTO photos
      (id,owner_hash,sha256,width,height,place,year,direction,note,pose,allow_public,created_at,proposal)
      SELECT ?,?,?,?,?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM photos)<2000 RETURNING *`)
      .bind(id,owner,sha,width,height,place,year ? +year : null,direction,note,pose,+allow,new Date(now).toISOString(),proposal).first();
  } catch (err) {
    await env.BUCKET.delete(key);
    throw err;
  }
  if (!saved) {
    await env.BUCKET.delete(key);
    const other = await findDuplicate();
    if (other) return duplicate(other);
    fail(429,'相册空间已满，请联系维护者。');
  }
  return Response.json({item:item(saved)},{status:201});
}

async function list(url, db, {owner,admin}) {
  const p = url.searchParams;
  const scope = p.get('scope') || 'public';
  const size = Number(p.get('limit') || 48);
  const before = Number(p.get('cursor') || Number.MAX_SAFE_INTEGER);
  if (!Number.isSafeInteger(before) || before < 1 || !Number.isSafeInteger(size) || size < 1 || size > 100)
    fail(400,'分页参数无效。');
  if (!['mine','public','review'].includes(scope)) fail(400,'未知的相册。');
  if (scope === 'review' && !admin) fail(403,'需要审核权限。');
  if (scope === 'mine' && !owner) fail(401,'请使用投稿时的设备凭证。');
  const condition = scope === 'mine' ? 'owner_hash=? AND' : scope === 'public' ? 'is_public=1 AND' : '';
  const bind = scope === 'mine' ? [owner,before,size+1] : [before,size+1];
  const {results} = await db.prepare(`SELECT * FROM photos WHERE ${condition} seq < ? ORDER BY seq DESC LIMIT ?`)
    .bind(...bind).all();
  const nextCursor = results.length > size ? String(results[size-1].seq) : null;
  return Response.json({items:results.slice(0,size).map(row => item(row,scope === 'public',scope === 'review')),nextCursor});
}

async function review(request, env, id) {
  const db=env.DB;
  if (!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type'))) fail(415,'请使用 JSON 提交审核结果。');
  const response = await limited(request,8192);
  const data = await response.json().catch(() => fail(400,'审核信息格式有误。'));
  const status = data?.status, note = data?.reviewNote ?? null;
  if (!STATUSES.includes(status) || (note !== null && (typeof note !== 'string' || Array.from(note).length > 500)))
    fail(400,'请检查审核状态和说明。');
  let sheet=null;
  if(data.reviewSheet!=null){
    const photo=await db.prepare('SELECT place FROM photos WHERE id=?').bind(id).first();
    if(!photo)fail(409,'照片已被撤回。');
    sheet=sheetJSON(data.reviewSheet,photo.place);
  }
  // Assign a durable cursor in the same transaction as the review. It survives
  // simultaneous approvals, clock skew and removal of the latest photo.
  const now=new Date();
  const [,saved]=await db.batch([
    db.prepare(`INSERT INTO model_clock(singleton,revision) VALUES (1,?)
      ON CONFLICT(singleton) DO UPDATE SET revision=max(revision+1,excluded.revision)`).bind(now.valueOf()),
    db.prepare(`UPDATE photos SET status=?,review_note=COALESCE(?,review_note),
      review_sheet=CASE WHEN ? THEN ? ELSE review_sheet END,
      reviewed_at=?,model_revision=(SELECT revision FROM model_clock WHERE singleton=1),
      is_public=CASE ? WHEN 'published' THEN 1 WHEN 'used' THEN is_public ELSE 0 END
      WHERE id=? AND (? != 'published' OR allow_public=1) RETURNING *`)
      .bind(status,note,Number(Object.hasOwn(data,'reviewSheet')),sheet,now.toISOString(),status,id,status)
  ]);
  const updated=saved.results[0];
  if (!updated) fail(409,'照片已撤回，或投稿人未授权公开。');
  if(status==='pending'||status==='rejected')await forgetJob(env,id);
  return Response.json({item:item(updated,false,true)});
}

async function route(request, env, url, auth) {
  const path = url.pathname, method = request.method;
  if (path.startsWith('/api/studio/')) return studio(request,env,path.slice(12),auth,{limited,cleanJPEG,digest,objectKey});
  if (path === '/api/session' && method === 'GET') return Response.json({admin:auth.admin});
  if (path === '/api/photos') {
    if (method === 'POST') return upload(request,env,auth.owner);
    if (method === 'GET') return list(url,env.DB,auth);
  }
  const m = path.match(/^\/api\/photos\/([0-9a-f-]{36})(?:\/(image|status))?$/);
  if (!m) fail(404,'找不到该请求。');
  const [,id,action] = m;
  if (action === 'status' && method === 'POST') {
    if (!auth.admin) fail(403,'需要审核权限。');
    return review(request,env,id);
  }
  const row = await env.DB.prepare('SELECT owner_hash,is_public FROM photos WHERE id=?').bind(id).first();
  const canEdit = row && (auth.admin || auth.owner === row.owner_hash);
  if (method === 'GET' && action === 'image' && (canEdit || row?.is_public)) {
    const photo = await env.BUCKET.get(objectKey(id));
    if (photo) return new Response(photo.body,{headers:{'Content-Type':'image/jpeg','Content-Disposition':'inline; filename="campus.jpg"'}});
  }
  if (method === 'DELETE' && !action && canEdit) {
    await forgetJob(env,id);
    await env.BUCKET.delete(objectKey(id));
    await env.DB.prepare('DELETE FROM photos WHERE id=?').bind(id).run();
    return Response.json({ok:true});
  }
  fail(404,'照片不存在或已撤回。');
}

export async function api(request, env) {
  const url = new URL(request.url);
  if (url.pathname === '/mcp') {
    return modelReader(request,env,{limited,objectKey,digest,places:PLACES,maxBytes:FILE_LIMIT});
  }
  const origin = request.headers.get('Origin');
  const sameOrigin = !origin || origin === url.origin;
  // Do not expose the platform identity or credentialed cookies over CORS.
  const allowed = sameOrigin || (origin !== 'null' && origin === env.PAGES_ORIGIN);
  let res;
  try {
    if (!allowed || (!origin && request.headers.get('Sec-Fetch-Site') === 'cross-site' && request.method !== 'GET'))
      fail(403,'当前来源未获授权。');
    if (request.method === 'OPTIONS') {
      res = new Response(null,{status:204,headers:{
        'Access-Control-Allow-Headers':'Content-Type, X-Device-Key, X-Admin-Key',
        'Access-Control-Allow-Methods':'GET, POST, DELETE, OPTIONS',
        'Access-Control-Max-Age':'600'
      }});
    } else {
      const auth = await identity(request,env,sameOrigin);
      res = await route(request,env,url,auth);
    }
  } catch (err) {
    res = err instanceof Response ? err : Response.json({error:'照片服务暂不可用，请稍后重试。'},{status:503});
  }
  if (allowed && origin) res.headers.set('Access-Control-Allow-Origin',origin);
  res.headers.set('Vary','Origin');
  res.headers.set('Cache-Control','private, no-store');
  res.headers.set('X-Content-Type-Options','nosniff');
  res.headers.set('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'");
  return res;
}
