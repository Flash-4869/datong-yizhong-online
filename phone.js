// The stylesheet and the control layout share a single breakpoint, including
// when a foldable opens or a phone rotates with an overlay on screen.
const $=id=>document.getElementById(id);
export const phone=matchMedia($('phoneStyles').media);
const locations={
  gate:'校园南侧 · 向阳街',teaching:'博学楼 · 南门正北',badge:'主教学楼 · 正门上方',
  corridor:'两栋博学楼之间',courtyard:'博学楼与博士楼之间',track:'校园东侧 · 田径场',
  court:'校园东南角',field:'校园东侧 · 操场上空',library:'校园西南角 · 向阳街',
  canteen:'校园西侧 · 图书馆以北','dorm-south':'校园西侧 · 食堂以北',
  'dorm-north':'校园西北角 · 柳航里',bike:'北侧白棚 · 网球场以西',
  hall:'校园东侧 · 田径场以南',boshi:'中央庭院以北',tennis:'校园北侧 · 自行车棚以东'
};

export function setExpanded(open){
  $('info').classList.toggle('expanded',open);
  $('expandInfo').setAttribute('aria-expanded',String(open));
  $('details').scrollTop=0;
}

export function showSummary(site,src){
  if(!phone.matches)return;
  if($('preview').src!==src)$('preview').src=src;
  $('summaryTitle').textContent=site.name;
  $('position').textContent=locations[site.id]||site.zone;
}

function swipe(panel,fn){
  let start;
  panel.addEventListener('touchstart',e=>{
    start=phone.matches&&e.touches.length===1&&!e.target.closest('#details')?.scrollTop?e.touches[0]:null;
  },{passive:true});
  panel.addEventListener('touchend',e=>{
    if(!start)return;
    const {clientX,clientY}=e.changedTouches[0];
    const dx=clientX-start.clientX,dy=clientY-start.clientY;
    start=null;
    if(Math.abs(dy)>Math.max(36,Math.abs(dx)))fn(dy);
    // Some browsers suppress a tap immediately after swiping the card.
    // Dispatch it once here and leave mouse and keyboard activation native.
    else if(e.cancelable&&Math.hypot(dx,dy)<9&&e.target.closest('#expandInfo')){
      e.preventDefault();
      $('expandInfo').click();
    }
  },{passive:false});
}

export function setupPhone(onChange){
  const menu=$('phoneMenu');
  // Move the original controls so their handlers, pressed states and the
  // selected archive tab are shared with desktop, even after a resize.
  const slots=new Map();
  function move(el,parent,before=null){
    const marker=document.createComment(el.id||'navigation');
    el.before(marker);
    slots.set(el,marker);
    parent.insertBefore(el,before);
  }
  function layout(){
    menu.close();
    for(const id of ['more','quick','summary'])$(id).hidden=!phone.matches;
    if(phone.matches){
      move($('looks'),$('more').parentElement,$('more'));
      move(document.querySelector('.nav'),$('menuPages'));
      move($('upload'),$('menuPages'));
      for(const id of ['lighting','dayToggle','topview','sound','share','full','help','times'])move($(id),$('menuTools'));
      for(const id of ['labels','home'])move($(id),$('quick'));
      move($('listButton'),$('actions'),$('play'));
      move($('collapse'),$('summary'));
    }else{
      for(const [el,marker] of slots)marker.replaceWith(el);
      slots.clear();
      setExpanded(false);
    }
  }
  layout();
  phone.addEventListener('change',()=>{layout();onChange()});
  $('more').onclick=()=>{
    if(!$('directory').hidden)$('fold').click();
    $('times').hidden=true;
    menu.showModal();
    menu.scrollTop=0;
  };
  menu.addEventListener('click',e=>{
    if(e.target===menu||(!e.target.closest('#times')&&e.target.closest('button:not(#timeToggle)')))menu.close();
  },true);
  $('directoryShade').onclick=()=>$('fold').click();
  $('expandInfo').onclick=()=>setExpanded(!$('info').classList.contains('expanded'));
  swipe($('info'),dy=>{
    const expanded=$('info').classList.contains('expanded');
    if(dy>0&&!expanded)$('collapse').click();
    else if(expanded!==(dy<0))setExpanded(dy<0);
  });
  swipe($('directory').querySelector('.head'),dy=>{
    if(dy>0)$('fold').click();
  });
}
