import {benchX,benchZ,table} from './buildings/dining.js?v=47';
import {bookRows,archiveTables,archive,throughArchive} from './buildings/library.js?v=47';
import {axis,landing,gallery,bridgeDoors,portal} from './buildings/teaching.js?v=46';
import {upperTables} from './dining-plan.js?v=47';
export {mealRise,upperTables} from './dining-plan.js?v=47';
import {throughDoor} from './entry-layout.js?v=47';
// The measured thresholds are fixed to the exterior shell. For every room,
// d increases into the building, v runs across the facade and the door is d=0.
// All room layouts are illustrative, not a survey of the school.
const half=Math.PI/2;
function wing(id,x,y,z,c,s,length,width,height,span){
  return {id,x,y,z,c,s,angle:Math.atan2(s,c),length,width,height,span};
}
export const studio=wing('boshi',-13.15,.49,-46.48,0,-1,16.05,14.46,3.48,10.22);
export const arena=wing('hall',73.354,.371,51.65,-1,0,43.8,29.8,11.45,9.3);
export const reception={d:4.774,v:4.946,width:.947,length:2.531,sideDoor:7.451};
export const southHome=wing('dorm-south',-127.75,.371,-73.028,0,1,19.596,12.96,3.18,4.29);
export const northHome=wing('dorm-north',-127.55,.371,-127.042,0,-1,18.21,12.96,3.18,4.29);
export const bridge=wing('corridor',axis,landing,gallery.start,0,-1,gallery.length,gallery.width,3.428,0);
export const buildings=[studio,arena,southHome,northHome,bridge];
export {bridgeDoors};

export function campusPoint(r,d,v){
  return {x:r.x-d*r.c+v*r.s,z:r.z+d*r.s+v*r.c};
}
export function buildingAt(x,z,level=2){
  for(const r of buildings){
    const dx=x-r.x,dz=z-r.z;
    if(Math.abs(dx)>46||Math.abs(dz)>36)continue;
    const d=dz*r.s-dx*r.c,v=dx*r.s+dz*r.c;
    // Only the upper passage connects the two teaching blocks. Leave
    // other storeys and the central staircase with their original owner.
    if(r===bridge){
      if(level!==2||d<-.474||d>35.964)continue;
      if(d<3.724&&Math.abs(Math.abs(v)-portal.offset)>1.459)continue;
      if(Math.abs(v)<(d<=18.139?9.817:6.745))return {r,d,v};
      continue;
    }
    if(d>=0&&d<=r.length&&Math.abs(v)<=r.width/2)return {r,d,v};
    if(d<0&&d>=-4.26&&Math.abs(v)<(r.span<5?1.903:r.span*.5))return {r,d,v};
  }
}
function view(room,label,d,v,yaw=-half,pitch=-.11,fov=68){
  return {label,...campusPoint(room,d,v),yaw:yaw-room.angle,pitch,fov};
}
export const specialViews={
  corridor:[view(bridge,'二层玻璃连廊',4.586,bridgeDoors[0],-2.044,-.091,75),
    view(bridge,'博学楼沙盘',7.562,.205,-1.526,-.225,71),
    view(bridge,'楼间树影',10.188,-7.429,-.419,-.122,72),
    view(bridge,'后楼窗边',29.332,-.387,-1.683,-.033,72)],
  boshi:[view(studio,'录播教室',4.769,-2.35),view(studio,'讲台与录播设备',15.307,-3.419,.691,-.295,76),
    view(studio,'物理演示区',5.15,4.89),view(studio,'光学与摆',10.199,4.028,-2.936,-.271,65)],
  hall:[view(arena,'球场与舞台',10.989,4.89,-1.323,.021,73),view(arena,'场边看台',18.75,-9.27,-2.63,-.008,77),
    view(arena,'台上回望',40.26,-3.16,1.754,-.034,75),view(arena,'报到门厅',2.785,3.345,-2.221,-.123,73)],
  'dorm-south':[view(southHome,'公寓门厅',1.96,.02,-1.09,-.08,74),
    view(southHome,'寝室陈设示意',8.95,-.18,-1.59,-.125,78)],
  'dorm-north':[view(northHome,'公寓门厅',1.96,.02,-2.06,-.08,74),
    view(northHome,'公共自习室',9.04,0,-1.57,-.14,74)]
};

