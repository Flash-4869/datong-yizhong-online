// Amounts stored as millimetres of water equivalent. Open-Meteo snowfall
// is cm of fresh snow (7 cm = 10 mm water), snow_depth is metres of settled
// snow. The regional depth is an initial condition, never another snowfall.
const hour=3600000,clamp=x=>Math.max(0,Math.min(1,x));
const valid=(n,max=1000)=>Number.isFinite(n)&&n>=0&&n<=max;
const surfaces=['road','roadShade','grass','grassShade','canopy','wet','wetShade'];
const validPack=p=>p&&surfaces.every(k=>valid(p[k]));
export function initialPack(depth=0){
  const old=valid(depth,2)?depth*160:0;
  return {road:old*.32,roadShade:old*.53,grass:old,grassShade:old,canopy:0,wet:0,wetShade:0};
}

// Temperature-index melt with independent shortwave heating, warm rain,
// slow sublimation, path wear and drainage. Never make snow out of cold air.
export function advanceSnow(pack,{temp,snow,rain,solar,hours=1}){
  const above=Math.max(0,temp);
  const fresh=snow/.7*clamp((4-temp)/4);
  const sunlight=solar*.00094*clamp((temp+8)/8);
  const thaw=above*.135;
  function deposit(old,heat,sun,loss,wear){
    const available=old+fresh;
    const melt=Math.min(available,((thaw*heat+sunlight*sun)*hours+
      rain*(.045+.009*above)));
    const left=(available-melt)*Math.exp(-wear*hours)-loss*hours;
    return [Math.max(0,left),melt];
  }
  const [road,runoff]=deposit(pack.road,1.36,1.35,.006,.019);
  const [roadShade,drip]=deposit(pack.roadShade,1.08,.18,.005,.012);
  const [grass]=deposit(pack.grass,.92,.76,.0028,.0012);
  const [grassShade]=deposit(pack.grassShade,.72,.08,.002,.0005);
  const [canopy]=deposit(Math.min(1.6,pack.canopy),1.55,1.5,.014,.081);
  const water=(old,melt,exposure)=>Math.min(1,old*Math.exp(-hours*(.35+exposure*solar*.0009+above*.05))
    +melt*1.95+rain*.7);
  return {road,roadShade,grass,grassShade,canopy:Math.min(1.6,canopy),
    wet:water(pack.wet,runoff,1),wetShade:water(pack.wetShade,drip,.18)};
}

export function coverage(p){
  const cover=(amount,scale)=>1-Math.exp(-amount/scale);
  return {road:cover(p.road,1.68),roadShade:cover(p.roadShade,1.68),
    grass:cover(p.grass,2.4),grassShade:cover(p.grassShade,2.4),
    canopy:cover(p.canopy,.78),wet:p.wet,wetShade:p.wetShade};
}

function hourlyHistory({hourly:h,hourly_units:units},now){
  if(!Array.isArray(h?.time)||h.time.length>240)return [];
  if(units&&Object.entries({temperature_2m:'°C',snowfall:'cm',rain:'mm',shortwave_radiation:'W/m²',snow_depth:'m'})
    .some(([k,v])=>units[k]!=null&&units[k]!==v))return [];
  const rows=[];
  for(let i=0;i<h.time.length;i++){
    const at=h.time[i]*1000,temp=h.temperature_2m?.[i],snow=h.snowfall?.[i];
    // The value at 11:00 covers 10–11, never use the rest of today's forecast.
    if(!Number.isFinite(at)||at>now||at<now-192*hour||at%hour||!Number.isFinite(temp)||
      Math.abs(temp)>80||!valid(snow,80)||at<=rows.at(-1)?.at)continue;
    const rain=h.rain?.[i],solar=h.shortwave_radiation?.[i],depth=h.snow_depth?.[i];
    rows.push({at,temp,snow,rain:valid(rain,400)?rain:0,solar:valid(solar,1500)?solar:0,
      depth:valid(depth,2)?depth:null});
  }
  return rows;
}

