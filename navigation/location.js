import {pick} from '../drawings/catalog.js?v=47';
import {floorOf} from '../buildings/staircases.js?v=47';
import {schoolPath} from '../classroom-layout.js?v=47';
import {insideCommons} from '../commons-layout.js?v=47';
import {buildingAt,bridge} from '../indoor-plan.js?v=47';
import {foyerAt} from '../entry-layout.js?v=47';
import {inStands} from '../field-plan.js?v=47';
import {inShelter} from '../landmarks.js?v=47';
import {onWestRoad,southFront,clearSouth,diningShell} from '../dining-plan.js?v=47';
import {library,libraryStair} from '../buildings/library.js?v=47';
import {passageAt} from '../passage-plan.js?v=47';

// Use the space under the feet, not the last shortcut the visitor clicked.
// Deck 2 is also outdoor ground and the first floor in several buildings.
export function plateAt({x,z,level=2}){
  const room=buildingAt(x,z,level)?.r;
  if(room===bridge)return pick(z<=bridge.z?'bridge':'teaching',z<=bridge.z?1:2);
  const entry=foyerAt(x,z,level)?.r;
  if(entry?.link||schoolPath(x,z,level)===true)return pick('teaching',level);
  const zone=entry?.zone??insideCommons(x,z,level)??room?.id;
  if(zone==='boshi'){
    if(z< -80)return pick('boshi-north',floorOf(zone,level));
    if(z< -64)return pick('bridge',2);
  }
  if(zone==='hall'&&(entry||z>70.39||z>=66.34&&passageAt(x,z,level)))return pick('annex');
  if(zone==='gate')return pick('gate');
  if(zone)return pick(zone,floorOf(zone,level));
  if(inStands(x,z))return pick('track',2);
  if(inShelter(x,z))return pick('bike');
  if(onWestRoad(x,z)||z>=southFront&&z<=southFront+1&&Math.abs(x-diningShell.x)<=clearSouth/2)return pick('gate',2);
  if(x>=library.x&&x<=libraryStair.foot&&Math.abs(z-library.z)<libraryStair.half)return pick('library',2);
  return pick('site');
}

const short={site:'校园',teaching:'博学楼（1）',corridor:'博学楼（2）',
  'dorm-north':'公寓北楼','dorm-south':'公寓南楼',canteen:'食堂',classroom:'东一教室 · 二层'};
export function placeName(p){
  if(p.id==='gate')return p.index===1?'向阳街南门':'校园西门';
  if(p.id==='bridge')return p.tab+'连廊';
  if(p.id==='track')return p.index===1?'田径场':'西看台';
  const name=short[p.id]??p.name;
  return name+(p.tabs.length>1?' · '+p.tab:'');
}
export function compactName(name){
  return name.replace('（1）','①').replace('（2）','②').replace(' · ','·');
}
export function targetName(grid,sheet,i){
  if(sheet.id!=='site')return placeName(sheet);
  const [x,z,level]=grid.point(i);
  return location({x,z,level});
}
export function location(p,plate=plateAt(p)){
  if(plate.id==='site'){
    const {x,z}=p;
    if(x> -40&&x<8&&z>134)return '向阳街南门';
    if(x> -43&&x<16&&z>79&&z<135)return '楼前广场';
    if(x>67&&x<168&&z> -160&&z<19)return '田径场';
    if(x>134&&x<166&&z>26&&z<125)return '篮球场';
    if(x>27&&x<62&&z> -157&&z< -125)return '网球场';
    return '校园室外';
  }
  if(plate.no==='D102'&&p.x> -157)return '食堂南侧校道';
  if(plate.id==='hall'||plate.id==='annex')return plate.name+' · 一层';
  return placeName(plate);
}

export function routeCues(grid,path){
  const plane=grid.width*grid.depth;
  const cues=[];
  let prev=0;
  function place(i){
    const [x,z,level]=grid.point(i);
    return plateAt({x,z,level});
  }
  for(let n=1;n<path.length;n++){
    const a=path[n-1],b=path[n];
    const decks=Math.floor(b/plane)-Math.floor(a/plane);
    const step=b-a-decks*plane;
    if(decks){
      const before=place(a),after=place(b);
      const same=before.id===after.id&&before.index!==after.index;
      const text=same?(after.index>before.index?'上楼至':'下楼至')+after.tab:
        (after.id==='site'||after.id==='gate'?'走出':'进入')+
        (after.id==='site'||after.id==='gate'?before.name:after.name);
      cues.push({n:n-1,text,level:true});
    }else if(prev&&step!==prev){
      const right=prev===1?grid.width:prev===-1?-grid.width:prev===grid.width?-1:1;
      cues.push({n:n-1,text:right===step?'右转':'左转'});
    }
    prev=step;
  }
  return cues;
}
export function instruction(cues,n,metre){
  const change=cues.find(c=>c.level&&c.n>=n&&c.n-n<4*metre);
  const cue=change??cues.find(c=>c.n>=n);
  if(!cue)return '前往终点';
  const m=Math.round((cue.n-n)/metre);
  return (m>0?m+' 米后':'')+cue.text;
}
