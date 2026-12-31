import {sections,buildings,plates,pick,readAddress,address,locate} from './drawings/catalog.js?v=47';
import {render} from './drawings/atlas.js?v=47';
import {viewport} from './drawings/viewport.js?v=47';
import {saveSVG,printTools} from './drawings/export.js?v=47';

const shapes={
  list:'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1',
  cross:'M5 5l14 14M5 19 19 5',
  left:'M15 5 8 12l7 7',right:'M9 5l7 7-7 7',
  plus:'M12 5v14M5 12h14',minus:'M5 12h14',
  fit:'M3 8V4h5m8 0h5v4M3 16v4h5m8 0h5v-4M7 8h10v8H7z',
  plan:'M4 4h16v16h-5m-4 0H4V4m8 0v7m-8 2h5m4 0h7',
  layers:'m12 3 10 5-10 5L2 8ZM2 12l10 5 10-5M2 16l10 5 10-5',
  export:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  link:'m10 8 3-3a4.3 4.3 0 0 1 6 6l-3 3m-2 2-3 3a4.3 4.3 0 0 1-6-6l3-3m1 5 6-6',
  print:'M7 7V3h10v4M7 17H3V8h18v9h-4M7 13h10v8H7zm9-2h1',
  expand:'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6',
  reduce:'M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3',
  route:'M8 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM22 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM8 5h9a3.5 3.5 0 0 1 0 7H7a3.5 3.5 0 0 0 0 7h9',
  visit:'M5 19 19 5M7 5h12v12'
};
const icon=name=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${shapes[name]}"/></svg>`;
const button=(action,shape,title,words='')=>`<button type="button" title="${title}" aria-label="${title}" data-action="${action}">${icon(shape)}${words?'<span>'+words+'</span>':''}</button>`;
const layers=[['dimensions','轴线与尺寸'],['names','名称与标注'],['fixtures','家具与设施'],['detail','局部详图']];
const number=n=>String(n).padStart(2,'0');
function directory(){
  return sections.map(([title,group])=>{
    const items=buildings.filter(b=>b.code[0]===group);
    return (group==='G'?'':`<h3>${title}</h3>`)+items.map(b=>`<button data-building="${b.id}">
      <b>${b.code}</b><span>${b.name}</span>${b.tabs.length>1?'<small>'+b.tabs.length+' 张</small>':''}
    </button>`).join('');
  }).join('');
}
function controls(){
  return `<div class="atlas">
    <button class="atlas-scrim" data-action="dismiss" aria-label="关闭图纸目录" tabindex="-1"></button>
    <aside class="atlas-index" aria-label="图纸目录" id="atlasIndex">
      <div class="atlas-mast"><h2>图纸目录</h2><small>共 ${plates.length} 张</small>
        ${button('dismiss','cross','关闭图纸目录')}</div>
      <div class="atlas-list">${directory()}</div>
      <div class="atlas-credit">依据校园模型绘制 · 非实测</div>
    </aside>
    <div class="atlas-desk">
      <div class="atlas-bar">
        ${button('index','list','打开图纸目录','目录')}
        <div class="atlas-name" aria-live="polite"></div>
        <div class="atlas-tabs" role="group" aria-label="选择楼层或分图"></div>
        <div class="atlas-tools">
          ${button('route','route','从南门查步行路线','查路')}
          <a class="atlas-link"></a>
          ${button('layers','layers','图层设置')}
          ${button('export','export','下载、打印或分享')}
          ${button('expand','expand','专注看图')}
        </div>
        <div class="atlas-pop atlas-layers" hidden>
          <strong>显示图层</strong>
          ${layers.map(([id,text])=>`<label><input type="checkbox" data-layer="${id}" checked>${text}</label>`).join('')}
          <small>仅调整当前图纸的显示</small>
        </div>
        <div class="atlas-pop atlas-export" hidden>
          ${button('share','link','复制本张链接','复制本张链接')}
          ${button('svg','export','下载矢量图','下载本张 SVG')}
          ${button('print','print','打印本张','打印本张')}
          ${button('all','print','打印整册','打印整册（'+plates.length+' 张）')}
          <small>选择 A3 横向、原始大小，可另存为 PDF。整册包含全部图层。</small>
        </div>
      </div>
      <div class="atlas-way" hidden>
        <div class="atlas-go">
          <div role="status"><strong></strong><small></small></div>
          <a title="从南门出发，沿这条路线步行到终点" aria-label="进入实景，从南门沿线走到终点">沿线走${icon('visit')}</a>
        </div>
        <div class="atlas-legs">
          <button data-action="pin" title="放大本段出口或终点">定位</button>
          <button data-leg="-1" aria-label="上一段">${icon('left')}</button>
          <select aria-label="查看全程或分段路线"></select>
          <button data-leg="1" aria-label="下一段">${icon('right')}</button>
          ${button('route','cross','退出查路')}
        </div>
      </div>
      <div class="atlas-stage" tabindex="0" role="region" aria-label="平面图。可拖动平移，双击放大，左右方向键翻页。">
        <div class="atlas-paper"></div>
      </div>
      <details class="atlas-notes">
        <summary><span></span><b>图面说明</b></summary>
        <div></div>
      </details>
      <div class="atlas-bottom">
        <div class="atlas-step">${button('prev','left','上一张')}<span></span>${button('next','right','下一张')}</div>
        <span class="atlas-hint"></span>
        <div class="atlas-insets" role="group" aria-label="放大局部详图"></div>
        <div class="atlas-zoom">
          ${button('minus','minus','缩小')}<button data-action="sheet" title="还原缩放" aria-label="还原缩放"></button>${button('plus','plus','放大')}
          ${button('fit','fit','显示整张图纸','整张')}${button('plan','plan','聚焦主图','主图')}
        </div>
      </div>
      <div class="atlas-notice" role="status" hidden></div>
    </div>
  </div>`;
}

