import {seasonAt,isSeason} from './seasons.js?v=19';
import {clock,conditions,hhmm,previews,sunPath,weatherAt,weatherURL} from './climate.js?v=17';

const $=id=>document.getElementById(id);
const key='datong.weather.v1',minute=60000;
const degrees=temp=>Math.round(temp)+'°';
const windNames=['北','东北','东','东南','南','西南','西','西北'];
const timeButtons=()=>document.querySelectorAll('[data-hour]');
const skyButtons=()=>document.querySelectorAll('[data-sky]');

export function weatherControls(args,svg,apply){
  let report,cache=false,busy=false,failed=false,next=0,timer;
  let manual=args.get('hour')?.trim()&&Number.isFinite(+args.get('hour'))?
    Math.max(0,Math.min(24,+args.get('hour'))):null;
  let preview=Object.hasOwn(previews,args.get('weather'))?args.get('weather'):'auto';
  let seasonPick=isSeason(args.get('season'))?args.get('season'):'auto';
  let preset=['sunrise','noon','sunset','night'].find(v=>v===args.get('light'));
  try{report=conditions(JSON.parse(localStorage.getItem(key)));cache=!!report}catch{}
  function render(){
    const now=Date.now(),local=clock(now);
    const season=seasonAt(now,seasonPick);
    // A summer preview uses a summer sun. Don't present today's temperature
    // or precipitation as a forecast for the selected date.
    const skyPick=season.preview&&preview==='auto'?'clear':preview;
    const events={...sunPath(season.midnight,local.hour),night:21};
    const hour=events[preset]??manual??local.hour;
    const sun=hour===local.hour?events:sunPath(season.midnight,hour),sky=weatherAt(report,now,skyPick);
    const follows=!season.preview&&!preset&&manual===null&&preview==='auto';
    const unknown=sky.source==='unknown',sample=sky.source==='preview';
    const stale=sky.source==='stale'||cache||failed;
    const day=hour>=sun.sunrise&&hour<=sun.sunset;
    const icon=sky.snow?'snow':sky.rain?'rain':sky.fog?'fog':sky.clouds>.46?'cloud':day?'sun':'night';
    const weather=unknown?'天气待更新':sky.name+(sample?'':' '+degrees(sky.temp)+'C');
    const info=follows?unknown?'大同':stale?'缓存':degrees(sky.temp):'预览';
    const text=hhmm(hour);
    $('timeToggle').innerHTML=svg(icon)+text+'<small>'+info+'</small>';
    $('timeToggle').setAttribute('aria-label','大同天气与光影 '+text+' '+weather+' '+info);
    $('hour').value=Math.round(hour*60);
    $('hour').setAttribute('aria-valuetext',text);
    $('follow').setAttribute('aria-pressed',String(follows));
    $('follow').textContent=follows?'跟随大同':'回到现在';
    $('when').textContent=(follows?'':'预览 ')+clock(season.midnight).date+' · '+text;
    $('seasonAuto').textContent='当季 · '+seasonAt(now).name;
    for(const b of document.querySelectorAll('[data-season]'))b.setAttribute('aria-pressed',String(b.dataset.season===seasonPick));
    $('conditions').textContent=unknown&&busy?'天气获取中':weather;
    $('dawn').textContent='日出 '+hhmm(sun.sunrise);
    $('dusk').textContent='日落 '+hhmm(sun.sunset);
    const direction=windNames[(Math.round(Math.atan2(-sky.dx,sky.dz)*4/Math.PI)+8)%8];
    $('wind').textContent=sample||unknown?'':sky.wind<.3?'静风':direction+'风 '+sky.wind.toFixed(1)+' m/s';
    $('forecast').dataset.light=sun.elevation< -6?'night':sun.elevation<9?'gold':'day';
    const p=(hour-sun.sunrise)/(sun.sunset-sun.sunrise);
    $('sunPoint').style.display=day?'':'none';
    $('sunPoint').setAttribute('cx',21+218*p);
    $('sunPoint').setAttribute('cy',37-126*p*(1-p));
    $('freshness').textContent=sample?'模拟天气 · 仅供预览':unknown?(busy?'同步中':'天气不可用 · 保留季节和日照'):
      (stale?'缓存 ':'天气 ')+hhmm(clock(sky.at).hour)+' · 北京时间';
    $('retryWeather').hidden=sample||busy||(!unknown&&!stale);
    for(const b of timeButtons())b.setAttribute('aria-pressed',String(b.dataset.hour===preset));
    for(const b of skyButtons())b.setAttribute('aria-pressed',String(b.dataset.sky===skyPick));
    apply({hour,sun,sky,season});
  }
  async function refresh(){
    if(busy)return;
    busy=true;render();
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),8500);
    try{
      const res=await fetch(weatherURL,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});
      if(!res.ok)throw Error('weather unavailable');
      const {current}=await res.json(),data=conditions(current);
      if(weatherAt(data,Date.now()).source!=='current')throw Error('weather expired');
      report=data;cache=failed=false;next=Math.min(Date.now()+15*minute,data.at+30*minute-1000);
      try{localStorage.setItem(key,JSON.stringify(current))}catch{}
    }catch{
      failed=true;next=Date.now()+3*minute;
    }finally{clearTimeout(timeout);busy=false;render()}
  }
  function tick(){
    clearTimeout(timer);
    if(document.hidden)return;
    if(Date.now()>=next&&!busy)refresh();
    else render();
    timer=setTimeout(tick,minute-Date.now()%minute+40);
  }
  $('hour').oninput=e=>{preset=null;manual=+e.target.value/60;render()};
  for(const b of timeButtons())b.onclick=()=>{preset=b.dataset.hour;manual=null;render()};
  for(const b of skyButtons())b.onclick=()=>{
    preview=b.dataset.sky;
    if(preview==='auto')seasonPick='auto';
    render();
  };
  for(const b of document.querySelectorAll('[data-season]'))b.onclick=()=>{
    seasonPick=b.dataset.season;
    render();
  };
  $('follow').onclick=()=>{preset=null;manual=null;preview='auto';seasonPick='auto';tick()};
  $('retryWeather').onclick=refresh;
  document.addEventListener('visibilitychange',tick);
  window.addEventListener('online',()=>{if(failed||!report){next=0;tick()}});
  tick();
  return {render,share(params){
    if(preset)params.set('light',preset);
    else if(manual!==null)params.set('hour',manual);
    if(seasonPick!=='auto')params.set('season',seasonPick);
    if(preview!=='auto')params.set('weather',preview);
  }};
}
