import {address,plates} from './catalog.js?v=47';
import {routeGrid,routeSheet} from './route-grid.js?v=47';
import {walkingRoute} from './walk-route.js?v=47';

// Only a deliberate request from the atlas brings in the route data.
// The URL represents a destination, never a list of instructions to execute.
export async function readWalk(args){
  const id=args.get('follow');
  const sheet=plates.find(p=>p.no===args.get('sheet'));
  if(!sheet||!(id==='example'||/^[1-9][0-9]{0,8}$/.test(id)))throw Error('Invalid sheet or destination');
  const response=await fetch(new URL('./paths.json',import.meta.url),{cache:'no-cache'});
  if(!response.ok)throw Error('Missing route index');
  const data=await response.json(),grid=routeGrid(data);
  const plan=routeSheet(grid,sheet,data.info.bounds[sheet.no]);
  const target=id==='example'?plan.example():Number(id);
  if(!plan.includes(target))throw Error('Not on this sheet');
  const path=grid.path(target);
  const [x,z,level]=grid.point(grid.start);
  return {grid,sheet,path,start:{x,z,level,yaw:0,pitch:-.075,range:0,fov:70}};
}

export function followWalk({grid,sheet,path},{body,world,pose,draw,close,svg,reduced}){
  const panel=document.createElement('div');
  panel.id='walkingGuide';
  panel.setAttribute('role','group');
  panel.setAttribute('aria-label','南门步行演示');
  panel.innerHTML='<button class="follow-play"></button><div><strong></strong><span></span></div>'+
    '<a>回图纸</a><button class="follow-end" aria-label="结束带路，自由行走" title="结束带路，自由行走">'+svg('close')+'</button>';
  const [toggle,stop]=panel.querySelectorAll('button');
  const title=panel.querySelector('strong'),detail=panel.querySelector('span');
  const place=sheet.id==='site'?'总图选点':sheet.name+(sheet.tabs.length>1?' · '+sheet.tab:'');
  panel.querySelector('a').href=address(sheet)+'&route='+path.at(-1);
  document.getElementById('tourUI').append(panel);
  toggle.onclick=()=>{toggle.blur();play()};
  stop.onclick=close;
  let back=false,started=false,running=false,follow=true,metres;
  let trip=walkingRoute(grid,path);
  const move=(x,z)=>world.advance(pose,x,z);

  function status(){
    title.textContent=back?'向阳街南门':place;
    const text=trip.done?(back?'再走':'返程'):running?'暂停':started?'继续':'出发';
    toggle.innerHTML=svg(running?'pause':'play')+text;
    toggle.title=text+'步行演示 (P)';
    toggle.hidden=trip.blocked||!trip.length;
    distance(true);
  }
  function distance(force){
    const left=trip.done?0:Math.max(1,Math.round(trip.remaining));
    if(left===metres&&!force)return;
    metres=left;
    detail.textContent=trip.blocked?'前方受阻，请手动行走':trip.done?'已到达 · 可自由行走':
      !started?'南门出发 · '+left+' 米':'剩 '+left+' 米 · '+(running?'移动接手':'已暂停');
    panel.style.setProperty('--walked',100*(trip.length?1-trip.remaining/trip.length:1)+'%');
  }
  function pause(){
    if(!running)return;
    running=false;
    body.reset();
    status();
    draw();
  }
  function play(){
    if(running){pause();return}
    if(trip.done&&trip.length){
      back=!back;
      trip=walkingRoute(grid,back?[...path].reverse():path);
    }
    if(trip.blocked||trip.done)return;
    started=running=follow=true;
    status();
    draw();
  }
  function advance(dt,fast){
    if(!running)return;
    trip.advance(dt,body,pose,move,fast);
    if(follow)trip.look(dt,pose,world.ground);
    if(trip.done||trip.blocked)pause();
    else distance();
  }
  status();
  if(!reduced&&!document.hidden&&!document.body.classList.contains('reading'))play();
  return {get running(){return running},advance,pause,play,
    lookAround(){follow=false},
    remove(){panel.remove()}
  };
}
