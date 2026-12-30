import {exportSheet} from './worksheet.js?v=22';
// Private review workspace. Public display consent and modeling consent are separate.
import {canonicalPlace} from './landmarks.js?v=46';

// Keep old drafts and server records untouched, including their camera poses.
export function currentPhoto(photo){
  const place=canonicalPlace(photo.place);
  return place===photo.place?photo:{...photo,place};
}
const directions = {
  front: '正面', left: '左侧', right: '右侧', back: '背面', detail: '局部细节', other: '其他'
};
const targets = {
  gate: ['向阳街南门', '校牌、钢架与立柱', 'front left right detail'],
  teaching: ['主教学楼', '开间、层高与窗框', 'front left right back detail'],
  badge: ['校徽与雨棚', '校徽边缘与支架', 'front detail'],
  corridor: ['教学连廊', '柱距和顶棚', 'front left right detail'],
  courtyard: ['中央庭院', '弧形小路两端、花坛边界与博士楼门前的台阶', 'front left right back'],
  track: ['田径场', '跑道分线和看台', 'front left right detail'],
  court: ['篮球场', '篮架、场线与围栏', 'front left right detail'],
  field: ['东操场上空', '场地与楼群的相对位置', 'front left right back'],
  overview: ['校园鸟瞰', '建筑轮廓和道路边界', 'front left right back'],
  library: ['图书馆','圆厅、入口、连廊、书库与阅览室的相互位置','front left right detail'],
  canteen: ['学生食堂','食堂南门、门前通向校园西门的道路、两层餐区及楼梯','front left right detail'],
  'dorm-south': ['宿舍南楼','靠食堂一侧的楼体、院内门廊和公共区域，不拍寝室私人物品','front back detail'],
  'dorm-north': ['宿舍北楼','北楼外墙、院内花坛及公共区域，不拍寝室私人物品','front back detail'],
  bike: ['自行车棚','北侧白棚的拱顶、立柱间距和停车架排列','front left right detail'],
  hall: ['演运中心','西门、主场地的空场全景、舞台与看台的实际布局','front left right detail'],
  boshi: ['博士楼','两栋楼的门廊、楼名、录播教室与实验室的空场陈设','front back detail'],
  tennis: ['网球场','场线、球网和围网出入口','front right detail']
};
const reviewed = new Set(['approved', 'published', 'used']);
const priority = {used: 3, published: 2, approved: 1};
const passSize = p => Math.max(p.width,p.height) >= 1280 && Math.min(p.width,p.height) >= 640;
const dated = p => Number.isInteger(p.year) && p.year >= 1900;
const unique = values => Array.from(new Set(values));

function usable(items) {
  const seen = new Map();
  for (const p of items) {
    if (p.local || p.consent === false || !reviewed.has(p.status) ||
        !Object.hasOwn(targets,p.place) || !Object.hasOwn(directions,p.direction) ||
        !p.id || !Number.isInteger(p.width) || p.width < 1 || !Number.isInteger(p.height) || p.height < 1) continue;
    const key = p.sha256 || p.id;
    const old = seen.get(key);
    if (!old || priority[p.status] > priority[old.status] ||
        (p.status === old.status && dated(p) && !dated(old))) seen.set(key,p);
  }
  return [...seen.values()];
}

function assess(place, records, count) {
  const [label,feature,requested] = targets[place];
  const desired = requested.split(' ');
  const groups = new Map();
  for (const p of records) {
    const year = dated(p) ? p.year : null;
    if (!groups.has(year)) groups.set(year, []);
    groups.get(year).push(p);
  }
  const years = [...groups].map(([year,photos]) => {
    const coverage = unique(photos.filter(passSize).map(p=>p.direction).filter(d=>desired.includes(d)));
    return {year, count:photos.length, directions:coverage, missing:desired.filter(d=>!coverage.includes(d))};
  }).sort((a,b) => (b.year || 0)-(a.year || 0));
  // Always work on a single dated version. Never fill a gap with an unrelated older photo.
  const current = years.find(g=>g.year!==null);
  const missing = current?.missing || desired;
  const repeated = desired.filter(d=>unique(records.filter(p=>dated(p)&&p.direction===d).map(p=>p.year)).length>1);
  const used = records.filter(p=>p.status==='used').length;
  let priority, advice;
  if (!records.length) {
    priority='待征集'; advice='补拍'+feature+'，保留完整轮廓。';
  } else if (!current) {
    priority='待定年'; advice='先查明拍摄年份，再核对'+feature+'。';
  } else if (repeated.length) {
    priority='跨年核对'; advice='对照不同年份的'+repeated.map(d=>directions[d]).join('、')+'，核实是否改建。';
  } else if (!current.directions.length) {
    priority='待补拍'; advice='补充'+current.year+'年清晰照片，长边至少 1280 像素。';
  } else if (missing.length) {
    priority='待补角度'; advice='补充'+current.year+'年的'+missing.map(d=>directions[d]).join('、')+'。';
  } else if (used===records.length) {
    priority='已采用'; advice='保留对照图和模型版本号，复查'+feature+'。';
  } else {
    priority='可校对'; advice='对齐'+current.year+'年同一版建筑，核对'+feature+'。';
  }
  return {place,label,count,accepted:records.length,used,directions:current?.directions || [],missing,
    priority,advice,years,checkAcrossYears:repeated,
    lowResolution:records.filter(p=>!passSize(p)).length};
}

export function planEvidence(items) {
  items=items.map(currentPhoto);
  const accepted = usable(items);
  return Object.keys(targets).map(place=>assess(place,accepted.filter(p=>p.place===place),
    items.filter(p=>p.place===place && !p.local && (p.status==='pending'||reviewed.has(p.status))).length));
}

