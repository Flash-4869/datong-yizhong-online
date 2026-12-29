import {library as lib,rotunda,windowStools,readingSeats,stacks,chairOffset} from '../commons-layout.js?v=44';
import {southHome,northHome,studyDesks,bookRows,archiveTables} from '../indoor-plan.js?v=44';
import {bookBays} from '../window-bays.js?v=39';
import {diningAreas,canteen,diningShell,southFront,mealDoors,serviceWindows,upperTables,lunchTables} from '../dining-plan.js?v=43';
import {diningFaces} from '../dining-shell.js?v=43';
import {passages} from '../passage-plan.js?v=44';
import {paper,seq} from './pen.js?v=45';
import {passage,wings,flight,lobbies,tableSet} from './rooms.js?v=45';

function readingRoom(p){
  const {x,z}=lib;
  const cx=x+rotunda.x,cz=z+rotunda.z,rad=rotunda.r;
  const pt=(i,r=rad)=>[cx+r*Math.cos(Math.PI*i/20),cz+r*Math.sin(Math.PI*i/20)];
  for(const r of [rad-.14,rad,rad+.12])p.chain(seq(-7,27,34).map(i=>pt(i,r)),'glass');
  for(let i=-7;i<=27;i++)p.line(...pt(i,rad-.25),...pt(i,rad+.25),'rail');
  p.dot(cx,cz,4.68,'survey','none');
  p.box(cx,cz,1.16,6.28,'fit');
  for(const [i,v] of readingSeats.entries())for(const k of [-1,1])p.chair(cx+k*chairOffset(i),cz+v,k*90);
  p.label(cx,cz+4.35,'圆厅阅览区',9.75,'major');
  const right=x-1.506,left=x-lib.depth+.072;
  p.chain([pt(27),[left,z-7.284],[right,z-7.284],pt(-7)],'wall');
  p.window('x',left,z-.295,13.91,10);
  p.window('x',right,z-5.586,3.474);
  p.window('x',right,z+6.335,5.088,5);
  p.gap('z',z-7.284,x-2.764,2.5);
  p.line(x-4.014,z-8.75,x-4.014,z-7.284,'wall');
  p.line(x-1.514,z-8.75,x-1.514,z-7.284,'wall');
  p.glazedDoors('x',right,z,7.59,[z-1.04,z+1.04],1.85);
  p.box(left+1.33,z,2.421,4.56,'fit');
  p.label(left+1.43,z,'借阅台',4.2,'quiet',-90);
  for(const h of stacks)p.case(left+1.724,z+h,3.325,.55,false);
  p.box(right-.42,z+8.406,.78,6.316,'fit');
  for(const t of windowStools)p.dot(x-2.765,z+t,.244,'seat');
  // Paired access steps from the campus lane meet the stone gallery.
  p.rect(right,z-5.26,x+3.41,z+5.26,'edge');
  for(const s of [-1,1]){
    p.stair('x',-105.3,x+3.42,z+s*1.26,z+s*5.384,24);
    p.column(x+1.12,z+s*4.1,.37);
  }
  p.column(x+1.12,z,.48);
  p.entrance('x',-105.3,z,1,'室外台阶',.45);
  const nx=x-17.571,ex=x-.451;
  p.rect(nx,z-21.028,ex,z-8.75,'wall');
  p.gap('z',z-8.75,x-2.764,2.5);
  p.gap('x',ex,z-10.27,2.18);
  for(const [u,w] of bookBays)p.window('z',z-8.75,u,w);
  for(const d of bookRows)p.case(x-d,z-14.586,.635,6.426,false);
  for(const v of archiveTables){
    p.box(x-15.574,z+v,.948,2.465,'fit');
    for(const s of [-1,1])p.chair(x-14.682,z+v+.57*s,-90);
  }
  p.label(x-9.28,z-19.24,'地方文献区',11,'quiet');
  p.label(x-9.33,z-10.17,'开架书库',10.42,'room');
  p.label(x+9.72,z-10.36,'东梯',3.6,'quiet');
  const cells=passages.find(q=>q.zone==='library').cells;
  for(const c of cells.filter(c=>c.shaft)){
    if(c.flight)flight(p,c);
    if(c.y>3.99)for(const v of [c.z0,c.z1])p.line(c.x0,v,c.x1,v,'wall');
  }
  p.line(-114.2,101.27,-111.52,101.27,'wall');
}
function library(p,level){
  const low=level===1;
  wings(p,'library',level);
  if(low){
    passage(p,'library',1);
    lobbies(p,'library');
    p.label(-122.35,106.158,'东走廊',7,'path',-90);
    p.label(-112.812,92.793,'楼梯厅',7.43,'quiet');
    p.label(-106.03,110.4,'外阶投影',9.72,'quiet');
    p.dash([[-119,104.94],[-105.3,104.94],[-105.3,115.46],[-119,115.46]],'survey',.52);
    p.dash(seq(0,2*Math.PI,64).map(t=>[-123+7.24*Math.cos(t),131+7.24*Math.sin(t)]),'survey',.54);
    p.label(-123,131,'圆厅投影',11,'quiet');
  }else readingRoom(p);
  p.label(-133.17,109.78,'天井',5.83,'quiet');
  Object.assign(p,{scale:300,bounds:[-155.32,89.15,-97.56,138.24],x:[-140.39,-131.108,-118.834],z:[101.46,117.642,130.692],
    details:low?[['西翼阅览桌椅',-147.834,113.99,125],['东侧转角楼梯',-114.803,98.175,150]]:
      [['圆厅与弧形幕墙',-123,135.24,175],['开架书库与东梯',-120.614,97.22,175]],
    notes:[['通行关系',low?'东门和侧门通到东梯，穿过展厅可沿西翼到西梯。':'经西翼书库可到开架书库，再向南到达圆厅。'],
      ['外观依据',low?'圆厅及室外台阶在本层用虚线标出上方投影。':'圆厅与外阶有实景参考，二层平台有工程记录。'],
      ['绘制范围','仅画一、二层已复原区域。西梯与室内格局为推定。']]});
}
function dining(p,level){
  const low=level===1;
  const {x:cx,z,w,d}=diningShell,a=cx-w/2,b=cx+w/2,c=z-d/2,t=southFront;
  const X=d=>canteen.x-d,Z=v=>z+v;
  p.rect(a,c,b,t,'shell');
  for(const face of diningFaces){
    const ns=face.name==='north'||face.name==='south';
    for(const v of face.bays){
      if((v.lo<5)!==low)continue;
      if(ns)p.window('z',face.z,face.x+v.center*Math.cos(face.angle),v.width,3);
      else p.window('x',face.x,face.z-v.center*Math.sin(face.angle),v.width,v.kind==='curtain'?8:4);
    }
  }
  const tables=[];
  for(const area of diningAreas.filter(a=>a.level===level)){
    tables.push(...area.tables);
    for(const c of area.columns)p.column(X(c.d),Z(c.v),.6);
  }
  // The original lunch tables use signed x offsets from the east facade.
  tables.push(...(low?lunchTables.map(t=>({d:-t.x,v:t.z})):upperTables));
  for(const {d,v} of tables)tableSet(p,X(d),Z(v));
  const top=Z(-16.677),bot=Z(-12.207);
  p.rect(X(18.856),top,X(2.765),bot,'wall');
  for(const start of [4.824,11.149]){
    const east=X(start),west=X(start+4.875);
    p.stair('x',low?east:west,low?west:east,top+.114,bot-.114,15);
  }
  if(low){
    p.line(X(22),top,b,top,'wall');
    p.line(X(22),bot,b,bot,'wall');
    p.gap('z',bot,X(4.121),2.024);
    p.line(X(22),bot,X(22),Z(12.207),'wall');
    p.line(X(22),Z(12.207),b,Z(12.207),'wall');
    p.gap('z',Z(12.207),X(11.79),10.12);
    p.rect(X(21.73),Z(-10.36),X(18.81),Z(10.36),'rail','#f0f3f3');
    for(const v of serviceWindows){
      p.box(X(18.965),Z(v),1.18,2.42,'fit');
      for(const sign of [-1,1])p.line(X(18.534),Z(v+1.277*sign),X(15.31),Z(v+1.277*sign),'fit');
    }
    p.label(X(20.53),z,'取餐窗口',11.91,'quiet',-90);
    p.label(X(9.56),z,'东厅',7,'room');
    p.label(X(11.78),Z(15.247),'南门餐区',15.31);
    p.box(X(5.012),Z(11.52),2.64,1.19,'fit');
    p.glazedDoors('x',b,z,10.16,mealDoors.map(Z),1.76);
    p.stair('x',-99.91,-101.285,z-5.55,z+5.55,4,false);
    p.entrance('x',-99.91,z,1,'东门',.49);
    p.door('z',t,cx,4.38,1,4);
    p.stair('z',t+2.55,t+.93,cx-4.8,cx+4.8,4,false);
    for(const s of [-1,1])p.column(cx+4.47*s,t+2.18,.48);
    p.entrance('z',t,cx,1,'',2.92);
    p.label(cx+7.02,t+1.55,'南门',4.54,'mark');
  }else{
    p.line(X(22),c,X(22),top,'wall');
    p.line(X(22),top,b,top,'wall');
    p.gap('x',X(18.856),Z(-14.429),2.95);
    p.gap('z',top,X(17.266),2.258);
    p.label(X(10.001),z,'东侧餐区',16.452,'room');
    p.label(X(10.101),Z(14.278),'南窗餐区',13.151,'quiet');
  }
  p.label(X(10.12),Z(low?-27.84:-22.586),'北窗餐区',15.4,'room');
  p.label(X(39.21),z,'西侧餐区',17.54,'major');
  p.label(X(24.732),Z(6.91),'中　央　过　道',16.64,'path',-90);
  p.label(X(10.45),Z(-14.414),low?'上':'下',1.46,'path');
  Object.assign(p,{scale:375,bounds:[a,c,b,t],x:[X(41.5),X(30.7),cx,X(22),X(11.4)],z:[top,bot,z,Z(12.207)],
    details:[['两段直跑楼梯',X(10.81),Z(-14.437),150],low?['南侧居中入口',cx,t+.432,125]:['餐桌与圆凳',X(37.9),Z(7.1),100]],
    notes:[['楼层范围','仅绘上下两层用餐区。三层按校友回忆保持封闭。'],
      ['餐位布置','本层模型共 '+tables.length+' 张四人桌，排布与实际容量待核。'],
      [low?'校友确认':'楼梯位置',low?'南门位于立面正中，沿门前道路向西到校园西门。':'沿东北角楼梯下到东厅，上层平台向西通公共过道。']]});
}
function residence(p,south){
  const r=south?southHome:northHome,{x,s,length}=r;
  const Z=d=>r.z+s*d;
  const rooms=wings(p,r.id,2);
  const edges=rooms.flatMap(q=>[q.x0,q.x1]);
  const left=Math.min(...edges),right=Math.max(...edges);
  const front=Z(1.366),back=Z(length-.215);
  p.rect(x-6.463,front,x+6.463,Z(8.01),'wall');
  p.rect(x-3.103,Z(8.01),x+3.103,back,'wall');
  p.gap('z',front,x,4.201);
  p.rect(x-2.114,r.z,x+2.114,front,'rail');
  p.gap('z',front,x,4.1);
  p.door('z',r.z,x,4.201,s,4);
  p.entrance('z',r.z,x,-s,'',.65);
  p.door('z',Z(8.01),x,2.17,s);
  p.label(x,Z(4.98),'门厅',4.8,'room');
  p.case(x-4.23*s,Z(4.916),2.75,2.019);
  p.case(x+5.372*s,Z(4.585),.64,3.65,false);
  for(const side of [-1,1]){
    p.window('z',back,x+side*1.456,2.457);
    if(south){
      for(const d of [10.56,12.98]){
        const u=x+side*2.259;
        p.box(u,Z(d),1.178,2.105,'fit');
        p.box(u,Z(d+.747),.844,.391,'fit',paper,.086);
        p.line(u-.58,Z(d+.4),u+.58,Z(d+.4),'fit');
      }
      p.case(x+side*2.56,Z(16.537),.69,2.17,false);
    }else for(const d of studyDesks){
      p.box(x+side*1.996,Z(d),.814,2.258,'fit');
      for(const k of [-1,1])p.chair(x+side*1.324,Z(d+.56*k),side>0?90:-90);
    }
  }
  p.label(x,Z(15.457),south?'寝室':'自习室',4.5,'quiet');
  Object.assign(p,{scale:225,bounds:[left,Math.min(r.z,back),right,Math.max(r.z,back)],x:[x-6.463,x-3.103,x+3.103,x+6.463],
    z:[Z(8.01)],wide:true,
    details:[['门厅与共享书房',x,Z(5.7),200],[south?'寝室床位':'公共自习桌',x,Z(12.33),125]],
    notes:[['楼位与朝向',south?'南楼门厅朝北，面向两楼之间的院子。':'北楼门厅朝南，与公寓南楼隔院相对。'],
      ['首层分区','两侧的书房和休息区各有两处开口，中央单独进入。'],
      ['模型示意','南北以方位命名。仅绘首层，不推定其他楼层。']]});
}
export function west(p,{id,index}){
  if(id==='library')library(p,index);
  if(id==='canteen')dining(p,index);
  if(id.startsWith('dorm-'))residence(p,id==='dorm-south');
}
