// Continuous two-flight stairs. Each return is open from below, so one
// landing can be seen from both floors without a slab across the stair.
import {floorOf} from './buildings/staircases.js?v=47';
import {glazedBay} from './window-bays.js?v=39';
import {tiles,sign} from './classroom-art.js?v=46';
import {half,walnut,ivory,iron,steel,gold,wayThrough} from './room-craft.js?v=47';

let terrazzo;
const palettes={
  library:[0x29554b,'#204c43'],corridor:[0x2d6368,'#20575b'],boshi:[0x335974,'#224960'],
  'dorm-north':[0x3a5075,'#344b70'],'dorm-south':[0x2d5755,'#224842']
};
export function buildStaircase(kit,t){
  const {box,timber,rod,panel,light}=kit;
  const {zone,center:x,line,dir,width:w,length,foot,turn,roof,heights,opening}=t;
  const z=d=>line+dir*d,[color,ink]=palettes[zone],base=heights[0];
  const stone=0xcac7bb,band=0xd7c9af;
  const inside=dir>0?Math.PI:0;
  const lane=w/2-.103,step=(turn-foot)/t.steps;
  const end=z(length);
  terrazzo??=tiles(4,1.5);
  function landing(y,a,b){
    box(stone,x,y-.103,z((a+b)/2),w,.206,b-a);
    panel(terrazzo,x,y+.003,z((a+b)/2),w,b-a,0,-half);
    box(color,x,y-.096,z(a===0?b:a),w,.171,.026);
  }
  // Parallel rails, a centre return and a low rail along the wall.
  function railing(u,y0,y1,extra){
    const h=.935;
    const pos=(k,r=0)=>[x+u,y0+(y1-y0)*k+r,z(foot+(turn-foot)*k)];
    for(const k of [0,.25,.5,.75,1])rod(iron,.025,pos(k,-.067),pos(k,h));
    rod(walnut,.043,pos(0,h),pos(1,h));
    for(const v of [.39,.691])rod(steel,.014,pos(0,v),pos(1,v));
    if(extra)rod(walnut,.043,pos(1,h),[x,y1+h,z(turn)]);
  }
  function run(s,y0,y1){
    const rise=(y1-y0)/t.steps;
    const a=x+s*w/4;
    // Treads and risers rest on a thin inclined concrete stringer.
    const theta=-Math.atan2((y1-y0)*dir,turn-foot);
    box(0xa7a99f,a,(y0+y1)/2-.146,z((foot+turn)/2),lane,.186,Math.hypot(turn-foot,y1-y0),theta);
    for(let i=0;i<t.steps;i++){
      const h=y0+rise*(i+(s<0?1:0)),v=foot+(i+.5)*step;
      box(stone,a,h-.134,z(v),lane,.267,step+.001);
      box(0xe4dfd1,a,h-.018,z(v),lane+.018,.036,step+.014);
      for(const k of [.18,.32])box(i===0||i===t.steps-1?gold:0x74746d,a,h+.003,z(v+s*k*step),lane,.006,.019);
    }
    railing(s*.087,y0,y1,true);
    railing(s*(w/2-.19),y0,y1,false);
  }
  // Keep the top floor from opening into a non-existent flight. Likewise
  // the underside of the lowest return is screened at the foot of the stair.
  function guard(s,y){
    const u=x+s*w/4;
    box(color,u,y+.598,z(foot),lane,1.195,.11);
    timber(walnut,u,y+1.225,z(foot),lane+.045,.068,.16);
    panel(sign(s>0?'请 从 旁 侧 上 行':'顶 层   ·   请 下 行',ink),u,y+.796,z(foot-.063),lane-.18,.297,inside);
  }
  for(const s of [-1,1]){
    const h=roof-base+.201,v=x+s*(w/2-.03);
    box(ivory,v,(base+roof-.201)/2,z(length/2),.124,h,length);
    box(ivory,x+s*(w+opening)/4,(base+roof-.201)/2,line,(w-opening)/2,h,.138);
    const wall=x+s*w/2,reveal=t.bays[0].u+s*t.bays[0].width/2;
    box(ivory,(wall+reveal)/2,(base+roof-.201)/2,end,Math.abs(wall-reveal),h,.14);
  }
  const title=t.name.includes('东梯')?'东楼梯':t.name.includes('西梯')?'西楼梯':'东翼楼梯';
  for(const [n,y] of heights.entries()){
    const next=heights[n+1],top=next?next-.185:roof;
    const storey=floorOf(zone,t.level+n);
    landing(y,0,foot);
    const label=storey+'F   ·   '+title;
    box(ivory,x,(top+y+2.46)/2,line,opening,top-y-2.46,.141);
    wayThrough(kit,'z',line,x,opening,dir,storey+'F   ·   楼层走廊',label,ink,y,.18);
    light(x,top-.12,z(.82),w*.46,.055,.209);
    for(const s of [-1,1]){
      const u=x+s*(w/2-.118);
      box(band,u,y+.478,z(foot/2),.055,.956,foot);
      box(color,u,y+.109,z(foot/2),.062,.218,foot);
      box(color,u,y+1.69,z(.805),.062,.753,1.045);
      panel(sign(storey+' F',ink,'#ffdda0'),u-.039*s,y+1.692,z(.805),.975,.325,-s*half);
    }
    if(!n)guard(1,y);
    if(!next){guard(-1,y);continue}
    const mid=(next+y)/2,depth=length-turn;
    run(-1,y,mid);run(1,next,mid);
    landing(mid,turn,length);
    const window=t.bays[n];
    // The strip above one window continues to the next half landing.
    const lower=n===0?base-.201:mid;
    const upper=n===heights.length-2?roof:(next+heights[n+2])/2;
    glazedBay(kit,{...window,y:lower,lo:window.lo-lower,hi:window.hi-lower,height:upper-lower,
      columns:3,bars:[window.hi-lower-.505],rail:n>0});
    box(color,x,mid+.402,z(length-.093),w-.174,.807,.049);
    panel(sign(dir>0?'←     '+(storey+1)+' F':(storey+1)+' F     →',ink),x,mid+.521,z(length-.128),2.158,.399,inside);
    const offset=w/2-.152;
    for(const s of [-1,1]){
      box(band,x+s*offset,mid+.433,z(turn+depth/2),.051,.866,depth);
      box(color,x+s*offset,mid+.121,z(turn+depth/2),.058,.242,depth);
      const yaw=-s*half;
      panel(sign(storey+' F    /    '+(storey+1)+' F',ink),x+s*(offset-.061),mid+1.606,z(turn+depth/2),
        depth-.181,.295,yaw);
    }
    const h=n===heights.length-2?roof-.131:upper-.271;
    light(x,h,z(turn+depth/2),w*.458,.061,.217);
  }
  box(ivory,x,roof+.056,z(length/2),w,.112,length);
}
