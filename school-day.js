// A fictional day at Xiangyang Street. Dates and assumptions are documented
// separately in docs/school-day.md. The viewer never requests a live roster.
// A cue starts the walk during the action, regardless of loading time. The
// alternate view has its own cue, especially useful at the loan window.
export const moments=[
  {id:'lesson',title:'上午的课堂',place:'teaching',spot:'博学楼 · 东 1',minute:500,season:'winter',
    cue:8.912,camera:[-2.02,-.171,67,9.41,1.65,61.45],
    alt:{spot:'从讲台看教室',place:'teaching',cue:8.912,camera:[1.66,-.239,72,1.652,1.65,64.17]}},
  {id:'break',title:'课间十分钟',place:'teaching',spot:'二层走廊',minute:605,season:'spring',
    cue:8.912,camera:[-.866,-.065,58,8.65,1.65,59.954],
    alt:{spot:'到黑板边',place:'teaching',cue:8.912,camera:[-2.59,-.039,63,2.826,1.65,61.452]}},
  {id:'lunch',title:'午饭时间',place:'canteen',spot:'食堂 · 一层',minute:726,season:'winter',
    cue:8.912,camera:[-1.958,-.158,61,-113.638,1.65,-11.78],
    alt:{spot:'去打饭窗口',place:'canteen',cue:.32,camera:[-2.12,-.14,68,-117.73,1.65,-11.75]}},
  {id:'library',title:'午后阅读',place:'library',spot:'图书馆 · 圆厅',minute:930,season:'autumn',
    cue:8.912,camera:[-2.612,-.125,65,-120.744,1.65,128.565],
    alt:{spot:'到借阅台',place:'library',cue:14.45,camera:[-2.643,-.152,53,-122.36,1.65,107.721]}},
  {id:'sports',title:'课外活动',place:'court',spot:'篮球场',minute:1008,season:'summer',
    cue:8.912,camera:[-.542,-.033,56,143.379,1.65,38.38],
    alt:{spot:'去看足球传接',place:'track',cue:.05,camera:[Math.PI,-.102,61,120.8,1.65,-30.6]}},
  {id:'evening',title:'晚自习',place:'teaching',spot:'博学楼 · 窗边',minute:1180,season:'winter',
    cue:8.912,camera:[2.476,-.242,64,3.41,1.65,63.278],
    alt:{spot:'到教室后门',place:'teaching',cue:8.912,camera:[-1.92,-.107,67,9.55,1.65,61.55]}}
];
export const findMoment=id=>moments.find(m=>m.id===id);
export function momentView({camera:[yaw,pitch,fov,x,y,z]}){
  return {x,y,z,yaw,pitch,fov,level:2};
}

// MMDD, inclusive. Use Datong's general high-school dates, not the longer
// compulsory-school holidays. Unknown years have no invented term dates.
const vacations=[
  [2026,207,304,'寒假'],[2026,710,823,'暑假'],[2027,122,221,'寒假']
];
const holidays={
  2026:[[101,103],[215,223],[404,406],[501,505],[619,621],[925,927],[1001,1007]],
  2027:[[101,103],[205,213],[403,405],[501,505],[609,609],[915,915],[1001,1007]]
};

export function calendarDay(midnight){
  const local=new Date(midnight+8*3600000);
  const year=local.getUTCFullYear(),date=(local.getUTCMonth()+1)*100+local.getUTCDate();
  const term=vacations.find(([y,from,to])=>year===y&&date>=from&&date<=to);
  if(term)return term[3];
  if(holidays[year]?.some(([from,to])=>date>=from&&date<=to))return '节假日';
  if([0,6].includes(local.getUTCDay()))return '周末';
  return '上学日';
}

// Each row ends at the stated Beijing minute. Short breaks last ten minutes.
const periods=[
  [390,'quiet'],[465,'arrival'],[530,'lesson'],[540,'break'],
  [600,'lesson'],[610,'break'],[655,'lesson'],[665,'break'],
  [710,'lesson'],[760,'lunch'],[840,'rest'],[885,'lesson'],
  [895,'break'],[920,'lesson'],[970,'library'],[980,'break'],
  [1050,'sports'],[1080,'departure'],[1120,'dinner'],[1270,'evening'],
  [1300,'departure'],[1441,'quiet']
];
const labels={quiet:'静校',arrival:'到校',lesson:'上课',break:'课间',lunch:'午饭',rest:'午休',
  library:'阅读',sports:'课外活动',departure:'放学',dinner:'晚饭',evening:'晚自习',free:'休息日'};
export function schoolDay({season,hour,sky={},moment,exampleDay=false}){
  const sample=findMoment(moment);
  const minute=sample?.minute??Math.min(1440,Math.max(0,Math.round(hour*60)));
  const date=sample||exampleDay?'示例上学日':calendarDay(season.midnight);
  const regular=!!sample||exampleDay||date==='上学日';
  let phase=periods.find(([end])=>minute<end)[1];
  if(!regular)phase=date==='周末'&&minute>=540&&minute<1050?'free':'quiet';
  const rain=!!sky.rain;
  const wet=!!(rain||sky.snow||sky.fog||sky.cover?.road>.18||sky.cover?.grass>.45);
  const play=!wet&&['sports','break','free'].includes(phase);
  return {phase,minute,date,rain,wet,play,regular,uniform:season.uniform,
    title:regular?labels[phase]:date,meal:phase==='lunch'||phase==='dinner'};
}
