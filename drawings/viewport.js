import {page} from './sheet.js?v=47';

const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const span=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const centre=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});

// Keep the page in paper coordinates. Changing the actual SVG viewport lets
// the browser re-rasterise fine linework even at high magnifications.
export function viewport(stage,paper,report,open,select,[width,height]=page){
  const pointers=new Map();
  let scale=1,x=0,y=0,W=0,H=0,fit=1,regions={},framing='sheet',tap,lastTap,frame;
  function draw(){
    frame=0;
    const w=width*scale,h=height*scale;
    x=w<W?(W-w)/2:clamp(x,W-w-14,14);
    y=h<H?(H-h)/2:clamp(y,H-h-14,14);
    Object.assign(paper.style,{width:w+'px',height:h+'px',transform:'translate('+x+'px,'+y+'px)'});
    report(Math.round(scale/fit*100),framing);
  }
  function update(){
    if(!frame)frame=requestAnimationFrame(draw);
  }
  function show(part='sheet'){
    if(!regions.plan||!W||!H)return;
    framing=part;
    const [a,b,c,d]=regions[part]??[0,0,width,height];
    scale=part==='sheet'?fit:Math.min((W-18)/(c-a),(H-18)/(d-b));
    x=(W-(a+c)*scale)/2;
    y=(H-(b+d)*scale)/2;
    update();
  }
  function zoom(delta,base={x:W/2,y:H/2},end=base){
    const next=clamp(scale*delta,fit,Math.max(4,fit*12));
    x=end.x-(base.x-x)*next/scale;
    y=end.y-(base.y-y)*next/scale;
    scale=next;
    framing='manual';
    update();
  }
  function resize(){
    const w=stage.clientWidth,h=stage.clientHeight;
    if(!w||!h)return;
    const padding=w<700||h<460?16:34;
    fit=Math.min((w-padding)/width,(h-padding)/height);
    const prev={x:W/2,y:H/2};
    W=w;H=h;
    if(framing==='manual')zoom(1,prev,{x:W/2,y:H/2});
    else show(framing);
  }
  const point=e=>{
    const r=stage.getBoundingClientRect();
    return {x:e.clientX-r.left,y:e.clientY-r.top};
  };
  function wheel(e){
    e.preventDefault();
    zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode?18:1)*(e.ctrlKey ? .012 : .002),-.55,.55)),point(e));
  }
  stage.addEventListener('wheel',wheel,{passive:false});
  stage.onpointerdown=e=>{
    if(e.button!==0||pointers.size>=2)return;
    const p=point(e);
    tap=pointers.size?null:{p,link:e.target.closest('[data-open],[data-zoom]')};
    pointers.set(e.pointerId,p);
    stage.setPointerCapture(e.pointerId);
    stage.classList.add('moving');
  };
  stage.onpointermove=e=>{
    const old=pointers.get(e.pointerId);
    if(!old)return;
    const dest=point(e);
    if(tap&&span(tap.p,dest)<5)return;
    tap=lastTap=null;
    pointers.set(e.pointerId,dest);
    if(pointers.size===1)zoom(1,old,dest);
    else{
      const other=[...pointers.entries()].find(([key])=>key!==e.pointerId)[1];
      zoom(span(dest,other)/Math.max(1,span(old,other)),centre(old,other),centre(dest,other));
    }
  };
  stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>{
    if(!pointers.delete(e.pointerId))return;
    if(!pointers.size)stage.classList.remove('moving');
    const hit=tap;
    tap=null;
    if(!hit||e.type!=='pointerup'||span(hit.p,point(e))>=5)return;
    if(select?.(e)){lastTap=null;return}
    if(hit.link){
      const {open:id,index,zoom:part}=hit.link.dataset;
      if(part)show(part);
      else open(id,index);
    }else if(lastTap&&e.timeStamp-lastTap.time<340&&span(hit.p,lastTap.p)<22){
      zoom(2,hit.p);
      lastTap=null;
    }else lastTap={p:hit.p,time:e.timeStamp};
  };
  const observer=new ResizeObserver(resize);
  observer.observe(stage);
  resize();
  return {
    setArea(bounds,wide){
      regions={plan:bounds};
      for(const rect of paper.querySelectorAll('[data-zoom] > rect:first-of-type')){
        const {x,y,width,height}=rect.getBBox();
        regions[rect.parentNode.dataset.zoom]=[x,y,x+width,y+height];
      }
      lastTap=null;
      resize();
      show(W<700&&H>W&&!wide?'plan':'sheet');
    },
    focus(element){
      if(!element)return;
      const t=element.getBoundingClientRect(),r=stage.getBoundingClientRect();
      const base={x:t.left+t.width/2-r.left,y:t.top+t.height/2-r.top};
      zoom(Math.max(1,fit*5/scale),base,{x:W/2,y:H/2});
    },
    zoom,show,
    destroy(){
      observer.disconnect();
      cancelAnimationFrame(frame);
      stage.removeEventListener('wheel',wheel);
      stage.onpointerdown=stage.onpointermove=stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=null;
      stage.classList.remove('moving');
    }
  };
}
