// The same side intervals control clipping, panel spans and pedestrian
// clearance. Coordinates are in campus metres, height is local to the deck.
import {floorOf} from './buildings/staircases.js?v=47';
import {tiles,sign,chalkboard} from './classroom-art.js?v=47';
import {glazedBay} from './window-bays.js?v=39';
import {ceiling,flight} from './passage-interiors.js?v=47';
import {oak,walnut,steel,pine,ivory,iron,gold,half,wayThrough,seatChair,notebook,
  poster,picture} from './room-craft.js?v=47';

const tones={
  gate:[0x234c53,0xc7b696,'#1d4c52'],
  library:[0x275448,0xcbad86,'#1f4b40'],corridor:[0x265961,0xbad0c7,'#20525b'],
  boshi:[0x304e68,0xacc5cb,'#263f5c'],hall:[0x873d2a,0xcda476,'#803e2c'],
  'dorm-south':[pine,0xd3b683,'#1e4c48'],'dorm-north':[0x344e70,0xc8b898,'#2b4968']
};
const paper=0xf7eed9,blue=0x2b5880,clay=0xa84b37;
const prints=[];
function artwork(i){
  const [title,sub,body]=[
    ['古城','平 城    /    建 筑',['屋脊与斗拱','城门和街巷','从细部观察建筑']],
    ['云冈','大 同    /    石 窟',['石壁上的线条','浮雕的光影','岩层和风化']],
    ['山河','晋 北    /    地 理',['从高地到河谷','追寻流动的水','绘制等高线']],
    ['几何','数 学    /    空 间',['点、线与面','转动立体模型','观察不同的投影']],
    ['轨迹','物 理    /    运 动',['静止与运动','改变观察角度','寻找运动规律']],
    ['光影','物 理    /    光 学',['光线与棱镜','透过玻璃观察','记录色彩的变化']]
  ][i];
  return prints[i]??=poster(title,sub,body,i%4);
}
let stone;
function deck({box,panel},x0,x1,z0,z1,y=0){
  const w=x1-x0,d=z1-z0;
  box(0xb8b5a9,(x0+x1)/2,y-.085,(z0+z1)/2,w,.17,d);
  // A single small sheet, repeated in one instance batch across every room.
  const a=Math.ceil(w/6.65),b=Math.ceil(d/6.65);
  stone??=tiles(6.1,6.1);
  for(let i=0;i<a;i++)for(let j=0;j<b;j++)
    panel(stone,x0+w*(i+.5)/a,y+.002,z0+d*(j+.5)/b,w/a,d/b,0,-half);
}
function partition(kit,r,side,palette){
  const {box,timber,glass}=kit,[accent,trim,color]=palette;
  const across=side[0]==='x',dir=side[1]==='1'?1:-1,u=across?'z':'x';
  const line=r[side],h=r.roof-r.y;
  const point=(v,y,t)=>across?[line-dir*t,y,v]:[v,y,line-dir*t];
  const part=(draw,col,v,y,t,width,height,depth)=>draw(col,...point(v,y,t),
    across?depth:width,height,across?width:depth);
  const openings=[];
  for(const d of r.doors)if(d.side===side){
    const {at,width,to,back,axis}=d;
    openings.push([at-width/2,at+width/2]);
    if(d.host==='twin'||d.host==='stair')continue;
    if(d.host!=='old'||r.zone==='library')part(box,ivory,at,(2.46+h)/2,0,width,h-2.46,.147);
    wayThrough(kit,axis,line,at,width,dir,to,back,color,0,.182);
  }
  for(const p of r.bays)if(p.side===side){
    const {face,lo,hi,width,columns,u,grille}=p;
    openings.push([u-width/2,u+width/2]);
    glazedBay(kit,{u,wall:line,side:across,face,width,height:h,lo,hi,columns,
      bars:[hi-.566],paint:ivory,outerGrid:grille});
    if(grille)glass(...point(u,(lo+hi)/2,(line-face)*dir),across?.012:width,hi-lo,across?width:.012);
    part(box,accent,u,.075,.074,width,.15,.044);
  }
  if(r.shared.includes(side)){
    if(r.reveal?.[0]===side)span(r.reveal[1],r.reveal[2]);
    return;
  }
  const at=r[u+0],end=r[u+1];
  function span(a,b){
    const w=b-a,v=(a+b)/2;
    if(w<.005)return;
    part(box,ivory,v,h/2,.009,w,h,.135);
    if(r.flight)return;
    part(box,trim,v,.497,.076,w,.994,.038);
    part(box,accent,v,.082,.095,w,.164,.042);
    part(timber,oak,v,1.002,.093,w,.048,.059);
    part(box,accent,v,h-.129,.079,w,.075,.058);
    part(box,0xd7d4ca,v,h-.061,.079,w,.095,.114);
    const n=Math.floor(w/1.17);
    for(let j=1;j<n;j++)part(box,0x888c80,a+w*j/n,.583,.095,.014,.815,.012);
    if(w<3.1||!across||r.board===side)return;
    const count=Math.max(1,Math.round(w/5.16)),theme=r.zone==='boshi'?3:0;
    for(let j=0;j<count;j++){
      const s=a+w*(j+.5)/count;
      const i=Math.floor(Math.abs(s+line))%3;
      picture(kit,...point(s,1.964,.139),-dir*half,artwork(theme+i),1.087,1.417);
    }
  }
  let p=at;
  for(const [l,b] of openings.sort((a,b)=>a[0]-b[0])){
    span(p,l);p=Math.max(b,p);
  }
  span(p,end);
}

