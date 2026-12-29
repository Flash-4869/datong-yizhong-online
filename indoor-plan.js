import {throughDoor} from './entry-layout.js?v=40';
// The measured thresholds are fixed to the exterior shell. For every room,
// d increases into the building, v runs across the facade and the door is d=0.
// All room layouts are illustrative, not a survey of the school.
const half=Math.PI/2;
function wing(id,x,y,z,c,s,length,width,height,span){
  return {id,x,y,z,c,s,angle:Math.atan2(s,c),length,width,height,span};
}
export const studio=wing('boshi',-13.15,.49,-46.48,0,-1,16.05,14.46,3.48,10.22);
export const arena=wing('hall',73.354,.371,51.65,-1,0,43.8,29.8,11.45,9.3);
export const southHome=wing('dorm-south',-127.75,.371,-73.028,0,1,19.596,12.96,3.18,4.29);
export const northHome=wing('dorm-north',-127.55,.371,-127.042,0,-1,18.21,12.96,3.18,4.29);
export const bridge=wing('corridor',-13.15,4.819,54.24,0,-1,35.85,19.54,3.428,0);
export const buildings=[studio,arena,southHome,northHome,bridge];
export const bridgeDoors=[-4.514,4.514];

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
      if(d<3.724&&Math.abs(Math.abs(v)-4.514)>1.459)continue;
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
  corridor:[view(bridge,'二层玻璃连廊',4.586,-4.514,-2.044,-.091,75),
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
export const upperTables=[4.18,7.69,11.2,14.71].flatMap(d=>[-19.56,-25.33].map(v=>({d,v})));
export const bookRows=[6.172,8.382,10.592,12.802];
export const archiveTables=[-11.18,-17.17];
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
for(const a of gallerySections)for(const s of [-1,1])for(let i=0;i<8;i++)
  seat(arena,a+(i-3.5)*.679,s*11.207,a+(i-3.5)*.679,s*10.361,s<0?Math.PI:0,.012);

export const bridgeBenches=[26.79,31.746];
for(const d of bridgeBenches)for(const s of [-1,1])for(const delta of [-.802,0,.802])
  seat(bridge,d+delta,s*5.771,d+delta,s*4.91,s>0?0:Math.PI,-.058);
function bridgePath(d,v){
  const a=Math.abs(v);
  if(d<4.114)return Math.abs(a-4.514)<.878;
  if(d<17.539){
    if(a>9.204||a>8.058&&(d<5.122||d>16.724))return false;
    return !(Math.abs(d-10.87)<1.582&&a<3.081);
  }
  if(d<18.476)return a<2.084;
  if(d>35.119||a>6.149)return false;
  if(d>34.039&&a>3.08||d<19.865&&a>5.191)return false;
  if(d<24.416&&a>5.312)return false;
  if(d>24.36&&d<25.203)return a<2.851;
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
  if(d<5.61)return a<8.227&&(d>1.57||a<4.264)&&!(a>3.58&&a<7.763&&d>=3.76);
  if(d<6.389)return a<1.73||Math.abs(a-7.451)<.843;
  if(d<37.58)return a<13.58&&!(d<7.88&&a>8.58)&&
    !(a>10.692&&a<13.716&&gallerySections.some(x=>Math.abs(x-d)<3.04))&&
    !(d>36.33&&a>9.398);
  if(d<39.29)return a<2.388;
  return a<8.48&&d<42.297&&!(Math.abs(d-41.22)<.787&&a<2.879)&&
    !(Math.abs(d-40.41)<.66&&Math.abs(v-6.47)<.81);
}
function homePath(r,d,v){
  const a=Math.abs(v);
  if(d<1.355)return a<1.67;
  if(d<7.636){
    if(a>5.842||a>4.68&&d<2.38)return false;
    if(v< -2.54&&d>3.46&&d<6.675)return false;
    return !(v>4.126&&d>2.845&&d<7.085);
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
  return landing;
}

// A straight stair in the north extension has a mid-landing. Both dining
// floors share the same footprint metadata, no vertical teleport on the stair.
export const mealRise=5.61;
export function stairElevation(d){
  return mealRise*.5*(clip((d-4.824)/4.875)+clip((d-11.149)/4.875));
}
export function diningWing(d,v){
  return v< -11.57&&v> -28.46&&d>.35&&d<22.12&&
    (v<=-16.64||d>2.63&&d<19.05);
}
export function stairPath(d,v){
  if(v> -12.59)return d>3.423&&d<4.813;
  if(v> -16.921)return d>3.184&&d<18.425&&(v> -16.22||d>16.235&&d<18.331);
  if(d<1.55||d>18.863||v< -27.706)return false;
  if((v< -27.24||v> -17.649)&&[4.181,11.201,14.711].some(x=>Math.abs(x-d)<.626))return false;
  if(d<2.38&&(v< -27.07||v> -18.187))return false;
  return !upperTables.some(t=>Math.abs(d-t.d)<1.31&&Math.abs(v-t.v)<1.121);
}
export function bookWing(d,v){
  return d>.27&&d<17.683&&v< -7.172&&v> -21.1;
}
export function archivePath(d,v){
  if(v> -8.743)return d>1.835&&d<3.718;
  if(v> -9.05||v< -20.387||d<1.109||d>16.48)return v> -9.15&&d>1.835&&d<3.718;
  if(d>4.68&&d<14.14&&v> -18.022&&v< -11.178&&bookRows.some(t=>Math.abs(t-d)<.68))return false;
  if(d<1.312&&v> -18.424&&v< -11.105||v< -19.967&&Math.abs(d-9.322)<1.084)return false;
  if(d>14.135&&archiveTables.some(t=>Math.abs(t-v)<1.635))return false;
  return true;
}
export function extendSeating(library,canteen){
  const result=[...newSeats];
  function orient({id,x,z}){return {id,x,z,c:1,s:0,angle:0}}
  for(const t of upperTables)for(const x of [-1,1])for(const z of [-1,1])
    seat(orient(canteen),t.d+.746*x,t.v+.457*z,t.d+1.566*x,t.v+.457*z,x*half,-.266,result);
  for(const v of archiveTables)for(const z of [-.987,0,.987])
    seat(orient(library),14.682,v+z,13.768,v+z,-half,-.232,result);
  return result;
}
