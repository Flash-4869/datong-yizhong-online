import {canteen,diningShell,southFront,centre,westGate,mealRise,mealDoors,serviceWindows,
  benchX,benchZ,lunchTables,upperTables,diningAreas,southEntry,southRun,southTreads,clearSouth,
  flight,starts,run,floorChange,passage,eastEntry,lineUp,table} from './buildings/dining.js?v=47';
export * from './buildings/dining.js?v=47';

const clip=t=>Math.max(0,Math.min(1,t));
export function stairElevation(d){
  return mealRise*.5*(clip((d-starts[0])/run)+clip((d-starts[1])/run));
}
export const inDiningStair=(d,v)=>d>flight.front-.135&&d<flight.back+.034&&v<flight.south+.437&&v>flight.north-.403;
export const inDining=(x,z)=>x>=diningShell.x-diningShell.w/2&&x<=canteen.x&&Math.abs(z-canteen.z)<=diningShell.d/2;
export const inGateApproach=(x,z)=>x>westGate.x&&x< -159&&Math.abs(z-westGate.z)<3.57;
export const onWestRoad=(x,z)=>x>westGate.x-18&&x< -104&&Math.abs(z-westGate.z)<4.48;

export function mealLocation({x,z,level}){
  if(onWestRoad(x,z))return x< -158?'校园西门':'食堂南侧';
  const floor=diningFloor(x,z,level);
  if(floor)return inDiningStair(canteen.x-x,z-canteen.z)?'食堂楼梯':floor+'F · 食堂';
}

// The baked ground mask still contains the unbroken fence and a tree.
export function westPass(x,z){
  const dx=x-westGate.x,v=Math.abs(z-westGate.z);
  if(Math.abs(dx)<.73&&v<4.12)return v<westGate.half-.31;
  if(dx>.7&&dx<6.42&&v<2.98)return true;
}

// Before both storeys were fitted, only the north room was upstairs.
// Preserve those floor-less URLs, including views halfway up the stair.
export function diningFloor(x,z,level){
  if(!inDining(x,z))return;
  const d=canteen.x-x,v=z-canteen.z;
  if(inDiningStair(d,v))return d<floorChange?1:2;
  if(level===1||level===2)return level;
  return v<=flight.north+.037&&d<22.12?2:1;
}
export function diningStep(pose,x,z){
  if(inDining(x,z)){
    if(!inDining(pose.x,pose.z))return 1;
    const from=diningFloor(pose.x,pose.z,pose.level);
    const to=diningFloor(x,z,from);
    // Only the middle landing may change storey. No entry through the
    // back of the stair or through the wall directly above its doorway.
    if(to!==from&&!inDiningStair(canteen.x-pose.x,pose.z-canteen.z))return 0;
    return to;
  }
  if(inDining(pose.x,pose.z))return 2;
}

// Interpolate through tread centres. Blend across each actual side edge
// over one foot span so stepping sideways never climbs an invisible box.
function southHeight(offset,along){
  const {landing,tread}=southEntry;
  const u=Math.max(0,(along-landing)/tread+.5),i=Math.floor(u);
  const at=t=>{
    if(!t)return 0;
    const radius=Math.min(.25,southEntry.half-t.width/2);
    return t.top*clip(.5+(t.width/2-offset)/(2*radius));
  };
  const a=at(southTreads[i]),b=at(southTreads[i+1]);
  const fraction=clip((u-i)*(i===southTreads.length-1?2:1));
  return a+(b-a)*fraction;
}

export function diningHeight(x,z,level){
  const d=canteen.x-x,v=z-canteen.z;
  if(inDining(x,z)){
    if(inDiningStair(d,v))return canteen.y+stairElevation(d);
    return canteen.y+(diningFloor(x,z,level)===2?mealRise:0);
  }
  if(d<0&&x>=canteen.x&&x<=-99.91&&Math.abs(v)<5.55){
    return canteen.y*Math.min(1,(-99.91-x)/1.226,Math.max(0,(5.55-Math.abs(v))/.58));
  }
  if(z>=southFront&&z<=southFront+southRun&&Math.abs(d-centre)<southEntry.half){
    return southHeight(Math.abs(d-centre),z-southFront);
  }
}

