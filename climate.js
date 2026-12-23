// Xiangyang Street, Pingcheng district. Fixed location, regardless of the visitor's time zone.
const lat=40.07,lon=113.29,offset=8*3600000,dayMs=86400000;
const {sin,cos,tan,asin,acos,PI}=Math,rad=PI/180;
const fields='temperature_2m,precipitation,snowfall,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m';
export const weatherURL='https://api.open-meteo.com/v1/forecast?latitude='+lat+'&longitude='+lon+
  '&current='+fields+'&timezone=Asia%2FShanghai&wind_speed_unit=ms&timeformat=unixtime&forecast_days=1';

export function clock(now){
  const local=new Date(now+offset);
  return {midnight:Math.floor((now+offset)/dayMs)*dayMs-offset,
    hour:local.getUTCHours()+local.getUTCMinutes()/60,
    date:(local.getUTCMonth()+1)+'月'+local.getUTCDate()+'日'};
}
export function hhmm(hour){
  const min=Math.round(60*hour);
  return [Math.floor(min/60),min%60].map(n=>String(n).padStart(2,'0')).join(':');
}

// NOAA solar calculator equations. Epoch milliseconds -> Julian centuries from J2000.
function orbit(ms){
  const t=(ms/dayMs-10957.5)/36525;
  const l=(280.46646+t*(36000.76983+.0003032*t))%360*rad;
  const m=(357.52911+t*(35999.05029-.0001537*t))*rad;
  const e=.016708634-t*(.000042037+.0000001267*t);
  const c=sin(m)*(1.914602-t*(.004817+.000014*t))+sin(2*m)*(.019993-.000101*t)+sin(3*m)*.000289;
  const node=(125.04-1934.136*t)*rad;
  const tilt=(23.439291-t*.0130042+.00256*cos(node))*rad;
  const lambda=l+(c-.00569-.00478*sin(node))*rad;
  const y=tan(tilt/2)**2;
  const eq=4/rad*(y*sin(2*l)-2*e*sin(m)+4*e*y*sin(m)*cos(2*l)-.5*y*y*sin(4*l)-1.25*e*e*sin(2*m));
  return {decl:asin(sin(tilt)*sin(lambda)),noon:12+(4*(120-lon)-eq)/60};
}
const phi=lat*rad;
export function sunPath(midnight,hour){
  // Re-evaluate declination at each event. -0.833° includes refraction and solar radius.
  function transit(sign){
    let time=12;
    for(let i=0;i<3;i++){
      const {decl,noon}=orbit(midnight+time*3600000);
      const arc=acos((sin(-.833*rad)-sin(phi)*sin(decl))/(cos(phi)*cos(decl)));
      time=noon+sign*arc/(15*rad);
    }
    return time;
  }
  const {decl,noon}=orbit(midnight+hour*3600000);
  const a=(hour-noon)*15*rad;
  const east=-cos(decl)*sin(a),up=sin(phi)*sin(decl)+cos(phi)*cos(decl)*cos(a);
  const south=sin(phi)*cos(decl)*cos(a)-cos(phi)*sin(decl);
  return {sunrise:transit(-1),sunset:transit(1),noon:transit(0),east,up,south,elevation:asin(up)/rad};
}

const codes=new Map([
  [0,'晴'],[1,'少云'],[2,'多云'],[3,'阴'],[45,'雾'],[48,'雾凇'],
  [51,'毛毛雨'],[53,'细雨'],[55,'密集细雨'],[56,'冻毛雨'],[57,'冻毛雨'],
  [61,'小雨'],[63,'中雨'],[65,'大雨'],[66,'冻雨'],[67,'冻雨'],
  [71,'小雪'],[73,'中雪'],[75,'大雪'],[77,'米雪'],[80,'阵雨'],[81,'强阵雨'],
  [82,'暴雨'],[85,'阵雪'],[86,'强阵雪'],[95,'雷雨'],[96,'雷雨伴冰雹'],[99,'强雷雨伴冰雹']
]);
export function conditions(c){
  if(!c||!['time',...fields.split(',')].every(k=>Number.isFinite(c[k])))return null;
  const code=c.weather_code,wind=c.wind_speed_10m,angle=c.wind_direction_10m*rad;
  if(!codes.has(code)||c.cloud_cover<0||c.cloud_cover>100||wind<0||wind>120||
     c.precipitation<0||c.snowfall<0||Math.abs(c.temperature_2m)>80)return null;
  const snowy=(code>=71&&code<=77)||code===85||code===86||c.snowfall>0;
  const wet=!snowy&&(code>=51||c.precipitation>0);
  const fog=code===45||code===48;
  const strength=Math.min(1,Math.max([65,75,82,86,95,96,99].includes(code)?.9:
    [63,73,81].includes(code)?.58:.26,Math.sqrt(c.precipitation/3),Math.sqrt(c.snowfall)));
  return {name:codes.get(code),at:c.time*1000,temp:c.temperature_2m,wind,
    // Meteorological wind direction describes where the wind comes FROM.
    dx:-wind*sin(angle),dz:wind*cos(angle),
    clouds:Math.max(c.cloud_cover/100,wet||snowy?.84:fog||code===3?.96:0),
    rain:wet?strength:0,snow:snowy?strength:0,fog};
}
export const previews={
  clear:{name:'晴',clouds:.04},cloud:{name:'阴',clouds:1},rain:{name:'雨',clouds:.97,rain:.7},
  snow:{name:'雪',clouds:.91,snow:.75},fog:{name:'雾',clouds:.95,fog:true}
};
export function weatherAt(report,now,preview){
  const age=now-(report?.at??0);
  const valid=report&&age>=-5*60000&&age<90*60000;
  const sample=Object.hasOwn(previews,preview)?previews[preview]:null;
  const neutral={name:'',clouds:.32,dx:0,dz:0,fog:false,rain:0,snow:0};
  if(sample)return {...neutral,...sample,dx:1.3,dz:.6,source:'preview'};
  if(valid)return {...report,source:age>=30*60000?'stale':'current'};
  return {...neutral,source:'unknown'};
}
