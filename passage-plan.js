import {gallerySides,landing} from './buildings/teaching.js?v=46';
// Illustrated circulation inside the existing shell, in campus metres.
// Floors, openings in the shell, wall finishes, and walking limits are all
// derived from these rectangles. Only a stair can change decks indoors.
import {foyers,exits} from './entry-layout.js?v=47';
import {staircases} from './buildings/staircases.js?v=47';
import {wingAreas} from './wing-plan.js?v=47';

export const passages=[];
const almost=(a,b)=>Math.abs(a-b)<.0001;
const between=(v,a,b)=>v>=a-.00001&&v<=b+.00001;
const fits=({x0,x1,z0,z1},x,z)=>between(x,x0,x1)&&between(z,z0,z1);
const clamp=t=>Math.min(1,Math.max(0,t));
const reflect=x=>-26.3-x;
function plan(zone,name,base,roof,level=2){
  const cells=[],doors=[],walls=[],turns=[],displays=[];
  function tile(a,b,z0,z1,props={}){
    const x0=Math.min(a,b),x1=Math.max(a,b);
    cells.push({x0,x1,z0,z1,y:base,roof,level,...props});
  }
  function port(axis,line,at,width,inner=0,sign='',y=base,deck=level){
    doors.push({axis,line,at,width,inner,sign,y,level:deck});
  }
  for(const r of foyers.filter(r=>r.zone===zone)){
    for(const {side,at,width,wing} of exits(r)){
      if(wing)continue;
      const d=side?at:r.depth,v=side?r.offset+side*r.width/2:at;
      const x=r.x-r.c*d+r.s*v,z=r.z+r.s*d+r.c*v;
      const alongX=side?r.s:r.c;
      if(alongX)port('x',x,z,width,0,'',r.y);
      else port('z',z,x,width,0,'',r.y);
    }
  }
  // Short end steps descend from the raised stone threshold into the wing.
  function end(r,a,b){
    const x=d=>r.x-r.c*(r.depth+d);
    const y=r.y;
    tile(x(0),x(.64),a,b,{y});
    tile(x(.64),x(1.72),a,b,{y,flight:{axis:'x',from:x(.64),to:x(1.72),top:base,count:3}});
    return x(1.72);
  }
  // From the ground lobby climb along z, turn on the half landing, and
  // follow x into the old room. The last flat landing belongs to level 2.
  function stair({x0,x1,foot,z0,z1,top,line,at,width,y,count,ceiling,sign}){
    if(x0>x1)[x0,x1]=[x1,x0];
    const run=foot<z0?z0:z1,start=top<x0?x0:x1,mid=(base+y)/2;
    const high={roof:ceiling,shaft:true};
    tile(x0,x1,Math.min(foot,run),Math.max(foot,run),{...high,
      flight:{axis:'z',from:foot,to:run,top:mid,count}});
    tile(x0,x1,z0,z1,{...high,y:mid});
    tile(start,top,z0,z1,{...high,y:mid,flight:{axis:'x',from:start,to:top,top:y,count}});
    tile(top,line,z0,z1,{...high,y,level:2});
    port('x',line,at,width,Math.sign(line-top),sign,y,2);
    turns.push({top,z0,z1,dir:Math.sign(line-top),foot,x0,x1});
  }
  const p={zone,name,base,roof,level,cells,doors,walls,turns,displays};
  passages.push(p);
  return {tile,end,stair,port,displays};
}

{
  const {tile,stair}=plan('library','图书馆 · 阅览楼梯',.499,3.91,1);
  tile(-124.054,-120.672,89.95,114.135);
  tile(-120.672,-110.78,89.95,95.51);
  tile(-110.78,-106.12,89.95,97.14);
  stair({x0:-114.2,x1:-111.52,foot:95.51,z0:98.59,z1:101.27,top:-117.61,
    line:-119.285,at:99.93,width:2.18,y:4.4,count:11,ceiling:7.988,sign:'一楼 · 东门与侧门'});
}
{
  const {tile,end,stair}=plan('corridor','博学楼后楼 · 东西楼梯',.508,4.019,1);
  for(const r of foyers.filter(r=>r.zone==='corridor'&&r.end&&!r.link)){
    const x=r.c>0?v=>v:reflect;
    tile(x(6.52),end(r,24.4,27.85),24.4,27.85);
    // A full partition separates the flight from the adjacent level aisle.
    tile(x(2.283),x(6.52),23.36,31.42);
    tile(x(-6.895),x(6.52),31.42,34.88);
    stair({x0:x(-1.12),x1:x(2.14),foot:31.42,z0:23.36,z1:26.62,top:x(-5.12),
      line:x(-6.634),at:gallerySides[1].z,width:gallerySides[1].w,y:landing,count:13,ceiling:8.205,sign:'一楼 · '+(r.c>0?'东门':'西门')+'与北门'});
  }
}
{
  const {tile,end,port,displays}=plan('boshi','博士楼 · 两翼与楼间展廊',.508,4.017);
  for(const r of foyers.filter(r=>r.zone==='boshi'&&r.end)){
    const x=r.c>0?v=>v:reflect;
    if(r.z< -70){
      tile(x(1.356),end(r,-91.68,-88.172),-91.68,-88.172);
      tile(x(-5.12),x(1.356),-91.68,-84.68);
      tile(x(-6.895),x(1.356),-84.68,-81.12);
    }else{
      tile(x(1.39),end(r,-55.76,-52.31),-55.76,-52.31);
      tile(x(-5.92),x(1.39),-62.75,-47.28);
      port('x',x(-5.92),-48.84,1.96,-r.c,'楼间展廊 · '+(r.c>0?'东门':'西门'));
    }
  }
  tile(-22.92,-3.38,-80.22,-64.04,{glazed:true});
  tile(-24.7,-1.6,-64.04,-62.75);
  for(const s of [-1,1])displays.push({x:-13.15+s*4.66,z:-71.98,side:s});
}
{
  const {tile,port}=plan('hall','东南片区 · 场馆通道',.373,3.861);
  port('z',66.34,81.744,1.93,-1,'东南片区 · 出口');
  tile(80.167,84.97,66.34,70.39);
  tile(81.585,84.97,70.39,73.27);
  tile(84.97,93.444,71.528,73.27);
  tile(81.585,93.444,73.27,77.16);
  tile(89.64,93.444,77.16,84.64);
  tile(87.51,89.64,81.79,84.64);
  tile(87.51,112.74,84.64,88.78);
  tile(108.84,112.74,88.78,114.87);
  tile(108.01,112.74,114.87,118.93);
  tile(108.84,112.74,118.93,133.91);
}

