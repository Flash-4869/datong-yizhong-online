import {findMoment} from './school-day.js?v=31';
import {coverage,recentRecord,snowExample,snowLabel,snowRecord} from './snow.js?v=20';
import {seasonAt,isSeason} from './seasons.js?v=19';
import {clock,conditions,hhmm,previews,sunPath,weatherAt,weatherURL} from './climate.js?v=17';

const $=id=>document.getElementById(id);
const key='datong.weather.v1',groundKey='datong.snow.v1',minute=60000;
const snowURL=weatherURL+'&past_days=7&hourly=temperature_2m,snowfall,rain,shortwave_radiation,snow_depth';
const degrees=temp=>Math.round(temp)+'°';
const windNames=['北','东北','东','东南','南','西南','西','西北'];
const timeButtons=()=>document.querySelectorAll('[data-hour]');
const skyButtons=()=>document.querySelectorAll('[data-sky]');

export function weatherControls(args,svg,apply){
  let report,cache=false,busy=false,failed=false,next=0,timer;
  let manual=args.get('hour')?.trim()&&Number.isFinite(+args.get('hour'))?
    Math.max(0,Math.min(24,+args.get('hour'))):null;
  let preview=Object.hasOwn(previews,args.get('weather'))?args.get('weather'):'auto';
  let savedSnow,playback;
  const linked=args.get('snowHour');
  let step=linked&&Number.isInteger(+linked)&&+linked>=-4&&+linked<=24?+linked:preview==='snow'?-2:null;
  if(preview==='snow')preview='clear';
  let seasonPick=isSeason(args.get('season'))?args.get('season'):'auto';
  let preset=['sunrise','noon','sunset','night'].find(v=>v===args.get('light'));
  let moment=args.get('mode')==='real'?findMoment(args.get('moment')):undefined;
  let second=!!moment&&args.get('angle')==='second',take=0;
  let exampleDay=!!moment||args.get('mode')==='real'&&args.get('school')==='sample';
  if(moment){
    preset=null;manual=moment.minute/60;
    if(!args.has('season'))seasonPick=moment.season;
    if(preview==='auto'&&args.get('weather')!=='auto')preview='clear';
  }
  try{report=conditions(JSON.parse(localStorage.getItem(key)));cache=!!report}catch{}
  try{savedSnow=recentRecord(JSON.parse(localStorage.getItem(groundKey)),Date.now())}catch{}
  function render(){
    const now=Date.now(),local=clock(now);
    const season=seasonAt(now,seasonPick);
    // A summer preview uses a summer sun. Don't present today's temperature
    // or precipitation as a forecast for the selected date.
    const demo=step!==null,history=recentRecord(savedSnow,now);
    const afterSky=preview==='auto'?'clear':preview;
    const skyPick=demo?(step<0?'snow':afterSky):season.preview?afterSky:preview;
    const events={...sunPath(season.midnight,local.hour),night:21};
    const hour=events[preset]??manual??local.hour;
    const sun=hour===local.hour?events:sunPath(season.midnight,hour),sky=weatherAt(report,now,skyPick);
    const example=demo?snowExample(step,afterSky):null;
    if(demo)sky.cover=example.cover;
    else if(!season.preview&&history)sky.cover=coverage(history.pack);
    const follows=!exampleDay&&!demo&&!season.preview&&!preset&&manual===null&&preview==='auto';
    const unknown=sky.source==='unknown',sample=sky.source==='preview';
    const stale=sky.source==='stale'||cache||failed;
    const day=hour>=sun.sunrise&&hour<=sun.sunset;
    const icon=sky.snow?'snow':sky.rain?'rain':sky.fog?'fog':sky.clouds>.46?'cloud':day?'sun':'night';
    const weather=unknown?'天气待更新':sky.name+(demo?' '+degrees(example.temp)+'C':sample?'':' '+degrees(sky.temp)+'C');
    const info=follows?unknown?'大同':stale?'缓存':degrees(sky.temp):'预览';
    const text=hhmm(hour);
    $('timeToggle').innerHTML=svg(icon)+text+'<small>'+info+'</small>';
    $('timeToggle').setAttribute('aria-label','大同天气与光影 '+text+' '+weather+' '+info);
    $('hour').value=Math.round(hour*60);
    $('hour').setAttribute('aria-valuetext',text);
    $('follow').setAttribute('aria-pressed',String(follows));
    $('follow').textContent=follows?'跟随大同':'回到现在';
    $('when').textContent=(exampleDay?'示例上学日':(follows?'':'预览 ')+clock(season.midnight).date)+' · '+text;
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
    const oldGround=history&&(now-history.at>90*minute||cache||failed);
    $('snowOrigin').textContent=demo?'积雪推演 · 模拟天气':season.preview?'季节预览':
      history?(oldGround?'缓存 · ':'')+(history.count>=168?'近七日积雪估算':'近期积雪估算'):'积雪估算';
    $('snowReading').title=history&&!demo&&!season.preview?
      '近七天新增降雪约 '+history.total.toFixed(1)+' 厘米，积雪还受此前雪深和融化过程影响。':'';
    $('snowStatus').textContent=season.preview&&!demo?'未叠加当日积雪':!sky.cover&&busy?'同步中':snowLabel(sky.cover);
    $('trySnow').textContent=demo?'查看进度':'预览融雪';
    $('snowPanel').hidden=!demo;
    if(demo){
      const elapsed=step<0?'降雪第 '+(step+5)+' 小时':step===0?'雪刚停':'雪停后 '+step+' 小时';
      $('snowTime').textContent=elapsed+' · '+degrees(example.temp)+'C';
      $('snowHour').value=step;
      $('snowHour').setAttribute('aria-valuetext',$('snowTime').textContent);
      $('snowPlay').innerHTML=svg(playback?'pause':'play');
      $('snowPlay').setAttribute('aria-label',playback?'暂停推演':'播放融雪过程');
      const stage=step<0?-3:step<5?0:step<18?10:20;
      for(const b of document.querySelectorAll('[data-snow]'))b.setAttribute('aria-pressed',String(+b.dataset.snow===stage));
    }
    $('retryWeather').hidden=sample||busy||(!unknown&&!stale&&history&&!oldGround);
    for(const b of timeButtons())b.setAttribute('aria-pressed',String(b.dataset.hour===preset));
    for(const b of skyButtons())b.setAttribute('aria-pressed',String(b.dataset.sky===skyPick));
    apply({hour,sun,sky,season,moment:moment?.id,exampleDay,follows,second:!!moment&&second,
      cue:(second?moment?.alt:moment)?.cue,take});
  }
  async function refresh(){
    if(busy)return;
    busy=true;render();
    async function get(url){
      const controller=new AbortController();
      const timeout=setTimeout(()=>controller.abort(),8500);
      try{
        const res=await fetch(url,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});
        if(!res.ok)throw Error('weather unavailable');
        const payload=await res.json();
        const data=conditions(payload.current);
        if(weatherAt(data,Date.now()).source!=='current')throw Error('weather expired');
        return {payload,data};
      }finally{clearTimeout(timeout)}
    }
    try{
      // Keep current conditions usable if the historical endpoint is down.
      const {payload,data}=await get(snowURL).catch(()=>get(weatherURL));
      const now=Date.now();
      report=data;cache=failed=false;
      savedSnow=snowRecord(payload,now,savedSnow);
      next=Math.min(now+15*minute,data.at+30*minute-1000);
      try{
        localStorage.setItem(key,JSON.stringify(payload.current));
        if(savedSnow)localStorage.setItem(groundKey,JSON.stringify(savedSnow));
      }catch{}
    }catch{
      failed=true;next=Date.now()+3*minute;
    }finally{busy=false;render()}
  }
  function tick(){
    clearTimeout(timer);
    if(document.hidden){stop();return}
    if(Date.now()>=next&&!busy)refresh();
    else render();
    timer=setTimeout(tick,minute-Date.now()%minute+40);
  }
  $('hour').oninput=e=>{moment=null;preset=null;manual=+e.target.value/60;render()};
  for(const b of timeButtons())b.onclick=()=>{moment=null;preset=b.dataset.hour;manual=null;render()};
  function stop(){
    clearInterval(playback);playback=null;
  }
  function scrub(value){
    stop();step=value;render();
  }
  $('snowHour').oninput=e=>scrub(+e.target.value);
  for(const b of document.querySelectorAll('[data-snow]'))b.onclick=()=>scrub(+b.dataset.snow);
  $('snowPlay').onclick=()=>{
    if(playback)stop();
    else{
      if(step===24)step=-4;
      playback=setInterval(()=>{
        step++;
        if(step===24)stop();
        render();
      },850);
    }
    render();
  };
  $('trySnow').onclick=()=>{
    $('times').hidden=true;
    if($('phoneMenu').open)$('phoneMenu').close();
    if(step===null){
      seasonPick='winter';
      preview='clear';
      if(manual===null&&!preset)preset='noon';
      scrub(-4);
    }
    $('snowPlay').focus({preventScroll:true});
  };
  for(const b of skyButtons())b.onclick=()=>{
    const pick=b.dataset.sky;
    // Selecting clear after snow stops the flakes but keeps the pack.
    if(pick==='snow'){preview='clear';scrub(-2)}
    else if(pick!=='auto'&&step!==null){preview=pick;scrub(Math.max(0,step))}
    else{
      stop();step=null;preview=pick;
      if(preview==='auto')seasonPick='auto';
      render();
    }
  };
  for(const b of document.querySelectorAll('[data-season]'))b.onclick=()=>{
    if(step!==null)preview='auto';
    stop();step=null;seasonPick=b.dataset.season;
    render();
  };
  function follow(){
    exampleDay=false;moment=null;stop();step=null;preset=null;manual=null;preview='auto';seasonPick='auto';tick();
  }
  function selectMoment(item,alternate=false){
    const same=moment?.id===item.id;
    take++;second=alternate;
    stop();preset=null;exampleDay=true;moment=item;manual=item.minute/60;
    // An angle switch should not turn the visitor's snowfall into sunshine.
    if(!same){step=null;seasonPick=item.season;preview='clear'}
    render();
  }
  $('snowExit').onclick=$('follow').onclick=follow;
  $('retryWeather').onclick=refresh;
  document.addEventListener('visibilitychange',tick);
  window.addEventListener('online',()=>{if(failed||!report){next=0;tick()}});
  tick();
  return {render,follow,selectMoment,exitMoment(){if(exampleDay)follow()},share(params){
    if(params.get('mode')==='real'){
      if(moment){
        params.set('moment',moment.id);
        if(second)params.set('angle','second');
      }
      else if(exampleDay)params.set('school','sample');
    }
    if(preset)params.set('light',preset);
    else if(manual!==null)params.set('hour',manual);
    if(seasonPick!=='auto'||moment)params.set('season',seasonPick);
    if(step!==null){
      params.set('weather',step<0&&preview==='clear'?'snow':preview==='auto'?'clear':preview);
      params.set('snowHour',step);
    }else if(preview!=='auto'||moment)params.set('weather',preview);
  }};
}