// Standard uncompressed ZIP. JPEG data is already compressed. All names are generated locally.
const crcTable=Uint32Array.from({length:256},(_,v)=>{
  for(let k=0;k<8;k++)v=(v>>>1)^((v&1)?0xedb88320:0);
  return v;
});
function crc32(bytes) {
  let crc=0xffffffff;
  for(const b of bytes)crc=(crc>>>8)^crcTable[(crc^b)&255];
  return (crc^0xffffffff)>>>0;
}
const utf8=new TextEncoder();
function archive(files){
  let offset=0, directorySize=0;
  const parts=[],directory=[];
  for(const [name,data] of files){
    const path=utf8.encode(name);
    const header=new DataView(new ArrayBuffer(30));
    header.setUint32(0,0x04034b50,true);
    header.setUint16(4,20,true);
    header.setUint16(6,0x800,true);
    header.setUint16(12,0x21,true); // 1980-01-01, no filesystem timestamps
    header.setUint32(14,crc32(data),true);
    header.setUint32(18,data.length,true);
    header.setUint32(22,data.length,true);
    header.setUint16(26,path.length,true);
    const index=new DataView(new ArrayBuffer(46));
    index.setUint32(0,0x02014b50,true);
    index.setUint16(4,20,true);
    new Uint8Array(index.buffer).set(new Uint8Array(header.buffer,4),6);
    index.setUint32(42,offset,true);
    parts.push(header.buffer,path,data);
    directory.push(index.buffer,path);
    offset+=30+path.length+data.length;
    directorySize+=46+path.length;
  }
  const end=new DataView(new ArrayBuffer(22));
  end.setUint32(0,0x06054b50,true);
  end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);
  end.setUint32(12,directorySize,true);end.setUint32(16,offset,true);
  return new Blob([...parts,...directory,end.buffer],{type:'application/zip'});
}

async function digest(bytes) {
  const hash = await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
}

export async function exportEvidence(items,getBlob) {
  const selected=usable(items.map(currentPhoto));
  if(!selected.length)throw new Error('暂无审核通过的照片。');
  if(!globalThis.crypto?.subtle)throw new Error('请在 HTTPS 页面或本机服务中导出校对包。');
  const files=[], records=[];
  let total=0;
  for(const p of selected){
    const photo=await getBlob(p);
    total+=photo.size;
    if(total>96*1024*1024 || records.length>=300)throw new Error('校对包较大，请按地点或年份分批导出。');
    if(photo.size>3*1024*1024)throw new Error('单张照片超过 3 MiB。');
    const bytes=new Uint8Array(await photo.arrayBuffer());
    if(bytes[0]!==255||bytes[1]!==216||bytes.at(-2)!==255||bytes.at(-1)!==217)
      throw new Error('无法读取 JPEG，请先核对照片。');
    const sha256=await digest(bytes);
    if(!p.sha256 || p.sha256!==sha256)throw new Error('照片与审核记录不符，请刷新后重新导出。');
    const path='photos/'+p.place+'/'+String(records.length+1).padStart(4,'0')+'.jpg';
    files.push([path,bytes]);
    const {id,place,direction,width,height,note,createdAt,status,reviewNote,pose}=p;
    const calibration=exportSheet(p);
    records.push({id,place,path,...(calibration?{calibration}:{}),sha256,width,height,year:dated(p)?p.year:null,direction,
      note,reviewNote,createdAt,status,allowPublic:p.allowPublic===true,
      pose:pose?{x:pose.x,y:pose.y,z:pose.z,yaw:pose.yaw,pitch:pose.pitch,fov:pose.fov}:null,
      referenceOnly:!passSize(p)||!dated(p)||direction==='other'});
  }
  const plan=planEvidence(records).filter(g=>g.accepted);
  const manifest={schema:1,createdAt:new Date().toISOString(),plan,items:records};
  const tasks=['大同一中 · 校园模型校对清单','','本包仅供授权建模人员使用。请勿上传到公共仓库或公开转发。',
    '先核实照片的年代、地点和角度。网页机位仅为起点，须以实拍透视人工校准。',
    '按年份建立独立模型版本；核实同一时期、不同角度的两项依据后再调整几何。',
    '校对后记录照片编号、修改前后截图和模型提交号，经复核再标记已采用。',''];
  for(const g of plan){
    tasks.push(g.label+' · '+g.priority,g.advice);
    for(const group of g.years){
      tasks.push('  '+(group.year?group.year+' 年':'年份待核')+'　'+group.count+' 张　'+
        (group.year?'缺少清晰视角 '+(group.missing.map(d=>directions[d]).join('、')||'无'):'仅供参考'));
    }
    for(const p of records.filter(p=>p.place===g.place)){
      tasks.push('  '+p.path+'　'+(p.year||'待定年')+'　'+directions[p.direction]+'　'+p.width+'×'+p.height+(p.referenceOnly?'　仅供参考':''));
      if(p.calibration){
        const sheet=p.calibration;
        tasks.push('    '+(sheet.source==='review'?'审核人校模记录':'投稿人建议，待复核')+' · '+sheet.view+' · 框选范围按模型画面左上角归一化');
        for(const mark of sheet.issues)tasks.push('    '+mark.text.replace(/[\r\n]/g,' ')+'　'+mark.box.join(', '));
      }
    }
    tasks.push('');
  }
  files.push(['manifest.json',utf8.encode(JSON.stringify(manifest,null,2))],['校对清单.txt',utf8.encode(tasks.join('\n'))]);
  return archive(files);
}
