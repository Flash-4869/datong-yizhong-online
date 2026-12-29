// The public log is published on GitHub Pages. All dates are local to Datong.
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {findMoment} from '../web/school-day.js';
import {categories} from '../web/updates.js';

const file=new URL('../web/updates.json',import.meta.url);
export const readUpdates=()=>JSON.parse(readFileSync(file,'utf8'));
export const localMinute=ms=>new Date(ms+8*3600000).toISOString().slice(0,16).replace('T',' ');
const text=s=>typeof s==='string'&&s.trim().length>0;
const slug=s=>typeof s==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s);
function only(obj,fields){
  if(!obj||typeof obj!=='object'||Object.keys(obj).some(k=>!fields.includes(k)))
    throw Error('更新日志含未定义字段，请只保留公开说明和模型对比配置。');
}

export function validateUpdates(rows){
  if(!Array.isArray(rows)||!rows.length)throw Error('更新日志不能为空。');
  const seen=new Set();
  for(const [i,r] of rows.entries()){
    only(r,['at','kind','title','detail','commit','community','fieldwork','lighting','demo']);
    const {at,kind,title,detail,commit,community,fieldwork,lighting,demo}=r;
    const time=typeof at==='string'?Date.parse(at.replace(' ','T')+':00+08:00'):NaN;
    if(!Number.isFinite(time)||localMinute(time)!==at||i>0&&at>rows[i-1].at)
      throw Error('更新日志第 '+(i+1)+' 条的时间无效，请按北京时间从新到旧排列。');
    if(!Object.values(categories).includes(kind)||!text(title)||!text(detail))
      throw Error('请填写更新分类、标题和说明。分类可选 '+Object.values(categories).join('、'));
    if(seen.has(at+title))throw Error('更新日志存在重复记录。');
    seen.add(at+title);
    if(commit!==undefined&&!(typeof commit==='string'&&/^[0-9a-f]{40}$/.test(commit)))throw Error('请使用完整的公开提交编号。');
    if(demo!==undefined&&!['studio','classroom','floors','lower'].includes(demo))throw Error('未知的试修演示。');
    const count=[community,fieldwork,lighting].filter(value=>value!==undefined).length;
    if(!count)continue;
    if(count!==1)throw Error('每条日志只选一个建模来源。');
    const story=lighting??fieldwork??community;
    only(story,!community?['title','views']:['title','place','text','views']);
    if(!text(story.title)||!Array.isArray(story.views)||!story.views.length||
      (community&&(!text(story.text)||!slug(story.place))))
      throw Error('请完善建模说明、地点和机位。');
    for(const v of story.views){
      const fields=['name','image'];
      if(!community)fields.push('place','text','camera');
      if(lighting)fields.push('season','weather','hour','snowHour','moment','angle','school','floor');
      only(v,fields);
      if(lighting){
        const teaching=v.place==='teaching'&&Number.isInteger(v.floor)&&v.floor>=1&&v.floor<=5;
        const entrance=['library','corridor'].includes(v.place)&&v.floor===1;
        const dining=v.place==='canteen'&&[1,2].includes(v.floor);
        if(v.floor!==undefined&&!teaching&&!entrance&&!dining)
          throw Error('回放楼层可选主楼 1 至 5 层、食堂 1 或 2 层、图书馆或后楼的一层。');
        if(v.school!==undefined&&(v.school!=='sample'||v.moment))throw Error('作息回放只能使用示例上学日或指定校园一日片段。');
        if(v.angle!==undefined&&(!v.moment||v.angle!=='second'))throw Error('校园一日机位无效。');
        if(v.moment!==undefined){
          const m=findMoment(v.moment);
          if(!m||Math.abs(m.minute/60-v.hour)>1/120)
            throw Error('校园一日回放需要有效的片段和对应时间。');
        }
        if(!['spring','summer','autumn','winter'].includes(v.season)||
          !['clear','cloud','fog','rain','snow'].includes(v.weather)||
          !Number.isFinite(v.hour)||v.hour<0||v.hour>=24||
          v.snowHour!==undefined&&(!Number.isInteger(v.snowHour)||v.snowHour< -4||v.snowHour>24)){
          throw Error('实景回放需要有效的季节、天气和时间。');
        }
      }
      if(!text(v.name)||!slug(v.image))throw Error('对比机位名称或文件名无效。');
      if(!community&&(!text(v.text)||!slug(v.place)||!Array.isArray(v.camera)||
        v.camera.length!==6||!v.camera.every(Number.isFinite)))throw Error('请填写实景地点、说明和机位参数。');
      for(const version of ['before','after']){
        const asset='updates/'+v.image+'-'+version+'.jpg';
        if(!existsSync(new URL(asset,file)))throw Error('缺少对比渲染图 '+asset);
      }
    }
  }
}

export function checkContext(rows,body=readFileSync(new URL('../PROJECT_CONTEXT.md',import.meta.url),'utf8')){
  const {at,title}=rows[0];
  const markers=body.split(/\r?\n/).filter(line=>line.startsWith('**最近核对**'));
  const expected='**最近核对** '+at+' · '+title;
  if(markers.length!==1||markers[0]!==expected)
    throw Error('请复核 PROJECT_CONTEXT.md 正文，并更新页首为 '+expected);
}

// One release can cover several commits. Keep existing dates even on copy edits.
export function checkRelease(rows,previous,changed){
  const times=new Map();
  for(const {at} of rows)times.set(at,(times.get(at)||0)+1);
  for(const {at} of previous){
    if(!times.get(at))throw Error('请保留已发布的更新记录 '+at);
    times.set(at,times.get(at)-1);
  }
  const product=changed.some(path=>/^(web|server|drizzle|model)\//.test(path)&&
    !/\.md$|\.test\.mjs$|^model\/test_|^web\/updates\.json$/.test(path));
  if(product&&previous.length&&(rows.length===previous.length||rows[0].at<=previous[0].at))
    throw Error('本次迭代缺少新日志。请运行 npm run record -- 分类 "更新标题" "面向访客的说明"，并一并提交 web/updates.json。');
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const [kind,title,detail]=process.argv.slice(2);
  if(process.argv.length!==5)throw Error('用法 npm run record -- 分类 "更新标题" "面向访客的说明"');
  const rows=[{at:localMinute(Date.now()),kind,title,detail},...readUpdates()];
  validateUpdates(rows);
  writeFileSync(file,JSON.stringify(rows,null,2)+'\n');
  console.log('已添加更新日志，请核对 PROJECT_CONTEXT.md 正文并更新页首\n**最近核对** '+rows[0].at+' · '+title);
}
