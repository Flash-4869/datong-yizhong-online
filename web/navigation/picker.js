import {buildings,plates,pick,sections} from '../drawings/catalog.js?v=47';
import {viewport} from '../drawings/viewport.js?v=48';
import {tint,linework} from '../drawings/routes.js?v=48';
import {stopsAlong} from '../drawings/route-grid.js?v=47';
import {floorArt} from './map.js?v=48';
import {plateAt,placeName,compactName,targetName,location} from './location.js?v=48';
import {originCell} from './search.js?v=48';

const site=pick('site');
export function picker({svg,getService,current,begin}){
  const dialog=document.createElement('dialog');
  dialog.id='routePlan';
  dialog.setAttribute('aria-labelledby','navTitle');
  dialog.innerHTML='<div class="head"><div><h2 id="navTitle" tabindex="-1" autofocus>步行导航</h2><p id="navOrigin"></p></div>'+
    '<form method="dialog"><button aria-label="关闭导航地图">'+svg('close')+'</button></form></div>'+
    '<div class="nav-choice"><label>目的地<select id="navBuilding"></select></label>'+
    '<div id="navFloors" role="group" aria-label="选择楼层或区域"></div></div>'+
    '<div class="nav-board"><div id="navStage"><div id="navPaper"></div></div>'+
    '<div class="nav-north" aria-hidden="true">北</div>'+
    '<div class="nav-zoom"><button aria-label="放大地图">＋</button><button aria-label="缩小地图">−</button>'+
    '<button aria-label="完整显示">'+svg('focus')+'</button></div>'+
    '<div class="nav-legend"><span>当前位置</span><span>终点</span><span>可步行</span></div>'+
    '<div class="nav-loading" role="status">正在读取步行图…</div></div>'+
    '<div class="nav-meta"><span id="navHint" role="status"></span><select id="navSteps" aria-label="分段查看路线" hidden></select></div>'+
    '<div class="nav-foot"><div aria-live="polite"><strong id="navLength"></strong><span id="navPlace"></span></div>'+
    '<button id="navManual" disabled>手动跟线</button><button id="navGo" disabled>'+svg('play')+'从这里出发</button></div>';
  document.getElementById('viewer').append(dialog);
  const $=s=>dialog.querySelector(s);
  const building=$('#navBuilding'),floors=$('#navFloors'),steps=$('#navSteps');
  const stage=$('#navStage'),paper=$('#navPaper'),hint=$('#navHint'),loading=$('.nav-loading');
  const go=$('#navGo'),manual=$('#navManual'),distance=$('#navLength'),place=$('#navPlace');
  for(const [name,code] of sections){
    const group=document.createElement('optgroup');
    group.label=name;
    for(const b of buildings.filter(b=>b.code.startsWith(code)))group.append(new Option(b.name,b.id));
    building.append(group);
  }

  // The site tint covers every deck. Reuse it and the much smaller floor
  // overlays until leaving first-person mode releases the map objects.
  const overlays=new WeakMap();
  let service,source,pose,serial=0,plate,sheet,trace,route,view,origin;
  function message(text,error=false){
    hint.textContent=text;
    hint.classList.toggle('nav-error',error);
  }
  function paint(){
    if(!trace)return;
    const {grid}=service,scale=trace.getScreenCTM()?.a;
    if(!scale)return;
    const weight=5.5/scale;
    const line=route?linework(grid,sheet,route.path,weight):'';
    const arrow=origin?'<g transform="translate('+pose.x+' '+pose.z+') rotate('+(pose.yaw*180/Math.PI)+') scale('+weight/6+')">'+
      '<circle r="12.5" fill="#fff" stroke="#0d6866" stroke-width="1.6"/>'+
      '<path d="M0 -9L7 7L0 4L-7 7Z" fill="#0d6866"/></g>':'';
    trace.innerHTML=line+arrow;
  }
  function tap(e){
    if(!trace||source<0)return true;
    const t=trace.getScreenCTM();
    if(!t)return true;
    const {x,y}=new DOMPoint(e.clientX,e.clientY).matrixTransform(t.inverse());
    const target=sheet.sample(x,y);
    if(target<0){
      clear();controls(plate);paint();
      message('此处无法站立，请点浅绿色的走道或空地',true);
    }else select(target,false);
    return true;
  }
  function controls(p){
    building.value=p.id;
    floors.replaceChildren();
    if(p.tabs.length>1)p.tabs.forEach((tab,i)=>{
      const b=document.createElement('button');
      b.textContent=tab;
      b.setAttribute('aria-pressed',String(p.index===i+1));
      b.onclick=()=>choose(pick(p.id,i+1));
      floors.append(b);
    });
  }
  function show(p){
    view?.destroy();
    plate=p;sheet=service.maps.get(p);
    const {art,text,bounds}=floorArt(p);
    const pad=sheet.site?8:1.5;
    const {grid:{x0,z0,width,depth,metre}}=service;
    const [a,b,c,d]=sheet.site?[x0,z0,x0+width/metre,z0+depth/metre]:bounds;
    const w=c-a+pad*2,h=d-b+pad*2;
    origin=sheet.site||sheet.includes(source)||plateAt(pose)===p;
    if(!overlays.has(sheet))overlays.set(sheet,tint(sheet,metre));
    paper.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+[a-pad,b-pad,w,h].join(' ')+'" fill="none" stroke="none">'+
      art+overlays.get(sheet)+text+'<g data-nav-trace></g></svg>';
    trace=paper.querySelector('[data-nav-trace]');
    const unit=1250/Math.max(w,h);
    view=viewport(stage,paper,paint,null,tap,[w*unit,h*unit]);
    view.setArea([0,0,w*unit,h*unit],true);
    steps.value=p.no;
    paint();
  }
  function clear(){
    serial++;
    route=null;
    go.disabled=manual.disabled=true;
    distance.textContent='选择终点';place.textContent='模型示意';
    steps.hidden=true;
  }
  async function select(target,example){
    clear();
    const token=serial,goal=plate;
    controls(goal);
    message('正在从当前位置规划…');
    distance.textContent='正在查路';
    place.textContent=targetName(service.grid,goal,target);
    const [x,z]=service.grid.point(target);
    const scale=trace.getScreenCTM()?.a;
    if(scale)trace.innerHTML='<circle cx="'+x+'" cy="'+z+'" r="'+(6/scale)+'" fill="#df561e"/>';
    try{
      const path=await service.plan(source,target);
      if(serial!==token||!dialog.open)return;
      route={path,sheet:goal};
      const pages=[...new Set([site,...stopsAlong(service.maps,path,goal)])];
      steps.replaceChildren(...pages.map((p,i)=>new Option(p===site?'全程总图':i+' '+compactName(placeName(p)),p.no)));
      steps.value=goal.no;steps.hidden=pages.length<2;
      const metres=(path.length-1)/service.grid.metre;
      const here=metres===0;
      go.disabled=manual.disabled=here;
      distance.textContent=here?'已在此处':(metres<1?'不足 1':'约 '+Math.round(metres))+' 米';
      message((example?'示例终点 · ':'')+'点浅绿色换终点'+(steps.hidden?'':'，可分段查看'));
      paint();
    }catch(e){
      if(serial!==token||!dialog.open)return;
      distance.textContent='暂无路线';
      message('请回到走道再选点，或刷新后重试',true);
      paint();
    }
  }
  function choose(p,target){
    clear();show(p);
    if(source<0){controls(p);message('请先回到附近的走道，再打开导航',true);return}
    if(target!=null&&sheet.includes(target))select(target,false);
    else if(!sheet.site)select(sheet.example(),true);
    else{controls(p);message('点浅绿色位置选终点，或在上方选楼栋和楼层')}
  }
  building.onchange=()=>choose(pick(building.value));
  steps.onchange=()=>{
    const p=plates.find(q=>q.no===steps.value);
    if(p&&route){show(p);message('分段预览 · 点浅绿色位置换终点')}
  };
  const [plus,minus,fit]=dialog.querySelectorAll('.nav-zoom button');
  plus.onclick=()=>view?.zoom(1.8);
  minus.onclick=()=>view?.zoom(1/1.8);
  fit.onclick=()=>view?.show();
  function launch(byHand){
    if(!route)return;
    const chosen={...route,manual:byHand};
    dialog.close();
    // A modal restores focus to its opener. Once walking, Space is jump.
    if(document.activeElement?.closest('#navRadar'))document.activeElement.blur();
    begin(chosen);
  }
  go.onclick=()=>launch(false);
  manual.onclick=()=>launch(true);
  dialog.onclose=()=>{
    // The native close event is queued. A quick M after Escape can have
    // opened a new map by the time the previous event is delivered.
    if(dialog.open)return;
    serial++;view?.destroy();view=null;
    paper.replaceChildren();trace=pose=sheet=route=service=null;
  };
  return async function open(preview){
    if(dialog.open)return;
    pose={...current()};
    clear();
    const id=serial;
    $('#navOrigin').textContent='当前位置 · '+location(pose);
    loading.hidden=false;loading.textContent='正在读取步行图…';
    message('模型推定路线，仅供校园漫游');
    building.disabled=true;floors.replaceChildren();
    dialog.showModal();
    try{
      const ready=await getService();
      if(!dialog.open||id!==serial)return;
      service=ready;
      source=originCell(service.grid,pose,pose.world);
      building.disabled=false;loading.hidden=true;
      choose(preview?.sheet??site,preview?.goal);
    }catch(e){
      if(id!==serial||!dialog.open)return;
      loading.textContent='步行图暂不可用';
      message('检查网络后重新打开导航，仍可自由行走',true);
      console.warn('Navigation unavailable',e);
    }
  };
}
