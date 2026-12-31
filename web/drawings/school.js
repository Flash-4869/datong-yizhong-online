import {schoolBlocks,deckOf,staircases} from '../buildings/staircases.js?v=47';
import {room,deskGrid,fanCentres,paneWidth,tallSash,gallery,gallerySides,portal} from '../buildings/teaching.js?v=46';
import {axis,wings,stairs,steps,run,turn,halfWidth,classDoors,desks,furniture,lower,hallWindows,plazaDoors,baseBay}
  from '../classroom-layout.js?v=46';
import {bridge,bridgeDoors,bridgeBenches,lectureRows,lecturePairs,studio,campusPoint} from '../indoor-plan.js?v=47';
import {passages} from '../passage-plan.js?v=47';
import {towerSide,towerOffset,lobbyCenter} from '../window-bays.js?v=39';
import {mid,ink,blue,paper,seq} from './pen.js?v=45';
import {wings as publicRooms,passage,lobbies,flight} from './rooms.js?v=47';

function classroom(p,b,level,detail=false){
  const {x,left,right,dx,dz,label}=b;
  const front=room.front+dz,back=room.back+dz;
  p.rect(left,front,right,back);
  for(const d of classDoors)p.door('z',front,dx+d,room.clear,-1,d<5?1:-1);
  for(const u of room.windows)p.window('z',back,u+dx,paneWidth(tallSash(level)),3);
  p.box(room.stage.x+dx,room.middle+dz,room.stage.w,room.stage.d,'fit','#f1f3f3');
  p.box(room.lectern.x+dx,room.middle+dz,room.lectern.w,room.lectern.d,'fit');
  p.box(1.27+dx,64.5+dz,.104,4.32,'fit',ink);
  p.case(room.cabinet.x+dx,room.middle+dz,room.cabinet.w,room.cabinet.d,false);
  for(const d of desks){
    p.chair(d.x+dx+deskGrid.chair+deskGrid.jitter/2,d.z+dz,-90);
    p.box(d.x+dx,d.z+dz,furniture.depth,furniture.top,'fit',paper,.024);
  }
  if(detail)return;
  p.label(x,61.35+dz,label+'教室',5.1,'room');
}
function roomDetail(p){
  Object.assign(p,{
    scale:60,bounds:[baseBay.left,59.33,baseBay.right,room.back],x:[classDoors[0],room.centre,classDoors[1]],
    z:[room.front,room.middle-deskGrid.aisle,room.middle,room.middle+deskGrid.aisle],
    details:[['双座课桌椅',desks[Math.floor(deskGrid.rows/2)*2*deskGrid.pairs].x,room.middle,35],['讲台与黑板',room.stage.x,room.middle,50,-90]],
    notes:[['样板位置','博学楼（1）二层东一教室，朝南采光。'],
      ['课桌椅',deskGrid.rows+' 排，每排 '+deskGrid.pairs+' 组双座。虚线圆为 '+fanCentres.length+' 台吊扇的投影。'],
      ['模型依据','课桌参考采购规格。每班人数、桌距和吊扇位置待核。']]
  });
  classroom(p,baseBay,2,true);
  p.dash([[baseBay.left,59.33],[baseBay.right,59.33]]);
  p.label(5.705,59.96,'走　廊',4,'path');
  p.label(1.92,66.297,'讲台',1.4,'quiet');
  p.label(9.92,64.5,'书柜',2.2,'quiet',-90);
  for(const [i,name] of ['前门','后门'].entries())p.label(classDoors[i],61,name,1.1,'quiet');
  p.label(5.705,67.91,'南　窗',3.5,'path');
  for(const {x,z,side:sign} of fanCentres){
    p.dash(seq(0,Math.PI*2,50).map(t=>[x+.66*Math.cos(t),z+.66*Math.sin(t)]),'survey',.075);
    p.dot(x,z,.074,'fit',blue);
    for(let j=0;j<3;j++){
      const t=j*2*Math.PI/3+sign*.21;
      p.line(x,z,x+.61*Math.cos(t),z+.61*Math.sin(t),'survey');
    }
  }
}
function staircase(p,{x,z,id},level){
  const a=x-halfWidth,b=x+halfWidth,north=z-run-turn;
  p.chain([[a,z],[a,north],[b,north],[b,z]],'wall');
  for(const side of [-1,1]){
    const u=x+side*halfWidth;
    p.stair('z',side===1?z:z-run,side===1?z-run:z,x+.04*side,u,steps);
    if(side===1?level===5:level===1)p.line(x,z,u,z,'wall');
  }
  if(id==='center'){
    if(level===5)p.window('z',north,x,4.49,4);
    return;
  }
  const east=x>axis,sign=east?1:-1,edge=x+sign*5.485,inside=x-sign*5.485;
  p.chain([[inside,z],[edge,z],[edge,74.953],[inside,74.953],[inside,66.285]],'shell');
  p.gap('z',z,x,halfWidth*2);
  // The closed stair bay at the terminal storeys is a wall, not a door.
  if(level===1||level===5)p.line(x,z+.341,x+(level===1?-1:1)*halfWidth,z+.341,'rail');
  // The north light shares a jamb with the stairwell. The south wall has
  // two different openings, either side of the landing sign.
  p.window('z',z,x-sign*3.787,2.937,1);
  p.window('z',74.953,x-sign*towerOffset,3.202,4);
  p.window('z',74.953,x+sign*2.46,2.13,2);
  for(const [v,w,,,m] of towerSide(east,level))if(v!==66.827)p.window('x',edge,v,w,m);
  if(level===1){
    p.door('x',edge,66.827,3.216,sign,4);
    p.entrance('x',edge,66.827,sign,'',1.6);
  }
  p.window('x',x+sign*halfWidth,62.344,2.267,2);
  for(const at of level===1?[71.016]:[68.41,71.016]){
    const bx=x+sign*4.86;
    p.box(bx,at,.605,2.38,'fit');
    for(const d of [-.16,0,.16])p.line(bx+d,at-1.19,bx+d,at+1.19,'fit');
  }
  p.label(x,68.754,(east?'东':'西')+'楼梯',7.5,'quiet');
}
function main(p,level){
  const L=axis-14.15,R=axis+14.15;
  const upper=hallWindows[level];
  const details=[
    [['东翼教室 · 详见 A601',7.91,64.84,200],['梯下入口与踏步',axis,64.31,175]],
    [['二层平台与连廊入口',axis,55.57,200],['楼前广场大楼梯',axis,73.37,250]],
    [['东楼梯与走廊',42.5,63.35,175],['中央楼梯与屏后窗',axis,54.67,175]],
    [['西翼教室与走廊',-47.57,63.29,175],['中厅与玻璃窗',axis,55.59,150]],
    [['东翼楼梯与平台',43.96,67.9,250],['中厅与横向玻璃窗',axis,62.29,200]]
  ];
  Object.assign(p,{
    bounds:[-75.91,50.73,49.61,level===2?79.36:74.953],scale:400,
    x:[...wings.map(b=>b.left),L,axis,wings.at(-1).right],
    z:[gallery.start,room.front,room.back],
    details:details[level-1],
    notes:[['校友确认','东西两翼每层各四间教室，中央及两端均有楼梯。'],
      ['楼层特征',['一层入口位于南面大楼梯下，可从两侧进入。','南侧三组玻璃门通大楼梯，北侧连廊通后楼。','中央楼梯对面有窗，外侧显示屏会挡住部分视线。','中央楼梯对面为内凹玻璃窗，可望向广场。','中厅朝广场伸出，北侧封闭连廊不能通行。'][level-1]],
      ['模型示意','每间教室的两扇门及室内布置沿用实景，未实测。']]
  });
  for(const b of wings){
    classroom(p,b,level);
    const {left,right,x,dz,number,east}=b;
    p.line(left,gallery.start+dz,right,gallery.start+dz,'shell');
    p.line(left,room.back+dz,right,room.back+dz,'shell');
    p.window('z',gallery.start+dz,x,room.hallWindow);
    const e=east?right:left;
    if(number<4)p.line(e,gallery.start+dz,e,56.15+dz,'shell');
    else p.line(e,gallery.start+dz,e,63.55,'shell');
    if(number===1){
      const u=east?left:right;
      p.line(u,57.277,u,room.front,'shell');
    }
    if(number===2)p.label(x,57.11+dz,(east?'东':'西')+'翼走廊',8.54,'path');
  }
  p.line(L,gallery.start,R,gallery.start,'shell');
  p.gap('z',gallery.start,axis,halfWidth*2);
  p.line(L,57.277,R,57.277,'shell');
  for(const side of [-1,1]){
    for(const v of [gallery.start,57.277])p.window('z',v,axis+side*lobbyCenter,2.879);
    if(level===2)p.opening('z',gallery.start,axis+side*portal.offset,portal.width,'open');
    if(level===5)p.window('z',gallery.start,axis+side*5.697,6.723,1);
  }
  for(const s of stairs)staircase(p,s,level);
  if(level===1){
    p.gap('z',57.277,axis,4.4);
    for(const s of [-1,1]){
      const u=axis+s*lower.half;
      p.line(u,57.277,u,lower.door,'shell');
      p.line(u,lower.door,axis+s*lower.edge,lower.door,'wall');
    }
    p.line(axis-lower.half,lower.door,axis+lower.half,lower.door,'wall');
    p.door('z',lower.door,axis,2*lower.doorHalf,1);
    p.stair('z',lower.bottom,lower.top,axis-lower.half,axis+lower.half,lower.steps);
    p.line(axis-lower.edge,lower.back,axis+lower.edge,lower.back,'shell');
    p.entrance('z',lower.door,axis,1,'',1.3);
    p.label(axis-5.1,70.12,'梯下入口',7.3,'mark');
    p.label(axis+5.25,70.12,'门廊',7.3,'quiet');
  }else if(level===2){
    const a=axis-7.19,b=axis+7.19;
    p.glazedDoors('z',57.277,axis,hallWindows[4].half*2,plazaDoors,1.48);
    for(const sign of [-1,1]){
      const u=axis+sign*10.4;
      p.chain([[axis+sign*7.19,57.277],[axis+sign*7.19,67.77],[u,67.77],[u,79.36]],'rail');
      const bounds=[[-10.4,-4.22],[-4.22,4.22],[4.22,10.4]];
      if(sign<0)for(const [l,r] of bounds){
        p.stair('z',79.36,74.54,axis+l,axis+r,15,false);
        if(l!==-4.22)p.stair('z',73.43,68.24,axis+l,axis+r,15);
      }
    }
    p.line(a,67.77,b,67.77,'edge');
    p.label(axis,62.561,'二层平台',12,'room');
    p.label(axis,72.05,'大楼梯',7,'quiet');
    p.label(axis+10.35,52.21,'接教学连廊',8.48,'path');
    p.entrance('z',57.277,axis,1,'',1.6);
  }else if(upper){
    p.gap('z',57.277,axis,upper.half*2);
    p.chain([[axis-upper.half,57.277],[axis-upper.half,upper.plane],[axis+upper.half,upper.plane],[axis+upper.half,57.277]],'shell');
    if(level===5){
      p.label(axis,62.16,'五层中厅',12,'major');
      p.label(axis+8.61,52.07,'封闭连廊',8.65,'quiet');
    }
    p.window('z',upper.plane,axis,upper.half*2,upper.bays);
    p.label(axis,upper.plane+2.34,'玻璃窗',12,'path');
  }else{
    p.window('z',57.277,axis,hallWindows[4].half*2,10);
    p.box(axis,58.104,9.75,.267,'rail',ink);
    p.label(axis,60.59,'外侧显示屏',11,'quiet');
  }
  p.label(axis-6.93,55.78,'中央楼梯',7.52,'path');
}

