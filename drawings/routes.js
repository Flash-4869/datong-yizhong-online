import {address} from './catalog.js?v=47';
import {routeGrid,routeSheet,waypoints,stopsAlong} from './route-grid.js?v=47';

export function tint(sheet,metre){
  const {x,z,w,h,data}=sheet.pixels();
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  c.getContext('2d').putImageData(new ImageData(data,w,h),0,0);
  const src=c.toDataURL();
  c.width=c.height=1;
  return '<image href="'+src+'" x="'+x+'" y="'+z+'" width="'+w/metre+'" height="'+h/metre+
    '" preserveAspectRatio="none" style="image-rendering:pixelated;mix-blend-mode:multiply"/>';
}
const short=p=>p.id==='site'?'全程总览':p.name+(p.tabs.length>1?' · '+p.tab:'');
const marker=([x,z],r,fill)=>'<circle cx="'+x+'" cy="'+z+'" r="'+r+'" fill="'+fill+'" stroke="#fff" stroke-width="'+r*.3+'"/>';
export function linework(grid,sheet,path,size){
  const parts=waypoints(grid,sheet,path);
  const d=parts.map(segment=>'M'+segment.map(point=>point.join(' ')).join('L')).join('');
  const stroke=(c,w)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="none" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/>';
  let art=stroke('#fff',5.4)+stroke('#2852c4',2.9);
  for(const seg of parts){
    art+=marker(seg[0],size*.81,'#08756a');
    art+=marker(seg.at(-1),size*.81,'#2852c4');
  }
  if(sheet.includes(path.at(-1)))art+=marker(grid.point(path.at(-1)),size*1.28,'#df561e');
  return art;
}

export async function walkPlans({plates,bar,paper,display,message,signal}){
  const response=await fetch(new URL('./paths.json',import.meta.url),{cache:'no-cache',signal});
  if(!response.ok)throw Error('Missing route index');
  const data=await response.json();
  const grid=routeGrid(data);
  const maps=new Map(plates.map(p=>[p,routeSheet(grid,p,data.info.bounds[p.no])]));
  const desc=bar.querySelector('strong'),hint=bar.querySelector('small'),select=bar.querySelector('select');
  const [prev,next]=bar.querySelectorAll('[data-leg]');
  let group,art,plate,sheet,goal,path,steps,example;

  function paint(){
    if(!art)return;
    const t=group.getScreenCTM();
    const size=Math.min(sheet.site?4:1.5,5/Math.hypot(t.a,t.b));
    art.innerHTML=linework(grid,sheet,path,size);
  }
  function update(){
    const n=steps.indexOf(plate);
    prev.disabled=n<=0;next.disabled=n>=steps.length-1;
    select.selectedIndex=n;
    bar.querySelector('.atlas-go a').href='?mode=real&start=gate&sheet='+goal.no+'&follow='+path.at(-1);
    const count=(path.length-1)/grid.metre;
    desc.textContent=(example?'示例 · ':'')+'南门出发 约 '+Math.round(count)+' 米';
    hint.textContent=(sheet.site?'全程投影':(sheet.includes(path.at(-1))?'橙点为终点':'蓝点为出口'))+' · 点绿色区域换终点';
    paint();
  }
  function trace(i,isExample){
    example=isExample;
    goal=plate;
    path=grid.path(i);
    steps=[plates[0],...stopsAlong(maps,path,plate)];
    select.replaceChildren(...steps.map((p,j)=>new Option((j?j+'　':'')+short(p),p.no)));
    update();
  }
  function show(p,keep=false,idx){
    group?.remove();
    plate=p;
    sheet=maps.get(p);
    const base=paper.querySelector('[data-plan]');
    group=document.createElementNS(base.namespaceURI,'g');
    group.setAttribute('transform',base.getAttribute('transform'));
    group.setAttribute('pointer-events','none');
    group.dataset.walk='';
    group.innerHTML=tint(sheet,grid.metre)+'<g></g>';
    paper.firstElementChild.append(group);
    art=group.lastElementChild;
    if(keep)update();
    else if(Number.isInteger(idx)&&sheet.includes(idx))trace(idx,false);
    else trace(sheet.example(),true);
  }
  function visit(n){
    if(steps[n])display(steps[n]);
  }
  select.onchange=()=>visit(select.selectedIndex);
  prev.onclick=()=>visit(select.selectedIndex-1);
  next.onclick=()=>visit(select.selectedIndex+1);
  function tap(e){
    const {x,y}=new DOMPoint(e.clientX,e.clientY).matrixTransform(group.getScreenCTM().inverse());
    const [a,b,c,d]=data.info.bounds[plate.no];
    if(x<a||x>c||y<b||y>d)return false;
    const i=sheet.sample(x,y);
    if(i<0)message('此处没有步行区，请点选浅绿色位置');
    else trace(i,false);
    return true;
  }
  return {show,tap,paint,share:()=>address(goal)+'&route='+path.at(-1),
    close:()=>{group?.remove();art=group=null}};
}
