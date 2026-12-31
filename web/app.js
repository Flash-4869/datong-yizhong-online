import {findMoment,moments,momentView,schoolDay} from './school-day.js?v=31';
import {deskOccupied,commonOccupied} from './campus-scenes.js?v=47';
import {hhmm} from './climate.js?v=17';
import {weatherControls} from './weather.js?v=31';
import {seasonAt} from './seasons.js?v=19';
import {glyph} from './icons.js';
import {loadPanorama} from './panorama.js';
import {phone,setupPhone,setExpanded,showSummary} from './phone.js?v=31';
import {aerialStop,streetStop,firstPersonPose} from './ground.js?v=43';
import {deckOf,floorOf} from './buildings/staircases.js?v=47';
import {wingAt,wingStops,floorLinks} from './wing-plan.js?v=47';
import {passageAt} from './passage-plan.js?v=47';
import {foyerAt,lowerEntry,legacyGroundEntry,walkingStarts} from './entry-layout.js?v=47';
import {insideCommons,roomVisits,commonSeatAt,savedCommonSeat,nextVisit} from './commons-layout.js?v=47';
import {levels,colors,wings,stairs,belowStairs,entryView,roomView,stairView,hallView,currentRoom,staircase,
  inRoom,inHall,nearbySeat,seatedAt,savedSeat} from './classroom-layout.js?v=47';
import {diningFloor,mealLocation,onWestRoad} from './dining-plan.js?v=47';
import {Walker,eyeHeight,paces} from './walk.js?v=48';
import {inStands} from './field-plan.js?v=47';

const $=id=>document.getElementById(id);
const icon={
  sound:'<path d="M11 4 6 9H3v6h3l5 5zM15 9q3 3 0 6m3-9q6 6 0 12"/>',
  mute:'<path d="M11 4 6 9H3v6h3l5 5zM16 10l5 5m0-5-5 5"/>',
  share:'<path d="M9.8 14.2a4.5 4.5 0 0 0 6.4 0l4-4a4.5 4.5 0 0 0-6.4-6.4l-2.2 2.3M14.2 9.8a4.5 4.5 0 0 0-6.4 0l-4 4a4.5 4.5 0 0 0 6.4 6.4l2.2-2.3"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.2 9a2.85 2.85 0 1 1 4.4 2.4c-1.2.8-1.6 1-1.6 2.5M12 17h.01"/>',
  full:'<path d="M3.8 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  small:'<path d="M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5"/>',
  home:'<path d="M4 10a8 8 0 1 1 1.5 7M4 4v6h6"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  cube:'<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10"/>',
  pano:'<path d="M2 5q10 4 20 0v14q-10-4-20 0zM5 15l4-4 3 3 3-3 4 4"/>',
  film:'<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',
  play:'<path d="M6 4a1 1 0 0 1 1.5-.9l13 8a1 1 0 0 1 0 1.8l-13 8a1 1 0 0 1-1.5-.9z" fill="currentColor" stroke="none"/>',
  pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',
  mouse:'<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>'
};
const svg=name=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icon[name]+'</svg>';
function button(id,name,label){
  const el=$(id);el.innerHTML=svg(name);
  if(label)el.setAttribute('aria-label',label);
  el.title=el.getAttribute('aria-label');
}
for(const name of ['share','help','home','full'])button(name,name);
for(const name of ['close','exit','closeCopy'])button(name,'close');
button('sound','mute');
import {landmarks as sites,campusPlan,westBuildingAt,canonicalPlace,inShelter} from './landmarks.js?v=47';
Object.assign(icon,{
  map:'<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zm6-2v16m6-14v16"/>',
  list:'<path d="M9 6h12M9 12h12M9 18h12M3 6h1m-1 6h1m-1 6h1"/>',
  next:'<path d="m9 5 7 7-7 7"/>',prev:'<path d="m15 5-7 7 7 7"/>',down:'<path d="m6 9 6 6 6-6"/>',
  focus:'<path d="M9 4H4v5m11-5h5v5M9 20H4v-5m11 5h5v-5"/><circle cx="12" cy="12" r="4"/>',
  cloud:'<path d="M6 18a4 4 0 0 1-.5-8A6.25 6.25 0 0 1 18 9a4.5 4.5 0 0 1 0 9Z"/>',
  fog:'<path d="M3 7h14m-9 5h13M3 17h13"/>',
  rain:'<path d="M5 14a3.5 3.5 0 0 1 1-7A5.8 5.8 0 0 1 17 7a3.6 3.6 0 0 1 2 7M9 14l-2 5m7-5-3 7m7-4-1 3"/>',
  snow:'<path d="M12 2v20M3 7l18 10M3 17 21 7m-12-3 3 3 3-3M9 20l3-3 3 3M3 10l4-1-1-4m12 14-1-4 4-1M3 14l4 1-1 4M18 5l-1 4 4 1"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M2 12h2m16 0h2M12 2v2m0 16v2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  vista:'<rect x="2" y="4" width="20" height="16" rx="3"/><circle cx="8" cy="9" r="1.5"/><path d="m3 18 5-5 3 3 5-7 6 8"/>',
  night:'<path d="M21 13A9.2 9.2 0 1 1 11 3a8 8 0 0 0 10 10Z"/>',
  minus:'<path d="M4 12h16"/>',prevStop:'<path d="M5 5v14m14-14-11 7 11 7z"/>',nextStop:'<path d="M19 5v14M5 5l11 7-11 7z"/>'
});
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const args=new URLSearchParams(location.search);
const stages=sites.map(s=>s.id);
const overviewIndex=stages.indexOf('overview');
const mapped=sites.flatMap((site,i)=>site.id==='badge'||site.id==='overview'?[]:[i]);
const mainPins=['gate','teaching','library','canteen','track'].map(id=>stages.indexOf(id));
const phonePins=[...new Set([...mainPins,...mapped,2])];
const sharedFacilities=['tennis'];
const matches=(site,group=zone)=>group==='总览'||site.zone===group||group==='设施'&&sharedFacilities.includes(site.id);
const coarse=matchMedia('(pointer:coarse)').matches,small=()=>innerWidth<985||innerHeight<610;
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const scene=$('scene'),canvas=$('world'),pc=$('panorama'),poster=$('poster'),ambience=$('ambience');
const linkedLevel=levels.includes(+args.get('floor'))?+args.get('floor'):2;
const classroomLink=args.get('start')==='classroom'&&args.get('mode')==='real';
let world,pano,tour,engine='loading',index=stages.indexOf(classroomLink?'teaching':canonicalPlace(args.get('start')));
let standAt,day,guide,nav,loadingNav;
const linkedMoment=args.get('mode')==='real'?findMoment(args.get('moment')):undefined;
const linkedShot=args.get('angle')==='second'?linkedMoment?.alt:linkedMoment;
if(linkedShot&&!args.has('start'))index=stages.indexOf(linkedShot.place);
let selectedMoment,secondShot,changingMoment=false;
if(index<0)index=8;
let mode=args.has('walk')?'walk':'orbit',pose,flight,zone='总览',pinOn=true,frame=0,last=0,seq=0,alertTimer,settle;
if(args.get('zone')==='facilities'||sites[index].zone==='设施')zone='设施';
let tourOrigin,idleTimer,changing=false;
let look=args.get('mode')==='real'?'real':'simple';
let seasonID=seasonAt(Date.now(),args.get('season')).id;
function showPoster(){
  if(look==='simple')poster.src='./simple/poster'+(seasonID==='summer'?'':'-'+seasonID)+'.jpg?v=19';
}
if(!args.has('drawings'))showPoster();
let touring=false,playing=false,elapsed=0,infoOpen=index!==8;
const touches=new Map(),keys=new Set();
let joystick=null,axes=[0,0],pinch=null;
const walker=new Walker();
const paceKey='dt1.walk.gear';
let gear=2;
try{
  const saved=Number(localStorage.getItem(paceKey));
  if(paces[saved-1])gear=saved;
}catch{}
let brisk=false;
const walking=()=>engine==='3d'&&mode==='walk'&&!touring;
const realWorld=()=>engine==='3d'&&look==='real';
const inPerson=()=>walking()&&realWorld();
const locked=()=>document.pointerLockElement===scene;
const canLock=!coarse&&typeof scene.requestPointerLock==='function';
const groundStop=i=>look==='real'?stages.indexOf(streetStop(stages[i])):([0,1,1,3,4,5,6,5,0][i]??i);
const label=(id,markup)=>$(id).innerHTML=markup;
const act=(id,fn)=>$(id).onclick=fn;
function say(text,ms=3000){
  clearTimeout(alertTimer);$('toast').textContent=text;$('toast').hidden=false;
  alertTimer=setTimeout(()=>$('toast').hidden=true,ms);
}
function show(layer){
  canvas.classList.toggle('active',layer===canvas);
  pc.classList.toggle('active',layer===pc);
}
button('fold','close','收起校园名录');button('collapse','close','关闭地点介绍');
button('minus','minus');button('next','nextStop');button('previous','prevStop');
label('plus',glyph('add'));label('labels',glyph('pin'));
label('listButton',svg('list')+'校园名录');
label('play',svg('play')+'自动巡游');label('home',svg('home')+'复位');
label('lastPlace',svg('prev')+'上一处');label('nextPlace','下一处'+svg('next'));
label('addHere',glyph('imagePlus')+'补充照片');
showMap(false);
let filter;
function filterCards(group){
  filter=group;
  const room=$('roomCard'),inside=insideSchool();
  const interiors=$('commonsCard');
  interiors.hidden=!realWorld()||!['总览','教学','设施'].includes(group);
  if(!interiors.hidden&&!interiors.firstChild.src)interiors.firstChild.src='./thumb/boshi-inside-0.jpg?v=34';
  room.hidden=!realWorld()||!['总览','教学'].includes(group);
  if(!room.hidden&&!room.firstChild.src)room.firstChild.src='./thumb/classroom.jpg?v=34';
  room.setAttribute('aria-current',String(inside));
  cards[teaching].setAttribute('aria-current',String(index===teaching&&!inside));
  for(const b of $('zones').children)b.setAttribute('aria-pressed',String(group===b.textContent));
  cards.forEach((card,i)=>card.hidden=!matches(sites[i],group)||(realWorld()&&aerialStop(stages[i])));
}
function showMap(open){
  $('mini').hidden=!open;
  $('mapButton').setAttribute('aria-expanded',String(open));
  label('mapButton',svg('map')+(phone.matches&&open?'返回名录':'校园平面图')+svg('down'));
}
function directory(open){
  if(open&&walking())resetInput();
  $('directory').hidden=!open;$('listButton').hidden=open;
  $('listButton').setAttribute('aria-expanded',String(open));
  $('directoryShade').hidden=!phone.matches||!open;
  $('tourUI').classList.toggle('browsing',phone.matches&&open);
  if((phone.matches||inPerson())&&open){
    showMap(false);
    filterCards(infoOpen&&zone==='总览'?sites[index].zone:zone);
    $('places').scrollTop=0;
    if(infoOpen)cards[index].scrollIntoView({block:'nearest'});
    $('fold').focus({preventScroll:true});
  }
  if(open&&small())$('times').hidden=true;
  draw();
}
act('fold',()=>{directory(false);if(phone.matches)$('listButton').focus({preventScroll:true})});
act('listButton',()=>directory(true));
act('addHere',()=>$('upload').click());
act('mapButton',()=>{
  showMap($('mini').hidden);
  if(!$('mini').hidden)$('directory').scrollTop=$('directory').scrollHeight;
  draw();
});
label('simple',glyph('box')+'简约');
label('real',svg('vista')+'实景');
const cards=[],pins=[];
function setLook(){
  const previews=engine==='pano'||look==='real'?'thumb':'simple';
  for(const b of $('looks').children)b.setAttribute('aria-pressed',String(b.id===look));
  const seasonFolder=previews==='simple'&&seasonID!=='summer'?seasonID+'/':'';
  cards.forEach((card,i)=>{
    const suffix=previews==='simple'?'.jpg?v=19':stages[i]==='canteen'?'.jpg?v=43':'.jpg?v=25';
    card.firstChild.src='./'+previews+'/'+seasonFolder+stages[i]+suffix;
  });
  if(infoOpen)showSummary(sites[index],cards[index].firstChild.src);
}
async function changeLook(name,event){
  if(changing||engine!=='3d')return;
  if(look===name){
    if(name==='real'){
      if(!walking())enterGround();
      requestLook(event);
    }
    return;
  }
  endGuide();
  changing=name;
  // Use the click while it still counts as a user gesture. The model may
  // take several seconds to load, and Esc during that wait must be honoured.
  if(name==='real')requestLook(event);
  $('times').hidden=true;
  $('looks').setAttribute('aria-busy','true');
  $('progress').hidden=false;
  $('progress').lastChild.textContent=name==='real'?'正在加载实景模型':'正在加载简约模型';
  try{
    await world.select(name,progress);
    look=name;
    if(name==='simple')weather.exitMoment();
    setLook();
    if(name==='real'){
      if(walking())visit(index,pose,true);
      else enterGround();
    }
    else if(name==='simple'&&walking())visit(overviewIndex);
    else{display();draw()}
    if(locked())showLookHint();
  }catch(error){
    if(locked())document.exitPointerLock();
    console.warn('Could not switch models',error);
    say('模型未能加载，已保留当前画面。请稍后重试');
  }finally{
    changing=false;$('progress').hidden=true;$('looks').removeAttribute('aria-busy');
  }
}
function progress(p){$('progress').lastChild.textContent='正在加载实景模型　'+p+'%'}
act('real',e=>changeLook('real',e));
act('simple',()=>changeLook('simple'));
sites.forEach((s,i)=>{
  const card=document.createElement('button');card.className='card';card.dataset.place=s.id;
  card.innerHTML='<img alt="">'+s.name+svg('next');
  card.onclick=()=>{if(phone.matches||inPerson())zone=filter;chooseStop(i)};
  cards.push(card);$('places').append(card);
  if(i===overviewIndex)return;
  const pin=document.createElement('button');pin.className='pin';pin.textContent=s.name;
  pin.hidden=true;pin.onclick=()=>visit(i);pins[i]=pin;$('pins').append(pin);
});
const teaching=stages.indexOf('teaching');
cards[teaching].after($('roomCard'));
$('roomCard').insertAdjacentHTML('beforeend',svg('next'));
act('roomCard',openFloors);
$('commonsCard').insertAdjacentHTML('beforeend',svg('next'));
act('commonsCard',()=>openFacilities(localFacility()||'boshi'));
act('floorButton',openLocalGuide);
setLook();
for(const name of ['总览','教学','运动','设施','风物']){
  const b=document.createElement('button');b.textContent=name;
  b.onclick=()=>{
    // Browsing a phone sheet must not move the camera until a stop is picked.
    if(phone.matches||inPerson())filterCards(name);
    else{zone=name;visit(overviewIndex,null,false,true)}
    $('places').scrollTop=$('directory').scrollTop=0;
  };
  $('zones').append(b);
}
const mealPins=walkingStarts('canteen').filter(stop=>stop.pin);
const gateMarks=mealPins.map(({id,label,pin:[x,z]})=>
  '<a data-via="'+id+'" href="?mode=real&amp;start=canteen&amp;via='+id+'" aria-label="'+label+'" transform="translate('+x+' '+z+')">'+
    '<title>'+label+'</title><rect x="-17" y="-16" width="34" height="32" fill="transparent"/>'+
    '<rect x="-11" y="-11" width="22" height="22" rx="5" fill="#a64724" stroke="white" stroke-width="3"/>'+
    '<path d="M-5 6V-5H5V6" fill="none" stroke="white" stroke-width="3"/></a>').join('');
