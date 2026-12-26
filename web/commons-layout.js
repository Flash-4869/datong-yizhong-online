// Metres relative to the actual east thresholds. Both reconstructions occupy
// only part of the existing buildings. Perimeters remain solid on all sides
// except the same open door leaves used to build the scene.
export const library={id:'library',x:-118.834,y:4.4,z:110.2,depth:7.32,height:3.86};
export const canteen={id:'canteen',x:-103.339,y:.371,z:-13.098,depth:21.66,height:4.986};
export const rotunda={x:-123-library.x,z:131-library.z,r:7.24};
export const readingSeats=[-2.4,-1.2,0,1.2,2.4];
export const stacks=[-4.18,-6.06];
export const lunchTables=[-6.18,-9.67,-13.16].flatMap(x=>
  [-8.6,-5.73,-2.86,2.86,5.73,8.6].map(z=>({x,z})));
export const serviceWindows=[7.95,2.65,-2.65,-7.95];
export const chairOffset=i=>1.013+i%3*.038;
export const windowStools=Array.from({length:5},(_,i)=>5.715+i*1.315);
export const benchX=.746,benchZ=.457;
export const commonSeats=[];
function seat(room,x,z,side,aisle){
  const eye={x:room.x+x,y:1.19,z:room.z+z,yaw:-side*Math.PI/2,pitch:-.288,fov:67};
  commonSeats.push({id:room.id,eye,stand:{x:room.x+aisle,z:eye.z}});
}
for(const side of [-1,1]){
  readingSeats.forEach((z,i)=>seat(library,rotunda.x+chairOffset(i)*side,rotunda.z+z,side,rotunda.x+1.91*side));
  for(const {x,z} of lunchTables)for(const dir of [-1,1]){
    seat(canteen,x+benchX*side,z+benchZ*dir,side,x+1.566*side);
  }
}
for(const z of windowStools)seat(library,-2.765,z,-1,-3.698);
export function commonSeatAt(x,z,range=1.074,available){
  const id=insideCommons(x,z);
  if(!id)return;
  let choice;
  for(const seat of commonSeats){
    if(seat.id!==id)continue;
    const d=Math.hypot(x-seat.eye.x,z-seat.eye.z);
    if(d<range&&(!available||available(seat))){range=d;choice=seat}
  }
  return choice;
}
export function savedCommonSeat(view,id){
  if(!view||Math.abs(view.y-1.19)>.001)return;
  const seat=commonSeatAt(view.x,view.z,.001);
  if(seat&&seat.id===id)return seat.stand;
}

export const roomVisits={
  library:[
    {label:'借阅台',x:-120.784,z:111.64,yaw:-1.12,pitch:-.084,fov:71},
    {label:'圆厅阅览区',x:-121.162,z:126.465,yaw:-2.735,pitch:-.077,fov:68}
  ],
  canteen:[
    {label:'用餐区',x:-107.695,z:-15.577,yaw:-1.204,pitch:-.114,fov:68},
    {label:'打饭窗口',x:-117.83,z:-12.37,yaw:-1.95,pitch:-.057,fov:68}
  ]
};

export function insideCommons(x,z){
  const u=x-library.x,v=z-library.z;
  if((u<=0&&u>=-library.depth&&v>=-7.28&&v<=14.9)||
    Math.hypot(u-rotunda.x,v-rotunda.z)<rotunda.r)return library.id;
  if(x<=canteen.x&&x>canteen.x-canteen.depth&&Math.abs(z-canteen.z)<12.21)return canteen.id;
}

function libraryPath(x,z){
  const v=Math.abs(z),dx=x-rotunda.x,dz=z-rotunda.z;
  if(z>13.2){
    const r=Math.hypot(dx,dz);
    if(dz< -5.63)return Math.abs(dx)<1.844;
    if(r>6.63||dx< -1.98&&r>5.77)return false;
    // Paired chairs flank the long table. Keep a continuous outer aisle.
    return Math.abs(dx)>1.64||Math.abs(dz)>3.474;
  }
  // Two flights terminate at the same platform. The centre post remains.
  if(x>.61){
    if(x>3.1||v>5.8)return;
    return v<5.14&&Math.hypot(x-1.12,z)>.48&&Math.abs(v-4.1)>.49;
  }
  if(x> -1.24)return v>.43&&v<1.53;
  if(x< -6.58||z< -6.83)return false;
  if(x> -1.96&&v>3.72)return false;
  if(x< -4.19&&v<2.558)return false;
  if(x<=-3.36&&stacks.some(p=>Math.abs(z-p)<.587))return false;
  if(z>3.02&&z<12.82&&x< -6.225)return false;
  if(z>4.74&&z<11.89&&x> -3.39)return false;
  return true;
}

function diningPath(x,z){
  const v=Math.abs(z);
  if(x>.689)return;
  if(x> -1.25)return v<.593;
  if(x< -18.818||v>11.768)return false;
  if(x> -2.96&&Math.abs(v-5.006)<1.019)return false;
  if(lunchTables.some(t=>Math.abs(x-t.x)<1.31&&Math.abs(z-t.z)<1.121))return false;
  if(x< -15.31&&x> -18.534&&serviceWindows.some(p=>Math.abs(Math.abs(z-p)-1.277)<.345))return false;
  return true;
}

// Outside these footprints the original GLB mask and the other entrances
// retain control. An overlap with a room on the map alone never grants access.
export function commonsPath(x,z){
  if(x< -115.67&&x> -131.6&&z>102.32&&z<139.02)return libraryPath(x-library.x,z-library.z);
  if(x< -102.66&&x> -125.52&&Math.abs(z-canteen.z)<12.66)return diningPath(x-canteen.x,z-canteen.z);
}

export function commonsHeight(x,z){
  if(x< -115.6&&x> -131.6&&z>102.32&&z<139.02&&insideCommons(x,z)===library.id)return library.y;
  const v=Math.abs(z-canteen.z);
  if(x<canteen.x&&x> -125.52&&v<12.66)return canteen.y;
  if(x<=-99.91&&x>=canteen.x&&v<5.55){
    return canteen.y*Math.min(1,(-99.91-x)/1.226,Math.max(0,(5.55-v)/.58));
  }
}
