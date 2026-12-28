// Positions are measured from the same chairs, stairs, thresholds and sports
// grounds as the first-person walker. No student is tied to a real person.
import {routes} from './routes.js?v=11';
import {currentRoom,inHall,desks,wings,elevation,seatedAt,fittings} from './classroom-layout.js?v=35';
import {library,canteen,commonSeats,lunchTables,benchX,benchZ,serviceWindows} from './commons-layout.js?v=32';

const half=Math.PI/2;
const mix=(a,b,u)=>a+(b-a)*u;
export function ramp(t,a,b){
  const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return u*u*(3-2*u);
}
const between=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d));

// A short eased start and stop with a constant walking speed in between.
// At a corner the pivot can turn while the planted foot stays in place.
function along(t,points){
  const j=points.findIndex(v=>v[0]>t);
  const [a,x,z,yaw]=points[j-1], [b,u,v,end]=points[j];
  const h=(t-a)/(b-a),w=Math.min(.29,.17/(b-a));
  const r=Math.min(h,1-h,w);
  const k=(r*r/(2*w)+Math.max(0,h-w)-Math.max(0,h-1+w))/(1-w);
  const f=h>1-w?1-r*r/(2*w*(1-w)):k;
  return {x:mix(x,u,f),z:mix(z,v,f),yaw:mix(yaw,end,ramp(h,0,1)),vx:(u-x)*r/w/(b-a)/(1-w),vz:(v-z)*r/w/(b-a)/(1-w),
    speed:Math.hypot(x-u,z-v)/(b-a)*r/w/(1-w)};
}

export const readers=commonSeats.filter(s=>s.id==='library');
export const diners=commonSeats.filter(s=>s.id==='canteen');
const bookOrder=[2,6,4,8,1,11,9,13];
const classes=[0,7,16,28,3,14,22,25,5,9,26,31,10,24,17,8,33,1,20,29,12,34,15,11,21,18,30,4];
const classSizes={lesson:26,break:12,arrival:8,lunch:2,rest:4,library:7,
  sports:3,dinner:2,evening:21,free:3};
const readingSizes={lesson:2,break:4,lunch:2,rest:6,library:8,sports:3,evening:4,free:3};
const service=lunchTables[15];
const served={x:canteen.x+service.x-benchX,z:canteen.z+service.z-benchZ};
const kitchenSeat=diners.find(s=>Math.hypot(s.eye.x-served.x,s.eye.z-served.z)<.01);
function deskRank(bay,level,i){
  // Keep the rear door and some window seats open on every floor.
  const shift=(level-2+bay.number-1+Number(!bay.east)+6)%6;
  return classes.indexOf(i-i%6+(i%6+shift)%6);
}
export function deskOccupied(day,bay,level,i){
  const rank=deskRank(bay,level,i);
  return rank>=0&&rank<(classSizes[day.phase]||0);
}

// Dining seats are indexed by the real table, then by side and bench.
function plate(i,k,s){return (i*11+s*5+k*3)%5===0||i===3&&k>0}
const tablePlaces=diners.map((seat,n)=>{
  const side=n>=36?1:-1,i=Math.floor(n%36/2),s=n%2?1:-1;
  return {seat,i,side,s,plate:plate(i,side,s),bowl:(i+3+s)%3===0};
});
const dining=tablePlaces.filter(({i,s,side,seat,plate})=>seat!==kitchenSeat&&
  seat!==diners[0]&&(plate||(i*5+s*2+side+9)%7<=1));

function samePlace(a,b){
  return a===b||a.eye.x===b.eye.x&&a.eye.z===b.eye.z;
}
export function commonOccupied(day,seat){
  if(!seat)return false;
  if(seat.id==='library'){
    const rank=bookOrder.indexOf(readers.findIndex(r=>samePlace(r,seat)));
    return rank!==-1&&rank<(readingSizes[day.phase]||0);
  }
  return day.meal&&(samePlace(seat,kitchenSeat)||dining.some(d=>samePlace(d.seat,seat)));
}

