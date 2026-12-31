import {flight,passage,table} from './buildings/dining.js?v=46';
// Furniture, signs and circulation beyond the photographed east room.
// Each sector is a separate instance batch, using the same plan as walking.
import {canteen,benchX,benchZ,centre} from './dining-plan.js?v=47';
import {columnCover} from './meal-wing.js?v=47';
import {sign,tiles} from './classroom-art.js?v=47';
import {half,steel,ivory,oak,iron,pine,gold,railCeiling} from './room-craft.js?v=47';

let paving;
function room(kit,l,r,n,s,h){
  const {box,panel}=kit;
  const w=r-l,d=s-n,nx=Math.round(w/6.1)||1,nz=Math.round(d/6.1)||1;
  const dx=w/nx,dz=d/nz;
  box(0x999888,-(l+r)/2,-.098,(n+s)/2,w,.185,d);
  // Reuse a small tiled sheet rather than allocating a hall-sized canvas.
  paving??=tiles(6.1,6.1);
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    panel(paving,-l-(i+.5)*dx,0,n+(j+.5)*dz,dx,dz,0,-half);
  }
  railCeiling(kit,l,r,n,s,h,Math.ceil(w/5.3),Math.ceil(d/5.2),true);
}

// Simpler hardware on the repeated tables. Same footprint, eye height,
// visible round seats and triangular braces as in the original room.
function setting({box,rod,metal,stage,contact},{d,v},i){
  const x=-d;
  contact(x,0,v,2.82,2.46);
  box(0x9fa9a5,x,.718,v,table.w-.002,.054,table.d);
  box(0xfffdf7,x,.752,v,table.w+.006,.044,table.d+.008);
  for(const side of [-1,1]){
    const z=v+side*benchZ;
    metal(iron,x,.111,z,1.62,.076,.083);
    metal(steel,x,.405,z,.092,.59,.092);
    for(const k of [-1,1]){
      const u=x+k*benchX;
      box(0x363f42,u,.035,z,.145,.07,.114);
      metal(iron,u,.267,z,.072,.31,.072);
      metal(steel,x+k*.37,.41,z,.073,.679,.079,0,0,k*.546);
      rod(0xba4716,.211,[u,.395,z],[u,.434,z]);
      rod(i%3?0xf08119:0xe97319,table.r,[u,.434,z],[u,.473,z]);
    }
  }
  if(i%3!==1){
    box(0x48625e,x,.814,v,.129,.081,.192);
    box(ivory,x,.869,v,.074,.031,.095,0,0,-.09);
  }
  if(i%4===2)stage('meal',()=>{
    const u=x+(i%3?.166:-.166),z=v+(i%7>2?.45:-.45);
    metal(steel,u,.795,z,.371,.041,.537);
    box(0xebeee8,u,.818,z,.324,.015,.489);
    rod(ivory,.107,[u,.821,z-.079],[u,.932,z-.079]);
    rod(i%3?0xc69e5e:0x8d5a32,.092,[u,.932,z-.079],[u,.937,z-.079]);
    for(const s of [-1,1])box(oak,u,.837,z+.112+s*.014,.271,.012,.012);
  });
}

function board({rod,box,panel,light},d,v,h,front,back,turn=false){
  const w=3.46,y=3.05,a=turn?half:0;
  for(const k of [-1,1]){
    const x=-d+(turn?0:k*1.364),z=v+(turn?k*1.364:0);
    rod(iron,.014,[x,h,z],[x,y+.309,z]);
    panel(sign(k===1?front:back,'#1c534c'),-d+(turn?k*.092:0),y,
      v+(turn?0:k*.092),w-.068,.612,k===1?a:a+Math.PI);
  }
  box(iron,-d,y,v,w,.678,.176,0,a);
  light(-d,y-.344,v,w-.11,.021,.137,0,a);
}
function stripe({box},x,z,w,d,along){
  for(const k of [-1,1])for(const [offset,c,t] of [[1.565,pine,.082],[1.649,gold,.028]]){
    box(c,x+(along?k*offset:0),.0018,z+(along?0:k*offset),along?t:w,.003,along?d:t);
  }
}
function backWall({box,timber,panel},n,s,h,up){
  const v=(n+s)*.5;
  box(ivory,-21.885,h/2,v,.272,h,s-n);
  box(0x9dbab0,-22.026,.563,v,.071,1.122,s-n);
  box(iron,-22.042,.107,v,.064,.21,s-n);
  timber(oak,-22.042,1.154,v,.1,.068,s-n);
  const lines=up?['二 层 餐 厅','楼 梯   →']:['←   北 窗 餐 区','粒 粒 皆 辛 苦','南 门   →'];
  for(const [i,line] of lines.entries()){
    const z=n+(i+.5)*(s-n)/lines.length;
    timber(oak,-22.063,2.344,z,.106,.87,3.612);
    panel(sign(line,i===1&&!up?'#894431':'#20554a'),-22.123,2.344,z,3.51,.749,-half);
  }
}
export function buildDiningArea(kit,area){
  const {rect,tables,columns,level}=area,[l,r,n,s]=rect;
  const up=level===2,h=up?5.018:canteen.height;
  room(kit,l,r,n,s,h);
  for(const {d,v} of columns)columnCover(kit,-d,v,h);
  tables.forEach((t,i)=>setting(kit,t,i));
  const {box}=kit;
  if(l===22){
    // This aisle wraps around the two serveries. At the stair head the
    // floor continues right to the top tread, outside the north room.
    if(up)room(kit,flight.back,22,flight.north-.003,flight.south+.007,h);
    backWall(kit,up?n:-16.68,up?-16.68:12.2,h,up);
    stripe(kit,-centre,0,0,57.12,true);
    for(const v of [-14.35,14.35])stripe(kit,-40.124,v,22.73,0,false);
    board(kit,centre,16.6,h,up?'楼梯 ↑    东区 →':'北区 ↑    窗口 →',up?'南窗 ↑    东区 ←':'南门 ↑    东门 ↖');
    board(kit,centre,-12.4,h,up?'楼梯 →    窗口 →':'北区 ↑    西区 ←',up?'南窗 ↑    东区 ←':'南门 ↑    窗口 ↖');
  }else if(up){
    box(ivory,-1.785,h/2,flight.south,1.923,h,.182);
    box(ivory,-20.442,h/2,flight.south,3.164,h,.182);
    // The return aisle from the upper east room opens past the stair wall.
    board(kit,20.07,0,h,'西区 ↑    楼梯 ↖','东区 ↑    南窗 →',true);
  }else if(n>0){
    stripe(kit,-passage.d,14.44,0,4.38,true);
    board(kit,20.56,14.39,h,'南门 ←    西区 ↑','窗口 ↖    东门 ↖',true);
  }else{
    box(ivory,-11.443,h/2,flight.north,21.127,h,.167);
    box(0x9dbab0,-11.443,.56,-16.767,21.127,1.12,.082);
    box(iron,-11.443,.11,-16.81,21.127,.22,.041);
    board(kit,20.36,-18.34,h,'北 窗 餐 区','西区 ↑    南门 ←',true);
  }
}