// Only exposed spans become walls. A portal removes precisely the width
// of the reveal, including when a longer wall abuts two shorter rooms.
function outline(p,cell,axis,dir){
  const u=axis==='x'?'z':'x',line=cell[axis+(dir>0?1:0)];
  const gaps=[];
  for(const other of p.cells)if(almost(other[axis+(dir>0?0:1)],line))gaps.push([other[u+0],other[u+1]]);
  for(const d of p.doors)if(d.axis===axis&&almost(d.line,line))gaps.push([d.at-d.width/2,d.at+d.width/2]);
  const hi=cell[u+1];
  let lo=cell[u+0];
  function wall(end){
    if(end-lo>.0001)p.walls.push({cell,axis,line,lo,hi:end,dir});
  }
  for(const [a,b] of gaps.sort((a,b)=>a[0]-b[0])){
    if(a>hi)break;
    wall(a);
    lo=Math.max(lo,b);
  }
  wall(hi);
}
export const passageCuts=[];
for(const p of passages){
  for(const r of wingAreas)if(r.zone===p.zone&&r.level===p.level){
    for(const d of r.doors)if(d.host==='passage')p.doors.push({...d,y:r.y,inner:0});
  }
  for(const t of staircases)if(t.zone===p.zone&&t.level===p.level){
    p.doors.push({axis:'z',at:t.center,width:t.opening,line:t.line,level:t.level,inner:0,y:p.base});
  }
  for(const cell of p.cells){
    const {x0,x1,z0,z1,y,flight,roof}=cell;
    for(const dir of [-1,1])for(const a of ['x','z'])outline(p,cell,a,dir);
    const floor=Math.min(y,flight?.top??y);
    passageCuts.push({box:[x0-.036,x1+.036,floor-.036,roof+.04,z0-.036,z1+.036]});
  }
  const ext=k=>p.cells.map(c=>c[k]);
  p.bounds={x0:Math.min(...ext('x0'))-1.5,x1:Math.max(...ext('x1'))+1.5,
    z0:Math.min(...ext('z0'))-1.5,z1:Math.max(...ext('z1'))+1.5};
}

export function passageLevel(pose,x,z){
  if(pose.level>2)return;
  for(const {turns,bounds} of passages){
    if(!turns.length||!fits(bounds,x,z))continue;
    for(const {dir,top,z0,z1} of turns){
      if(!between(z,z0,z1)||!between(pose.z,z0,z1))continue;
      const was=dir*(pose.x-top)>=0,now=dir*(x-top)>=0;
      if(was!==now)return now?2:1;
    }
  }
}
function along(axis,x,z){return axis==='x'?x:z}
function across(axis,x,z){return axis==='x'?z:x}
export function passageAt(x,z,level=2){
  for(const p of passages){
    if(!fits(p.bounds,x,z))continue;
    const cell=p.cells.find(c=>c.level===level&&fits(c,x,z));
    if(cell){
      const {flight:f,y}=cell;
      const progress=f?clamp((along(f.axis,x,z)-f.from)/(f.to-f.from)):0;
      const path=!p.displays.some(d=>Math.abs(d.x-x)<1.262&&Math.abs(d.z-z)<1.564)&&
        !p.walls.some(({axis,line,lo,hi})=>{
        const distance=Math.abs(along(axis,x,z)-line);
        if(distance>=.371)return false;
        const u=across(axis,x,z);
        return u>lo-.371&&u<hi+.371;
      });
      return {zone:p.zone,cell,path,height:f?y+(f.top-y)*progress:y};
    }
    // The old rooms have their own furniture and perimeter masks. Extend
    // only a short way into those masks, strictly between the new jambs.
    for(const {axis,line,at,width,inner,level:deck,y} of p.doors){
      if(!inner||level!==deck)continue;
      const d=(along(axis,x,z)-line)*inner;
      if(d>=0&&d<1.275&&Math.abs(across(axis,x,z)-at)<width*.5-.371)
        return {zone:p.zone,path:true,height:y};
    }
  }
}