function teaching(emit,day,t,view){
  const {phase}=day;
  const {x,z,level=2}=view;
  const here=currentRoom(x,z),floor=elevation(level);
  const hall=inHall(x,z,level);
  if(!here&&!hall&&!(z>66&&z<85&&x> -71&&x<44))return;
  const pause=phase==='break',count=classSizes[phase]||0;
  if(count){
    for(const b of wings){
      // Only build the room you are in, or the nearest rooms visible through
      // the corridor doors. The same seating plan is used to offer vacancies.
      if(here?b!==here:Math.abs(b.x-x)>7.3||Math.abs(z-b.dz-64.5)>10.8)continue;
      const seed=level*157+b.number*47+Number(b.east)*23,size=fittings(b,level);
      desks.forEach((d,i)=>{
        if(!deskOccupied(day,b,level,i))return;
        const seat=seatedAt(i,b,level),id=seed+i;
        const pair=pause&&i%6<2;
        const kind=pair?'talk':i%3===0||i%4===2?'read':'write';
        emit({id,kind,x:seat.x+.021,y:floor,z:seat.z,yaw:-half,indoor:true,
          seated:size.seat,desk:size.height,seat,listen:phase==='lesson',turn:pair?(i%2?-1:1):0});
      });
      if(phase==='lesson'||pause){
        const a=t+seed*.2;
        const u=.5-.5*Math.cos(.48*a);
        emit({id:seed+45,kind:pause?'wipe':'teach',staff:!pause,indoor:true,
          x:b.dx+(pause?1.835:1.858),z:b.dz+(pause?62.89+.43*u:65.96+.15*u),
          y:floor+.136,yaw:pause?-half:half+Math.PI*between(a%14,5,7,10,12),point:between(a%14,7,7.76,9.33,10)});
      }
    }
  }
  if(!['break','arrival','departure','lunch','sports','library'].includes(phase))return;
  // Two classmates pause opposite each other beside a display. Walking
  // lanes keep clear of them and of the two open leaves at each door.
  for(const b of wings){
    if(Math.abs(x-b.x)>12.5||Math.abs(z-b.dz-57)>11)continue;
    const n=b.number+(b.east?0:4),seed=900+8*n+100*level;
    const add=(id,kind,u,v,yaw,speed=0)=>emit({id:seed+id,kind,x:b.dx+u,z:b.dz+v,y:floor,
      yaw,speed,indoor:true,bag:phase==='arrival'||phase==='departure'});
    if(pause){
      add(1,'talk',4.551,55.79,1.31);
      add(2,'talk',5.655,55.96,-1.85);
      add(3,'read',7.313,55.59,-.83);
    }
    const walk=(q,v,id)=>{
      const k=q%14;
      const route=along(k,[[0,1.97,v,half],[6,9.15,v,half],[7,9.15,v,-half],
        [13,1.97,v,-half],[14,1.97,v,half]]);
      add(id,'walk',route.x,route.z,route.yaw,route.speed);
    };
    walk(t+n*2.6,57.16,4);
    if(pause||phase==='departure')walk(t+6.75+n*2.6,58.82,5);
  }
}

// Fetch a book, turn towards the doorway, go up to the counter and return.
// The moving volume in the student's hands is derived from this same clock.
const circulation=[
  [0,-6.093,8.69,-half],[4.5,-6.093,8.69,-half],[5.32,-6.093,8.69,1.78],
  [6.89,-4.58,8.36,1.78],[7.54,-4.58,8.36,Math.PI],
  [11.78,-4.58,3.24,Math.PI],[12.52,-4.072,2.602,2.61],[14.12,-4.072,.039,Math.PI],
  [14.81,-4.072,.039,1.5*Math.PI],[19.2,-4.072,.039,1.5*Math.PI],
  [19.86,-4.072,.039,Math.PI*2],[21.76,-4.072,2.785,Math.PI*2],[22.45,-4.58,3.32,Math.PI*2],
  [26.18,-4.58,8.36,Math.PI*2],[27,-4.58,8.36,1.5*Math.PI],
  [28.68,-6.093,8.69,1.5*Math.PI],[31,-6.093,8.69,1.5*Math.PI]
];
function reading(emit,day,t){
  const count=readingSizes[day.phase]||0,u=t%31;
  if(!count)return;
  for(const index of bookOrder.slice(0,count)){
    const {eye}=readers[index],stool=index>=10;
    emit({id:1700+index,kind:'read',...eye,y:library.y+(stool?0:.033),indoor:true,
      seated:stool?.546:.478,desk:stool?.904:.779,seat:eye});
  }
  // Both sides of the loan desk use the same slide and stamp cycle.
  const slide=count>=4?between(u,15.95,16.57,17.41,17.99):0;
  if(count>=4){
    const p=along(u,circulation);
    emit({...p,id:1731,kind:'borrow',indoor:true,x:p.x+library.x,z:p.z+library.z,y:library.y,
      take:between(u,.74,1.68,2.26,3.72),carry:between(u,1.72,2.17,29.13,29.67),
      handover:between(u,14.82,15.95,17.99,18.88),slide,replace:between(u,28.83,29.51,29.86,30.86)});
    emit({id:1734,kind:'shelve',indoor:true,x:-128.76,z:130.71,y:library.y+.013,yaw:-half});
  }
  if(day.regular){
    emit({id:1730,kind:'librarian',indoor:true,staff:true,x:library.x-5.63,
      y:library.y,z:library.z+.041,yaw:half,slide,stamp:between(u,16.59,16.92,17.06,17.34)*slide});
  }
}