function currentSample(c,now){
  const at=c?.time*1000,interval=c?.interval??900;
  if(!Number.isFinite(at)||at>now||at<now-hour||!Number.isFinite(c.temperature_2m)||
    !valid(c.snowfall,80)||!valid(c.precipitation,400)||!valid(interval,3600)||!interval)return null;
  return {at,temp:c.temperature_2m,snow:c.snowfall,rain:Math.max(0,c.precipitation-c.snowfall/.7),
    solar:0,hours:interval/3600};
}

// Rebuild from completed intervals on refresh, not from the previous render.
// Retain daily checkpoints for storms that cross the seven-day window and
// replace the current quarter-hours once the full hour becomes available.
export function snowRecord(payload,now,previous){
  const rows=hourlyHistory(payload,now);
  const prev=recentRecord(previous,now);
  const sample=currentSample(payload.current,now);
  const first=rows[0],last=rows.at(-1);
  const history=last&&last.at>=now-2*hour&&rows.length>=2&&
    (!prev||last.at>=prev.through)&&(!prev||rows.length>=144||rows.length>=prev.count);
  if(!history&&!prev&&!sample?.snow)return null;
  let base=prev?.base??initialPack(),days=prev?.days??{},through=prev?.through??0;
  if(history){
    days={};
    const checkpoint=prev?.days?.[first.at];
    // A depth reading at the first timestamp already includes that hour.
    base=validPack(checkpoint)?checkpoint:first.depth>0?initialPack(first.depth):
      advanceSnow(initialPack(),first);
    days[first.at]=base;
    for(const r of rows.slice(1)){
      base=advanceSnow(base,r);
      if((r.at+8*hour)%(24*hour)===0)days[r.at]=base;
    }
    through=last.at;
  }
  const pending=(prev?.pending??[]).filter(r=>r.at>through);
  if(sample&&sample.at>through&&sample.at>(pending.at(-1)?.at??0))pending.push(sample);
  // Keep only a bounded number of partial reports if hourly data is down.
  while(pending.length>8){
    const r=pending.shift();
    base=advanceSnow(base,r);through=r.at;
  }
  const pack=pending.reduce(advanceSnow,base);
  const at=pending.at(-1)?.at??through;
  const count=history?rows.length:prev?.count??0;
  const total=history?rows.reduce((n,r)=>n+(r.at>now-168*hour?r.snow:0),0):prev?.total??0;
  return {through,at,base,days,pending,pack,count,total};
}

export function recentRecord(r,now){
  if(!r||!validPack(r.base)||!validPack(r.pack)||!valid(r.at,now)||now-r.at>18*hour||
    !valid(r.through,r.at)||!valid(r.count,240)||!valid(r.total,2000)||
    !Array.isArray(r.pending)||r.pending.length>8||!r.pending.every(s=>
      s&&valid(s.at,r.at)&&Number.isFinite(s.temp)&&Math.abs(s.temp)<=80&&
      valid(s.snow,80)&&valid(s.rain,400)&&valid(s.solar,1500)&&valid(s.hours,1)))return null;
  return r;
}

// Demonstration timeline. The clock still controls the view's lighting.
// Hour zero is the last snowfall. Each frame uses the same balance as live
// data, independently of the playback direction or the visitor's cache.
export function snowExample(hourAfter,sky='clear'){
  const h=Math.max(-4,Math.min(24,Math.round(hourAfter)));
  let pack=initialPack(),temp;
  for(let i=-4;i<=h;i++){
    const sun=Math.max(0,Math.sin((i-4)*Math.PI/12));
    temp=i<=0?-5:i<5?-4:i<13?i-4:i<20?Math.max(2,19-i):2;
    const rain=i>0&&sky==='rain'?.72:0;
    const solar=sky==='clear'?485:sky==='cloud'?195:90;
    pack=advanceSnow(pack,{temp,snow:i===-4?.23:i<=0?.99:0,rain,solar:Math.round(solar*sun)});
  }
  return {temp,cover:coverage(pack)};
}

export function snowLabel(c){
  if(!c)return '积雪资料待更新';
  const wet=Math.max(c.wet,c.wetShade)>.09;
  if(c.road>.15)return wet?'积雪消融 · 路面湿滑':'路面和草地有积雪';
  if(c.grassShade>.06||c.roadShade>.08)return wet?'路面湿润 · 阴处余雪':'草地和阴处有余雪';
  return wet?'路面湿润':'无明显积雪';
}