// A walking body's radius is about 27 cm. Test the tabletop and four round
// stools separately so the corners of the cross aisles are not solid boxes.
function atTable(dx,dz){
  dx=Math.abs(dx);dz=Math.abs(dz);
  return dx<1.24&&dz<1.102&&(dx<table.w/2+.281||(dx-benchX)**2+(dz-benchZ)**2<(table.r+.27)**2);
}
function frontRoom(d,v){
  const a=Math.abs(v);
  if(d<1.25)return mealDoors.some(u=>Math.abs(v-u)<eastEntry.step/2-.337);
  if(d>18.68)return false;
  if(Math.hypot(d-2.042,a-11.244)<.663||Math.hypot(d-17.811,a-11.409)<.591)return false;
  if(Math.hypot(d-2.071,a-5.047)<.638)return false;
  if(Math.abs(a-7.165)<.876&&[6.18,9.67,13.16].some(t=>Math.abs(d-t)<.74))return false;
  if(v>10.931&&d<6.581&&d>3.348)return false;
  if(lunchTables.some(t=>atTable(d+t.x,v-t.z)))return false;
  return !(d>lineUp.start-.385&&d<lineUp.end+.318&&serviceWindows.some(p=>Math.abs(Math.abs(v-p)-lineUp.side)<.345));
}
function upperRoom(d,v){
  if(d<1.55||d>18.79)return false;
  if((v< -27.24||v> -17.649)&&[4.181,11.201,14.711].some(x=>Math.abs(x-d)<.626))return false;
  if(d<2.38&&(v< -27.07||v> -18.187))return false;
  return !upperTables.some(t=>atTable(d-t.d,v-t.v));
}

function stairPath(d,v){
  if(v>flight.south-.383)return Math.abs(d-flight.lower.d)<flight.lower.w/2-.32;
  if(v<flight.north+.457)return Math.abs(d-flight.upper.d)<flight.upper.w/2-.333;
  if(d>flight.back-.386)return Math.abs(v-flight.mid)<flight.exit/2-.352;
  return d>flight.front+.419;
}
function diningPath(d,v,level){
  if(inDiningStair(d,v))return stairPath(d,v);
  const half=diningShell.d/2;
  if(d>centre+diningShell.w/2-.522||v< -half+.4795)return false;
  if(v>half-.4595)return level===1&&Math.abs(d-centre)<clearSouth/2-.2395;
  if(level===1){
    if(v<flight.north-.003&&v>flight.north-.403&&d<22.31)return false;
    if(v<flight.south+.437&&v>=flight.north-.003&&d<22.31)return false;
    if(v> -flight.south-.437&&v< -flight.south+.403&&d<22.31)return Math.abs(d-passage.d)<passage.w/2-.39;
    if(d<=22.31&&v<=-flight.south-.437&&v>=flight.south+.437)return frontRoom(d,v);
  }else{
    // The short wall at the head of the stairs continues past the west
    // doorway to the main aisle. Walk around its end to the east tables.
    if(d<22.36&&Math.abs(v-flight.south)<.437)return false;
    if(v<flight.north-.003&&d<22.31)return v<=flight.north-.403&&upperRoom(d,v);
    if(d<22.31&&v<flight.north+.457)return false;
    if(v<flight.south+.437&&v>=flight.north-.003&&d<=flight.front-.135)return false;
    if(d>=flight.back+.034&&d<flight.back+.404&&v<flight.south+.437&&v>=flight.north-.003)return Math.abs(v-flight.mid)<flight.exit/2-.352;
  }
  if(d<1.39)return false;
  for(const a of diningAreas){
    if(a.level!==level)continue;
    const [l,r,n,s]=a.rect;
    if(d<l-1.25||d>r+1.25||v<n-1.12||v>s+1.12)continue;
    if(a.columns.some(t=>Math.abs(d-t.d)<.56&&Math.abs(v-t.v)<.56))return false;
    if(a.tables.some(t=>atTable(d-t.d,v-t.v)))return false;
  }
  return true;
}

export function diningWalk(x,z,level){
  if(x<diningShell.x-diningShell.w/2-.389||x>canteen.x+.679||
    z<diningShell.z-diningShell.d/2-.4125||z>southFront+southRun+.09)return;
  const d=canteen.x-x,v=z-canteen.z,offset=Math.abs(x-diningShell.x);
  if(z>southFront){
    if(Math.abs(offset-southEntry.piers)<.522&&Math.abs(z-southFront-southEntry.offset)<.52)return false;
    if(z<=southFront+.42)return offset<clearSouth/2-.2395;
    if(z<southFront+1.08)return true;
    return;
  }
  if(d<0&&Math.abs(v)>4.64)return;
  if(d<0)return mealDoors.some(u=>Math.abs(v-u)<eastEntry.step/2-.337);
  if(!inDining(x,z)||level!==undefined&&level!==1&&level!==2)return false;
  return diningPath(d,v,diningFloor(x,z,level));
}

export const mealStarts=[
  {id:'east',label:'食堂东门',view:{x:-94.9,z:canteen.z,yaw:-Math.PI/2,pitch:.1,fov:73}},
  {id:'south',label:'食堂南门',pin:[diningShell.x,westGate.z],view:{x:diningShell.x,z:westGate.z+3.54,yaw:0,pitch:.145,fov:69}},
  {id:'west',label:'去校园西门',view:{x:diningShell.x,z:westGate.z,yaw:-Math.PI/2,pitch:.012,fov:70}},
  // Leave both piers clear of the movement buttons on portrait screens.
  {id:'outside',label:'从西门回校',pin:[westGate.x,westGate.z],view:{x:westGate.x-13.9,z:westGate.z,yaw:Math.PI/2,pitch:.017,fov:69}}
];