function lecture(p){
  const pt=(d,v)=>campusPoint(studio,d,v);
  const x=studio.x,z=studio.z,w=studio.width/2;
  p.rect(x-w,z-studio.length,x+w,z,'shell');
  p.door('z',z,x,studio.span,-1,8);
  p.entrance('z',z,x,1,'',.6);
  p.line(x-w,z-3.83,x+w,z-3.83,'wall');
  p.line(x-2.49,z-3.83,x-2.49,z-studio.length,'wall');
  for(const v of [-2.35,4.84])p.door('z',z-3.83,x-v,2.14,-1);
  for(const d of lectureRows)for(const v of lecturePairs){
    const c=pt(d,v);
    p.box(c.x,c.z,1.73,.58,'fit');
    for(const s of [-1,1])p.chair(c.x+s*.42,c.z+.47);
  }
  p.box(x+2.35,z-14.8,7.32,1.53,'fit','#edf3f3');
  p.box(x+4.61,z-14.74,1.62,.8,'fit');
  p.case(x-5.43,z-10.52,1.48,2.05,false);
  p.label(x+2.36,z-9.15,'录播教室',8.62,'room');
  p.label(x-4.94,z-9.15,'物理演示',7.8,'quiet',-90);
}
function southBridge(p,full){
  const {x,z}=bridge;
  const h=gallery.half,a=z-bridge.length,b=z-gallery.south.d;
  p.rect(x-h,a,x+h,b,'shell');
  for(const side of [-1,1]){
    const u=x+side*h;
    for(const {d,w} of gallerySides)p.opening('x',u,z-d,w,'open');
    for(const d of bridgeBenches)p.case(x+side*5.77,z-d,.57,2.512,false);
  }
  p.line(x-h,z-gallery.partition.d,x+h,z-gallery.partition.d,'wall');
  p.gap('z',z-gallery.partition.d,x,gallery.partition.w);
  p.window('z',a,x,8.176,6);
  p.opening('z',b,x,gallery.south.w,'open');
  if(!full){
    p.label(x,22.25,'二层展廊',10.2);
    p.label(x,32.65,'接主楼',10.2,'path');
    return;
  }
  const w=bridge.width/2;
  const wall=z-portal.depth;
  p.chain([[x-h,b],[x-w,b],[x-w,wall],[x+w,wall],[x+w,b],[x+h,b]],'shell');
  for(const sign of [-1,1])p.window('x',x+sign*w,43.35,13.61,10);
  for(const v of bridgeDoors){
    const line=x-v;
    for(const side of [-1,1]){
      const u=line+side*portal.width/2;
      p.line(u,wall,u,z,'wall');
      p.line(u-side*.194,wall+.1,u-side*.194,z-.1,'rail');
    }
    for(const at of [wall,z])p.opening('z',at,line,portal.width,'open');
    p.entrance('z',z,line,1,'',.32);
  }
  p.box(x,z-10.87,5.65,2.58,'fit','#e6efee');
  for(const side of [-1,1])p.box(x+side*1.17,z-10.77,1.63,1.74,'fit');
  p.label(x,43.37,'博学楼沙盘',8.7,'quiet');
  p.label(x,48.03,'玻璃连廊',13,'major');
  p.label(x,22.05,'后楼二层',10.7,'room');
  p.label(x,52.4,'主楼',5.3,'path');
}
function upper(p,id,floor){
  const block=schoolBlocks.find(b=>b.id===id),{zone,a,b,end,far}=block;
  const deck=deckOf(zone,floor);
  const areas=publicRooms(p,zone,deck,r=>r.z1>a-10&&r.z0<b+10);
  const stair=staircases.find(t=>t.block===id&&t.sign===1);
  const sample=areas.find(r=>r.board&&r.x0>10);
  const points=[...new Set(areas.filter(r=>r.board).flatMap(r=>[r.x0,r.x1]))];
  const north=Math.min(far[0],...areas.map(r=>r.z0));
  const south=Math.max(far[1],...areas.map(r=>r.z1));
  Object.assign(p,{scale:400,bounds:[2*axis-end,north,end,south],x:points,z:[a,b],
    details:[[sample.name+'与走廊',mid(sample.x0,sample.x1),mid(sample.z0,sample.z1),150],
      ['东翼折返楼梯',stair.center,stair.line+stair.dir*stair.length/2,125]],
    notes:[['通行关系','两翼通过中间走廊相接，可从东、西楼梯'+(floor===5?'下楼。':'上下楼。')],
      ['结构依据','原模型可见楼板与窗列，室内按外墙开间布置。'],
      ['模型示意','楼梯、分区和用途未实测，不代表学校实际安排。']]});
}
function rear(p,level){
  if(level>2)return upper(p,'rear',level);
  const a=level===1;
  const areas=publicRooms(p,'corridor',level);
  if(a){
    passage(p,'corridor',1);
    lobbies(p,'corridor');
  }else{
    southBridge(p,false);
    for(const c of passages.find(g=>g.zone==='corridor').cells)if(c.shaft&&c.flight)flight(p,c);
  }
  const edges=areas.filter(r=>r.name==='自习室'||r.name==='讨论室'||r.name==='作品展室');
  for(const sign of [-1,1]){
    const x=axis+sign*12.135;
    p.label(x,29.148,'楼梯',5.59,'quiet');
    if(a)p.label(axis+sign*35.14,26.134,(sign===1?'东':'西')+'翼走廊',11,'path');
  }
  const limits=a?[-76.09,17.2,49.79,35.83]:[-75.428,17.536,49.128,36.265];
  Object.assign(p,{scale:400,bounds:limits,x:[...new Set(edges.flatMap(r=>[r.x0,r.x1]))],
    z:[24.4,27.85],
    details:[[a?'东翼作品展室':'二层自习室',23.97,21.3,150],['楼梯与侧廊',.686,26.91,175]],
    notes:[['楼层关系',a?'东西门连到两侧走廊，中央的门厅通向两部楼梯。':'从东、西楼梯上楼，绕过梯井可进入两侧房间。'],
      ['分区示意','两翼各有六间用房，两端为楼梯和交流空间。'],['相关图纸',a?'楼上平面见 A202，连廊与沙盘见 A501。':'尽端楼梯通往三至五层，见 A203 至 A205。']]});
}
function science(p,north,level){
  if(level>1)return upper(p,north?'north':'south',level);
  const keep=r=>north?r.z1< -79:r.z0> -65;
  const areas=publicRooms(p,'boshi',2,keep);
  passage(p,'boshi',2,keep);
  lobbies(p,'boshi',r=>north?r.z< -79:r.z> -65);
  const z=north?-89.926:-54.035;
  for(const sign of [-1,1])p.label(axis+sign*33,z,(sign===1?'东':'西')+'翼走廊',12,'path');
  if(!north)lecture(p);
  p.label(axis,north?-77.84:-65.89,'接楼间展廊',12,'path');
  const limits=north?[-73.13,-98.514,46.83,-79.8]:[-76.09,-64.04,49.79,-45.466];
  Object.assign(p,{scale:400,bounds:limits,x:[...new Set(areas.flatMap(r=>[r.x0,r.x1]).filter(x=>x>limits[0]+3.1&&x<limits[2]-3.1))],
    z:north?[-91.68,-88.172]:[-55.76,-52.31],
    details:north?[['北楼讨论室',22.67,-94.4,150],['北楼门厅',axis,-83.44,175]]:
      [['录播教室与演示区',axis,-55.06,250],['南楼研习室',10.61,-59.21,150]],
    notes:[['位置',north?'与南楼隔院相望，北侧为自行车棚。':'面向中央庭院，北侧通过玻璃展廊接博士楼（2）。'],
      ['资料依据',north?'报到示意图可核对楼序，两楼连接位置依模型绘制。':'教研报道提到录播教室，具体分栋与层位待核。'],
      ['绘制范围','两端楼梯连通五层。楼梯、研习与展览空间为示意。']]});
}
function bridges(p,index){
  if(index===1){
    southBridge(p,true);
    Object.assign(p,{scale:225,bounds:[axis-bridge.width/2,bridge.z-bridge.length,axis+bridge.width/2,bridge.z],x:[axis-gallery.half,axis+gallery.half],z:[gallery.partition.d,gallery.south.d,portal.depth].map(d=>bridge.z-d),
      details:[['沙盘与临窗过道',axis,43.37,175],['主楼双门通道',axis,51.79,150]],
      notes:[['通行楼层','二层南接主楼，北接博学楼（2）展廊。'],['实景参考','窗框与双排分窗参考楼间近照，位置按模型。'],['绘制范围','主楼五层可见的封闭玻璃廊未作可通行层绘制。']]});
  }else{
    const passagePlan=passages.find(r=>r.zone==='boshi');
    const {x0:a,x1:b,z0,z1}=passagePlan.cells.find(c=>c.glazed),m=mid(z0,z1);
    p.chain([[a,z1],[a,z0],[b,z0],[b,z1]],'shell');
    for(const x of [a,b])p.window('x',x,m,15.31,12);
    for(const {x,z} of passagePlan.displays)p.case(x,z,1.45,3.17);
    p.opening('z',z0,axis,2.48,'open');
    p.dash([[a,z1],[b,z1]]);
    p.label(axis,-78.19,'博士楼（2）',14,'path');
    p.label(axis,m,'楼间展廊',7.36,'major');
    p.label(axis,-65.74,'博士楼（1）',14,'path');
    p.entrance('z',z1,axis,1,'',.21);
    Object.assign(p,{scale:100,bounds:[a,z0,b,z1],x:[axis-4.66,axis,axis+4.66],z:[m],
      details:[['陈列台与窗带',a+3.61,m,75]],
      notes:[['模型楼层','博士楼（1）和（2）首层之间的玻璃连廊。'],['窗带','侧墙留连续玻璃面，展台位于走道两侧。'],['依据','外观参考楼间旧照，陈列台与通道尺寸未实测。']]});
  }
}
export function school(p,{id,index}){
  if(id==='teaching')main(p,index);
  if(id==='classroom')roomDetail(p);
  if(id==='bridge')bridges(p,index);
  if(id==='corridor')rear(p,index);
  if(id.startsWith('boshi'))science(p,id==='boshi-north',index);
}