function study(kit,{x,z,style},accent){
  const {box,timber,board,rod,contact,light}=kit;
  contact(x,0,z,2.51,1.62);
  timber(walnut,x,.695,z,1.907,.108,1.002);
  board(style===1?0xd1a976:0xc89964,x,.758,z,2.096,.064,1.123);
  for(const s of [-1,1]){
    const a=x+s*.891;
    box(iron,a,.063,z,.083,.083,1.028);
    for(const t of [-1,1]){
      box(iron,a,.347,z+t*.363,.062,.686,.066);
      box(steel,a,.019,z+t*.46,.09,.037,.075);
      seatChair(kit,x+t*.51,z+s*.877,s>0?0:Math.PI,style===1?clay:accent);
    }
  }
  if(style===2){
    notebook(kit,x-.434,.79,z+.25,-.21,accent);
    notebook(kit,x+.657,.79,z-.207,-.054,clay);
  }else{
    const t=Math.sin(x+z)>0?1:-1;
    for(const s of [-1,1])rod(steel,.019,[x+.654*s,.788,z],[x+.654*s,1.201,z]);
    box(accent,x,1.208,z,1.552,.092,.154);
    light(x,1.154,z,1.436,.018,.116);
    box(iron,x,1.004,z,.057,.438,.09);
    notebook(kit,x+t*.477,.79,z+.281,.08,blue);
    if(t>0)notebook(kit,x-.593,.79,z-.26,.198,clay);
  }
}
function shelf({box,timber,contact},{x,z,w}){
  contact(x,0,z,w+.47,.91);
  box(walnut,x,1.054,z,w,2.108,.049);
  const n=Math.round(w/.875);
  for(let j=0;j<=n;j++)timber(oak,x-w/2+w*j/n,1.057,z,.055,2.114,.558);
  for(let j=0;j<=5;j++){
    const y=.109+j*.396;
    timber(j===5?walnut:oak,x,y,z,w+.03,.047,.548);
    if(j===5)continue;
    const palette=[clay,blue,pine,0xcbab6e,paper,0x5a403c];
    for(let i=0;i<n;i++){
      const a=x-w/2+w*i/n+.076;
      const m=(i+j)%4===1?5:8;
      for(let k=0;k<m;k++){
        const h=.223+.047*((i+5*j+7*k)%3),u=a+k*.093;
        box(palette[(i*2+j*3+k*5)%6],u,y+h/2+.024,z,.082,h,.446);
        if(k%3===1)box(paper,u,y+.084,z,.084,.039,.449);
      }
    }
  }
}
function lounge({box,board,round,contact},{x,z,style:s},accent){
  contact(x,0,z,3.117,1.677);
  board(walnut,x,.252,z,2.545,.253,1.015);
  for(const t of [-1,1]){
    for(const q of [-1,1])box(iron,x+t*1.033,.085,z+q*.391,.083,.17,.095);
    board(oak,x+1.24*t,.481,z,.098,.442,1.064);
  }
  for(const t of [-1,0,1]){
    round(accent,x+.819*t,.439,z+s*.133,.805,.153,.885);
    round(accent,x+.819*t,.719,z-s*.373,.805,.72,.206,-s*.132);
  }
}
// Unlike the upholstered seats in the lobbies, the court benches have
// a weatherproof slatted seat. The seat centres and exits stay unchanged.
function gardenBench({timber,metal,contact},{x,z,style:s}){
  contact(x,0,z,2.844,1.232);
  for(const dir of [-1,1]){
    const u=x+dir*.931;
    for(const v of [-.13,.392])metal(pine,u,.212,z+v*s,.083,.427,.072);
    metal(pine,u,.407,z+.134*s,.083,.067,.697);
    metal(pine,u,.541,z-.262*s,.084,.927,.071,-s*.17);
    metal(iron,u,.051,z+.134*s,.159,.095,.782);
  }
  for(let i=0;i<6;i++)timber(oak,x,.469,z+s*(i-.96)*.114,2.517,.059,.102);
  for(let i=0;i<4;i++)timber(oak,x,.592+i*.116,z-s*(.196+i*.021),2.517,.098,.064,-s*.17);
}

