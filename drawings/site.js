import {centre,rotunda} from '../buildings/library.js?v=47';
import {footprint,teachingBays,shelter} from '../landmarks.js?v=47';
import {axis,paths,beds,planting} from '../layout.js?v=11';
import {westGate,diningShell,southFront} from '../dining-plan.js?v=47';
import {avenueTrees} from '../street-layout.js?v=30';
import {buildings,plates,pick} from './catalog.js?v=47';
import {seq,path,rect,circle,ink,accent,blue,faint,esc} from './pen.js?v=45';
import {courts,tennis,racetrack} from './sports.js?v=47';
import {label,line,project} from './sheet.js?v=47';

// Use the roof projections from the tour map, with separate addresses for
// joined volumes, the two galleries, the west gate and the outdoor stands.
const item=(id,shape,index=1)=>({id,shape,index});
const types=['gate','teaching','teaching','teaching','bridge','corridor','boshi','bridge','boshi-north',
  'dorm-north','dorm-south','canteen','library','library','library','library','library','hall','annex','annex','annex'];
// Use the model outline here only. Leave the stylised miniature footprints alone.
const roundRoof=[centre.x,centre.z,2*(rotunda.r+.98),2*(rotunda.r+.98)];
const roofs=footprint.map((r,i)=>{
  if(types[i]==='canteen'){
    const {x,z,w,d}=diningShell;
    return item('canteen',[x,z,w,d]);
  }
  if(types[i]==='library'&&r[1]>130)return item('library',roundRoof);
  return item(types[i],r,i===7?2:1);
}).concat(
  teachingBays.map(r=>item('teaching',r)),item('bike',[shelter.x,shelter.z,shelter.w,shelter.d]));
const places=[...roofs,item('tennis',[44.95,-141,34.1,32]),item('court',[150,75.08,32,98.1]),
  item('track',[120.8,-70.6,92.92,177.32]),item('track',[70.04,-70.6,5.1,29.86],2),
  item('gate',[westGate.x,westGate.z,6,11],2)];
