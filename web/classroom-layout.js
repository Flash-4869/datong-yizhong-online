import {room,deskGrid,landing,rise,axis,gallery} from './buildings/teaching.js?v=46';
import {teachingBays} from './landmarks.js?v=47';

// Campus coordinates in metres. The plaza stair lands on the second floor.
// XZ alone cannot identify a walkable point in a multi-storey building.
export const levels=[1,2,3,4,5];
export {landing,rise,axis};
export const elevation=level=>landing+(level-2)*rise;
export const frontDoor=-8.692;
export const plazaDoors=[2*axis-frontDoor,axis,frontDoor];
// The recessed curtain wall and the projecting ribbon under the crest
// occupy different planes. Half widths follow the original outer mullions.
export const hallWindows={
  4:{half:7.188,plane:57.55,bays:10,sill:.32},
  5:{half:9.108,plane:67.26,bays:18,sill:.53}
};
// The exterior stair and the covered walk share the same XZ footprint.
// Enter from either flank at ground height, then use one door on the axis.
export const lower={edge:11.24,door:67.39,back:72.43,ground:.069,
  bottom:64.89,top:62.85,steps:6,half:2.68,doorHalf:1.094};
export const soffit=z=>4.43-.465*(z-68.5);
export const entryView=upper=>({x:upper?frontDoor:axis,y:1.65,z:upper?61.91:71.62,
  yaw:0,pitch:upper?.02:.006,fov:upper?63:71,level:upper?2:1});
const plazaSide=(u,z)=>u>=lower.edge&&u<13.72&&z>=67.83;
const flank=z=>z>=68.18&&z<=lower.back-.69;
export const belowStairs=(x,z,level)=>level===1&&Math.abs(x-axis)<lower.edge&&
  z>57.01&&z<=lower.back;
function lowerPath(u,z){
  if(u>=lower.edge)return false;
  if(flank(z))return true;
  if(u<10.19&&z>=67.99&&z<=lower.back-.36)return true;
  if(z>=lower.door-1.39)return z<67.99&&u<lower.doorHalf-.314;
  return u<(z<57.67?1.91:lower.half-.44);
}
export const classDoors=room.doors;
export const roomStart={x:9.43,y:1.65,z:61.45,yaw:-2.02,pitch:-.171,fov:67};
export const wings=teachingBays.map(([x,z,w],i)=>{
  const east=x>axis,number=i%4+1;
  // Use identical coordinates on a shared boundary, including after link rounding.
  const edge=value=>Number(value.toFixed(4));
  return {x,left:edge(x-w/2),right:edge(x+w/2),dx:x-room.centre,dz:z-60.78,number,east,
    id:(east?'E':'W')+number,label:(east?'东':'西')+number};
});
export const classrooms=levels.flatMap(level=>wings.map(bay=>({...bay,level,code:level+bay.id})));
export const baseBay=wings.find(b=>b.id==='E1');
// School purchase 1402992022ACS00394. Its allocation by campus is unknown.
// Use the same model in all forty rooms. Counts and placement are illustrative.
export const furniture={model:'HXYKZY-021',top:.65,depth:.45,height:.76,seat:.42,width:.425,length:.375,back:.415,rise:.345};
const seatedEye=furniture.seat+.75;
// Earlier classroom links and current public-area seats use 1.19 m.
export const seatedHeight=y=>Math.abs(y-seatedEye)<=.001||Math.abs(y-1.19)<=.001;
const columns=2*deskGrid.pairs;
export const desks=Array.from({length:deskGrid.rows*columns},(_,i)=>{
  const row=Math.floor(i/columns),col=i%columns;
  return {x:deskGrid.first+row*deskGrid.pitch,
    z:room.middle+(Math.floor(col/2)-(deskGrid.pairs-1)/2)*deskGrid.aisle+(col%2-.5)*furniture.top};
});
export const stairs=[
  {x:-70.425,z:63.55,name:'西楼梯',id:'west'},
  {x:axis,z:54.98,name:'中央楼梯',id:'center'},
  {x:44.125,z:63.55,name:'东楼梯',id:'east'}
];
export const steps=11,run=3.025,turn=1.225,halfWidth=2.25;
export const colors=[0x3f7b70,0x316780,0x995738,0x53673a,0x704e76];
const section=x=>wings.find(b=>x>=b.left&&x<b.right);
export function currentRoom(x,z){
  const b=section(x);
  return b&&z>b.dz+room.front+.01&&z<b.dz+room.back?b:undefined;
}
export const inRoom=(x,z)=>!!currentRoom(x,z);
export const staircase=(x,z)=>stairs.find(s=>Math.abs(x-s.x)<=halfWidth&&z<s.z&&z>=s.z-run-turn);
export function inHall(x,z,level=2){
  if(belowStairs(x,z,level))return true;
  if(staircase(x,z))return true;
  const b=section(x);
  if(b)return z>=gallery.start-.02+b.dz&&z<=room.front+.01+b.dz;
  if(x>=-27.3&&x<=1){
    const front=hallWindows[level];
    if(front&&Math.abs(x-axis)<front.half)return z>=gallery.start&&z<front.plane;
    return z>=gallery.start&&z<57.91;
  }
  return stairs.some(s=>s.id!=='center'&&Math.abs(x-s.x)<5.49&&z>=s.z&&z<75);
}