label('mini',campusPlan(mapped.map(i=>{
  const s=sites[i];
  return '<circle cx="'+s.x+'" cy="'+s.z+'" r="10" data-mark="'+i+'"><title>'+s.name+'</title></circle>';
}).join('')+gateMarks+'<path id="heading" d="M0-17 11 11 0 6 -11 11Z" fill="#efa832" stroke="#453722" stroke-width="2" pointer-events="none"/>'));
$('mini').firstChild.setAttribute('role','group');
$('mini').onclick=e=>{
  const via=e.target.closest('[data-via]')?.dataset.via;
  if(via&&realWorld()){
    if(e.ctrlKey||e.metaKey||e.shiftKey)return;
    e.preventDefault();
    const {view}=mealPins.find(stop=>stop.id===via);
    return visit(stages.indexOf('canteen'),{...view,y:eyeHeight});
  }
  const el=$('mini').firstChild;
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(el.getScreenCTM().inverse());
  const n=e.target.dataset.mark;
  chooseStop(n===undefined?nearest(p.x,p.y):+n);
};
function chooseStop(i){
  if(realWorld())visit(i,null,true);
  else visit(i);
}
function nearest(x,z){
  if(inShelter(x,z))return stages.indexOf('bike');
  const west=westBuildingAt(x,z);
  if(west)return stages.indexOf(west);
  const dist=i=>Math.hypot(sites[i].x-x,sites[i].z-z);
  return mapped.reduce((a,b)=>dist(a)<dist(b)?a:b);
}
function identify({x,y,z}){
  const west=westBuildingAt(x,z);
  if(west)return stages.indexOf(west);
  if(x>69&&x<130&&z>=27&&z<74)return stages.indexOf('hall');
  if(x>-79&&x<52&&z<-43&&z>-101)return stages.indexOf('boshi');
  if(z<-122&&z>=-160){
    if(x>25&&x<65)return stages.indexOf('tennis');
    if(inShelter(x,z))return stages.indexOf('bike');
  }
  if(x>70&&z<20)return z>-18&&x>120?5:7;
  if(x>130&&z>=20&&z<=130)return 6;
  if(Math.abs(x+15)<33&&z>131&&z<150)return 0;
  if(Math.abs(x+13)<68&&z>14&&z<84){
    if(Math.abs(x+13)<11&&z>65&&y>12)return 2;
    if(Math.abs(x+13)<12&&z<51&&z>34)return 3;
    return 1;
  }
  if(Math.abs(x+13)<66&&z<14&&z>-103)return 4;
  return -1;
}
const realNotes={
  gate:{note:'沿中路进校，在两侧小楼的校园一侧可上台阶进入。门房轮廓沿用原模型，入口和室内为示意。'},
  boshi:{short:'博士楼',links:['回教室','看讲台','去展柜','看教具'],
    info:'一层玻璃展廊连通两楼，沿走廊可到录播教室和物理演示区。两栋楼的东、西楼梯都可走到五层。',
    note:'教研报道提到高中部博士楼录播教室。分栋、研习与展览空间、楼层及陈设为示意。',
    source:['华东师大教研记录','https://dwgk.ecnu.edu.cn/smkx/38/5f/c20582a407647/page.htm']},
  corridor:{short:'教学连廊',links:['去连廊','看沙盘','去窗边','去后楼'],
    info:'二层玻璃连廊连通主楼与博学楼（2）。后楼两翼尽头的楼梯可到五层，也可以在中部楼梯往返一、二层。',
    note:'成对分窗参考楼间照片。后楼分区、通道、楼梯和陈设为示意。'},
  library:{short:'图书馆',links:['去借阅台','去圆厅','去书库','看文献'],
    info:'一层展厅通往天井花园。沿西翼阅览区走到底上二层，可经书库去圆厅。穿过书库东边的门，东翼楼梯通往三、四层。',
    note:'外阶、弧窗有照片，二层平台有工程记录。室内楼梯、分区和书目为示意。',
    source:['图书馆近照','https://q7.itc.cn/q_70/images03/20260710/f4d785bd79664ee78b12a7cc3b332cf3.png']},
  canteen:{short:'食堂',links:['去一楼','去窗口','去楼梯','去二楼'],
    info:'从东门进来，直走去打饭窗口，右转上楼。从南门进来，右手边通往窗口，左手边是西侧餐区。出南门右转，沿路直走可出校园西门。',
    note:'校友确认南门居中，门前道路通西门。两层餐厅、白桌、橙凳和木条包柱有报道或照片依据，门式、楼梯、座位和分区为示意。'},
  hall:{short:'演运中心',links:['去球场','去看台','去舞台','去门厅'],
    info:'从看台西侧的平路穿过北门进入环廊，绕场馆一圈可从南侧回到球场，也可以继续往南走到活动厅和展廊。',
    note:'报到图确认楼位和西门。东南片区用途待核，活动空间、通道、球场、看台和舞台为示意。'},
  'dorm-south':{short:'宿舍南楼',links:['回门厅','看寝室'],
    info:'从院子进南楼，一层正中可看寝室陈设。穿过两侧书房，走廊尽头的楼梯可上到五层，楼上有寝室和自习室。',
    note:'校友确认楼位，南北按方位命名。五层按原模型窗列推定，寝室和楼梯布置为示意。'},
  'dorm-north':{short:'宿舍北楼',links:['回门厅','去自习室'],
    info:'一层中间是自习室，左右通往共享书房。书房尽头的两座楼梯通到五层，上楼后沿走廊可去寝室和休息室。',
    note:'校友确认楼位。五层按原模型窗列推定，楼梯、寝室和自习室布置为示意。'},
  track:{note:'从西看台的四条梯道转进金色排线，靠近蓝色座椅可入座。三段六排共 270 席，席数和排距均按模型。'}
};
function display(){
  const s=realWorld()?{...sites[index],...realNotes[stages[index]]}:sites[index],flat=engine==='pano',ground=mode==='walk';
  document.body.classList.toggle('tour',touring);
  document.body.classList.toggle('walking',walking());
  document.body.classList.toggle('first-person',inPerson());
  if(!inPerson())nav?.hide();
  else if(nav)nav.show();
  else if(!loadingNav)loadNavigation().catch(()=>say('小地图加载失败，按 M 可重试'));
  if(!inPerson())$('interiorTools').hidden=true;
  $('moveControls').hidden=!walking();
  displayPace();
  $('mouseLook').hidden=!canLock;
  document.body.classList.toggle('selected',infoOpen&&!touring);
  $('info').hidden=touring||!infoOpen;$('playing').hidden=!touring;$('actions').hidden=touring;
  $('info').classList.toggle('facility',index>overviewIndex);
  $('pins').hidden=flat||!pinOn||touring||ground;
  $('labels').disabled=ground||touring;
  $('lighting').hidden=flat;
  $('dayToggle').hidden=!inPerson();
  $('labels').hidden=$('topview').hidden=flat||realWorld();
  $('play').hidden=$('home').hidden=realWorld();
  $('looks').hidden=flat;
  if(phone.matches){
    $('quick').hidden=ground||touring||infoOpen;
    if(infoOpen)showSummary(s,cards[index].firstChild.src);
  }
  $('times').hidden=true;
  $('enter').setAttribute('aria-pressed',String(ground||flat));
  label('enter',realWorld()?svg('home')+(document.body.classList.contains('indoors')?'回到广场':'视角复位'):flat?svg('cube')+'尝试 3D':ground?svg('cube')+'返回鸟瞰':glyph('walk')+'地面漫游');
  label('topview',svg('focus')+(mode==='top'?'透视':'俯瞰'));
  $('where').textContent=s.name;$('describe').textContent=s.info;
  $('basis').hidden=!s.note;$('basis').textContent=s.note||'';
  $('citation').hidden=!s.source;
  if(s.source){
    $('citation').href=s.source[1];$('citation').textContent=s.source[0]+' ↗';
  }
  $('mode').textContent=(flat?'360° 全景':s.zone)+'　/　'+String(index+1).padStart(2,'0');
  $('hint').hidden=touring||infoOpen||engine==='loading';
  $('hint').textContent=flat?'拖动环顾 · 在校园名录切换全景':ground?groundHint():
    coarse?'单指旋转 · 双指缩放 · 点按建筑':'拖动旋转 · 滚轮缩放 · 右键平移 · 点选建筑';
  cards.forEach((c,i)=>{
    c.setAttribute('aria-current',String(i===index));
    pins[i]?.setAttribute('aria-current',String(i===index));
  });
  filterCards((phone.matches||inPerson())&&!$('directory').hidden?filter:zone);
  if(infoOpen&&!$('directory').hidden&&!cards[index].hidden){
    cards[index].scrollIntoView({block:'nearest'});
  }
  for(const m of $('mini').querySelectorAll('[data-mark]')){
    const i=+m.dataset.mark;
    m.style.display=realWorld()&&aerialStop(stages[i])?'none':'';
    m.setAttribute('aria-current',String(i===index));
  }
  if(touring){
    $('station').textContent='第 '+(index+1)+' 站　'+s.name;
    $('story').textContent=s.info;
    button('pause',playing?'pause':'play',playing?'暂停':'继续');
  }
}
function locate(){
  const d=pose.range||0;
  $('heading').setAttribute('transform','translate('+clamp(pose.x+d*Math.cos(pose.pitch)*Math.sin(pose.yaw),-163,165)+' '+clamp(pose.z-d*Math.cos(pose.pitch)*Math.cos(pose.yaw),-155,139)+') rotate('+(pose.yaw*180/Math.PI)+')');
  if($('pins').hidden||!world||engine!=='3d')return;
  const mobile=phone.matches;
  if(mobile&&(infoOpen||!$('directory').hidden))return;
  const wide=mobile&&zone==='总览'&&d>=overview().range*.84;
  const compactPins=mobile&&(innerWidth<=345||innerHeight<=350);
  const placed=[];
  const controls=$(mobile?'quick':'tools').getBoundingClientRect();
  const left=mobile?innerWidth-controls.right:$('directory').hidden?5:$('directory').getBoundingClientRect().right+6;
  const top=mobile?$('more').parentElement.offsetHeight+16:Math.min(169,$('tools').offsetTop+40);
  const bottom=mobile?$('dock').getBoundingClientRect().top-41:innerHeight-($('dock').offsetHeight+38);
  const order=mobile?phonePins:new Set([index,0,1,4,7,6,...mapped,2]);
  for(const i of order){
    if(i===8)continue;
    const pin=pins[i],s=sites[i],p=world.project(s);
    const y=p.y-37,n=pin.textContent.length;
    const w=mobile?(compactPins?n*13+14:n*13.5+24):n*(innerWidth<560?12:14)+28;
    const right=mobile?(y>controls.top-42?controls.left-8:controls.right)
      :y<controls.top+62?controls.left-8:innerWidth-(y<controls.bottom+20?86:6);
    // A short, offset stem lets the outer buildings keep their labels on narrow phones.
    const x=mobile?clamp(p.x,left+w/2,right-w/2):p.x;
    // Keep labels for the courtyard and passage behind the facade off the crest.
    pin.hidden=(mobile&&(Math.abs(p.x-x)>w*.36||placed.length>=8||(wide&&!mainPins.includes(i))))||
      (stages[index]==='badge'&&d<40&&i!==index)||
      (i===index&&index>overviewIndex&&infoOpen&&d<40)||
      !p.visible||x-w/2<left||x+w/2>right||y<top||y>bottom||
      !matches(s)||(infoOpen&&index>overviewIndex&&i!==index)||(i===2&&i!==index&&pose.y>75)||
      placed.some(a=>Math.abs(a.x-x)<(a.w+w)/2+8&&Math.abs(a.y-y)<51);
    if(pin.hidden)continue;
    placed.push({x,y,w});
    if(mobile)pin.style.setProperty('--stem',(p.x-x).toFixed(1)+'px');
    pin.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) translate(-50%,-50%)';
  }
}
function orbit(x,y,z,range,yaw,pitch,fov=46){
  const h=range*Math.cos(pitch);
  return {x:x-h*Math.sin(yaw),y:y-range*Math.sin(pitch),z:z+h*Math.cos(yaw),range,yaw,pitch,fov};
}
function center(p){
  const h=p.range*Math.cos(p.pitch);
  return [p.x+h*Math.sin(p.yaw),p.y+p.range*Math.sin(p.pitch),p.z-h*Math.cos(p.yaw)];
}
function overview(){
  const aspect=innerWidth/innerHeight;
  const r=Math.max(450,Math.min(1080,485/aspect));
  const turn=aspect<.78?-.16:-.385;
  const offset=!small()&&!$('directory').hidden?-.073*r:aspect<.72?12:0;
  if(mode==='top')return orbit(2+offset,0,-8,r,0,-1.569);
  if(zone==='设施')return orbit(-10+offset,0,-12,r*1.06,.08,-1.12);
  if(zone==='运动')return orbit(112,0,-9,r*.82,-.7,-.85);
  if(zone==='教学')return orbit(-14,5,18,r*.56,-.54,-.78);
  if(zone==='风物')return orbit(-14,3,90,r*.48,.48,-.55);
  // Leave room for the directory and for the raised southeast corner.
  const panel=!small()&&!$('directory').hidden;
  const range=aspect<.78?Math.min(1200,500/aspect):Math.max(495,(panel?655:525)/aspect);
  const x=panel?-Math.min(68,range*.107):aspect<.78?3:2;
  return orbit(x,0,aspect<.78?3:20,range,turn,aspect<.78?-1.04:-.82);
}
const spots=[
  [-16,6,140,66,-.29,-.36],[-13,10,64,122,.38,-.39],[-13.15,18.9,69.1,17,-.085,-.14],
  [-13,11,43,58,1.39,-.45],[-13,2,-17,122,.16,-.93],[135,1,-26,105,-.36,-.58],
  [148,1,79,109,-.62,-.56],[118,1,-69,191,1.02,-.78]
];
function focus(i){
  if(i===8)return overview();
  const [x,y,z,r,a,b]=sites[i].orbit||spots[i];
  const aspect=innerWidth/innerHeight;
  // The south street is bounded by residential blocks beyond z=195.
  if(i===0)return orbit(x,y,z,51,a,b,aspect<.78?66:50);
  if(stages[i]==='courtyard'){
    // Fit both ends of the curved walks between the directory and toolbar.
    if(aspect<.9)return orbit(x,y,z,Math.min(365,137/aspect),.66,-1.04,50);
    const panel=!small()&&!$('directory').hidden;
    return orbit(x-(panel?12:0),y,z,Math.max(r,(panel?200:150)/aspect),a,b,50);
  }
  if(stages[i]==='bike'&&aspect<.78)return orbit(x,1,z,116,.98,-.72,57);
  return orbit(x,y,z,r*Math.max(1,Math.min(1.8,.9/aspect)),a,b,50);
}
function fromFrame([x,y,z,dx,dy,dz,fov]){
  return {x,y,z,yaw:Math.atan2(dx,-dz),pitch:Math.asin(clamp(dy,-1,1)),fov,range:0};
}
function initial(i){
  if(sites[i].ground){
    const [x,y,z,yaw,pitch]=sites[i].ground;
    return {x,y,z,yaw,pitch,range:0,fov:55};
  }
  const f=tour[i].frames;
  const p=fromFrame(f[Math.floor(f.length/2)]);
  p.fov=[47,53,35,54,52,56,57,48,50][i];
  if(i===0)Object.assign(p,engine==='pano'?{yaw:-.048,pitch:.199,fov:61}:{x:-16,y:2.35,z:164.5,yaw:0,pitch:.165,fov:51});
  if(i===8)Object.assign(p,{yaw:-.077,pitch:-.516,fov:49});
  if(i===5)Object.assign(p,{yaw:-.22,pitch:.017});
  return p;
}
function ground(i){
  if(look==='real'&&stages[i]==='library'){
    return {x:-93.29,y:eyeHeight,z:124.2,yaw:-1.27,pitch:.199,range:0,fov:48};
  }
  if(look==='real'&&stages[i]==='badge'){
    return {x:-13.15,y:eyeHeight,z:92,yaw:0,pitch:.65,range:0,fov:54};
  }
  const p=initial(groundStop(i));
  p.y=eyeHeight;p.fov=63;
  if(i===0||i===8)p.pitch=.103;
  if(i===5||i===7)p.yaw=.35;
  return p;
}
function viewFov(){
  if(pose.range)return pose.fov;
  return clamp(pose.fov*Math.pow(Math.max(1,1.38*innerHeight/innerWidth),.48),18,96);
}
function blend(a,b,t,arc=0){
  const p={};
  for(const k of ['x','y','z','pitch','fov','range'])p[k]=lerp(a[k],b[k],t);
  p.yaw=a.yaw+angle(b.yaw-a.yaw)*t;
  p.y+=Math.sin(t*Math.PI)*arc;
  return p;
}
function transition(next,duration=960){
  if(!pose||engine!=='3d'||!duration||reduced){pose=next;flight=null}
  else{
    const arc=Math.min(65,Math.hypot(next.x-pose.x,next.z-pose.z)*.35);
    flight={a:pose,b:next,time:0,duration,arc};
  }
  draw();
}
function lowerAccess(x,z){
  return lowerEntry(x,z)||passageAt(x,z,1)?.path||!!wingAt(x,z,1);
}
function visit(i,view=null,walk=false,keepZone=false){
  if(!tour||engine==='loading')return;
  endGuide();
  standAt=undefined;
  if(realWorld()){walk=true;i=groundStop(i)}
  resetInput({keepMouse:walk&&look==='real'});touring=playing=false;
  $('hint').classList.remove('fade');
  if(!keepZone&&!matches(sites[i]))zone='总览';
  index=i;infoOpen=!walk&&index!==8&&!view;
  if(phone.matches)setExpanded(false);
  mode=walk?'walk':'orbit';
  if(walk||small()&&!keepZone)directory(false);
  if(realWorld()){
    const aisle=i===teaching?savedSeat(view):savedCommonSeat(view,stages[i]);
    const interior=view&&(i===teaching&&(inRoom(view.x,view.z)||inHall(view.x,view.z,view.level))||
      view.level===1&&lowerAccess(view.x,view.z));
    const meal=view&&diningFloor(view.x,view.z,view.level);
    const deck=view?.level>2&&wingAt(view.x,view.z,view.level)?.zone===stages[i]?view.level:null;
    const level=meal??deck??(interior&&levels.includes(view.level)?view.level:2);
    const start=firstPersonPose(ground(i),aisle?{...view,...aisle}:view,(x,z)=>world.free(x,z,level));
    if(aisle&&start.x===aisle.x&&start.z===aisle.z){
      standAt=aisle;
      Object.assign(start,{x:view.x,y:aisle.y??view.y,z:view.z});
    }
    // The collision check uses the aisle. Restore the seat before comparing positions.
    if((meal||level!==2)&&start.x===view.x&&start.z===view.z)start.level=level;
    transition(start,0);
    updateRoom();
  }else if(engine==='pano'){
    mode='pano';pose=initial(i);fetchPano(i);
  }else if(view&&['x','y','z','yaw','pitch','fov'].every(k=>Number.isFinite(view[k]))&&view.y>0&&view.y<=1200&&Math.abs(view.x)<1200&&Math.abs(view.z)<1200&&Math.abs(view.pitch)<1.58&&view.fov>=16&&view.fov<110){
    mode=view.y<8?'walk':'orbit';
    if(mode==='walk')directory(false);
    if(mode==='walk')transition({...view,y:eyeHeight,range:0},0);
    else transition({...view,range:Math.min(1080,view.y/Math.max(.18,-Math.sin(view.pitch)))});
  }else if(walk){
    // Don't fly through intervening walls or let a drag interrupt the
    // descent before the player has reached a valid walking surface.
    transition(ground(i),0);
    if(!reduced)scene.animate([{opacity:.25},{opacity:1}],{duration:380,easing:'ease-out'});
  }else transition(focus(i));
  display();draw();
}
function step(dir){
  const choices=sites.map((s,i)=>matches(s)&&!(realWorld()&&aerialStop(s.id))?i:-1).filter(i=>i>=0);
  visit(choices[(choices.indexOf(index)+dir+choices.length)%choices.length]);
}
act('lastPlace',()=>step(-1));act('nextPlace',()=>step(1));
act('collapse',()=>{infoOpen=false;display();draw()});
act('home',()=>{zone='总览';visit(realWorld()?index:overviewIndex)});
act('topview',()=>{
  if(!world||realWorld())return;
  if(phone.matches&&touring)stopTour();
  if(mode==='top')return visit(8);
  resetInput();
  index=8;zone='总览';mode='top';infoOpen=false;display();transition(overview());
});
act('labels',()=>{pinOn=!pinOn;$('labels').setAttribute('aria-pressed',String(pinOn));display();draw()});
function enterGround(){
  visit(groundStop(index),null,true);
  if(phone.matches&&coarse)say(inPerson()?'左侧行走 · 右侧环顾 · 菜单可选「校园一日」':'左侧滑动行走 · 右侧拖动环顾',inPerson()?3500:2400);
}
act('enter',e=>{
  if(engine==='pano')return enableWorld();
  if(realWorld())return enterGround();
  if(mode==='walk')return visit(8);
  enterGround();
  if(inPerson())requestLook(e);
});
function insideSchool(){
  return !!(inPerson()&&pose&&(inRoom(pose.x,pose.z)||inHall(pose.x,pose.z,pose.level)));
}
function openFloors(){
  if(!inPerson())return;
  resetInput();directory(false);$('times').hidden=true;
  const dialog=$('floorGuide'),here=insideSchool()?pose.level??2:null;
  const room=here&&currentRoom(pose.x,pose.z);
  let selected=here??2;
  function option(parent,text,choose){
    const b=document.createElement('button');
    b.textContent=text;b.onclick=choose;
    $(parent).append(b);
    return b;
  }
  function select(n){
    selected=n;
    dialog.style.setProperty('--tone','#'+colors[n-1].toString(16));
    windowStop.hidden=!hallView(n);
    for(const b of $('chooseFloor').children)b.setAttribute('aria-pressed',String(+b.dataset.floor===n));
    for(const b of dialog.querySelectorAll('[data-room]')){
      b.setAttribute('aria-current',String(n===here&&room?.id===b.dataset.room));
    }
  }
  function go(view){
    dialog.close();
    visit(teaching,view);
  }
  for(const id of ['chooseFloor','chooseStairs','westRooms','eastRooms'])$(id).replaceChildren();
  for(const n of levels)option('chooseFloor',n+'F',()=>select(n)).dataset.floor=n;
  for(const s of stairs){
    const b=option('chooseStairs',s.name,()=>go(stairView(selected,s.id)));
    b.dataset.stairs=s.id;
    b.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20h5v-5h5v-5h5V5h4M3 11l7-7H5m5 0v5"/></svg>');
  }
  const windowStop=option('chooseStairs','中厅窗前',()=>go(hallView(selected)));
  windowStop.className='hall-window';
  windowStop.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h18v16H3zM12 3v16M3 9h18M1 21h22"/></svg>');
  for(const b of [...wings].sort((a,b)=>a.x-b.x)){
    const button=option(b.east?'eastRooms':'westRooms',b.label,()=>go(roomView(selected,b.id)));
    button.dataset.room=b.id;
  }
  $('glassPassage').onclick=()=>{dialog.close();goInside('corridor',0)};
  $('lowerDoor').onclick=()=>go(entryView(false));
  $('plazaDoor').onclick=()=>go(entryView(true));
  select(selected);
  dialog.showModal();
}
function localFacility(){
  if(!inPerson()||!pose||insideSchool())return;
  if(inStands(pose.x,pose.z)||wingAt(pose.x,pose.z,pose.level)?.zone==='gate')return;
  const entry=foyerAt(pose.x,pose.z,pose.level);
  if(entry)return entry.r.link?undefined:entry.r.zone;
  const place=stages[index];
  if(onWestRoad(pose.x,pose.z))return 'canteen';
  return insideCommons(pose.x,pose.z,pose.level)??(roomVisits[place]?place:undefined);
}
function goInside(place,n){
  visit(stages.indexOf(place),{...roomVisits[place][n],y:eyeHeight});
}
function openLocalGuide(){
  if(!inPerson())return;
  const place=localFacility();
  if(!place&&(index===teaching||insideSchool()))return openFloors();
  openFacilities(place||'boshi');
}
function openFacilities(initial){
  if(!inPerson())return;
  resetInput();directory(false);$('times').hidden=true;
  const dialog=$('commonsGuide'),list=$('commonsStops'),tabs=$('indoorTabs');
  function show(place){
    const details=realNotes[place];
    $('commonsTitle').textContent=details.short+' · 室内示意';
    $('commonsWalk').textContent=details.info;
    $('commonsBasis').textContent=details.note;
    for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.place===place));
    const starts=walkingStarts(place),choices=$('walkChoices');
    $('walkStarts').hidden=!starts.length;
    $('walkArea').textContent=place==='hall'?'东南片区入口':place==='canteen'?'从食堂和西门出发':'从一楼步行';
    choices.dataset.place=place;
    function stops(parent,locations){
      parent.replaceChildren();
      for(const {label,view} of locations){
        const button=document.createElement('button');
        button.textContent=label;
        button.onclick=()=>{dialog.close();visit(stages.indexOf(place),{...view,y:eyeHeight})};
        parent.append(button);
      }
    }
    stops(choices,starts);
    const floors=$('facilityFloors');
    floors.replaceChildren();
    for(const {zone,block,label,stops:items} of floorLinks){
      if(zone!==place)continue;
      const row=document.createElement('div');
      row.setAttribute('role','group');
      row.setAttribute('aria-label',label+'楼层直达');
      const name=document.createElement('span');
      name.textContent=label;
      row.append(name);
      const active=insideCommons(pose.x,pose.z,pose.level)===zone&&
        (zone!=='boshi'||(block==='north'?pose.z< -80:pose.z> -64));
      for(const {view,label:title,floor,id} of items){
        const button=document.createElement('button');
        button.textContent=title;
        button.dataset.via=id;
        button.setAttribute('aria-label',label+' · '+floor+'层');
        if(active&&floorOf(zone,pose.level)===floor)button.setAttribute('aria-current','location');
        button.onclick=()=>{dialog.close();visit(stages.indexOf(place),{...view,y:eyeHeight})};
        row.append(button);
      }
      floors.append(row);
    }
    const wings=wingStops[place]?.filter(stop=>!stop.block)??[];
    $('wingStarts').hidden=!wings.length;
    stops($('wingChoices'),wings);
    list.replaceChildren();
    const thumbVersion=place==='canteen'?43:34;
    roomVisits[place].forEach(({label},n)=>{
      const b=document.createElement('button');
      b.innerHTML='<img alt="" width="480" height="300" src="./thumb/'+place+'-inside-'+n+'.jpg?v='+thumbVersion+'"><span>'+label+'</span>'+svg('next');
      b.onclick=()=>{dialog.close();goInside(place,n)};
      list.append(b);
    });
    $('leaveCommons').textContent=insideCommons(pose.x,pose.z,pose.level)===place?'回到楼外':'去楼外';
    $('leaveCommons').onclick=()=>{dialog.close();visit(stages.indexOf(place))};
    dialog.scrollTop=0;
  }
  const main=document.createElement('button');
  main.textContent='主楼';
  main.setAttribute('aria-label','打开博学楼（1）楼层导览');
  main.onclick=()=>{dialog.close();openFloors()};
  tabs.replaceChildren(main);
  for(const place of Object.keys(realNotes).filter(k=>roomVisits[k])){
    const b=document.createElement('button');
    b.textContent=realNotes[place].short;
    b.dataset.place=place;
    b.onclick=()=>show(place);
    tabs.append(b);
  }
  show(initial);
  dialog.showModal();
}
function vacantDesk(){
  return nearbySeat(pose.x,pose.z,(bay,i)=>!deskOccupied(day,bay,pose.level??2,i));
}
function vacantChair(){
  return commonSeatAt(pose.x,pose.z,1.074,seat=>!commonOccupied(day,seat),pose.level);
}
function roomAction(){
  if(!inPerson()||!pose)return '';
  if(standAt)return '起身';
  if(inStands(pose.x,pose.z)||wingAt(pose.x,pose.z,pose.level)?.zone==='gate')return vacantChair()?'入座':'';
  if(foyerAt(pose.x,pose.z,pose.level)||passageAt(pose.x,pose.z,pose.level))return '';
  if(inRoom(pose.x,pose.z)){
    if(vacantDesk()!==undefined)return '入座';
    return nearbySeat(pose.x,pose.z)!==undefined?'此处有人':'';
  }
  if(inHall(pose.x,pose.z,pose.level))return '';
  const place=localFacility();
  if(place){
    if(onWestRoad(pose.x,pose.z))return '';
    if(!insideCommons(pose.x,pose.z,pose.level))return '进入'+realNotes[place].short;
    if(vacantChair())return '入座';
    if(commonSeatAt(pose.x,pose.z,1.074,undefined,pose.level))return '此处有人';
    if(wingAt(pose.x,pose.z,pose.level))return '';
    return realNotes[place].links[nextVisit(place,pose.x,pose.z,pose.level)];
  }
  if(index===teaching)return '进入教室';
  return '';
}
function updateRoom(){
  const action=roomAction(),button=$('roomAction');
  if(button.hidden===Boolean(action))button.hidden=!action;
  if(button.dataset.action!==action){
    button.dataset.action=action;
    button.disabled=action==='此处有人';
    button.firstElementChild.textContent=action;
  }
  const inside=insideSchool();
  const place=localFacility();
  const entry=inPerson()&&pose&&foyerAt(pose.x,pose.z,pose.level);
  const show=inPerson()&&(index===teaching||inside||!!place);
  // The outdoor stands and gatehouses have seating but no floor menu.
  // Keep the seat button usable even on a phone without an E key.
  const row=$('interiorTools'),guide=$('floorButton');
  if(guide.hidden===show)guide.hidden=!show;
  const tools=show||Boolean(action);
  if(row.hidden===tools)row.hidden=!tools;
  if(show){
    const bay=currentRoom(pose.x,pose.z),stairsHere=staircase(pose.x,pose.z);
    const hall=belowStairs(pose.x,pose.z,pose.level)?(pose.z>=67?'梯下入口':'门厅'):'走廊';
    const passage=passageAt(pose.x,pose.z,pose.level);
    const label=passage?.cell?.shaft?'楼梯':passage?.cell?.glazed?'展廊':'通道';
    const building=passage?.zone==='corridor'?'后楼':passage?.zone==='hall'?'东南区':realNotes[passage?.zone]?.short;
    const wing=wingAt(pose.x,pose.z,pose.level);
    const storey=wing&&floorLinks.some(row=>row.zone===wing.zone)?floorOf(wing.zone,pose.level)+'F · ':'';
    const here=wing&&(storey+(wing.shaft?wing.shaft.name.split(' · ').at(-1).replace('（示意）',''):wing.name));
    const room=mealLocation(pose)??entry?.r.label??here??(passage?building+label:realNotes[place]?.short);
    const location=room?room+' · 示意':inside?(pose.level??2)+'F · '+(bay?.label||stairsHere?.name||hall):'主楼导览';
    const span=$('floorButton').querySelector('span');
    if(span.textContent!==location){
      span.textContent=location;
      $('floorButton').title=place?'打开室内导览（F）':'打开主楼导览（F）';
    }
  }
  if(inside!==document.body.classList.contains('indoors')){
    document.body.classList.toggle('indoors',inside);
    if(inPerson())label('enter',svg('home')+(inside?'回到广场':'视角复位'));
  }
}
function stand(){
  if(!standAt)return;
  Object.assign(pose,standAt,{y:eyeHeight});
  standAt=undefined;
  walker.reset();
  draw();
}
function useRoom(){
  const action=roomAction();
  if(!action||action==='此处有人')return;
  guide?.takeOver();
  if(standAt)return stand();
  if(action==='进入教室')return visit(teaching,roomView());
  const place=localFacility();
  if(place&&action!=='入座')return goInside(place,nextVisit(place,pose.x,pose.z,pose.level));
  if(place||inStands(pose.x,pose.z)||wingAt(pose.x,pose.z,pose.level)?.zone==='gate'){
    const seat=vacantChair();
    if(!seat)return;
    resetInput({keepMouse:true});
    standAt={x:pose.x,z:pose.z,level:pose.level};
    Object.assign(pose,seat.eye);
    return draw();
  }
  const seat=vacantDesk();
  if(seat===undefined)return;
  resetInput({keepMouse:true});
  standAt={x:pose.x,z:pose.z};
  const bay=currentRoom(pose.x,pose.z),eye=seatedAt(seat,bay);
  Object.assign(pose,eye,{yaw:Math.atan2(bay.dx+1.28-eye.x,eye.z-bay.dz-64.5),pitch:-.107,fov:64});
  draw();
}
act('roomAction',useRoom);
function drawWorld(active){
  updateRoom();
  if(inPerson()){
    if(!standAt)guide?.observe();
    nav?.update();
  }
  const motion=walking()&&!standAt?walker.sample(performance.now(),reduced):null;
  world.draw(pose,viewFov(),active,motion);
}
function paint(active=false){
  if(!pose||document.body.classList.contains('reading'))return;
  if(engine==='3d'&&world)drawWorld(active);
  if(engine==='pano'&&pano)pano.draw(pose.yaw,pose.pitch,viewFov(),active);
  locate();
  clearTimeout(idleTimer);
  if(!active&&engine==='3d'){
    const delay=world.animationDelay(pose.y);
    if(delay)idleTimer=setTimeout(idleFrame,delay);
  }
}
function idleFrame(){
  if(document.hidden||engine!=='3d'||frame||document.body.classList.contains('reading'))return;
  if(document.querySelector('dialog[open]')){idleTimer=setTimeout(idleFrame,300);return}
  drawWorld(false);
  const delay=world.animationDelay(pose.y);
  if(delay)idleTimer=setTimeout(idleFrame,delay);
}
function draw(){if(!frame)frame=requestAnimationFrame(tick)}
function tick(now){
  frame=0;
  const dt=last?Math.min(2,(now-last)/1000):.016;
  last=now;
  if(playing){
    elapsed=Math.min(60,elapsed+dt);sample(elapsed);
    if(elapsed>=60){directory(!small());visit(8);return}
  }
  if(flight){
    flight.time+=dt*1000;
    const t=clamp(flight.time/flight.duration,0,1);
    pose=blend(flight.a,flight.b,t*t*(3-2*t),flight.arc);
    if(t===1){pose=flight.b;flight=null}
  }
  if(guide?.running||keys.size||joystick!==null||walker.active)move(Math.min(dt,.15));
  const active=!!(flight||playing||guide?.running||keys.size||joystick!==null||walker.active);
  paint(true);clearTimeout(settle);
  if(active)draw();
  else{last=0;settle=setTimeout(()=>paint(false),170)}
}
// A continuous route. Each leg glides into a short orbit and ends on the
// same pose used as the start of the next one. A lift clears intervening roofs.
function tourView(i,t){
  const side=[1,-1,1,1,-1,-1,1,-1,1][i];
  const base=focus(i);
  const [x,y,z]=center(base);
  let r=base.range*(i===8?1:.89-.095*t);
  let pitch=base.pitch+.05*(t-.5);
  if(i===0){r=44-5*t;pitch=-.16}
  if(i===2){r*=.74;pitch=-.085}
  if(i===3){pitch=-.73;r*=1.19}
  return orbit(x,y,z,r,base.yaw+side*(t-.5)*.51,pitch,base.fov);
}
function sample(time){
  const i=tour.findLastIndex(s=>time>=s.start);
  const start=tour[i].start,end=tour[i+1]?.start??60;
  if(i!==index){
    index=i;display();
    if(engine==='pano')fetchPano(i);
  }
  const u=(time-start)/(end-start);
  if(engine==='pano'){
    pose=initial(i);pose.yaw+=.36*(u-.5);
  }else{
    const travel=Math.min(2.7,(end-start)*.4);
    const arrive=clamp((time-start)/travel,0,1);
    const sweep=clamp((time-start-travel)/(end-start-travel),0,1);
    const b=tourView(i,sweep*sweep*(3-2*sweep));
    const a=i?tourView(i-1,1):tourOrigin;
    const arc=[20,10,4,19,20,45,12,24,30][i];
    pose=arrive>=1?b:blend(a,b,arrive*arrive*(3-2*arrive),arc);
  }
  $('clock').textContent='00:'+String(Math.min(59,Math.floor(time))).padStart(2,'0')+' / 01:00';
  [...$('segments').children].forEach((el,j)=>el.style.setProperty('--pct',(j<i?100:j===i?100*u:0)+'%'));
}
function seek(i){
  if(!touring||realWorld())return;
  const n=(i+tour.length)%tour.length;
  elapsed=tour[n].start+Math.min(2.7,((tour[n+1]?.start??60)-tour[n].start)*.4);
  sample(elapsed);
  if(!ambience.paused)ambience.currentTime=elapsed;draw();
}
function togglePlay(){
  if(!tour||engine==='loading'||realWorld())return;
  if(!touring){
    tourOrigin={...pose};zone='总览';touring=true;elapsed=0;mode='orbit';resetInput();flight=null;directory(false);sample(0);
  }
  playing=!playing;display();last=0;draw();
  if(!ambience.paused)ambience.currentTime=elapsed%60;
}
function stopTour(){
  if(!touring)return;
  playing=touring=false;infoOpen=false;
  mode=pose.y<8?'walk':'orbit';
  if(walking())pose=ground(index);
  if(mode==='orbit'&&!pose.range)pose.range=Math.min(450,pose.y/Math.max(.22,-Math.sin(pose.pitch)));
  display();draw();
}
act('play',togglePlay);act('pause',togglePlay);
act('previous',()=>seek(index-1));act('next',()=>seek(index+1));
act('exit',()=>{visit(8);directory(!small())});
sites.slice(0,overviewIndex+1).forEach((s,i)=>{
  const b=document.createElement('button');
  b.title=s.name;b.setAttribute('aria-label','前往'+s.name);b.innerHTML='<i></i>';
  b.onclick=()=>seek(i);$('segments').append(b);
});
function displayPace(){
  const button=$('pace');
  button.hidden=!inPerson();
  walker.pace=inPerson()?gear-1:0;
  const {name,speed}=paces[walker.pace];
  $('paceLabel').textContent=name;
  $('brisk').title='切换'+name+'，也可按住 Shift';
  button.dataset.gear=gear;
  button.querySelector('span').textContent=gear+' 档';
  const hint=gear+' 档，'+name+' '+speed+' 米/秒。点击换档，也可按 1、2、3';
  button.title=hint;
  button.setAttribute('aria-label',hint);
}
function selectPace(n){
  gear=n;
  try{localStorage.setItem(paceKey,String(n))}catch{}
  displayPace();
  const {name,speed}=paces[walker.pace];
  say(gear+' 档 · '+name+' '+speed+' 米/秒'+(coarse?'':' · 按住 Shift 加速'),1800);
  draw();
}
act('pace',()=>selectPace(gear%paces.length+1));
function updateBrisk(){
  $('brisk').setAttribute('aria-pressed',String(brisk||keys.has('shift')));
}
function clearControls(){
  keys.clear();touches.clear();joystick=null;axes=[0,0];pinch=null;$('stick').hidden=true;
  brisk=false;updateBrisk();
}
function loadNavigation(){
  return loadingNav??=import('./navigation/index.js?v=48').then(({navigation})=>{
    nav=navigation({
      body:walker,draw,stand,svg,reduced,close:endGuide,
      get world(){return world},get pose(){return pose},get guide(){return guide},
      ready:()=>inPerson()&&!changing&&!document.body.classList.contains('reading'),
      current:()=>({...pose,...standAt,world}),
      beforeMap(){resetInput();directory(false);$('times').hidden=true},
      beforeWalk(){endGuide();stand();resetInput();$('hint').classList.add('fade')},
      attach(g){guide=g;draw()}
    });
    if(inPerson()){nav.show();draw()}
    return nav;
  }).catch(error=>{loadingNav=null;throw error});
}
function endGuide(){
  if(!guide)return;
  guide.remove();
  guide=undefined;
  draw();
}
function resetInput({keepMouse=false}={}){
  guide?.pause();
  clearControls();
  if(!keepMouse&&locked())document.exitPointerLock();
  if(walking()&&pose&&!standAt)pose.y=eyeHeight;
  walker.reset();
}
function jump(){
  guide?.takeOver();
  if(standAt)return stand();
  if(!walking()||!walker.jump())return;
  $('hint').classList.add('fade');draw();
}
act('brisk',()=>{brisk=!brisk;updateBrisk();draw()});
// Respond at touch-down even while the other thumb owns the joystick.
// Keyboard / assistive clicks have no pointer-down event.
act('jump',e=>{if(e.detail===0)jump()});
$('jump').onpointerdown=e=>{
  if(e.button===0)jump();
};
const lookHint='W A S D 行走 · Shift 加速 · 1/2/3 换档 · 空格跳跃 · T 校园一日 · Esc 释放鼠标';
let lockBlocked=false;
function groundHint(){
  if(coarse)return '左侧滑动行走 · 右侧拖动环顾';
  if(!inPerson()||!canLock)return 'W A S D 行走 · 拖动环顾';
  return lockBlocked?'按住左键拖动环顾 · 点击画面重试鼠标环视':'点击画面随鼠标环视 · Esc 释放鼠标';
}
function restoreLookHint(){
  $('hint').textContent=groundHint();
  $('hint').classList.remove('fade');
}
function showLookHint(){say(lookHint,3200)}
function lookDenied(){
  if(locked())return;
  lockBlocked=true;
  if(inPerson())restoreLookHint();
  else if(walking()&&!changing)say('浏览器未允许锁定鼠标，可按住左键拖动环顾');
}
async function requestLook(event){
  if(!canLock||locked()||event.pointerType==='touch')return;
  try{await scene.requestPointerLock()}
  catch{lookDenied()}
}
act('mouseLook',requestLook);
document.addEventListener('pointerlockerror',lookDenied);
document.addEventListener('pointerlockchange',()=>{
  document.body.classList.toggle('mouse-look',locked());
  if(locked()){
    if(!walking()&&changing!=='real')return document.exitPointerLock();
    lockBlocked=false;
    directory(false);$('hint').classList.add('fade');
    if(!changing)showLookHint();
  }else{
    clearControls();
    if($('toast').textContent===lookHint)$('toast').hidden=true;
    if(inPerson())restoreLookHint();
  }
});
document.addEventListener('mousemove',e=>{
  if(!locked()||!walking())return;
  turn(e.movementX*.0022,-e.movementY*.0022);draw();
});
$('phoneMenu').addEventListener('beforetoggle',e=>{
  if(e.newState==='open'&&walking())resetInput();
});
function interrupt(){
  if(touring)stopTour();
  if(flight&&mode==='orbit'&&!pose.range)pose=flight.b;
  flight=null;
  if(infoOpen){infoOpen=false;display()}
  $('hint').classList.add('fade');
  $('times').hidden=true;
}
function turn(dx,dy){
  if(dx||dy)guide?.lookAround();
  if(walking()&&!standAt)walker.look(dx,dy);
  if(mode==='top'){mode='orbit';display()}
  if(pose.range&&engine==='3d'){
    pose=orbit(...center(pose),pose.range,pose.yaw+dx,clamp(pose.pitch-dy,-1.553,-.12),pose.fov);
  }else{
    pose.pitch=clamp(pose.pitch+dy,-1.53,1.53);
    pose.yaw+=dx;
  }
}
function zoom(scale){
  if(!pose||engine==='loading')return;
  interrupt();
  if(pose.range&&engine==='3d'){
    const p=center(pose);
    pose=orbit(...p,clamp(pose.range*scale,12,1110),pose.yaw,pose.pitch,pose.fov);
  }else pose.fov=clamp(pose.fov*scale,20,88);
  draw();
}
act('plus',()=>zoom(.8));act('minus',()=>zoom(1.25));
function pan(dx,dy){
  if(!pose.range||engine!=='3d')return;
  const k=pose.range/innerHeight;
  pose.x=clamp(pose.x-k*(dx*Math.cos(pose.yaw)-dy*Math.sin(pose.yaw)),-960,960);
  pose.z=clamp(pose.z-k*(dx*Math.sin(pose.yaw)+dy*Math.cos(pose.yaw)),-960,960);
}
function move(dt){
  const press=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
  const ahead=press('w','s')+press('arrowup','arrowdown')+axes[1],side=press('d','a')+axes[0];
  if(keys.has('arrowright')||keys.has('arrowleft'))turn(press('arrowright','arrowleft')*dt*1.28,0);
  if(engine!=='3d'||!world)return;
  if(!walking()){
    const speed=dt*Math.min(95,pose.range*.48)/Math.max(1,Math.hypot(ahead,side));
    pose.x=clamp(pose.x+speed*(Math.sin(pose.yaw)*ahead+Math.cos(pose.yaw)*side),-960,960);
    pose.z=clamp(pose.z+speed*(-Math.cos(pose.yaw)*ahead+Math.sin(pose.yaw)*side),-960,960);
    return;
  }
  if(standAt){
    if(!ahead&&!side)return;
    stand();
  }
  if(side||ahead)guide?.takeOver();
  const fast=brisk||keys.has('shift');
  if(guide?.running)guide.advance(dt,fast);
  else walker.advance(dt,pose,side,ahead,fast,(x,z)=>world.advance(pose,x,z));
  if(!walker.speed)return;
  if(insideSchool()){
    if(index!==teaching){index=teaching;display()}
    return;
  }
  if(inPerson()){
    const entry=foyerAt(pose.x,pose.z,pose.level);
    const facility=inStands(pose.x,pose.z)?'track':entry?(entry.r.link?'teaching':entry.r.zone):onWestRoad(pose.x,pose.z)?'canteen':insideCommons(pose.x,pose.z,pose.level);
    if(facility){
      if(stages[index]!==facility){index=stages.indexOf(facility);display()}
      return;
    }
  }
  const near=nearest(pose.x,pose.z),i=realWorld()?groundStop(near):near;
  if(i!==index&&Math.hypot(pose.x-sites[i].x,pose.z-sites[i].z)<40){index=i;display()}
}
function gesture(){
  const [a,b]=[...touches.values()];
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(12,Math.hypot(a.x-b.x,a.y-b.y))};
}
scene.oncontextmenu=e=>e.preventDefault();
scene.onpointerdown=e=>{
  if(locked()||!pose||engine==='loading')return;
  if(small()&&!$('directory').hidden)directory(false);
  scene.setPointerCapture(e.pointerId);
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,pan:e.button!==0||e.shiftKey,moved:false});
  if(e.pointerType==='touch'&&mode==='walk'&&!touring&&engine==='3d'&&e.clientX<innerWidth*.4&&joystick===null){
    interrupt();joystick=e.pointerId;
    $('stick').hidden=false;
    $('stick').style.left=e.clientX+'px';$('stick').style.top=e.clientY+'px';
    $('stick').firstChild.style.transform='none';
  }
  if(touches.size===2&&joystick===null){
    pinch=gesture();for(const pt of touches.values())pt.moved=true;
  }
};
scene.onpointermove=e=>{
  const old=touches.get(e.pointerId);
  if(!old)return;
  if(!old.moved&&Math.hypot(e.clientX-old.sx,e.clientY-old.sy)<4)return;
  if(!old.moved)interrupt();
  old.moved=true;
  const dx=e.clientX-old.x,dy=e.clientY-old.y;
  if(e.pointerId===joystick){
    const ratio=Math.max(36,Math.hypot(dx,dy));
    axes=[dx/ratio,-dy/ratio];
    $('stick').firstChild.style.transform='translate('+axes[0]*34+'px,'+(-axes[1]*34)+'px)';
  }else{
    old.x=e.clientX;old.y=e.clientY;
    if(touches.size===2&&pinch){
      const g=gesture();zoom(pinch.d/g.d);pan(g.x-pinch.x,g.y-pinch.y);pinch=g;
    }else if(old.pan&&pose.range)pan(dx,dy);
    else{
      // Orbiting a target and looking around in place need opposite yaw for a grab gesture.
      const orbiting=engine==='3d'&&pose.range>0;
      const factor=orbiting?3.6/Math.min(innerWidth,innerHeight):viewFov()*.022/innerHeight;
      turn((orbiting?dx:-dx)*factor,dy*factor);
    }
  }
  draw();
};
scene.onpointerup=scene.onpointercancel=scene.onlostpointercapture=e=>{
  const p=touches.get(e.pointerId);if(!p)return;
  touches.delete(e.pointerId);pinch=null;
  if(joystick===e.pointerId){joystick=null;axes=[0,0];$('stick').hidden=true}
  else if(e.type==='pointerup'&&!p.moved&&!p.pan){
    if(touring){togglePlay();return}
    $('times').hidden=true;
    if(inPerson()){
      $('hint').classList.add('fade');
      if(!$('directory').hidden)directory(false);
      if(e.pointerType==='mouse')requestLook(e);
      return;
    }
    const hit=engine==='3d'&&world?.hit(p.x,p.y);
    const i=hit?identify(hit):-1;
    if(i>=0)visit(i);
    else{infoOpen=false;display()}
  }
  draw();
};
scene.addEventListener('wheel',e=>{
  e.preventDefault();zoom(Math.exp(.0015*clamp(e.deltaY*(e.deltaMode?24:1),-240,240)));
},{passive:false});
addEventListener('keydown',e=>{
  if(engine==='loading'||document.body.classList.contains('reading')||document.querySelector('dialog[open]')||e.target.tagName==='INPUT'||e.metaKey||e.ctrlKey||e.altKey)return;
  const k=e.key.toLowerCase();
  if(phone.matches&&!$('directory').hidden){
    if(k==='escape')$('fold').click();
    return;
  }
  // e.key becomes !/@/# while Shift is held. Use the physical digit row.
  if(inPerson()&&/^(Digit|Numpad)[123]$/.test(e.code)){
    e.preventDefault();
    if(!e.repeat)selectPace(Number(e.code.at(-1)));
    return;
  }
  if(k==='p'&&guide&&inPerson()){
    e.preventDefault();if(!e.repeat)guide.play();return;
  }
  if(k==='m'&&inPerson()){
    e.preventDefault();
    if(!e.repeat)loadNavigation().then(n=>n.open()).catch(()=>say('小地图加载失败，请稍后再试'));
    return;
  }
  if(k==='g'&&inPerson()&&selectedMoment){
    if(!e.repeat)chooseMoment(selectedMoment,!secondShot);
    return;
  }
  if(k==='t'&&inPerson()){
    if(!e.repeat)openDay();
    return;
  }
  if(k==='f'&&inPerson()){
    if(!e.repeat)openLocalGuide();
    return;
  }
  if(k==='e'&&inPerson()&&$('directory').hidden){
    if(!e.repeat)useRoom();
    return;
  }
  if(k===' '&&e.target.closest?.('#snowPanel button,#navRadar button,#walkingGuide button'))return;
  if(walking()&&k===' '){
    e.preventDefault();if(!e.repeat)jump();return;
  }
  if(phone.matches&&k===' '&&e.target.closest('button'))return;
  if(k==='escape'&&locked()){document.exitPointerLock();return}
  if(k==='escape'&&guide?.running){guide.pause();return}
  if(k==='escape'&&(inPerson()||changing==='real')){
    if(!$('directory').hidden)directory(false);
    $('times').hidden=true;
    return;
  }
  if(k==='escape'){if(touring)visit(8);else if(infoOpen)$('collapse').click();else visit(8);return}
  if(k==='l'){if(!e.repeat)$('labels').click();return}
  if(k===' '){e.preventDefault();if(!e.repeat)togglePlay();return}
  if((touring||infoOpen)&&(k==='arrowright'||k==='arrowleft')){
    e.preventDefault();const by=k==='arrowright'?1:-1;
    if(touring)seek(index+by);else step(by);return;
  }
  if(!['w','a','s','d','shift','arrowup','arrowdown','arrowleft','arrowright'].includes(k))return;
  if(engine==='pano'&&!['arrowleft','arrowright'].includes(k))return;
  e.preventDefault();interrupt();keys.add(k);
  // A short press can end before the next frame reaches move().
  if(standAt&&inPerson()&&['w','a','s','d','arrowup','arrowdown'].includes(k))stand();
  if(k==='shift')updateBrisk();
  draw();
});
addEventListener('keyup',e=>{
  const k=e.key.toLowerCase();
  keys.delete(k);
  if(k==='shift')updateBrisk();
});
addEventListener('blur',resetInput);
addEventListener('resize',()=>{
  if(small()&&!phone.matches)directory(false);
  if(!touring&&mode!=='walk'&&index===8&&engine==='3d'){flight=null;pose=overview()}
  // Reframe the selected building on rotation. A manual drag dismisses
  // the card, so custom views and ground-level walks keep their camera.
  else if(phone.matches&&infoOpen&&!touring&&mode==='orbit'&&engine==='3d'){
    flight=null;pose=focus(index);
  }
  draw();
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){resetInput();if(playing)togglePlay()}
  if(!document.hidden)draw();
});
function openDay(){
  if(!inPerson())return;
  resetInput();directory(false);$('times').hidden=true;
  $('dayGuide').showModal();
}
function chooseMoment(m,second=false){
  if($('dayGuide').open)$('dayGuide').close();
  changingMoment=true;
  try{weather.selectMoment(m,second)}finally{changingMoment=false}
  const shot=second?m.alt:m;
  visit(stages.indexOf(shot.place),momentView(shot));
  const cue=coarse?'菜单可切换机位':'按 G 切换机位';
  say(hhmm(m.minute/60)+' · '+m.title+' · '+cue,2700);
}
act('dayToggle',openDay);
act('dayOther',()=>chooseMoment(selectedMoment,!secondShot));
act('dayNow',()=>{
  $('dayGuide').close();
  weather.follow();
  say('已恢复大同当地时间，保留当前视角');
});
for(const m of moments){
  const b=document.createElement('button');
  b.dataset.moment=m.id;
  b.innerHTML='<img src="./thumb/day-'+m.id+'.jpg?v=34" alt="" loading="lazy">'+
    '<time>'+hhmm(m.minute/60)+'</time><b>'+m.title+'</b><small>'+m.spot+'</small>';
  b.onclick=()=>chooseMoment(m);
  $('dayStops').append(b);
}
function updateWeather(state){
  day=schoolDay(state);
  selectedMoment=findMoment(state.moment);
  secondShot=state.second;
  $('dayOther').hidden=!selectedMoment;
  if(selectedMoment)$('dayOther').textContent=state.second?'返回'+selectedMoment.spot:selectedMoment.alt.spot;
  $('dayPhase').textContent=day.title;
  $('dayToggle').dataset.preview=String(!state.follows);
  $('dayStatus').textContent=(state.follows?'当前':'预览')+' · '+hhmm(state.hour)+' · '+day.title;
  $('dayNow').hidden=state.follows;
  for(const b of $('dayStops').children)b.setAttribute('aria-pressed',String(b.dataset.moment===state.moment));
  if(seasonID!==state.season.id){
    seasonID=state.season.id;
    if(look==='simple'&&engine!=='pano')setLook();
  }
  world?.setClimate(state);
  if(engine==='3d'&&!changingMoment)draw();
}
let weather=args.has('drawings')?null:weatherControls(args,svg,updateWeather);
act('timeToggle',()=>{
  if(small())directory(false);
  $('times').hidden=!$('times').hidden;
  if(phone.matches&&!$('times').hidden)$('times').scrollIntoView({block:'nearest'});
});
$('sound').onclick=async()=>{
  if(ambience.paused){
    if(touring)ambience.currentTime=elapsed%60;
    try{await ambience.play()}catch{return say('未能播放环境声，请检查浏览器音频权限')}
  }else ambience.pause();
  $('sound').setAttribute('aria-pressed',String(!ambience.paused));
  button('sound',ambience.paused?'mute':'sound',ambience.paused?'开启环境声':'关闭环境声');
  say(ambience.paused?'环境声已关闭':'环境声已开启',1400);
};
$('share').onclick=async()=>{
  const link=new URL(location.pathname,location.origin);
  const room=inPerson()&&pose&&(inStands(pose.x,pose.z)?'track':insideCommons(pose.x,pose.z,pose.level));
  link.searchParams.set('start',room||stages[index]);
  if(pose&&engine&&engine!=='loading'){
    const {yaw,pitch,fov,x,y,z}=pose;
    link.searchParams.set('v',[yaw,pitch,fov,x,y,z].map(v=>+v.toFixed(4)).join(','));
    if(engine==='pano')link.searchParams.set('mode','pano');
    else if(look==='real'){
      link.searchParams.set('mode','real');
      const meal=diningFloor(x,z,pose.level);
      if(meal||insideSchool()||pose.level===1&&lowerAccess(x,z))link.searchParams.set('floor',meal??pose.level??2);
      else if(room&&pose.level>2)link.searchParams.set('floor',floorOf(room,pose.level));
      if(['study','base'].includes(args.get('panel')))link.searchParams.set('panel',args.get('panel'));
    }
  }
  weather.share(link.searchParams);
  const text=link.href;
  try{
    await navigator.clipboard.writeText(text);
    say('视角链接已复制，访问权限保持不变');
  }catch{
    $('url').value=text;$('copyDialog').showModal();$('url').select();
  }
};
$('full').hidden=!document.fullscreenEnabled;
$('full').onclick=async()=>{
  try{if(!document.fullscreenElement)await $('viewer').requestFullscreen();else await document.exitFullscreen()}
  catch{say('当前浏览器未允许全屏')}
};
document.addEventListener('fullscreenchange',()=>button('full',document.fullscreenElement?'small':'full',document.fullscreenElement?'退出全屏':'全屏浏览'));
act('help',()=>{
  pause();
  const real=engine!=='pano';
  const rows=real?(coarse?[['单指拖动','绕校园旋转'],['双指捏合、拖动','缩放、平移'],['地面漫游','左手移动，右手环顾']]:[['左键 / 右键拖动','旋转 / 平移'],['滚轮 / L 键','缩放 / 切换标注'],['地面漫游','W A S D 行走，拖动环顾']]):[['拖动画面','左右环顾、上下俯仰'],['滚轮或双指捏合','缩放画面']];
  if(realWorld())rows.splice(0,rows.length,...(coarse?[['移动和转向','左侧滑动行走，右侧拖动环顾']]:[['W A S D','行走，滚轮调整视野']]),['视角复位','回到所在地点的地面机位'],['简约模式','切换至简约后可查看鸟瞰和自动巡游']);
  if(realWorld())rows.push(['校园一日',coarse?'菜单里可预览六个校园片段。再打开「校园一日」可换机位或回到现在。':'按 T 选片段，按 G 切换两个机位。再按 T 可回到现在。'],
    ['步行导航',(coarse?'点小地图':'按 M 或点小地图')+'，选楼层和终点。从这里出发可自动带路，也能手动跟线。'],
    ['路线接管',(coarse?'移动摇杆':'按 WASD')+'可接管，走偏后自动重算。'+(coarse?'点继续恢复带路。':'按 P 暂停、继续或返程。')],
    ['主楼导览','在校园名录选择主楼导览。每层东西各四间教室，中央与两端楼梯右上左下。'],
    ['主楼入口','从广场绕到大台阶侧面，走到梯下正中，进玻璃门到一楼。沿室外台阶上行到二楼。'],
    ['室内导览',coarse?'从校园名录打开室内导览。选择建筑和房间，或沿校道从敞开的门走进去。':'按 F 打开导览，选择建筑和房间。在楼外按 E 进入，或从敞开的门走进去。'],
    ['座位旁',coarse?'点入座或起身，也可移动离座':'按 E 入座或起身，也可移动离座']);
  if(real)rows.push(['实景漫游',coarse?'点档位选择速度，点快走、跑步或冲刺启停加速。点跳跃起跳':'按住 Shift 加速，按 1 / 2 / 3 选择快走、跑步或冲刺，空格跳跃'],['第一人称',coarse?'上滑画面低头看脚步':canLock?'Esc 释放鼠标，点击画面继续环视':'拖动画面环顾，向上拖动低头']);
  rows.push(['校园名录','选择地点或点按平面图']);
  if(!realWorld())rows.push(['自动巡游',coarse?'点画面暂停或继续':'空格暂停，方向键左右换站']);
  label('tips',rows.map(([k,v])=>'<p><b>'+k+'</b><span>'+v+'</span></p>').join(''));
  $('intro').textContent=real?'大同一中向阳街校本部的非官方三维复原，供浏览与回忆。简约模式可鸟瞰校园并自动巡游。实景模式只提供第一人称漫游。时间面板可预览四季和雪后融化过程。学生春秋装、夏装参考 2025 级报到须知，冬装按校友回忆复原。':'当前为轻量全景模式，提供'+sites.length+'个固定机位。支持 WebGL 2 的设备可切换到三维校园。';
  $('switch').hidden=realWorld();
  $('switch').textContent=real?'切换至 360° 全景':'返回 3D 校园';
  $('guide').showModal();
});
act('switch',()=>{$('guide').close();if(engine==='pano')enableWorld();else enablePanorama()});
for(const dialog of document.querySelectorAll('.viewer-dialog'))dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
async function fetchPano(i){
  const token=++seq;
  const suffix=stages[i]==='gate'?'.jpg?v=22':'.jpg?v=11';
  poster.src='./'+stages[i]+suffix;poster.alt=sites[i].name+'渲染图';
  show(poster);pano?.dispose();pano=null;
  try{
    const img=await loadPanorama(pc,'./pano-'+stages[i]+suffix);
    if(seq!==token||engine!=='pano'){img.dispose();return}
    pano=img;paint();show(pc);
  }catch{if(seq===token)say('全景加载失败，已显示该视角的渲染图')}
}
function savedPose(){
  if(!args.has('v'))return;
  const a=args.get('v').split(',').map(Number);
  if(a.length!==6||!a.every(Number.isFinite))return;
  const [yaw,pitch,fov,x,y,z]=a;
  if(Math.abs(pitch)>1.58||fov<16||fov>110||Math.abs(yaw)>1e5)return;
  if(y<=0||y>1200||Math.abs(x)>=1200||Math.abs(z)>=1200)return;
  const view={x,y,z,yaw,pitch,fov};
  if(realWorld()){
    const meal=diningFloor(x,z,Number(args.get('floor')));
    if(meal)view.level=meal;
    else if(!args.has('floor')&&legacyGroundEntry(x,z))view.level=1;
    else if(index===teaching||linkedLevel===1&&lowerAccess(x,z))view.level=linkedLevel;
    else if(args.has('floor')){
      const place=stages[index],deck=deckOf(place,linkedLevel);
      if(deck>2&&wingAt(x,z,deck)?.zone===place)view.level=deck;
    }
  }
  return view;
}
function enablePanorama(restore=false){
  if(look==='real')index=groundStop(index);
  endGuide();standAt=undefined;resetInput();engine='pano';flight=null;touring=playing=false;mode='pano';
  $('progress').hidden=true;pose=initial(index);
  const saved=restore&&savedPose();
  if(saved)Object.assign(pose,{yaw:saved.yaw,pitch:saved.pitch,fov:saved.fov});
  setLook();display();fetchPano(index);freeze(false);
}
function freeze(flag){
  for(const id of ['directory','dock','tools','listButton','quick','menuTools','looks'])$(id).inert=flag;
}
async function enableWorld(restore=false){
  ++seq;engine='loading';freeze(true);$('progress').hidden=false;
  $('progress').lastChild.textContent='正在加载校园';
  try{
    if(!world){
      const {makeWorld}=await import('./world.js?v=47');
      world=await makeWorld(canvas);
    }
    try{
      await world.select(look,progress);
    }catch(error){
      if(look!=='real')throw error;
      look='simple';
      await world.select(look,progress);
      say('实景模型加载失败，已切换为简约模式');
    }
    let itinerary;
    if(restore&&look==='real'&&args.get('start')==='gate'&&args.has('follow')){
      try{
        const mod=await import('./drawings/follow.js?v=48');
        itinerary=await mod.readWalk(args);
      }catch{
        say('步行路线暂不可用，可以在南门自由行走',4200);
      }
    }
    setLook();
    engine='3d';touring=playing=false;flight=null;
    const saved=restore&&savedPose();
    if(realWorld())mode='walk';
    else if(mode!=='walk')mode='orbit';
    if(mode==='walk')index=groundStop(index);
    pose=mode==='walk'?ground(index):focus(index);
    if(mode==='walk'){infoOpen=false;directory(false)}
    weather.render();
    const entrance=restore&&realWorld()&&args.has('via')&&
      walkingStarts(stages[index]).concat(wingStops[stages[index]]??[]).find(stop=>stop.id===args.get('via'));
    const byFloor=restore&&realWorld()&&args.has('floor')&&
      wingStops[stages[index]]?.find(stop=>stop.floor===linkedLevel);
    if(saved)visit(index,saved);
    else if(itinerary){
      pose={...itinerary.start,y:eyeHeight};
      try{(await loadNavigation()).start(itinerary)}
      catch{say('步行路线暂不可用，可以在南门自由行走')}
      $('hint').classList.add('fade');
    }
    else if(entrance)visit(index,{...entrance.view,y:eyeHeight});
    else if(byFloor)visit(index,{...byFloor.view,y:eyeHeight});
    else if(restore&&linkedShot&&realWorld()&&!classroomLink&&stages[index]===linkedShot.place)visit(index,momentView(linkedShot));
    else if(restore&&classroomLink&&realWorld()){
      const stair=stairs.find(s=>s.id===args.get('stairs'));
      const entry=args.get('entrance');
      if(entry==='lower'||entry==='upper')visit(teaching,entryView(entry==='upper'));
      else visit(teaching,stair?stairView(linkedLevel,stair.id):roomView(linkedLevel,args.get('room')?.toUpperCase()));
    }
    display();paint();show(canvas);pano?.dispose();pano=null;
    if(restore&&inPerson()&&!itinerary&&args.has('navigate')){
      loadNavigation().then(n=>n.open(args.get('navigate'))).catch(()=>say('小地图加载失败，请稍后再试'));
    }
  }catch(error){
    console.warn('3D rendering unavailable',error);
    enablePanorama(restore);say('当前设备已切换为 360° 全景浏览',4200);
  }finally{$('progress').hidden=true;freeze(false)}
}
canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault();world=null;
  if(engine==='3d'){enablePanorama();say('图形加速已中断，已切换为全景')}
});
function pause(){
  resetInput();if(playing)togglePlay();$('hint').classList.add('fade');
}
let startup;
function startViewer(){
  return startup??=loadViewer();
}
window.campus={
  spot(){
    const camera=flight?.b??pose;
    const view=engine==='3d'&&camera?{...camera}:null;
    if(view&&insideSchool())view.level??=2;
    return {place:stages[index],pose:view};
  },
  pause,say,
  draw(){if(startup)draw();else startViewer()},
  async visit(place,view=null){
    const i=stages.indexOf(canonicalPlace(place));if(i<0)return;
    if(engine==='loading')await startViewer();
    if(view&&engine==='pano')await enableWorld();
    if(i===teaching&&levels.includes(view?.level)&&!realWorld())await changeLook('real');
    visit(i,view);
  }
};
setupPhone(()=>{
  showMap(false);directory(!small());display();
});
async function loadViewer(){
  try{
    if(!weather){
      showPoster();
      weather=weatherControls(args,svg,updateWeather);
    }
    tour=await (await fetch('./tour.json')).json();
    if(args.get('mode')==='pano')enablePanorama(true);
    else await enableWorld(true);
  }catch(error){
    console.error(error);$('progress').hidden=true;say('校园数据未能加载，请刷新页面重试',12000);
  }
}
freeze(true);directory(!small()||args.get('zone')==='facilities');display();
// These sections work independently of the WebGL scene.
if(!args.has('updates')&&!args.has('drawings'))await startViewer();
