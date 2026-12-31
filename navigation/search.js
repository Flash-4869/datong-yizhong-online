import {routeGrid,routeSheet} from '../drawings/route-grid.js?v=47';
import {plates} from '../drawings/catalog.js?v=47';

// Test a copy, never the live pose. Each axis, floor and intermediate height
// is checked as in the walker. Do not snap from the other side of a rail.
function approach(a,b,world){
  const p={...a};
  const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)*64);
  let y=world.ground(p.x,p.z,p.level);
  for(let k=1;k<=n;k++)for(const axis of ['x','z']){
    if(a[axis]===b[axis])continue;
    const value=a[axis]+(b[axis]-a[axis])*k/n;
    if(!world.advance(p,axis==='x'?value:p.x,axis==='z'?value:p.z))return false;
    p[axis]=value;
    const h=world.ground(p.x,p.z,p.level??2);
    if(!Number.isFinite(h)||Math.abs(h-y)>.185)return false;
    y=h;
  }
  return (p.level??2)===b.level;
}

export function originCell(g,{x,z,level=2},world){
  const p={x,z,level};
  if(!world.free(x,z,level))return -1;
  const centre=g.index(x,z,level),near=[];
  for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){
    const i=centre+dz*g.width+dx;
    if(!g.value(i))continue;
    const [u,v,l]=g.point(i);
    const distance=Math.hypot(u-x,v-z);
    if(l===level&&distance<.32)near.push({x:u,z:v,level,i,distance});
  }
  near.sort((a,b)=>a.distance-b.distance);
  return near.find(q=>approach(p,q,world)&&approach(q,p,world))?.i??-1;
}

// A person following the line can stop slightly short or step past a
// single 12.5 cm sample. Never count a nearby room across a wall.
export function reached(g,{x,z,level=2},goal,world,previous){
  const [u,v,l]=g.point(goal);
  if(level!==l)return false;
  // At sprint pace a frame can span up to 1.2 m. Test the swept step
  // as well as the feet, but still require a clear approach from here.
  if(Math.hypot(x-u,z-v)>.36){
    if(!previous||previous.level!==level)return false;
    const dx=previous.x-x,dz=previous.z-z,d2=dx*dx+dz*dz;
    if(!d2||d2>1.21**2)return false;
    const t=((u-x)*dx+(v-z)*dz)/d2;
    if(t<0||t>1||Math.hypot(x+dx*t-u,z+dz*t-v)>.36)return false;
  }
  return approach({x,z,level},{x:u,z:v,level},world);
}

export async function readNetwork(){
  const response=await fetch(new URL('../drawings/paths.json?v=48',import.meta.url),{cache:'no-cache'});
  if(!response.ok)throw Error('步行数据未加载');
  const data=await response.json();
  return {grid:routeGrid(data),data};
}

// Keep the large reverse distance field off the rendering thread. At most
// one active and one replacement query, even during continuous free walking.
export function routeService({grid,data}){
  // The printed site ends at the perimeter. Include the walkable approaches
  // (notably the south gate departure) in the in-world picker as well.
  const {x0,z0,width,depth,metre}=grid;
  const bounds=[x0,z0,x0+(width-1)/metre,z0+(depth-1)/metre];
  const maps=new Map(plates.map(p=>[p,routeSheet(grid,p,p.id==='site'?bounds:data.info.bounds[p.no])]));
  let worker,local,active,pending,closed=false;
  const cancelled=()=>new DOMException('已更换路线','AbortError');
  function complete(job,result,error){
    if(!job||job!==active)return;
    active=null;
    if(error)job.reject(error);else job.resolve(result);
    if(pending){
      const next=pending;pending=null;
      send(next);
    }
  }
  function fallback(){
    worker?.terminate();
    worker=null;
    local??=import('./planner.js?v=48').then(m=>m.planner(grid,data.links));
    if(active)send(active);
  }
  function send(job){
    active=job;
    const {from,to}=job;
    if(worker)worker.postMessage({from,to});
    else local.then(plan=>complete(job,plan(from,to))).catch(err=>complete(job,null,err));
  }
  function init(){
    try{
      worker=new Worker(new URL('./worker.js?v=48',import.meta.url),{type:'module'});
      worker.onmessage=({data:{path,error}})=>complete(active,path,error&&Error(error));
      worker.onerror=e=>{e.preventDefault();if(!closed)fallback()};
      worker.postMessage({data});
    }catch{fallback()}
  }
  function plan(from,to){
    if(closed)return Promise.reject(cancelled());
    if(!data.links)return Promise.reject(Error('步行数据需刷新'));
    if(!grid.value(from)||!grid.value(to))return Promise.reject(Error('当前位置无法接入步道'));
    if(!worker&&!local)init();
    return new Promise((resolve,reject)=>{
      const job={from,to,resolve,reject};
      if(active){pending?.reject(cancelled());pending=job}
      else send(job);
    });
  }
  function dispose(){
    closed=true;
    active?.reject(cancelled());pending?.reject(cancelled());
    active=pending=null;
    worker?.terminate();
  }
  return {grid,maps,plan,dispose};
}