export function roomView(level=2,id='E1'){
  const b=wings.find(b=>b.id===id)??baseBay;
  return {...roomStart,x:roomStart.x+b.dx,z:roomStart.z+b.dz,level};
}
export function stairView(level=2,id='center'){
  const s=stairs.find(s=>s.id===id)??stairs[1];
  return {level,x:s.x+(level===5?-1.15:1.15),y:1.65,z:s.z+1.91,yaw:0,pitch:level===5?-.4:.09,fov:74};
}
export function hallView(level){
  if(level===4)return {level,x:-12.17,y:1.65,z:55.42,yaw:3.14,pitch:-.192,fov:74};
  if(level===5)return {level,x:-12.64,y:1.65,z:66.6,yaw:3.08,pitch:-.29,fov:71};
}

function classroomPath(x,z){
  if(x<1.5||x>9.99)return false;
  if(z<room.front+.37)return classDoors.some(door=>Math.abs(x-door)<room.clear/2-.2);
  if(z>room.back-.55)return false;
  if(z>61.66&&z<67.35&&x<1.575)return false;
  if(x>1.746&&x<2.73&&Math.abs(z-room.middle)<1.11)return false;
  if(x>9.61&&Math.abs(z-room.middle)<2.29)return false;
  if(x>9.42&&z>67.26)return false;
  return !desks.some(d=>x>d.x-.4&&x<d.x+.81&&Math.abs(z-d.z)<.495);
}

function corridorPath(x,z,b){
  if(z<54.59+b.dz||z>room.front-.36+b.dz)return false;
  // Radiator fins, feed pipes and the cabinet sit proud of the north wall.
  if(z<54.87+b.dz&&(x<b.x+1.72||x>b.x+3.6))return false;
  // On either side of a jog the walking circle must clear both returns.
  for(const edge of [b.left,b.right]){
    if(Math.abs(x-edge)>.31)continue;
    const other=section(edge+(edge<b.x?-.45:.45));
    if(other){
      if(z<54.59+other.dz||z>60.18+other.dz)return false;
    }else if(b.number===1){
      if(z>57.01)return false;
    }else if(z<63.9)return false;
  }
  const u=x-b.dx;
  if(z>59.11+b.dz&&(Math.abs(u-1.5)<.22||Math.abs(u-9.96)<.22))return false;
  return true;
}

function stairsOpen(s,x,z,level){
  const dx=x-s.x,d=s.z-z;
  if(Math.abs(dx)>1.94||d>run+turn-.245)return false;
  if((dx<0&&level===1)||(dx>=0&&level===5))return false;
  return d>=run+.24||Math.abs(dx)>.27;
}

// A U-turn changes the floor number only as the camera crosses the middle
// of the half landing. Both representations give exactly the same height.
// Backing up and reversing direction at any point use the same transition.
export function nextLevel(pose,x,z){
  const level=pose.level??2;
  if(pose.x===x)return level;
  if(flank(z)){
    const inside=Math.abs(x-axis)<lower.edge,wasInside=Math.abs(pose.x-axis)<lower.edge;
    if(level===2&&inside&&!wasInside)return 1;
    if(level===1&&!inside&&wasInside)return 2;
  }
  const s=staircase(x,z);
  if(!s||s.z-z<run+.24)return level;
  return level+Number(x<s.x)-Number(pose.x<s.x);
}

