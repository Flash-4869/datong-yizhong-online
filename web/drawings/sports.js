import {arena,galleryAisles,galleryRows,gallerySections,reception} from '../indoor-plan.js?v=47';
import {arenaSlits} from '../window-bays.js?v=39';
import {standBanks,standAisles,standRows,standSeats} from '../field-plan.js?v=47';
import {tennisCourts} from '../landmarks.js?v=46';
import {wings,lobbies,passage,stadium} from './rooms.js?v=47';
import {ink,seq} from './pen.js?v=45';

const onRing=r=>r.group.name.includes('场外环廊');
function hall(p){
  const ring=wings(p,'hall',2,onRing);
  const {x,z,width,length}=arena,X=d=>x+d;
  const l=X(6.095),r=X(length),n=z-width/2,b=z+width/2;
  p.rect(l,n,r,b,'shell');
  p.rect(X(1.741),z-8.721,l,z+8.721,'wall');
  p.rect(x,z-4.65,X(1.741),z+4.65,'wall');
  p.gap('x',X(1.741),z,9.3);
  p.door('x',x,z,9.3,1,8);
  p.entrance('x',x,z,-1,'',.39);
  for(const sign of [-1,1])p.box(X(reception.d),z+sign*reception.v,reception.width,reception.length,'fit');
  for(const v of [0,reception.sideDoor,-reception.sideDoor])p.door('x',l,z+v,v?2.24:4.045,1,v?2:4);
  for(const t of arenaSlits)p.window('x',l,t,.72,1);
  p.window('x',l,63.41,3.93);
  p.opening('z',b,81.744,1.93,'open');
  p.entrance('z',b,81.744,1,'',.26);
  p.label(87.75,b+1.17,'接东南片区',8.12,'path');
  const cx=X(22.18);
  stadium(p,cx,z);
  for(const s of [-1,1]){
    for(const [i,v] of galleryRows.entries()){
      for(const d of gallerySections){
        p.line(X(d-2.9),z+s*(v+.369),X(d+2.9),z+s*(v+.369),'edge');
        for(let j=0;j<8;j++)p.chair(X(d+(j-3.5)*.679),z+s*v,s<0?180:0);
      }
    }
    for(const d of galleryAisles){
      const u=X(d);
      for(const v of galleryRows.slice(1))p.stair('z',z+s*(v-1.749),z+s*(v-.849),u-.558,u+.558,3,false);
      p.line(u,z+s*10.6,u,z+s*13.45,'way');
    }
    p.line(X(9.41),z+s*14.2,X(36.84),z+s*14.2,'rail');
    p.label(cx,z+s*9.29,(s===1?'南':'北')+'侧看台',10,'quiet');
  }
  const stage=X(39.174);
  p.rect(stage,z-9.28,r,z+9.28,'rail','#ecf0ee');
  p.stair('x',X(37.674),stage,z-2.79,z+2.79,5);
  p.box(X(41.224),z,1.1,5.15,'fit');
  for(const s of [-1,1])p.case(X(40.67),z+s*6.37,1.33,1.11);
  p.label(X(41.27),z,'舞　台',6,'room',-90);
  p.label(cx,z-3.67,'篮球场',11,'major');
  p.label(X(3.75),z,'门厅',4);
  const north=Math.min(...ring.map(r=>r.z0)),east=Math.max(...ring.map(r=>r.x1));
  Object.assign(p,{bounds:[x,north,east,70.39],scale:250,x:[l,X(9.465),cx,X(37.674)],z:[z-7.5,z,z+7.5],
    details:[['三排看台与上行通道',X(15.561),z-12.485,100],['舞台入口',X(39.465),z,150,-90]],
    notes:[['楼位依据','报到图标注演运中心，西向入口参考校园照片。'],['室内布置','两侧各设四条上行通道，三排共 192 个模型席位。'],
      ['图面衔接','北门通环廊与塔下展角，南侧接活动区，续见 C201。']]});
}
function annex(p){
  wings(p,'hall',2,r=>!onRing(r));
  passage(p,'hall',2);
  lobbies(p,'hall');
  p.label(92.917,68.2,'北接演运中心',15,'path');
  p.label(110.789,103.6,'场馆通道',9.18,'path',-90);
  p.label(98.358,86.783,'展　廊',7,'path');
  p.entrance('z',66.34,81.744,-1,'',.22);
  Object.assign(p,{scale:450,bounds:[80.167,66.34,127.365,140.43],x:[93.444,108.84,112.74],
    z:[71.528,84.64,101.658,116.9,130.795],
    details:[['活动厅 · 球台布置',110.05,78.07,250],['南段交流厅',117.381,113.742,175]],
    notes:[['与主场地连接','北端可接演运中心。东、西侧门厅及南门厅通走廊。'],['用房示意','活动厅、展廊、交流厅和休息空间按实景模型绘制。'],
      ['待核','缺少正式平面资料，暂以方位称呼这组建筑。']]});
}
function stands(p){
  p.rect(67.49,-85.53,72.59,-55.67,'shell');
  for(const z of standBanks){
    for(const {lip,lane} of standRows){
      p.line(lip,z-3.842,lip,z+3.842,'edge');
      p.line(lane,z-3.922,lane,z+3.922,'way');
    }
  }
  for(const {eye} of standSeats)p.chair(eye.x,eye.z,90);
  for(const [z,w] of standAisles)p.stair('x',72.56,68.06,z-w,z+w,12);
  for(const k of [-1,1])p.line(72.834+k*.117,-85.32,72.834+k*.117,-55.91,'edge');
}
export function racetrack(p,simple=false){
  const x=120.8,z=-70.6;
  const r=46.46,len=84.4;
  for(let i=0;i<=8;i++){
    if(simple&&i%4)continue;
    const w=r-.17-1.22*i;
    p.box(x,z,2*w,len+2*w,i===0||i===8?'rail':'edge','none',w);
  }
  p.box(x,z,68,105,'edge','none');
  p.line(x-34,z,x+34,z);
  p.dot(x,z,9.15,'edge','none');
  if(!simple){
    p.dot(x,z,.267,'edge',ink);
    for(const s of [-1,1]){
      const end=z+s*52.5;
      p.box(x,end-s*8.25,40.32,16.5,'edge','none');
      p.box(x,end-s*2.75,18.32,5.5,'edge','none');
      p.box(x,end+s*1.11,7.44,2.22,'rail','none');
      p.dot(x,end-s*11,.275,'edge',ink);
      p.chain(seq(-.923,.923,24).map(t=>[x+9.15*Math.sin(t),end-s*(11+9.15*Math.cos(t))]));
      for(const t of [-1,1]){
        for(let j=0;j<4;j++)p.line(x+t*(r-10.16),z+s*42.2-2.45*j,x+t*(r-.16),z+s*42.2-2.45*j,'edge');
      }
    }
  }
}
function field(p,index){
  if(index===1){
    racetrack(p);
    stands(p);
    p.label(120.8,-89.91,'足球场',55,'major');
    p.label(120.8,-137.95,'北弯道',44,'quiet');
    p.label(120.8,-3.12,'南弯道',44,'quiet');
    p.label(62.81,-70.6,'西看台',26,'path',-90);
    p.label(162.12,-70.6,'直　道',27,'quiet',-90);
    Object.assign(p,{scale:1100,bounds:[67.49,-159.26,167.26,18.06],x:[86.8,120.8,154.8],
      z:[-123.1,-112.8,-70.6,-28.4,-18.1],
      details:[['北端球门与禁区',120.8,-115,450]],
      notes:[['方位','跑道长轴近南北向，西侧为阶梯看台。'],
        ['图纸索引','看台分段、座席与通道见 C302。'],['模型依据','按跑道轮廓和球门中心定位，场地划线为示意。']]});
  }else{
    stands(p);
    p.label(75.89,-70.6,'↑　东侧为田径场',9.74,'path');
    Object.assign(p,{scale:100,bounds:[67.49,-85.53,72.59,-55.67],turn:true,z:standAisles.slice(1,3).map(a=>a[0]),
      details:[['阶梯与排间座席',70.136,-75.53,60],['单排座椅',71.42,-80.46,30]],
      notes:[['方向','图面向左为北，座席面向东侧跑道。'],
        ['座位布置','沿梯道转入各排。三段各六排，每排十五席，均可入座。'],['待核','四条通道、席数与排距依现有模型，实物尺寸待核。']]});
  }
}
export function tennis(p,small=false){
  for(const x of tennisCourts){
    p.box(x,-141,15.8,32,'rail','none');
    p.box(x,-141,10.97,23.77,'edge','none');
    p.line(x-6.4,-141,x+6.4,-141,'rail');
    if(small)continue;
    for(const s of [-1,1]){
      const u=x+4.115*s;
      p.line(u,-152.885,u,-129.115);
      p.line(x-4.115,-141+6.4*s,x+4.115,-141+6.4*s);
      p.column(x+6.4*s,-141,.206);
    }
    p.line(x,-147.4,x,-134.6);
    p.label(x,-150.265,x<40?'西场':'东场',8,'room');
  }
}
export function courts(p,small=false){
  for(let j=0;j<6;j++){
    const z=34.2+16.35*j;
    if(small)p.box(150,z,28,15,'edge','none');
    else{
      stadium(p,150,z);
      p.label(150,z+4.717,'0'+(j+1),4.68,'code');
    }
  }
}
export function sport(p,{id,index}){
  if(id==='hall')hall(p);
  if(id==='annex')annex(p);
  if(id==='track')field(p,index);
  if(id==='court'){
    courts(p);
    Object.assign(p,{turn:true,scale:400,bounds:[134,26.025,166,124.125],z:seq(26.025,124.125,6),x:[150],
      details:[['球架与罚球区',161,34.2,150],['场间分隔',150,58.725,150]],
      notes:[['场地位置','田径场以南，演运中心及东南片区以东。'],['方向','向左为北。按模型球架分作六组，编号只用于读图。'],
        ['模型依据','场地范围、球架中心距取自模型，场线按规则示意。']]});
  }
  if(id==='tennis'){
    tennis(p);
    Object.assign(p,{scale:200,bounds:[27.9,-157,62,-125],x:[35.8,43.7,46.2,54.1],z:[-152.885,-147.4,-141,-134.6,-129.115],
      details:[['球网与发球区',35.8,-141,125]],notes:[['位置','在北侧白棚和田径场之间，两片场地东西并排。'],
        ['方向','场地长轴南北向，球网横贯场地中央。'],['模型示意','场线依据双打场地示意，实际铺装边界待核。']]});
  }
}