function active(plate,r){
  if(plate.id==='classroom')return r.id==='teaching'&&r.shape[0]===teachingBays[4][0];
  return plate.id===r.id&&(!['gate','track','bridge'].includes(plate.id)||r.index===plate.index);
}
export function locator(plate){
  const border=rect(-168,-161,340,306,'fill="#f2f5f3" stroke="'+blue+'" stroke-width="3"');
  let g='';
  for(const r of places){
    const [x,z,w,h]=r.shape;
    const on=active(plate,r);
    const fill=on?accent:'#b7c9cf';
    g+=rect(x-w/2,z-h/2,w,h,'fill="'+fill+'"'+(r.id==='track'&&r.index===1?' rx="46"':''));
    if(on&&Math.min(w,h)<12)g+=circle(x,z,16,'stroke="'+accent+'" stroke-width="3" fill="none"');
  }
  const map='<g transform="translate(836 1079) scale(.415)">'+border+g+'</g>';
  return plate.id==='site'?map:target('site',1,map);
}
function campusTrees(p){
  const tree=(x,z,r=2)=>p.symbol('tree',x,z,'survey',()=>circle(0,0,2.031,'fill="#e5efe8" stroke="#669084" stroke-width=".29"')+
    path('M-1 0h2M0 -1v2','stroke="#689183" stroke-width=".22" fill="none"'),0,r/2);
  for(const [k,x,,z] of planting)if(k!=='shrub')tree(x,z);
  for(const z of avenueTrees)for(const x of [-97,-89.8])tree(x,z,2.67);
  for(const x of [-80.13,55.12])for(const z of seq(-105,111,24))if(Math.abs(z-11)>4)tree(x,z);
  for(const x of seq(-152,-103,7))for(const z of [-113.4,-89.74])tree(x,z);
  for(const x of seq(-73,46,17))if(Math.abs(x-axis)>10)tree(x,125.42);
  for(const x of seq(-66,44,15))tree(x,-109.74);
  for(const x of seq(-55,49,17))if(Math.abs(x+13.15)>12){
    tree(x,40);tree(x,45.5);
  }
}
export function site(p){
  Object.assign(p,{scale:1600,bounds:[-168,-161,172,145],site:true,
    notes:[['总图','校内建筑布局按校园模型和报到示意图绘制，非实测。']]});
  const band=(x0,z0,x1,z1)=>p.rect(x0,z0,x1,z1,'shade','#ecefec');
  band(-97.13,-157,-87.13,138);band(-86.47,-157,-81.77,138);
  band(57.8,-121,62,134);band(-95,8.5,67,13.5);
  band(-92,-118.62,64,-113.62);band(-16,8,-10.12,-33);
  band(-159,48.5,-95,53.5);band(-140.5,28,-135.5,78);band(-168,18.64,-95,23.12);
  band(-132.47,16,-127.53,21);band(-139,-122,-120,-81);
  band(-24.4,74,-1.9,142);
  for(const list of [paths,beds])for(const {left,right,north,south} of list){
    const points=seq(left,right,24);
    p.chain([...points.map(x=>[x,north(x)]),...points.reverse().map(x=>[x,south(x)])],'shade',true,list===paths?'#ecefec':'#e3efe6');
  }
  for(const [r,c] of [[10.16,'#eef0e9'],[6.26,'#e2ece0'],[3.82,'#f2f4ec']])p.dot(-129,-102,r,'edge',c);
  for(const x of [-149,-117]){
    p.rect(x-8,29,x+8,43,'shade','#e6efe5');
    p.rect(x-8,59,x+8,73,'shade','#e6efe5');
  }
  for(const j of [-1,1])for(const k of [4.1,8.8,10.5]){
    p.line(axis+j*k,67.7,axis+j*k,79.3,'rail');
  }
  p.rect(-168,-161,172,145,'rail');
  p.gap('z',145,-15.85,13.14);p.gap('x',westGate.x,westGate.z,6.34);
  for(const r of roofs){
    const [x,z,w,h]=r.shape;
    if(r.shape===roundRoof)p.dot(x,z,w/2,'rail','url(#@-hatch)');
    else p.box(x,z,w,h,'rail','url(#@-hatch)');
  }
  for(let j=0;j<12;j++)p.line(-118,103.7+j*1.11,-105.2,103.7+j*1.11,'survey');
  for(const x of seq(-41.5,24.7,10))p.line(x,-158.74,x,-136.14,'edge');
  for(const z of [-146.64,-152.07,-141.42])p.line(-41.5,z,24.7,z,'survey');
  for(const z of [67,69.5,72,75,78])p.line(-23,z,-3.2,z,'edge');
  for(const z of [-90,-54.7,26.6,65.2])for(const side of [-1,1]){
    const x=axis+side*(z===-90?59.75:62.75);
    for(const off of [.75,1.5,2.25])p.line(x+side*off,z-2.45,x+side*off,z+2.45,'edge');
  }
  campusTrees(p);
  racetrack(p,true);courts(p,true);tennis(p,true);
  p.rect(67.49,-85.53,72.59,-55.67,'edge','url(#@-hatch)');
  p.entrance('z',145,-15.85,1,'',1.4);
  p.entrance('x',westGate.x,westGate.z,-1,'',1.4);
  p.entrance('z',southFront,diningShell.x,1,'',.47);
  p.label(-13.15,-13.56,'中央庭院',49,'street');
  p.label(-13.15,106.881,'楼前广场',52,'street');
  p.label(76,154.74,'向　阳　街',66,'street');
  p.label(2,-168.4,'柳　航　里',73,'street');
  p.label(-92.23,-62.057,'西 侧 校 道',43,'quiet',-90);
  p.label(59.915,52.074,'东 侧 校 道',40,'quiet',-90);
  p.label(-129,-102,'花坛',18,'quiet');
  p.label(-147.61,20.021,'西门',15,'mark');
  p.label(-15.85,140.14,'南门',20,'mark');
  for(const [x,z,t,w,rotate] of [
    [-126.9,95,'图书馆',45],[diningShell.x,diningShell.z,'学生食堂',46],[-127.7,-62.65,'公寓南楼',47],[-127.55,-136.7,'公寓北楼',47],
    [-13.15,64.45,'博学楼（1）',77],[-13.15,26.6,'博学楼（2）',77],[-13.15,-54.7,'博士楼（1）',77],
    [-13.15,-89.4,'博士楼（2）',77],[-8.4,-147.44,'自行车棚',55],[44.99,-141,'网球场',31],
    [98.4,51.7,'演运中心',47],[104.5,86.75,'东南片区',45],[120.8,-71,'田径场',53],[150,75,'篮球场',38,90],
    [-13.15,43.21,'连廊',18],[-13.15,-72,'连廊',18]]){
    p.label(x,z,t,w,t==='连廊'?'quiet':'room',rotate);
  }
}
const target=(id,index,contents)=>'<g data-open="'+id+'" data-index="'+index+'"><title>'+esc(pick(id,index).caption)+'</title>'+contents+'</g>';
export function indexPanel(p){
  const view=project(p),{pos,s}=view;
  let g='';
  for(const r of places){
    const [x,z,w,h]=r.shape;
    const [a,b]=pos(x,z);
    const extra=r.id==='gate'?22:0;
    g+=target(r.id,r.index,rect(a-w*s/2-extra,b-h*s/2-4,w*s+2*extra,h*s+8,'fill="transparent"'));
  }
  // The label for the west gate sits inland, clear of the perimeter.
  const [x,y]=pos(-147.61,20.021);
  g+=target('gate',2,rect(x-24,y-15,48,30,'fill="transparent"'));
  const x0=1047,x1=1612;
  g+=line(1011,156,1011,956,1.12,faint)+
    label(x0,191,'图纸索引',27,'start',ink,undefined,700)+label(x1,189,plates.length+' 张  /  A3',18,'end',blue)+line(x0,209,x1,209,2.4,ink);
  for(const [i,b] of buildings.slice(1).entries()){
    const y=215+i*39.8;
    const end=pick(b.id,b.tabs.length).no;
    g+=target(b.id,1,rect(x0,y,x1-x0,39.8,'fill="transparent"')+
      label(x0+8,y+26,b.code,19,'start',accent,'monospace',600)+label(x0+87,y+26,b.name,20,'start',ink)+
      label(x1-5,y+26,pick(b.id).no+(b.tabs.length===1?'':' – '+end),17,'end',blue,'monospace')+
      line(x0,y+39.8,x1,y+39.8,1,i===5||i===9||i===14?blue:'#c3d1d4'));
  }
  g+=label(x0,927,'楼序参考报到示意图与校友回忆。',18,'start',blue)+
    label(x0,954,'图中道路与绿化按模型概括，尺寸未经现场测量。',18,'start',blue);
  return g;
}
