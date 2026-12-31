import {address,plates,pick} from './catalog.js?v=47';
import {routeSheet} from './route-grid.js?v=47';
import {walkingRoute} from './walk-route.js?v=48';
import {readNetwork,originCell,reached} from '../navigation/search.js?v=48';
import {plateAt,targetName,routeCues,instruction} from '../navigation/location.js?v=48';

// A shared atlas link always starts at the gate, even after a local walk.
export async function readWalk(args){
  const id=args.get('follow');
  const sheet=plates.find(p=>p.no===args.get('sheet'));
  if(!sheet||!(id==='example'||/^[1-9][0-9]{0,8}$/.test(id)))throw Error('Invalid sheet or destination');
  const {data,grid}=await readNetwork();
  const plan=routeSheet(grid,sheet,data.info.bounds[sheet.no]);
  const target=id==='example'?plan.example():Number(id);
  if(!plan.includes(target))throw Error('Not on this sheet');
  const path=grid.path(target);
  const [x,z,level]=grid.point(grid.start);
  return {data,grid,sheet,path,start:{x,z,level,yaw:0,pitch:-.075,range:0,fov:70}};
}

export function followWalk({sheet,path:original,start,manual=false},{body,world,pose,draw,close,svg,reduced,service,choose,stand}){
  const {grid}=service,goal=original.at(-1),home=original[0];
  const panel=document.createElement('div');
  panel.id='walkingGuide';
  panel.setAttribute('role','group');
  panel.setAttribute('aria-label',start?'南门步行演示':'步行导航');
  const action=start?'<a>回图纸</a>':'<button class="follow-pick">换终点</button>';
  panel.innerHTML='<button class="follow-play"></button><div><strong></strong><span></span></div>'+
    action+'<button class="follow-end" aria-label="结束带路，自由行走" title="结束带路，自由行走">'+svg('close')+'</button>';
  const toggle=panel.querySelector('.follow-play');
  const title=panel.querySelector('strong'),detail=panel.querySelector('span');
  const place=targetName(grid,sheet,goal);
  const [x,z,level]=grid.point(home);
  const departure=plateAt({x,z,level});
  const returnMap=service.maps.get(departure).includes(home)?departure:pick('site');
  if(start)panel.querySelector('a').href=address(sheet)+'&route='+goal;
  else panel.querySelector('.follow-pick').onclick=e=>{
    if(e.detail)e.currentTarget.blur();
    choose();
  };
  document.getElementById('tourUI').append(panel);
  toggle.onclick=()=>{toggle.blur();play()};
  panel.querySelector('.follow-end').onclick=close;

  let path=original,trip,cues,index=0,back=false,started=false,running=false,follow=true;
  let generation=0,timer,lastPlan=0,pending=false,resume=false,removed=false,retried=false,error='',failedAt;
  let previous;
  const move=(x,z)=>world.advance(pose,x,z);
  function setPath(route){
    path=route;index=0;
    trip=walkingRoute(grid,path,pose);
    cues=routeCues(grid,path);
    error='';failedAt=previous=null;
  }
  function distance(){
    const remaining=manual?(path.length-1-index)/grid.metre:trip.remaining;
    const left=Math.max(1,Math.round(remaining));
    const hint=instruction(cues,index,grid.metre);
    const text=error||(pending?'正在重新规划…':trip.done?'已到达 · 可自由行走':
      manual?'手动 · '+left+' 米 · '+hint:!started?(start?'南门':'这里')+'出发 · '+left+' 米':
      '剩 '+left+' 米 · '+(running?hint:'已暂停'));
    if(detail.textContent!==text)detail.textContent=text;
    panel.style.setProperty('--walked',100*(trip.length?1-remaining/trip.length:1)+'%');
  }
  function status(){
    title.textContent=back?(start?'向阳街南门':'返回出发处'):place;
    const text=resume?'取消':trip.done?(back?'再走':'返程'):running?'暂停':started||manual?'继续':'出发';
    toggle.innerHTML=svg(running||resume?'pause':'play')+text;
    toggle.title=text+' (P)';
    toggle.hidden=home===goal&&!trip.length;
    panel.dataset.state=trip.done?'arrived':pending?'planning':running?'walking':manual?'manual':'paused';
    distance();
  }
  function cancel(){
    generation++;
    clearTimeout(timer);timer=null;
    pending=resume=false;
  }
  function pause(){
    if(!running&&!resume)return;
    cancel();
    running=false;
    body.reset();
    status();
    draw();
  }
  function run(){
    if(trip.done||trip.blocked)return;
    manual=false;
    started=running=follow=true;
    status();draw();
  }
  async function replan(auto){
    cancel();
    const serial=generation;
    const from=originCell(grid,pose,world);
    const location={x:pose.x,z:pose.z,level:pose.level??2};
    lastPlan=performance.now();
    error='';pending=true;resume=auto;
    status();
    try{
      const route=await service.plan(from,back?home:goal);
      if(serial!==generation)return;
      pending=resume=false;
      const moved=location.level!==(pose.level??2)||Math.hypot(location.x-pose.x,location.z-pose.z)>.001;
      if(auto&&moved){manual=true;status();observe();return}
      setPath(route);
      if(auto&&!trip.done)run();
      else{status();observe();draw()}
    }catch(err){
      if(serial!==generation)return;
      pending=resume=false;
      error='请向通道移动几步，再点继续';
      failedAt=location;
      manual=true;status();draw();
    }
  }
  function play(){
    if(removed)return;
    if(running||resume){pause();return}
    stand();
    retried=false;
    if(trip.done){
      if(home===goal)return;
      back=!back;
      const expected=back?goal:home;
      if(originCell(grid,pose,world)===expected){
        setPath(back?[...original].reverse():original);
        run();return;
      }
      manual=true;
    }
    if(manual||trip.blocked){
      body.reset();
      replan(true);
    }else run();
  }
  function takeOver(){
    if(trip.done||manual&&!resume)return;
    pause();manual=true;started=true;status();
  }
  // While the visitor steers, follow progress on the current leg. Moving
  // away triggers a new preview; only an explicit P / 继续 can move them.
  function observe(){
    if(pending||removed)return;
    // Holding a direction through the last step must leave enough room
    // to brake and use the return button without taking control away.
    if(trip.done){
      const [x,z,deck]=grid.point(path.at(-1));
      // Allow roughly 0.4 seconds of travel at the 8 m/s sprint pace
      // and the short coast after the key or stick is released.
      if((pose.level??2)!==deck||Math.hypot(pose.x-x,pose.z-z)>4)close();
      return;
    }
    if(!manual)return;
    let closest=index,offset=Infinity;
    const level=pose.level??2;
    if(failedAt&&(level!==failedAt.level||Math.hypot(pose.x-failedAt.x,pose.z-failedAt.z)>.3)){
      failedAt=null;error='';
    }
    for(let n=Math.max(0,index-24);n<Math.min(path.length,index+25);n++){
      const [x,z,l]=grid.point(path[n]);
      if(l!==level)continue;
      const d=Math.hypot(pose.x-x,pose.z-z);
      if(d<offset){offset=d;closest=n}
    }
    if(offset<1.05){
      clearTimeout(timer);timer=null;
      index=closest;
      if(index+grid.metre>=path.length&&reached(grid,pose,path.at(-1),world,previous)){
        index=path.length-1;
        error='';
        trip=walkingRoute(grid,[path.at(-1)]);
        manual=false;status();draw();return;
      }
      if(!error)distance();
    }else if(!timer&&!error){
      timer=setTimeout(()=>replan(false),Math.max(0,lastPlan+650-performance.now()));
    }
    previous={x:pose.x,z:pose.z,level};
  }
  function advance(dt,fast){
    if(!running)return;
    trip.advance(dt,body,pose,move,fast);
    index=trip.index;
    if(follow)trip.look(dt,pose,world.ground);
    if(trip.blocked){
      pause();manual=true;
      if(!retried){retried=true;replan(true)}
      else{error='前方受阻，请手动绕行';status()}
    }else if(trip.done)pause();
    else distance();
  }
  setPath(original);status();
  if(!manual&&(!start||!reduced)&&!document.hidden&&!document.body.classList.contains('reading'))run();
  return {grid,get sheet(){return back?returnMap:sheet},get goal(){return back?home:goal},
    get path(){return path},get index(){return index},
    get running(){return running},advance,pause,play,takeOver,observe,
    lookAround(){follow=false},
    remove(){removed=true;cancel();panel.remove()}
  };
}
