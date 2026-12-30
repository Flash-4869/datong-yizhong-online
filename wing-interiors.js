// The same side intervals control clipping, panel spans and pedestrian
// clearance. Coordinates are in campus metres, height is local to the deck.
import {tiles,sign} from './classroom-art.js?v=46';
import {glazedBay} from './window-bays.js?v=39';
import {ceiling,flight} from './passage-interiors.js?v=46';
import {oak,walnut,steel,pine,ivory,iron,gold,half,wayThrough,seatChair,notebook,
  poster,picture} from './room-craft.js?v=46';

const tones={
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
    if(d.host==='twin')continue;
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
  if(r.shared.includes(side))return;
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
    if(w<3.1||!across)return;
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
export function buildWing(kit,group){
  const palette=tones[group.zone],[accent]=palette;
  for(const r of group.rooms){
    const {x0,x1,z0,z1,roof,y}=r;
    ceiling(kit,(x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,roof-y);
    if(r.flight)stairwell(kit,r,accent);
    else deck(kit,x0,x1,z0,z1);
    for(const side of ['x0','x1','z0','z1'])partition(kit,r,side,palette);
    for(const item of r.items){
      if(item.kind==='table')study(kit,item,accent);
      else if(item.kind==='shelf')shelf(kit,item);
      else if(item.kind==='bench')lounge(kit,item,accent);
      else if(item.kind==='ping')ping(kit,item);
      else display(kit,item,accent);
    }
  }
}
