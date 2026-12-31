// The visible floor is a building storey. The real walker uses level 2 as
// the default ground plane in several single-storey scenes.
import {roomVisits} from '../commons-layout.js?v=47';
import {levels} from '../classroom-layout.js?v=46';
import {wingStops,floorLinks} from '../wing-plan.js?v=47';
import {standAisles} from '../field-plan.js?v=47';

import {deckOf} from '../buildings/staircases.js?v=47';

export function planLevel(plate){
  const {id,index}=plate;
  if(id==='teaching'||id==='library'||id==='canteen'||id==='corridor')return index;
  if(id==='boshi'||id==='boshi-north')return deckOf('boshi',index);
  return id.startsWith('dorm-')?deckOf(id,index):2;
}

const floors=n=>Array.from({length:n},(_,i)=>'一二三四五'[i]+'层');
export const sections=[
  ['总图','G'],['教学区','A'],['生活区','B'],['运动区','C'],['校门与车棚','D']
];
export const buildings=[
  ['site','总平面图','G0',['全校']],
  ['teaching','博学楼（1）','A1',floors(levels.length)],
  ['corridor','博学楼（2）','A2',floors(5)],
  ['boshi','博士楼（1）','A3',floors(5)],
  ['boshi-north','博士楼（2）','A4',floors(5)],
  ['bridge','教学连廊','A5',['博学楼','博士楼']],
  ['classroom','标准教室','A6',['东一教室']],
  ['library','图书馆','B1',floors(4)],
  ['canteen','学生食堂','B2',floors(2)],
  ['dorm-south','学生公寓南楼','B3',floors(5)],
  ['dorm-north','学生公寓北楼','B4',floors(5)],
  ['hall','演运中心','C1'],
  ['annex','东南片区','C2'],
  ['track','田径场与看台','C3',['场地','看台']],
  ['court','篮球场','C4',['场地']],
  ['tennis','网球场','C5',['场地']],
  ['gate','校园大门','D1',['南门','西门']],
  ['bike','自行车棚','D2',['棚下']]
].map(([id,name,code,tabs=['一层']])=>({id,name,code,tabs}));
function caption(id,name,tab){
  switch(id){
    case 'site':return '校园总平面图';
    case 'bridge':return tab+'连廊'+(tab==='博学楼'?'二层':'首层')+'平面图';
    case 'classroom':return '博学楼（1）标准教室详图';
    case 'gate':return (tab==='南门'?'向阳街南门':'校园西门')+'平面图';
    case 'track':return tab==='看台'?'田径场西看台平面图':'田径场总平面图';
    case 'bike':case 'tennis':case 'court':return name+'平面图';
    default:return name+' · '+tab+'平面图';
  }
}
export const plates=buildings.flatMap(b=>b.tabs.map((tab,i)=>({
  ...b,tab,index:i+1,no:b.code+'0'+(i+1),caption:caption(b.id,b.name,tab)
})));
export function pick(id,index=1){
  return plates.find(p=>p.id===id&&p.index===Number(index))??plates.find(p=>p.id===id)??plates[0];
}
export const address=plate=>'?drawings='+plate.id+(plate.tabs.length>1?'&floor='+plate.index:'');
export function readAddress(query){
  const args=new URLSearchParams(query);
  return pick(args.get('drawings'),args.get('floor'));
}
export function locate({id,index}){
  const start=(place,extra='')=>'?mode=real&start='+place+extra;
  const visit=(place,i)=>{
    const {yaw,pitch,fov,x,z,level}=roomVisits[place][i];
    return start(place,(level?'&floor='+level:'')+'&v='+[yaw,pitch,fov,x,1.65,z].map(v=>Number(v.toFixed(4))).join(','));
  };
  const stop=(place,i)=>start(place,'&via='+wingStops[place][i].id);
  const block={corridor:'rear',boshi:'south','boshi-north':'north'}[id]??id;
  const row=floorLinks.find(r=>r.block===block);
  if(row&&index>1&&!(index===2&&(id==='library'||id==='corridor')))
    return start(row.zone,'&via='+row.stops[index-1].id);
  switch(id){
    case 'site':return '?mode=simple&start=overview';
    case 'teaching':return start('classroom','&floor='+index+'&stairs=center');
    case 'classroom':return start('classroom','&floor=2&room=E1');
    case 'corridor':return index===1?stop('corridor',0):stop('corridor',2);
    case 'bridge':return index===1?visit('corridor',0):start('boshi','&v=0,0,70,-13.15,1.65,-72');
    case 'boshi':return visit('boshi',0);
    case 'boshi-north':return stop('boshi',1);
    case 'hall':return visit('hall',0);
    case 'annex':return stop('hall',1);
    case 'library':return index===1?stop('library',0):visit('library',1);
    case 'canteen':return visit('canteen',index===1?0:3);
    case 'dorm-south':case 'dorm-north':return visit(id,0);
    case 'track':return index===1?start('track'):start('track','&v=1.5708,-0.11,71,69.4,1.65,'+standAisles[1][0]);
    case 'gate':return index===1?start('gate'):start('canteen','&via=outside');
    default:return start(id);
  }
}