export const lectureRows=[6.38,7.935,9.49,11.045,12.6];
export const lecturePairs=[-5.33,-2.35,.63];
export const studyDesks=[10.72,13.74];

export {bookRows,archiveTables};
const newSeats=[];
function seat(r,d,v,aisle,offset,yaw,pitch=-.145,list=newSeats){
  const eye={...campusPoint(r,d,v),yaw:yaw-r.angle,y:1.19,pitch,fov:68};
  list.push({id:r.id,eye,stand:campusPoint(r,aisle,offset)});
}
for(const d of lectureRows)for(const v of lecturePairs)for(const s of [-1,1])
  seat(studio,d-.46,v+.42*s,d-.344,v+1.279*s,-half);
for(const d of studyDesks)for(const side of [-1,1])for(const dv of [-.56,.56])
  seat(northHome,d+dv,side*1.485,d+dv,side*.603,side>0?-Math.PI:0,-.268);
export const gallerySections=[12.38,19.18,25.98,32.78];
// Leave the first bay at court level. It doubles as the south entrance
// from the annex. Every bank has a staircase on its other side.
export const galleryAisles=gallerySections.map(d=>d+3.4);
export const galleryRows=[11.207,12.493,13.779],rowRise=.413;
export const tierSeats=[];
for(const [row,v] of galleryRows.entries())for(const a of gallerySections)
  for(const s of [-1,1])for(let i=0;i<8;i++){
    const d=a+(i-3.5)*.679;
    seat(arena,d,s*v,d,s*(v-(row?.666:.846)),s<0?Math.PI:0,row?-.077:.012,row?tierSeats:newSeats);
  }
export function tierHeight(d,v){
  const a=Math.abs(v);
  if(a<10.69||a>14.4||d<9.41||d>36.84)return 0;
  const stairs=galleryAisles.some(center=>Math.abs(center-d)<.557);
  let height=0;
  for(let i=1;i<galleryRows.length;i++){
    const lip=galleryRows[i]-.849;
    height+=rowRise*(stairs?clip((a-lip+.9)/.9):Number(a>=lip));
  }
  return height;
}

export const bridgeBenches=[26.79,31.746];
for(const d of bridgeBenches)for(const s of [-1,1])for(const delta of [-.802,0,.802])
  seat(bridge,d+delta,s*5.771,d+delta,s*4.91,s>0?0:Math.PI,-.058);
function bridgePath(d,v){
  const a=Math.abs(v);
  if(d<4.114)return Math.abs(a-portal.offset)<portal.width/2-.325;
  if(d<17.539){
    if(a>8.986||a>7.694&&(d<5.312||d>16.142))return false;
    return !(Math.abs(d-10.87)<1.582&&a<3.081);
  }
  if(d<18.476)return a<gallery.south.w/2-.3275;
  if(d>35.119||a>gallery.half-.367)return false;
  if(d>34.388&&a>2.747||d<19.443&&a>4.062)return false;
  if(d<24.416&&a>5.312)return false;
  if(d>gallery.partition.d-.42&&d<gallery.partition.d+.423)return a<gallery.partition.w/2-.346;
  return !(a>5.089&&bridgeBenches.some(u=>Math.abs(d-u)<1.565));
}