export function showDrawings(content){
  const previousTitle=document.title;
  content.innerHTML=controls();
  const root=content.querySelector('.atlas');
  const find=selector=>root.querySelector(selector);
  const action=name=>find('[data-action="'+name+'"]');
  const stage=find('.atlas-stage'),paper=find('.atlas-paper'),tabs=find('.atlas-tabs');
  const insets=find('.atlas-insets'),notes=find('.atlas-notes');
  const notice=find('.atlas-notice'),link=find('.atlas-link');
  const abort=new AbortController(),{signal}=abort;
  const way=find('.atlas-way');
  let plate,noticeTimer,walker,walking=false;
  const locating=new URLSearchParams(location.search);
  async function toggleRoute(initial){
    if(walking){
      walking=false;
      walker.close();
      action('route').setAttribute('aria-pressed','false');
      way.hidden=true;
      root.classList.remove('routing');
      history.replaceState(history.state,'',address(plate));
      camera.show();
      return;
    }
    const button=action('route');
    if(button.disabled)return;
    button.disabled=true;
    button.setAttribute('aria-busy','true');
    try{
      if(!walker){
        const {walkPlans}=await import('./drawings/routes.js?v=47');
        if(signal.aborted)return;
        walker=await walkPlans({plates,bar:way,paper,display:p=>display(p,true,true),message,signal});
      }
      if(signal.aborted)return;
      walker.show(plate,false,initial);
      walking=true;
      notes.open=false;
      way.hidden=false;
      root.classList.add('routing');
      button.setAttribute('aria-pressed','true');
      camera.show('plan');
    }catch(error){
      if(!signal.aborted)console.warn('无法打开步行路线',error);
      walker?.close();
      if(!signal.aborted)message('路线暂时加载失败，可点查路重试');
    }finally{
      button.disabled=false;
      button.removeAttribute('aria-busy');
    }
  }
  const camera=viewport(stage,paper,(pct,mode)=>{
    if(walking)walker.paint();
    if(mode!=='manual')paper.classList.toggle('framed',mode==='plan');
    action('sheet').textContent=pct+'%';
    action('minus').disabled=pct<=100;
    action('fit').setAttribute('aria-pressed',mode==='sheet');
    action('plan').setAttribute('aria-pressed',mode==='plan');
    for(const b of insets.children)b.setAttribute('aria-pressed',mode===b.dataset.inset);
  },(id,index)=>display(pick(id,index)),e=>walking&&walker.tap(e));
  function printSheet(){
    const original=paper.firstElementChild;
    if(!walking)return original;
    const clean=original.cloneNode(true);
    clean.querySelector('[data-walk]')?.remove();
    return clean;
  }
  const printer=printTools(()=>({plate,svg:printSheet()}));
  function message(text){
    clearTimeout(noticeTimer);
    notice.textContent=text;
    notice.hidden=false;
    noticeTimer=setTimeout(()=>notice.hidden=true,2400);
  }
  function popover(which){
    const share=action('share'),label=walking?'复制整条步行路线':'复制本张链接';
    share.title=label;
    share.setAttribute('aria-label',label);
    share.querySelector('span').textContent=label;
    for(const name of ['layers','export']){
      const box=find('.atlas-'+name);
      const show=which===name&&box.hidden;
      box.hidden=!show;
      action(name).setAttribute('aria-expanded',show);
    }
  }
  function scrollToItem(){
    if(plate?.id==='site'){find('.atlas-list').scrollTop=0;return}
    const selected=find('[data-building][aria-current]');
    if(selected)selected.scrollIntoView({block:'nearest'});
  }
  function index(show){
    root.classList.toggle('listing',show);
    find('.atlas-desk').inert=show;
    action('index').setAttribute('aria-expanded',show);
    if(show){
      scrollToItem();
      find('[data-building][aria-current]').focus({preventScroll:true});
    }
  }
  function expand(){
    const on=document.body.classList.toggle('drawing-focus');
    const b=action('expand');
    b.title=on?'退出专注看图':'专注看图';
    b.setAttribute('aria-label',b.title);
    b.innerHTML=icon(on?'reduce':'expand');
    if(!on)scrollToItem();
  }
  function display(next,initial=false,leg=false){
    // Browser Back returns to the clickable campus map. Flipping through
    // the floors of a building does not fill the history with every sheet.
    if(!initial){
      if(!walking&&next.id==='site'&&history.state?.fromCampusMap){history.back();return}
      if(!walking&&plate.id==='site'&&next.id!=='site')history.pushState({...history.state,fromCampusMap:true},'',address(next));
      else history.replaceState(history.state,'',address(next));
    }
    const drawing=render(next);
    plate=next;
    const i=plates.indexOf(plate);
    document.title=plate.caption+' · 大同一中建筑图纸';
    find('.atlas-name').innerHTML=`<b>${plate.no}</b><h2>${plate.name}</h2>`;
    tabs.hidden=plate.tabs.length===1;
    tabs.innerHTML=plate.tabs.map((name,j)=>`<button data-floor="${j+1}" aria-pressed="${j+1===plate.index}">${name}</button>`).join('');
    find('.atlas-step span').textContent=number(i+1)+' / '+plates.length;
    action('prev').disabled=i===0;
    action('next').disabled=i===plates.length-1;
    const overview=plate.id==='site';
    find('.atlas-hint').hidden=!overview;
    find('.atlas-hint').textContent='点选总图中的建筑，查看分图';
    insets.hidden=overview;
    insets.innerHTML=drawing.details.map((title,i)=>
      '<button data-inset="'+(i+1)+'" title="放大'+title+'"><b>0'+(i+1)+'</b><span>'+title+'</span></button>'
    ).join('');
    notes.hidden=overview;
    notes.open=drawing.wide&&innerHeight>=780&&innerHeight>innerWidth*1.68;
    find('.atlas-notes summary span').textContent=plate.no+'　1:'+drawing.ratio+'　模型示意';
    find('.atlas-notes div').innerHTML=drawing.notes.map(([title,description])=>
      '<p><b>'+title+'</b>'+description+'</p>').join('');
    link.innerHTML=(overview?'校园鸟瞰':'进入实景')+icon('visit');
    link.href=locate(plate);
    link.setAttribute('aria-label',overview?'打开三维校园鸟瞰':'进入'+plate.name+'实景');
    for(const b of root.querySelectorAll('[data-building]')){
      if(b.dataset.building===plate.id)b.setAttribute('aria-current','true');
      else b.removeAttribute('aria-current');
    }
    index(false);
    scrollToItem();
    paper.innerHTML=drawing.markup;
    for(const input of root.querySelectorAll('[data-layer]')){
      input.checked=true;
      input.parentElement.hidden=!paper.querySelector('[data-part="'+input.dataset.layer+'"]');
    }
    action('layers').hidden=!find('.atlas-layers label:not([hidden])');
    const [l,t,r,b]=drawing.area;
    paper.style.setProperty('--plot','inset('+[t/11.88,(1680-r)/16.8,(1188-b)/11.88,l/16.8].join('% ')+'%)');
    camera.setArea(drawing.area,drawing.wide);
    if(walking){
      notes.open=false;
      walker.show(plate,leg);
      camera.show('plan');
    }
  }
  function step(delta){
    const next=plates[plates.indexOf(plate)+delta];
    if(next)display(next);
  }
  async function share(){
    const url=new URL(walking?walker.share():address(plate),location.href).href;
    try{
      await navigator.clipboard.writeText(url);
      message(walking?'已复制从南门出发的路线':'已复制 '+plate.no+' 的链接');
    }catch{
      if(!signal.aborted)window.prompt('复制这张图的链接',url);
    }
  }
  const actions={
    prev:()=>step(-1),next:()=>step(1),index:()=>index(true),dismiss:()=>index(false),
    plus:()=>camera.zoom(1.4),minus:()=>camera.zoom(1/1.4),
    plan:()=>camera.show('plan'),fit:()=>camera.show(),sheet:()=>camera.show(),
    route:()=>toggleRoute(),pin:()=>camera.focus(paper.querySelector('[data-walk] circle:last-child')),share,svg:()=>saveSVG(plate,printSheet()),
    print:()=>printer.print(false),all:()=>printer.print(true),expand
  };
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    const {action:key,building,floor,inset}=b.dataset;
    if(key==='export'||key==='layers'){popover(key);return}
    popover();
    if(building)display(pick(building,building===plate.id?plate.index:1));
    else if(inset)camera.show(inset);
    else if(floor){
      display(pick(plate.id,floor));
      find('[data-floor="'+floor+'"]').focus({preventScroll:true});
    }else actions[key]?.();
  });
  root.addEventListener('change',e=>{
    const {layer}=e.target.dataset;
    if(!layer)return;
    for(const g of paper.querySelectorAll('[data-part="'+layer+'"]')){
      g.style.display=e.target.checked?'':'none';
    }
    if(layer==='detail'){
      insets.hidden=!e.target.checked;
      if(insets.hidden&&insets.querySelector('[aria-pressed=true]'))camera.show();
    }
  });
  document.addEventListener('pointerdown',e=>{
    if(!e.target.closest('.atlas-pop,[data-action="export"],[data-action="layers"]'))popover();
  },{signal});
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]'))return;
    if(e.key==='Escape'){
      if(find('.atlas-pop:not([hidden])'))popover();
      else if(root.classList.contains('listing'))index(false);
      else if(walking)toggleRoute();
      else if(document.body.classList.contains('drawing-focus'))expand();
      return;
    }
    if(root.classList.contains('listing')||['INPUT','SELECT'].includes(e.target.tagName))return;
    const cmd={'-':'minus','+':'plus','=':'plus','0':'fit',ArrowRight:'next',ArrowLeft:'prev'}[e.key];
    if(cmd){e.preventDefault();actions[cmd]()}
  },{signal});
  window.addEventListener('resize',()=>{if(!action('index').offsetWidth)index(false)},{signal});
  action('index').setAttribute('aria-controls','atlasIndex');
  popover();
  display(readAddress(location.search),true);
  action('route').setAttribute('aria-pressed','false');
  if(locating.has('route'))toggleRoute(Number(locating.get('route')));
  return ()=>{
    abort.abort();
    clearTimeout(noticeTimer);
    printer.destroy();
    camera.destroy();
    document.title=previousTitle;
    document.body.classList.remove('drawing-focus');
  };
}