// Return undefined outside the building so the campus ground mask still owns
// those points. The plaza also wraps around both sides of the steps.
export function schoolPath(x,z,level=2){
  if(z<50.5||z>79.86||x< -76||x>49.7)return;
  if(!levels.includes(level))return false;
  const s=staircase(x,z);
  if(s)return stairsOpen(s,x,z,level);
  const b=section(x);
  if(b){
    const v=z-b.dz;
    if(v<52.5||v>69.46)return;
    if(v>=room.front-.36)return classroomPath(x-b.dx,v);
    return corridorPath(x,z,b);
  }
  if(x< -64||x>38){
    if(z<57.86||z>75.55)return;
    const end=x<axis?stairs[0]:stairs[2],u=(x-end.x)*Math.sign(end.x-axis);
    if(z<end.z||z>74.42||u>4.76)return false;
    if(u< -5.11&&(z<63.9||z>65.91))return false;
    // The glazed return and the caps on the unused first/last flights
    // extend into the lobby. Use the same lane widths on both sides.
    if(z<end.z+.341&&!stairsOpen(end,x,end.z,level))return false;
    // The lower bench stops before the door at the end of each wing.
    if(u>4.21&&z>(level===1?69.45:66.8)&&z<72.45)return false;
    return true;
  }
  if(z<54.59)return false;
  if(z<=57.01){
    if(z<stairs[1].z+.341&&Math.abs(x-axis)<2.49&&
      !stairsOpen(stairs[1],x,stairs[1].z,level))return false;
    return true;
  }
  const u=Math.abs(x-axis);
  if(level===1)return lowerPath(u,z);
  const front=hallWindows[level];
  if(front)return u<front.half-.44&&z<front.plane-.52;
  if(level!==2)return false;
  if(plazaSide(u,z)){
    // Leave room for the concrete bowls as well as the lamp bases.
    // At hip height the rim extends 0.77 m from the centre of each pot.
    return Math.hypot(u-13.15,z-78.8)>.64&&Math.hypot(u-11.88,z-78.63)>1.1;
  }
  if(u>=10.39&&u<lower.edge&&z>=67.77&&z<=79.36)return false;
  if(z<=58.794)return plazaDoors.some(door=>Math.abs(x-door)<.435);
  // Brick piers project from the outer jambs. Beyond the piers the
  // entrance landing widens again before the external stair.
  if(z<64.245)return u<5.38;
  if(z<67.55)return x> -20.02&&x< -6.3;
  if(x< -24.34||x> -1.95)return;
  if(z>79.36)return true;
  if(z<67.78)return x> -20.21&&x< -6.29&&
    (z<67.68||Math.abs(x+8.87)>.42&&Math.abs(x+17.43)>.42);
  if(x<=-23.54||x>=-2.75||Math.abs(x+8.87)<.42||Math.abs(x+17.43)<.42)return false;
  return z>74.9||Math.abs(x+13.15)>3.89;
}

export function schoolFloor(x,z,level=2){
  const bay=currentRoom(x,z);
  if(bay){
    const {stage,middle}=room;
    return elevation(level)+(x-bay.dx<stage.x+stage.w/2+.013&&Math.abs(z-bay.dz-middle)<stage.d/2-.005?.135:0);
  }
  const s=staircase(x,z);
  if(s)return elevation(level)+(x<s.x?-1:1)*Math.min(1,(s.z-z)/run)*rise/2;
  if(schoolPath(x,z,level)!==true)return;
  if(belowStairs(x,z,level)){
    const fraction=Math.max(0,Math.min(1,(lower.bottom-z)/(lower.bottom-lower.top)));
    return lower.ground+(elevation(1)-lower.ground)*fraction;
  }
  if(plazaSide(Math.abs(x-axis),z))return 0;
  if(z>67.55&&x>=-24.34&&x< -1.95){
    if(z>=74.54)return Math.min(2.38,Math.max(0,(79.24-z)*2.38/4.70));
    return Math.min(landing,2.38+Math.max(0,73.43-z)*(landing-2.38)/5.03);
  }
  return elevation(level);
}

export function nearbySeat(x,z,available){
  const bay=currentRoom(x,z);
  if(!bay)return;
  let best=.985,seat;
  desks.forEach((d,i)=>{
    const distance=Math.hypot(x-bay.dx-d.x-(deskGrid.chair+.008),z-bay.dz-d.z);
    if(distance<best&&(!available||available(bay,i))){best=distance;seat=i}
  });
  return seat;
}
export function seatedAt(i,bay=baseBay){
  const {x,z}=desks[i];
  return {x:x+deskGrid.chair-.002+bay.dx,y:seatedEye,z:z+bay.dz};
}

export function savedSeat(view){
  if(!Number.isFinite(view?.y)||!seatedHeight(view.y))return;
  const bay=currentRoom(view.x,view.z);
  if(!bay)return;
  const i=nearbySeat(view.x,view.z);
  if(i===undefined)return;
  const {x,y,z}=seatedAt(i,bay);
  if(Math.hypot(view.x-x,view.z-z)>.001)return;
  return {x,y,z:z+(i%2?furniture.top:-furniture.top)};
}
