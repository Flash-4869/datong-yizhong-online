import {table} from './buildings/dining.js?v=46';
import {standSeats,inStands,seatRow} from './field-plan.js?v=47';
import {library,rotunda,readingSeats,stacks,chairOffset,windowStools,link,libraryStair,throughArchive,centre} from './buildings/library.js?v=47';
import {passageAt} from './passage-plan.js?v=47';
import {wingAt,wingSeats} from './wing-plan.js?v=47';
import {foyerAt,entryHeight,entryPath} from './entry-layout.js?v=47';
import {arena,tierSeats,tierHeight,buildingAt,buildingPath,buildingFloor,bookWing,archivePath,
  extendSeating,specialViews} from './indoor-plan.js?v=47';
import {canteen,lunchTables,benchX,benchZ,diningFloor,diningWalk,diningHeight,diningAreas} from './dining-plan.js?v=46';
export {canteen,lunchTables,serviceWindows,benchX,benchZ,mealDoors} from './dining-plan.js?v=46';

export {library,rotunda,readingSeats,stacks,chairOffset,windowStools};
export const commonSeats=[];
function seat(room,x,z,side,aisle,rows=commonSeats,level){
  const eye={x:room.x+x,y:1.19,z:room.z+z,yaw:-side*Math.PI/2,pitch:-.288,fov:67};
  const stand={x:room.x+aisle,z:eye.z};
  if(level)eye.level=stand.level=level;
  rows.push({id:room.id,eye,stand});
}
for(const side of [-1,1]){
  readingSeats.forEach((z,i)=>seat(library,rotunda.x+chairOffset(i)*side,rotunda.z+z,side,rotunda.x+1.91*side));
  for(const {x,z} of lunchTables)for(const dir of [-1,1]){
    seat(canteen,x+benchX*side,z+benchZ*dir,side,x+table.stand*side);
  }
}
for(const z of windowStools)seat(library,link.stool,z,-1,-3.698);
export const extensionSeats=extendSeating(library,canteen);
// Preserve the indices used by the existing lunch animation. New seats are
// selected by actual storey, including when two tables line up vertically.
export const diningSeats=[];
for(const {tables,level} of diningAreas)for(const {d,v} of tables){
  for(const side of [-1,1])for(const dir of [-1,1]){
    seat(canteen,-d+benchX*side,v+benchZ*dir,side,-d+table.stand*side,diningSeats,level);
  }
}
export const allSeats=commonSeats.concat(extensionSeats,diningSeats,wingSeats,tierSeats,standSeats);
const seatGrid=new Map();
const bucket=(x,z)=>Math.floor(x/3)*1000+Math.floor(z/3);
for(const seat of allSeats){
  const {x,z}=seat.eye;
  const key=bucket(x,z);
  if(!seatGrid.has(key))seatGrid.set(key,[]);
  seatGrid.get(key).push(seat);
}
export function commonSeatAt(x,z,range=1.074,available,level){
  const id=inStands(x,z)?'track':insideCommons(x,z,level);
  if(!id)return;
  const floor=diningFloor(x,z,level);
  let choice;
  const candidates=[];
  for(let i=Math.floor((x-range)/3);i<=Math.floor((x+range)/3);i++){
    for(let j=Math.floor((z-range)/3);j<=Math.floor((z+range)/3);j++){
      const row=seatGrid.get(i*1000+j);
      if(row)candidates.push(...row);
    }
  }
  for(const seat of candidates){
    if(seat.id!==id)continue;
    if(id==='track'&&seat.row!==seatRow(x))continue;
    if(id==='canteen'&&floor!==diningFloor(seat.eye.x,seat.eye.z,seat.eye.level))continue;
    if(id!=='canteen'&&(seat.eye.level??2)!==(level??2))continue;
    if(id==='hall'&&Math.abs(tierHeight(x-arena.x,z-arena.z)-
      tierHeight(seat.eye.x-arena.x,seat.eye.z-arena.z))>.115)continue;
    const d=Math.hypot(x-seat.eye.x,z-seat.eye.z);
    if(d<range&&(!available||available(seat))){range=d;choice=seat}
  }
  return choice;
}
export function savedCommonSeat(view,id){
  if(!view||Math.abs(view.y-1.19)>.001)return;
  const seat=commonSeatAt(view.x,view.z,.001,undefined,view.level);
  if(seat&&seat.id===id)return seat.stand;
}

export const roomVisits={
  ...specialViews,
  library:[
    {label:'借阅台',x:-120.784,z:111.64,yaw:-1.12,pitch:-.084,fov:71},
    {label:'圆厅阅览区',x:centre.x+1.838,z:centre.z-4.535,yaw:-2.735,pitch:-.077,fov:68},
    {label:'开架书库',x:-122.316,z:100.493,yaw:-1.054,pitch:-.084,fov:74},
    {label:'地方文献区',x:-132.436,z:90.725,yaw:-2.575,pitch:-.064,fov:70}
  ],
  canteen:[
    {label:'用餐区',level:1,x:-107.695,z:-15.577,yaw:-1.204,pitch:-.114,fov:68},
    {label:'打饭窗口',level:1,x:-117.83,z:-12.37,yaw:-1.95,pitch:-.057,fov:68},
    {label:'去二楼的楼梯',level:1,x:-107.373,z:-27.45,yaw:-1.563,pitch:.255,fov:69},
    {label:'二层用餐区',level:2,x:-120.834,z:-35.62,yaw:1.33,pitch:-.112,fov:73}
  ]
};