// The table is approached from the end, along +Z between the fixed seat
// and the near corner. Carry and sitting are continuous through the loop.
const counterPath=[
  [0,-18.53,3.09,-half],[2.4,-18.53,3.09,-half],
  [3.19,-18.53,3.09,-Math.PI],[4.39,-18.53,2.11,-Math.PI],
  [5.16,-18.53,2.11,-3*half],[8.72,-14.78,2.11,-3*half],
  [9.87,-14.51,1.364,-3.19],[10.84,-13.906,1.364,-3*half],
  [12.38,-13.906,2.403,-3*half],[27.22,-13.906,2.403,-3*half],
  [28.49,-13.906,1.364,-3*half],[29.84,-14.716,1.364,-half],
  [31.59,-14.716,3.09,-.25],[32.33,-14.716,3.09,-half],
  [35.93,-18.53,3.09,-half],[38,-18.53,3.09,-half]
];
export function lunchWalk(t){
  const u=t%38,p=along(u,counterPath),sit=between(u,12.53,13.82,25.92,27.18);
  return {...p,id:1894,kind:'serve',indoor:true,x:p.x+canteen.x,y:canteen.y,z:p.z+canteen.z,
    sit,seated:.476,desk:.774,seat:kitchenSeat.eye,
    carry:1-sit,tray:true,
    reach:1-between(u,1.04,1.88,36.41,37.31),eat:between(u,13.87,14.25,25.24,25.83)};
}

function diningRoom(emit,day,t){
  if(!day.meal)return;
  for(const [j,{seat,plate,bowl}] of dining.entries()){
    const {eye}=seat;
    emit({id:1800+j,...eye,y:canteen.y,kind:'eat',indoor:true,seated:.476,desk:.774,seat:eye,
      plate,bowl:plate&&bowl});
  }
  emit(lunchWalk(t));
  for(const [n,z] of serviceWindows.entries()){
    emit({id:1911+n,staff:true,kind:'cook',x:canteen.x-20.456,z:canteen.z+z-.1,
      y:canteen.y,yaw:half,indoor:true});
    if(n===1)continue;
    for(let i=0;i<(n===3?2:4);i++){
      const a=t-i*.45-n*2.1;
      emit({id:1920+n*4+i,kind:i===0?'order':'wait',x:canteen.x-18.478+.889*i+.109*Math.sin(a*.86),
        y:canteen.y,z:canteen.z+z+.21*Math.sin(i*3+n*6.7),indoor:true,
        yaw:-half+.13*Math.cos(i*1.47),pace:a});
    }
  }
}

function grounds(emit,day,t){
  const {phase,wet}=day;
  const rush=phase==='arrival'||phase==='departure';
  for(const [i,route] of routes.entries()){
    const p=route(t);
    const sport=i>=15&&i<=21;
    if(sport&&!day.play)continue;
    if(!sport&&!rush){
      if(wet&&!p.speed)continue;
      if((phase==='lesson'||phase==='evening'||phase==='rest')&&i!==11&&i!==28)continue;
      if(phase==='free'&&i%3)continue;
      if(day.meal&&i<=5)continue;
    }
    if(wet&&i%2===1)continue;
    emit({id:i,kind:p.speed?'walk':'talk',...p,bag:rush&&!sport,umbrella:day.rain&&!sport});
  }
  if(!day.play)return;
  // Court one. A pair practise, leaving the rack and the painted sideline open.
  emit({id:2011,kind:'dribble',x:141.92,y:.052,z:34.12,yaw:-half+.325});
  emit({id:2012,kind:'defend',x:139.92,y:.052,z:34.37+.42*Math.sin(t*1.39),yaw:half});
  emit({id:2013,kind:'talk',x:140.85,y:.052,z:30.19,yaw:.8});
  emit({id:2014,kind:'talk',x:141.97,y:.052,z:30.68,yaw:-1.93});
  const turn=(t%4.8)/2.4;
  for(const s of [-1,1]){
    const local=(turn+(s>0?1:0))%2;
    emit({id:s<0?2021:2022,kind:'pass',x:120.8+s*2.89,y:.044,z:-24.35,
      yaw:-s*half,kick:between(local,.0,.088,.125,.27),swing:local});
  }
}

// Keep the pass outside both pairs of boots. Each leg of the pass decelerates
// on the grass. One ball, regardless of which player is kicking it.
export function footballAt(t){
  const leg=t/2.4%2,u=leg%1;
  const f=Math.min(1,Math.max(0,(u-.096)/.8));
  const distance=2*2.395*f*(1.35-.35*f);
  return {x:120.8+(leg<1?1:-1)*(distance-2.395),y:.155,z:-24.35,roll:(leg<1?-distance:distance-4.79)/.111};
}

export function campusCast(day,t,view,reserved){
  if(day.phase==='quiet')return [];
  const result=[];
  const emit=p=>{
    if(p.seat&&reserved&&Math.abs(p.y-reserved.floor)<.2&&
      Math.hypot(p.seat.x-reserved.x,p.seat.z-reserved.z)<.1)return;
    const dx=view.x-p.x,dz=view.z-p.z;
    if(dx*dx+dz*dz>96*96)return;
    result.push(p);
  };
  if(Math.abs(view.x+13)<84&&Math.abs(view.z-62)<28)teaching(emit,day,t,view);
  if(Math.hypot(view.x+123,view.z-120)<33)reading(emit,day,t);
  if(Math.hypot(view.x+114,view.z+13)<37)diningRoom(emit,day,t);
  grounds(emit,day,t);
  return result;
}