function studioPath(d,v){
  if(d<3.35)return Math.abs(v)<6.56&&!(Math.abs(v)>5.82&&d<1.97);
  if(d<4.3)return Math.abs(v+2.35)<.829||Math.abs(v-4.84)<.843;
  if(Math.abs(v)>6.821||d>15.448||Math.abs(v-2.49)<.36)return false;
  if(v>2.49){
    if(v<3.65||v>6.146||d>14.939)return false;
    return d<9.25||d>11.79||v<4.92;
  }
  if(d>13.965&&Math.abs(v+4.61)<1.126)return false;
  if(d<5.045&&v< -4.59)return false;
  return !lectureRows.some(x=>Math.abs(x-d-.153)<.836&&lecturePairs.some(z=>Math.abs(v-z)<1.13));
}
function arenaPath(d,v){
  const a=Math.abs(v);
  if(d<5.61)return a<8.28&&(d>2.169||a<4.264)&&
    !(Math.abs(d-reception.d)<reception.width/2+.35&&Math.abs(a-reception.v)<reception.length/2+.35)&&
    !(d<2.724&&a>7.493);
  if(d<6.389)return a<1.73||Math.abs(a-reception.sideDoor)<.821;
  if(d<37.58){
    if(d<7.88&&a>8.58||d>36.47&&a>9.398)return false;
    if(a<=10.69)return true;
    if(d<9.2)return a<13.58;
    if(a>13.27||d<9.83)return false;
    if(galleryAisles.some(t=>Math.abs(d-t)<.32))return true;
    // The rows have a cross aisle in front of the seat pans. Side-step
    // from the stairs only on the flat part of a landing.
    return galleryRows.some((t,i)=>i&&Math.abs(a-t+.632)<.204);
  }
  if(d<39.29)return a<2.388;
  return a<8.48&&d<42.297&&!(d>40.433&&a<2.879)&&
    !(Math.abs(d-40.41)<.66&&Math.abs(v-6.47)<.81);
}
function homePath(r,d,v){
  const a=Math.abs(v);
  if(d<1.355)return a<1.67;
  if(d<7.636){
    // Walk clear of the framed signs and the two plants by the return.
    if(a>5.842||a>4.31&&d<2.793||a>2.032&&d<1.824)return false;
    if(v< -2.54&&d>3.46&&d<6.675)return false;
    return !(v>4.126&&d>2.469&&d<6.709);
  }
  if(d<8.51)return a<.895;
  if(d>r.length-.44||a>2.654)return false;
  if(r===southHome){
    if(d>18.399&&a<1.514||d>15.236&&a>1.98)return false;
    return d<9.035||d>14.531||a<1.398;
  }
  if(d>15.457&&a>1.82||d>17.54)return false;
  return a<.897||!studyDesks.some(t=>Math.abs(d-t)<1.424);
}
export function buildingPath({r,d,v}){
  if(r===bridge)return bridgePath(d,v);
  if(d< -1.232)return true;
  if(d<1.31)return throughDoor(r,v);
  if(r===studio)return studioPath(d,v);
  if(r===arena)return arenaPath(d,v);
  return homePath(r,d,v);
}
const clip=t=>Math.max(0,Math.min(1,t));
export function buildingFloor({r,d,v}){
  if(r===bridge)return r.y;
  const landing=r.y*clip(1+(d+.164)/(r===studio?1.245:r===arena?1.18:2.96));
  if(r===arena&&d>37.674)return r.y+.84*clip((d-37.674)/1.5);
  if(r===arena&&d>6.389)return r.y+tierHeight(d,v);
  return landing;
}

export function bookWing(d,v){
  return d>.27&&d<17.683&&v< -7.172&&v> -21.1;
}
export function archivePath(d,v){
  if(v> -8.743)return throughArchive(-d);
  if(v> -9.05||v< -20.387||d<1.109||d>16.48)return v> -9.15&&throughArchive(-d);
  if(d>4.68&&d<14.14&&Math.abs(v-archive.shelf.z)<archive.shelf.d/2+.47&&bookRows.some(t=>Math.abs(t-d)<archive.shelf.w/2+.266))return false;
  if(d<1.312&&v> -18.424&&v< -11.105||v< -19.967&&Math.abs(d-9.322)<1.084)return false;
  if(d>14.135&&archiveTables.some(t=>Math.abs(t-v)<archive.table.d/2+.069))return false;
  return true;
}
export function extendSeating(library,canteen){
  const result=[...newSeats];
  function orient({id,x,z}){return {id,x,z,c:1,s:0,angle:0}}
  for(const t of upperTables)for(const x of [-1,1])for(const z of [-1,1])
    seat(orient(canteen),t.d+benchX*x,t.v+benchZ*z,t.d+table.stand*x,t.v+benchZ*z,x*half,-.266,result);
  for(const v of archiveTables)for(const z of [-archive.table.pitch,0,archive.table.pitch])
    seat(orient(library),-archive.table.chair,v+z,13.768,v+z,-half,-.232,result);
  return result;
}
