// Metres from the existing east doors. d increases westwards, v southwards.
// The central south exit and its link to the campus west gate come from
// alumni recollection. The bays, seating and widths are illustrative.
export const canteen={id:'canteen',x:-103.339,y:.371,z:-13.098,depth:21.66,height:4.986};
export const diningShell={x:-130,z:canteen.z,w:51.562,d:58.399};
export const centre=+(canteen.x-diningShell.x).toFixed(3);
export const southFront=diningShell.z+diningShell.d/2;
export const westGate={x:-168,z:20.88,half:3.17};
export const mealRise=5.61;
export const mealDoors=[-1.86,0,1.86];
export const serviceWindows=[7.95,2.65,-2.65,-7.95];
export const benchX=.746,benchZ=.457;
export const lunchTables=[-6.18,-9.67,-13.16].flatMap(x=>
  [-8.6,-5.73,-2.86,2.86,5.73,8.6].map(z=>({x,z})));
export const upperTables=[4.18,7.69,11.2,14.71].flatMap(d=>[-19.56,-25.33].map(v=>({d,v})));
const grid=(cols,rows)=>cols.flatMap(d=>rows.map(v=>({d,v})));
const eastRows=[4.2,7.8,11.4,15,18.6,22.2];
const westRows=[30.7,34.3,37.9,41.5,45.1,48.7];
// Leave the whole central north-south aisle and the cross aisles open.
const south=grid(eastRows,[18.55,21.65,24.75]);
const west=grid(westRows,[-24.75,-21.65,-18.55,-10.2,-7.1,-4,4,7.1,10.2,18.55,21.65,24.75]);
export const diningAreas=[
  {name:'南门餐区',level:1,rect:[.88,22,12.2,29.2],tables:south,columns:grid([4.2,11.4,18.6],[16.1])},
  {name:'北窗餐区',level:1,rect:[.88,22,-29.2,-16.68],tables:grid(eastRows.slice(0,5),[-25.62,-22.55,-19.48]),columns:[]},
  {name:'东侧餐区',level:2,rect:[.88,22,-12.2,29.2],tables:[...south,...grid(eastRows,[-9.2,-6,-2.8,2.8,6,9.2])],
    columns:grid([4.2,11.4,18.6],[0,16.1])},
  ...[1,2].map(level=>({name:'西侧餐区',level,rect:[22,52.44,-29.2,29.2],tables:west,
    columns:grid([30.7,41.5,48.7],[-16.1,-1.55,16.1])}))
];

const clip=t=>Math.max(0,Math.min(1,t));
export function stairElevation(d){
  return mealRise*.5*(clip((d-4.824)/4.875)+clip((d-11.149)/4.875));
}
export const inDiningStair=(d,v)=>d>2.63&&d<18.89&&v< -11.77&&v> -17.08;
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
  if(inDiningStair(d,v))return d<10.424?1:2;
  if(level===1||level===2)return level;
  return v<=-16.64&&d<22.12?2:1;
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

export function diningHeight(x,z,level){
  const d=canteen.x-x,v=z-canteen.z;
  if(inDining(x,z)){
    if(inDiningStair(d,v))return canteen.y+stairElevation(d);
    return canteen.y+(diningFloor(x,z,level)===2?mealRise:0);
  }
  if(d<0&&x>=canteen.x&&x<=-99.91&&Math.abs(v)<5.55){
    return canteen.y*Math.min(1,(-99.91-x)/1.226,Math.max(0,(5.55-Math.abs(v))/.58));
  }
  if(z>=southFront&&z<=southFront+2.55&&Math.abs(d-centre)<4.8){
    return canteen.y*clip((southFront+2.55-z)/1.56)*clip((4.8-Math.abs(d-centre))/.9);
  }
}

// A walking body's radius is about 27 cm. Test the tabletop and four round
// stools separately so the corners of the cross aisles are not solid boxes.
function atTable(dx,dz){
  dx=Math.abs(dx);dz=Math.abs(dz);
  return dx<1.24&&dz<1.102&&(dx<.715||(dx-benchX)**2+(dz-benchZ)**2<.49**2);
}
function frontRoom(d,v){
  const a=Math.abs(v);
  if(d<1.25)return mealDoors.some(u=>Math.abs(v-u)<.593);
  if(d>18.68)return false;
  if(Math.hypot(d-2.042,a-11.244)<.663||Math.hypot(d-17.811,a-11.409)<.591)return false;
  if(Math.hypot(d-2.071,a-5.047)<.638)return false;
  if(Math.abs(a-7.165)<.876&&[6.18,9.67,13.16].some(t=>Math.abs(d-t)<.74))return false;
  if(v>10.931&&d<6.581&&d>3.348)return false;
  if(lunchTables.some(t=>atTable(d+t.x,v-t.z)))return false;
  return !(d>15.31&&d<18.534&&serviceWindows.some(p=>Math.abs(Math.abs(v-p)-1.277)<.345));
}
function upperRoom(d,v){
  if(d<1.55||d>18.79||v< -28.72)return false;
  if((v< -27.24||v> -17.649)&&[4.181,11.201,14.711].some(x=>Math.abs(x-d)<.626))return false;
  if(d<2.38&&(v< -27.07||v> -18.187))return false;
  return !upperTables.some(t=>atTable(d-t.d,v-t.v));
}

function stairPath(d,v){
  if(v> -12.59)return d>3.423&&d<4.813;
  if(v< -16.22)return d>16.47&&d<18.1;
  if(d>18.47)return Math.abs(v+14.429)<1.108;
  return d>3.184;
}
function diningPath(d,v,level){
  if(inDiningStair(d,v))return stairPath(d,v);
  if(d>51.92||v< -28.72)return false;
  if(v>28.74)return level===1&&Math.abs(d-centre)<2.02;
  if(level===1){
    if(v< -16.68&&v> -17.08&&d<22.31)return false;
    if(v< -11.77&&v>=-16.68&&d<22.31)return false;
    if(v>11.77&&v<12.61&&d<22.31)return d>7.01&&d<16.56;
    if(d<=22.31&&v<=11.77&&v>=-11.77)return frontRoom(d,v);
  }else{
    if(v< -16.68&&d<22.31)return v<=-17.08&&upperRoom(d,v);
    if(d<22.31&&v< -16.22)return false;
    if(v< -11.77&&v>=-16.68&&d<=2.63)return false;
    if(d>=18.89&&d<19.26&&v< -11.77&&v>=-16.68)return Math.abs(v+14.429)<1.108;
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
  if(x< -156.17||x> -102.66||z< -42.71||z>southFront+2.64)return;
  const d=canteen.x-x,v=z-canteen.z,offset=Math.abs(x-diningShell.x);
  if(z>southFront){
    if(Math.abs(offset-4.47)<.522&&Math.abs(z-southFront-2.18)<.52)return false;
    if(z<=southFront+.42)return offset<2.02;
    if(z<southFront+1.08)return true;
    return;
  }
  if(d<0&&Math.abs(v)>4.64)return;
  if(d<0)return mealDoors.some(u=>Math.abs(v-u)<.593);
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