export function insideCommons(x,z,level){
  if(diningFloor(x,z,level))return canteen.id;
  level??=2;
  if(foyerAt(x,z,level))return;
  const room=wingAt(x,z,level);
  if(room)return room.zone;
  const passage=passageAt(x,z,level);
  if(passage)return passage.zone;
  if(level!==2)return;
  const wing=buildingAt(x,z,level);
  if(wing&&wing.d>=0)return wing.r.id;
  if(bookWing(library.x-x,z-library.z))return library.id;
  const u=x-library.x,v=z-library.z;
  if((u<=0&&u>=-library.depth&&v>=link.north+.004&&v<=14.9)||
    Math.hypot(u-rotunda.x,v-rotunda.z)<rotunda.r)return library.id;
}

function libraryPath(x,z){
  const v=Math.abs(z),dx=x-rotunda.x,dz=z-rotunda.z;
  if(z>rotunda.z-rotunda.r-.36){
    const r=Math.hypot(dx,dz);
    if(dz<1.61-rotunda.r)return Math.abs(dx)<1.844;
    if(r>rotunda.r-.61||dx< -1.98&&r>rotunda.r-1.47)return false;
    // Paired chairs flank the long table. Keep a continuous outer aisle.
    return Math.abs(dx)>1.64||Math.abs(dz)>3.474;
  }
  // Two flights terminate at the same platform. The centre post remains.
  if(x>.61){
    if(x>3.1||v>5.8)return;
    return v<5.14&&Math.hypot(x-libraryStair.pier,z)>.48&&Math.abs(v-libraryStair.offset)>.49;
  }
  if(x> -1.24)return v>.43&&v<link.entry.step-.33425;
  if(z<link.north+.454)return throughArchive(x);
  if(x< -6.58)return false;
  if(x> -1.96&&v>3.72)return false;
  if(x< -4.19&&v<2.558)return false;
  if(x<=-3.36&&stacks.some(p=>Math.abs(z-p)<.587))return false;
  if(z>3.02&&z<12.82&&x< -6.225)return false;
  if(z>4.74&&z<11.89&&x> -3.39)return false;
  return true;
}

// Outside these footprints the original GLB mask and the other entrances
// retain control. An overlap with a room on the map alone never grants access.
export function commonsPath(x,z,level){
  const meal=diningWalk(x,z,level);
  if(meal!==undefined)return meal;
  level??=2;
  const entry=foyerAt(x,z,level);
  if(entry)return entryPath(entry);
  const room=wingAt(x,z,level);
  if(room)return room.path;
  const passage=passageAt(x,z,level);
  if(passage)return passage.path;
  if(level!==2)return;
  const wing=buildingAt(x,z,level);
  if(wing)return buildingPath(wing);
  if(bookWing(library.x-x,z-library.z))return archivePath(library.x-x,z-library.z);
  if(x< -115.67&&x>centre.x-rotunda.r-1.36&&z>102.32&&z<centre.z+rotunda.r+.78){
    const path=libraryPath(x-library.x,z-library.z);
    if(path!==undefined)return path;
  }
  // A gap above a stair or the open court is not a second walkable
  // patch of the baked lawn. Its lower deck already owns the surface.
  if((x< -96&&z>86||x> -79&&x<51&&z>16&&z<36)&&
      (wingAt(x,z,1)||passageAt(x,z,1)))return false;
}

export function commonsHeight(x,z,level){
  const meal=diningHeight(x,z,level);
  if(meal!==undefined)return meal;
  level??=2;
  const entry=foyerAt(x,z,level);
  if(entry)return entryHeight(entry);
  const room=wingAt(x,z,level);
  if(room)return room.height;
  const passage=passageAt(x,z,level);
  if(passage)return passage.height;
  if(level!==2)return;
  const wing=buildingAt(x,z,level);
  if(wing)return buildingFloor(wing);
  if(bookWing(library.x-x,z-library.z))return library.y;
  if(x< -115.6&&x>centre.x-rotunda.r-1.36&&z>102.32&&z<centre.z+rotunda.r+.78&&insideCommons(x,z)===library.id)return library.y;

}

// Prefer stops on the current storey when the same floor plan is used twice.
export function nextVisit(place,x,z,level){
  const visits=roomVisits[place];
  if(!visits||insideCommons(x,z,level)!==place)return 0;
  let near=0,best=Infinity;
  visits.forEach((v,i)=>{
    const d=(v.x-x)**2+(v.z-z)**2+(place==='canteen'&&diningFloor(v.x,v.z,v.level)!==diningFloor(x,z,level)?4000:0);
    if(d<best){near=i;best=d}
  });
  return (near+1)%visits.length;
}