// Double-faced blades hang above the walking envelope. Only signs between
// the two actual stairs point straight on. The door itself has the floor.
function directions({box,rod,panel},r,ink){
  const {name,zone,level,x0,x1,z0,z1}=r;
  const floor=floorOf(zone,level)+'F  ';
  const mid=(x0+x1)/2,z=(z0+z1)/2,top=r.roof-r.y;
  function blade(x,west,east){
    const y=Math.min(2.77,top-.401);
    for(const d of [-.74,.74])rod(iron,.014,[x,y+.18,z+d],[x,top,z+d]);
    box(iron,x,y,z,.12,.458,2.087);
    box(gold,x,y-.207,z,.129,.029,2.095);
    for(const d of [-1,1])panel(sign(d>0?west:east,ink),x+d*.062,y+.012,z,1.996,.38,d*half);
  }
  if(name.endsWith('走廊')&&x1-x0>40){
    const distance=(x1-x0)*.196;
    for(const x of [mid-distance,mid+distance])blade(x,floor+'西楼梯 ↑',floor+'东楼梯 ↑');
  }else if(zone==='hall'&&['北廊','南廊'].includes(name)){
    blade(mid,name==='北廊'?'主场地 ↑':'南侧通道 ↑','东廊 ↑');
  }else if(zone==='library'&&name==='东翼长廊'){
    blade(mid-2.14,level===2?'书库 ↑':'阅览区 ↑',floor+'东梯 ↑');
  }
}
function ping({box,contact,rod,metal},{x,z}){
  contact(x,0,z,3.53,2.111);
  box(blue,x,.735,z,2.74,.05,1.525);
  for(const s of [-1,1]){
    box(paper,x+s*1.362,.761,z,.015,.003,1.525);
    box(paper,x,.761,z+s*.755,2.74,.003,.015);
    for(const t of [-1,1]){
      const a=x+s*.988,b=z+t*.579;
      metal(iron,a,.338,b,.059,.741,.059);
      rod(steel,.021,[a,.21,b],[x+s*.485,.699,b]);
    }
    box(iron,x,.786,z+s*.811,.041,.276,.043);
  }
  box(paper,x,.761,z,2.74,.003,.006);
  for(let i=-30;i<=30;i++)box(iron,x,.837,z+i*.026,.008,.153,.009);
  for(let i=0;i<=5;i++)box(iron,x,.762+i*.028,z,.008,.008,1.61);
  box(paper,x,.916,z,.014,.014,1.635);
}
function display(kit,{x,z,w,d,kind,style:i},accent){
  const {box,rod,sphere,glass,light,timber,contact,board}=kit;
  contact(x,0,z,w+.64,d+.632);
  box(iron,x,.108,z,w-.146,.216,d-.121);
  timber(oak,x,.47,z,w,.734,d);
  box(accent,x,.772,z,w+.04,.127,d+.029);
  board(paper,x,.848,z,w+.069,.048,d+.077);
  if(kind==='book'){
    for(let j=-2;j<=2;j++){
      const u=x+j*.379;
      for(let k=0;k<3;k++)notebook(kit,u,.876+k*.031,z+.17,.029*k,[pine,clay,blue][(j+2)%3]);
      box([blue,walnut,clay][(j+2)%3],u,1.061,z-.152,.266,.393,.033,-.197);
      box(gold,u,1.139,z-.119,.203,.013,.017,-.197);
    }
    return;
  }
  if(kind==='print'){
    for(const s of [-1,1])picture(kit,x,1.598,z+s*.045,s===1?0:Math.PI,artwork(i),.993,1.386);
    return;
  }
  for(const s of [-1,1]){
    for(const t of [-1,1])box(steel,x+s*(w/2-.023),1.327,z+t*(d/2-.023),.033,.921,.033);
    glass(x,1.312,z+s*(d/2-.036),w-.061,.905,.01);
    glass(x+s*(w/2-.036),1.312,z,.01,.905,d-.064);
  }
  box(accent,x,1.803,z,w+.052,.069,d+.061);
  light(x,1.763,z,w-.21,.013,.211);
  if(kind==='sport'){
    for(let j=-1;j<=1;j++){
      const u=x+j*.532;
      box(iron,u,.939,z,.192,.139,.184);
      rod(gold,.037,[u,1.009,z],[u,1.197,z]);
      sphere([gold,steel,0xb37648][(i+j+1)%3],u,1.271,z,.14,.19,.14);
    }
  }else{
    const h=1.303;
    rod(iron,.02,[x,.856,z],[x,h,z]);
    sphere(clay,x,h,z,.118,.118,.118);
    for(let j=0;j<6;j++){
      const angle=Math.PI*j/3+.132*i;
      const t=[x+Math.cos(angle)*.469,h+Math.sin(angle)*.326,z+Math.sin(angle*3+i)*.246];
      rod(steel,.014,[x,h,z],t);
      sphere(j%2?blue:gold,...t,.062,.062,.062);
    }
  }
}
function stairwell(kit,r,accent){
  const {x0,x1,z0,z1,y,flight:f}=r;
  deck(kit,x0,f.from,z0,z1);
  deck(kit,f.to,x1,z0,z1,f.top-y);
  flight(kit,{...r,y:0,flight:{...f,top:f.top-y}},accent);
  kit.box(ivory,(x0+x1)/2,4.157-y,z0,x1-x0,.542,.142);
  const z=(z0+z1)/2;
  for(const [x,height,side,caption] of [[x0,0,1,'1F   阅览区  →'],[x1,f.top-y,-1,'←  阅览区   2F']]){
    kit.box(accent,x+side*.119,height+1.769,z,.102,1.268,2.816);
    for(const s of [-1,1])kit.box(gold,x+side*.176,height+1.769+s*.468,z,.016,.024,2.582);
    kit.panel(sign(caption,'#275448','#ffedbc'),x+side*.18,height+1.769,z,2.43,.554,side*half);
    kit.light(x+side*.209,height+2.443,z,.149,.037,2.356);
  }
  // Expose only the two real landings. The view underneath the upper one
  // is closed by a solid riser even when seen from the lower floor.
  kit.box(0xb9b8ac,(f.to+x1)/2,(f.top-y-.17)/2,(z0+z1)/2,x1-f.to,f.top-y-.17,z1-z0);
}
// An upper and lower bunk share an inset ladder, storage drawers and a
// fabric roll at the foot. Nothing projects into the central walking lane.
function bunk({box,metal,round,timber,rod,contact},{x,z,style:s},accent){
  const blue=(Math.abs(x+z)%3)<1.5?0x527897:0x467272;
  const steelBlue=0x527077,linen=0xeee8d8;
  contact(x,0,z,1.366,2.402);
  for(const a of [-1,1]){
    for(const b of [-1,1]){
      metal(steelBlue,x+a*.463,1.012,z+b*.979,.051,2.024,.062);
      box(iron,x+a*.463,.027,z+b*.979,.071,.054,.079);
    }
    for(const y of [.672,1.922])metal(steelBlue,x,y,z+a*.981,.967,.03,.032);
    timber(0xb18b63,x,.186,z+a*.457,.85,.268,.88);
    metal(steel,x+s*.445,.221,z+a*.457,.057,.035,.167);
  }
  for(const y of [.37,1.592]){
    timber(oak,x,y,z,.923,.078,1.982);
    round(linen,x,y+.104,z,.933,.124,1.921);
    round(paper,x,y+.216,z-.679,.65,.124,.372);
    round(blue,x,y+.209,z+.222,.928,.114,1.265);
    round(0x9fb4bd,x,y+.229,z-.342,.95,.093,.172);
    for(const a of [-1,1])metal(steelBlue,x+a*.477,y-.016,z,.037,.094,2.015);
  }
  for(const y of [1.861,1.999])metal(steelBlue,x+s*.482,y,z-.263,.036,.041,1.482);
  for(const d of [.436,.864])rod(steelBlue,.021,[x+s*.519,.124,z+d],[x+s*.485,2,z+d]);
  for(let j=0;j<6;j++){
    const u=x+s*(.516-j*.005),y=.253+j*.265;
    rod(accent,.018,[u,y,z+.436],[u,y,z+.864]);
  }
}
const lessons=[];
function boardWall({box,timber,panel,light},r){
  const s=r.board==='x0'?1:-1,h=(r.z1+r.z0)/2,x=r[r.board],u=x+s*.135;
  const w=Math.min(3.553,r.z1-r.z0-1.014);
  const map=lessons[r.topic]??=chalkboard(false,r.topic);
  timber(walnut,u,1.796,h,.116,1.522,w+.103);
  box(steel,u+s*.069,1.798,h,.046,1.483,w+.071);
  panel(map,u+s*.096,1.795,h,w,1.424,s*half);
  box(steel,u+s*.139,1.067,h,.16,.035,w+.13);
  box(paper,u+s*.177,1.102,h+.429,.034,.034,.12);
  box(iron,u+s*.149,1.124,h-.766,.113,.092,.204);
  box(iron,u+s*.12,2.682,h,.189,.08,w*.82);
  light(u+s*.131,2.636,h,.157,.019,w*.786);
}

function gardenBed({box,timber,rod,sphere},r){
  const {x,z,w,d}=r;
  box(0xb9ada0,x,.261,z,w,.522,d);
  box(0xe3d7c6,x,.546,z,w+.064,.05,d+.064);
  box(0x483628,x,.576,z,w-.147,.02,d-.147);
  const n=Math.floor(w*d*3.32);
  for(let j=0;j<n;j++){
    const a=x+(w-.54)*(((j*19.04/n)%1)-.5);
    const b=z+(d-.54)*(((j*7.124/n)%1)-.5);
    const h=.106+Math.abs(Math.sin(j*6.61))*.186;
    sphere([0x3e6047,0x778253,0x556d49][j%3],a,.633+h*.42,b,.197,h,.187);
  }
  if(w>d)return;
  // A trellis along the eastern return, open to the sky.
  for(let k=-1;k<=1;k++){
    timber(oak,x+.19,1.754,z+3.042*k,.148,2.346,.148);
    rod(steel,.018,[x+.19,1.989,z+3.042*k],[x-.435,2.765,z+3.042*k]);
  }
  timber(walnut,x+.19,2.869,z,.165,.216,d-.52);
  for(let k=-11;k<=11;k++)timber(oak,x-.145,2.995,z+k*.282,1.346,.092,.096);
}
function porch(kit,{x,front,run,landing,rise,steps}){
  const {box,rod}=kit;
  const edge=front-landing;
  box(0xb7ad9a,x,-.09,front-landing/2,2.845,.18,landing);
  for(let i=0;i<steps;i++){
    const h=-rise*i/steps,z=edge-(i+.5)*run/steps;
    box(0xcac4b9,x,h-rise/2,z,2.845,rise,run/steps+.001);
    box(0x7c7870,x,h+.005,z-run/steps*.36,2.832,.011,.032);
  }
  for(const s of [-1,1]){
    const u=x+s*1.326;
    rod(steel,.038,[u,.917,edge],[u,.917-rise,edge-run]);
    rod(steel,.038,[u,.917,front-.28],[u,.917,edge]);
    for(const t of [0,.5,1])rod(iron,.027,[u,-rise*t,edge-t*run],[u,.917-rise*t,edge-t*run]);
    rod(iron,.027,[u,0,front-.28],[u,.917,front-.28]);
  }
}
export function buildWing(kit,group){
  const palette=tones[group.zone],[accent]=palette;
  for(const r of group.rooms){
    const {x0,x1,z0,z1,roof,y}=r;
    if(r.booth)porch(kit,r.booth);
    if(!r.open)ceiling(kit,(x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,roof-y);
    if(r.flight)stairwell(kit,r,accent);
    else deck(kit,x0,x1,z0,z1);
    for(const side of ['x0','x1','z0','z1'])partition(kit,r,side,palette);
    if(r.board)boardWall(kit,r);
    directions(kit,r,palette[2]);
    if(r.exhibit!==undefined){
      const i=r.exhibit;
      const art=prints[i+6]??=i?poster('接力','运 动    /    田 径',['在弯道上加速','伸手接棒','一起冲过终点'],2):
        poster('投篮','运 动    /    篮 球',['屈膝，找准目标','起跳与出手','观察球的弧线'],1);
      picture(kit,(x0+x1)/2,1.803,z0+.133,0,art,1.396,1.844);
    }
    for(const item of r.items){
      if(item.kind==='table')study(kit,item,accent);
      else if(item.kind==='shelf')shelf(kit,item);
      else if(item.kind==='bench'&&r.open)gardenBench(kit,item);
      else if(item.kind==='bench')lounge(kit,item,accent);
      else if(item.kind==='ping')ping(kit,item);
      else if(item.kind==='bunk')bunk(kit,item,accent);
      else if(item.kind==='bed')gardenBed(kit,item);
      else display(kit,item,accent);
    }
  }
}
