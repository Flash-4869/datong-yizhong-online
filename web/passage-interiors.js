import {surface} from './classroom-kit.js?v=42';
import {tiles,sign} from './classroom-art.js?v=46';
import {half,oak,walnut,gold,ivory,iron,steel,wayThrough,picture} from './room-craft.js?v=47';

const palettes={
  library:[0x28544c,0xceb794,'#194940','阅 读','书页之间','开架书库 · 圆厅阅览区'],
  corridor:[0x265c64,0xb7cec2,'#1e515b','博 学','向阳街的四季','博学楼 · 二层玻璃连廊'],
  boshi:[0x2e536d,0xbed1d7,'#214864','求 真','科学之窗','博士楼 · 录播与物理演示'],
  hall:[0x804630,0xdec9ac,'#7c402b','跃 动','运动时光','演运中心 · 场地与看台']
};

// Original prints for the long walls. Each suite shares a small set of maps.
function illustration(zone,i){
  const [,,ink,kicker,title,caption]=palettes[zone];
  const paper='#f7f1df',sun='#d69456';
  return surface(1024,480,(c,w,h)=>{
    c.fillStyle=paper;c.fillRect(0,0,w,h);
    c.fillStyle=ink;c.fillRect(0,0,387,h);
    c.fillStyle='#e8bd7e';c.font='bold 32px "Noto Sans CJK SC",sans-serif';
    c.fillText(kicker+'    /    0'+(i+1),35,68);
    c.fillStyle=paper;c.font='bold 53px "Noto Serif CJK SC",serif';
    c.fillText(title,32,191,332);
    c.font='26px "Noto Sans CJK SC",sans-serif';c.fillText(caption,35,245,316);
    c.fillStyle='#ebcfa0';c.fillRect(35,319,45,5);
    c.font='24px "Noto Sans CJK SC",sans-serif';c.fillText('大 同 一 中    ·    向 阳 街',35,411);
    c.save();c.beginPath();c.rect(387,0,637,h);c.clip();
    const disc=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()};
    disc(814-i*78,128+i*19,86,sun);
    if(zone==='boshi'){
      c.lineWidth=6;
      for(let j=-1;j<=1;j++){
        const a=(j+i*.11)*1.047;
        c.beginPath();c.ellipse(697,239,245,77,a,0,Math.PI*2);
        c.strokeStyle=ink;c.stroke();
        disc(697+245*Math.cos(a),239+245*Math.sin(a),16,ink);
      }
      disc(697,239,49,ink);disc(686,230,17,'#d6e6da');
    }else if(zone==='hall'){
      c.lineWidth=29;
      for(let j=0;j<6;j++){
        c.beginPath();c.arc(780+32*i,489,127+39*j,Math.PI,Math.PI*2);
        c.strokeStyle=j%2?ink:'#ba704b';c.stroke();
      }
    }else{
      for(let j=0;j<4;j++){
        c.fillStyle=['#e5c797','#9cb2a0','#527c72',ink][j];
        c.beginPath();c.moveTo(387,480);
        for(let x=387;x<1050;x+=14)c.lineTo(x,208+j*65+39*Math.sin(.011*x+i+j)+17*Math.sin(.047*x+i));
        c.lineTo(1049,480);c.fill();
      }
      if(zone==='library'){
        for(const side of [-1,1])for(let r=0;r<5;r++){
          c.beginPath();c.moveTo(705,427-r*11);
          c.quadraticCurveTo(705+side*98,369-r*19,705+side*212,391-r*21);
          c.strokeStyle=paper;c.lineWidth=7;c.stroke();
        }
      }
    }
    c.restore();
  });
}

export function flight({box,rod,light},cell,accent){
  const {x0,x1,z0,z1,y,flight:{axis,from,to,count,top}}=cell;
  const alongX=axis==='x',span=alongX?z1-z0:x1-x0;
  const middle=alongX?(z0+z1)/2:(x0+x1)/2;
  const point=(d,h,u)=>alongX?[d,h,middle+u]:[middle+u,h,d];
  const beam=(color,d,h,u,w,b,c)=>box(color,...point(d,h,u),alongX?w:c,b,alongX?c:w);
  const rise=(top-y)/count,step=(to-from)/count,nose=Math.sign(rise)*Math.sign(step);
  const foot=Math.min(y,top)-.164;
  for(let j=0;j<count;j++){
    const h=y+rise*j+Math.max(0,rise),u=from+(j+.5)*step;
    const edge=u-nose*(Math.abs(step)*.5-.039);
    beam(0xb9b8ac,u,(foot+h-.036)/2,0,Math.abs(step)+.001,h-foot-.036,span);
    beam(0xe0d8c7,u,h-.018,0,Math.abs(step)+.018,.036,span);
    beam(iron,edge,h+.003,0,.033,.008,span-.183);
    beam(gold,edge+.029*nose,h+.003,0,.012,.007,span-.183);
    for(const s of [-1,1]){
      beam(accent,u,h+.052,s*(span/2-.076),Math.abs(step)+.003,.184,.146);
      if(j%3===0){
        const v=point(u,h+.203,s*(span/2-.092));
        beam(iron,u,h+.203,s*(span/2-.077),.147,.068,.045);
        light(...v,alongX?.113:.023,.034,alongX?.023:.113);
      }
    }
  }
  for(const s of [-1,1]){
    const v=s*(span/2-.223);
    for(const [dy,color,r] of [[.984,walnut,.048],[.919,steel,.017],[.631,steel,.021]]){
      rod(color,r,point(from,y+dy,v),point(to,top+dy,v));
    }
    const n=Math.ceil(count/2);
    for(let j=0;j<=n;j++){
      const t=(j+.06)/(n+.12),d=from+(to-from)*t,h=y+(top-y)*t;
      rod(iron,.022,point(d,h-.064,v),point(d,h+.95,v));
      rod(steel,.016,point(d,h+.682,v),point(d,h+.682,s*(span/2-.041)));
    }
  }
}

// The ceiling grid and tile seams stop at the exposed edges of the flights.
export function ceiling({box,light},x,z,w,d,y){
  box(0xe7e5d9,x,y+.064,z,w,.128,d);
  const cols=Math.max(1,Math.round(w/3.55)),rows=Math.max(1,Math.round(d/3.55));
  for(let i=1;i<cols*3;i++)box(0xb9b9b0,x-w/2+i*w/(cols*3),y-.006,z,.014,.015,d);
  for(let j=1;j<rows*3;j++)box(0xb9b9b0,x,y-.006,z-d/2+j*d/(rows*3),w,.014,.015);
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const a=x+w*((i+.5)/cols-.5),b=z+d*((j+.5)/rows-.5);
    const span=Math.min(w-.18,1.313);
    box(0x626761,a,y-.049,b,span,.066,.306);
    for(const s of [-1,1])light(a,y-.095,b+s*.074,span-.087,.03,.095);
    for(const s of [-1,1])box(steel,a+s*(span/2-.019),y-.09,b,.049,.062,.312);
  }
}

function lining(kit,p,wall,maps){
  const {box,timber,light}=kit,{axis,line,lo,hi,dir,cell}=wall;
  const alongX=axis==='z',n=hi-lo,mid=(lo+hi)/2;
  const pt=(u,h,t)=>alongX?[u,h,line-dir*t]:[line-dir*t,h,u];
  const beam=(draw,col,u,y,t,a,b,c)=>draw(col,...pt(u,y,t),alongX?a:c,b,alongX?c:a);
  const base=Math.min(cell.y,cell.flight?.top??cell.y)-.105,roof=cell.roof;
  const [accent,trim]=palettes[p.zone];
  if(cell.glazed&&!alongX){
    // The existing facade supplies the glass and window frames.
    beam(box,ivory,mid,.885,.123,n,.778,.249);
    beam(timber,oak,mid,1.284,.171,n,.071,.417);
    beam(box,iron,mid,.598,.141,n,.155,.305);
    for(let j=-2;j<=2;j++)beam(box,ivory,-71.98+j*3.935,2.621,.072,.394,2.828,.337);
    return;
  }
  beam(box,ivory,mid,(roof+base)/2,0,n+.036,roof-base,.132);
  beam(box,accent,mid,roof-.122,.061,n,.064,.053);
  beam(box,0xd6cdbb,mid,roof-.052,.061,n,.096,.118);
  if(cell.flight){
    const f=cell.flight,slope=(f.top-cell.y)/(f.to-f.from);
    const h=cell.y+(mid-f.from)*slope;
    const angle=Math.atan(slope),width=n/Math.cos(angle);
    for(const [dy,color,b] of [[1.05,trim,.079],[1.107,accent,.024]]){
      box(color,...pt(mid,h+dy,.079),alongX?width:.025,b,alongX?.025:width,
        alongX?0:-angle,0,alongX?angle:0);
    }
    return;
  }
  const y=cell.y;
  beam(box,trim,mid,y+.51,.066,n,1.021,.039);
  beam(box,accent,mid,y+.081,.078,n,.16,.057);
  beam(timber,oak,mid,y+1.04,.082,n,.061,.068);
  beam(box,gold,mid,y+1.079,.077,n,.015,.053);
  beam(box,accent,mid,y+.004,.186,n,.006,.061);
  beam(box,gold,mid,y+.004,.232,n,.006,.018);
  const m=Math.floor(n/1.22);
  for(let j=1;j<m;j++)beam(box,0x888b7e,lo+n*j/m,y+.59,.089,.012,.855,.007);
  if(n<5.8||cell.shaft||cell.glazed)return;
  const bays=Math.max(1,Math.floor(n/6.05));
  for(let j=0;j<bays;j++){
    const u=lo+n*(j+.5)/bays;
    if((j+dir+1)%3===1){
      for(let k=-5;k<=5;k++)
        beam(timber,k%3===0?oak:walnut,u+k*.105,y+1.733,.093,.086,3.412,.062);
      light(...pt(u,y+2.919,.142),alongX?.895:.048,.035,alongX?.048:.895);
    }else{
      const map=maps[(j+(dir>0?1:0))%3];
      picture(kit,...pt(u,y+1.941,.121),alongX?(dir>0?Math.PI:0):-dir*half,map,2.407,1.128);
      beam(box,iron,u,y+2.732,.163,1.34,.055,.213);
      light(...pt(u,y+2.697,.209),alongX?1.19:.073,.028,alongX?.073:1.19);
    }
  }
}

function hanging(kit,p){
  const {box,rod,panel,light}=kit;
  const [,,color]=palettes[p.zone];
  const y=p.base+2.713;
  function board(x,z,angle,front,back,roof=p.roof){
    const c=Math.cos(angle),s=Math.sin(angle),width=2.264;
    box(iron,x,y,z,width+.073,.495,.121,0,angle);
    for(const dir of [-1,1]){
      const u=x+c*dir*.816,v=z-s*dir*.816;
      rod(steel,.013,[u,y+.219,v],[u,roof,v]);
      panel(sign(dir>0?front:back,color),x+s*dir*.064,y,z+c*dir*.064,width,.431,angle+(dir>0?0:Math.PI));
    }
    light(x,y-.258,z,width-.064,.025,.069,0,angle);
  }
  if(p.zone==='library'){
    board(-108.15,94.91,half,'←  二层阅览区','东门  ↑');
    board(-122.363,97.28,0,'二层阅览区  →','侧门  ↑');
    board(-118.12,93.282,-half,'二层阅览区  →','←  侧门');
    board(-112.86,95.41,Math.PI,'↑  二层阅览区','← 侧门     东门 →');
  }
  if(p.zone==='corridor'||p.zone==='boshi'){
    const school=p.zone==='corridor';
    for(const s of [-1,1]){
      const x=u=>s===1?u:-26.3-u;
      const left=t=>s===1?'←  '+t:t+'  →',right=t=>s===1?t+'  →':'←  '+t;
      const gate=s===1?'东门':'西门';
      for(const [z,text] of school?[[26.125,'二楼 · 北门']]:[[-89.926,'展廊 · 北门'],[-54.035,'录播 · 物理']]){
        board(x(10.14),z,half*s,left(text),gate+'  ↑');
        board(x(31.216),z,half*s,'↑  '+text,gate+'  ↑');
      }
      if(school){
        board(x(4.33),29.029,Math.PI,right('二楼 · 北门'),right(gate));
        board(x(.51),31.718,0,'↑  二层玻璃连廊',s===1?'← 东门    北门 →':'← 北门    西门 →');
      }else{
        board(x(-2.165),-86.314,Math.PI,right('楼间展廊'),right('北楼'+gate));
        board(x(-3.76),-57.345,Math.PI,'↑  录播 · 物理','楼间展廊  ↑');
        board(x(-3.76),-50.712,Math.PI,right('录播 · 物理'),'展廊 · 北门  ↑');
      }
    }
    if(!school){
      board(-13.15,-76.49,Math.PI,'↑  录播 · 物理','北门  ↑');
      board(-13.15,-67.44,Math.PI,'← 录播教室   物理演示 →','北门  ↑');
    }
  }
  if(p.zone==='hall'){
    board(89.45,86.71,-half,'←  演运中心','西门  ↑');
    board(112.24,116.9,-half,'← 演运中心    南门 →','东门  ↑');
    board(91.542,84.433,0,'↑  演运中心','← 东门 · 南门  西门 →');
    board(110.79,114.04,0,'↑  场地 · 看台','东门  →');
    board(110.79,124.49,0,'↑  演运中心','南门  ↑');
    board(110.79,102.58,0,'↑  场地 · 看台','东门 · 南门  ↑');
    board(110.79,91.166,0,'←  演运中心','东门 · 南门  ↑');
    board(96.225,86.71,half,'演运中心  →','东门 · 南门  ↑');
    board(91.542,80.525,0,'←  场地 · 看台','← 东门 · 南门  西门 →');
    board(86.818,75.265,half,'场地 · 看台  →','出口  →');
    board(83.255,72.548,0,'↑  场地 · 看台','←  东南片区');
  }
}

function stairSigns(kit,p,prints){
  const {box,panel,rod,light}=kit,[accent,,color]=palettes[p.zone];
  for(const {foot,x0,x1,z0,z1,dir} of p.turns){
    const library=p.zone==='library',s=library?-1:1,z=s>0?z0:z1;
    const x=(x0+x1)/2,y=(p.base+(library?4.4:4.819))/2;
    const label=library?'二层阅览区':dir<0?'←  玻璃连廊':'玻璃连廊  →';
    box(accent,x,y+1.947,z+s*.107,1.967,2.573,.088);
    for(const e of [-1,1])box(gold,x+e*.921,y+1.945,z+s*.155,.019,2.511,.023);
    rod(walnut,.045,[x0+.163,y+.966,z+s*.218],[x1-.163,y+.966,z+s*.218]);
    for(let k=-2;k<=2;k++)rod(iron,.016,[x+k*.478,y+.966,z+s*.218],[x+k*.478,y+.966,z+s*.058]);
    const floor=surface(512,448,(c,w,h)=>{
      c.fillStyle=color;c.fillRect(0,0,w,h);
      c.lineWidth=5;c.strokeStyle='#d9b67b';c.fillStyle='#ffe2a1';
      c.textAlign='center';
      c.font='bold 276px "Noto Serif CJK SC",serif';c.fillText('2',202,283);
      c.font='bold 100px "Noto Sans CJK SC",sans-serif';c.fillText('F',351,281);
      c.fillRect(110,333,296,4);
      c.font='42px "Noto Sans CJK SC",sans-serif';c.fillText('二  层',256,409);
    });
    panel(floor,x,y+2.324,z+s*.156,1.648,1.442,s>0?0:Math.PI);
    const print=prints[dir<0?1:2];
    picture(kit,(dir<0?x1:x0)+dir*.126,y+2.038,(z0+z1)/2,dir*half,print,1.949,.914);
    panel(sign(library?label+'  →':label,color),x,y+1.404,z+s*.155,1.711,.369,s>0?0:Math.PI);
    light(x,y+3.248,z+s*.223,1.835,.049,.243);
    // A vertical closure above the approach keeps the high stairwell open
    // while hiding the slab edge of the adjoining single-height corridor.
    const high=library?7.988:8.205;
    box(ivory,x,(high+p.roof)/2,foot,x1-x0,high-p.roof,.116);
  }
}

export function buildPassages(kit,p){
  const {box,panel}=kit,[accent,,color]=palettes[p.zone],floorMaps=new Map();
  const art=[0,1,2].map(i=>illustration(p.zone,i));
  for(const cell of p.cells){
    const {x0,x1,z0,z1,y,roof}=cell,w=x1-x0,d=z1-z0,x=(x0+x1)/2,z=(z0+z1)/2;
    ceiling(kit,x,z,w,d,roof);
    if(cell.flight)flight(kit,cell,accent);
    else{
      box(0xbdb7ab,x,y-.084,z,w,.168,d);
      const key=Math.round(w*8)+'/'+Math.round(d*8);
      if(!floorMaps.has(key))floorMaps.set(key,tiles(w,d));
      panel(floorMaps.get(key),x,y+.001,z,w,d,0,-half);
    }
  }
  for(const edge of p.walls)lining(kit,p,edge,art);
  for(const {axis,line,at,width,inner,sign:label,y} of p.doors){
    if(!inner)continue;
    const inside={library:'←  借阅台 · 圆厅',corridor:inner<0?'←  玻璃连廊':'玻璃连廊  →',
      boshi:'录播教室 · 物理演示区',hall:'演运中心 · 主场地'};
    wayThrough(kit,axis,line,at,width,inner,label,inside[p.zone],color,y,p.zone==='hall'?.285:.175);
  }
  for(const item of p.displays)scienceCase(kit,item,p.base);
  stairSigns(kit,p,art);
  hanging(kit,p);
}

// Small, freestanding science displays leave the axis and both window aisles open.
function scienceCase({box,timber,metal,rod,glass,sphere,panel,light,contact},{x,z,side},base){
  const y=base+.844,orbit=side>0,blue=0x274e61;
  contact(x,base,z,2.284,2.94);
  box(iron,x,base+.086,z,1.578,.17,2.219);
  timber(walnut,x,base+.487,z,1.692,.653,2.313);
  box(blue,x,y-.038,z,1.743,.088,2.348);
  box(0xe8dfc6,x,y+.014,z,1.604,.037,2.19);
  for(const s of [-1,1]){
    for(const t of [-1,1])metal(gold,x+.825*s,y+.65,z+1.116*t,.038,1.292,.038);
    glass(x+.822*s,y+.668,z,.011,1.282,2.223);
    glass(x,y+.668,z+1.119*s,1.642,1.282,.011);
    box(blue,x,y-.346,z+1.162*s,1.243,.311,.031);
    panel(sign(orbit?'行星轨道 · 示意':'力的传递 · 示意','#234358'),x,y-.347,z+1.181*s,1.208,.263,s>0?0:Math.PI);
    panel(sign(orbit?'行 星 轨 道':'力 的 传 递','#234358'),x+.85*s,y-.347,z,1.172,.251,s*half);
    light(x+s*.652,y+1.277,z,.064,.032,1.965);
  }
  box(blue,x,y+1.335,z,1.729,.088,2.32);
  if(orbit){
    rod(iron,.045,[x,y+.027,z],[x,y+.615,z]);
    sphere(0xd08d37,x,y+.585,z,.203,.203,.203);
    for(let j=0;j<3;j++){
      const r=.384+.144*j;
      const at=a=>[x+r*Math.cos(a),y+.57+Math.sin(a+j)*.266,z+1.25*r*Math.sin(a)];
      for(let i=0;i<32;i++)rod(gold,.009,at(i*Math.PI/16),at((i+1)*Math.PI/16));
      const t=.782+2.55*j,u=at(t);
      sphere([0x9a644e,0x397f9f,0xa75c39][j],...u,.084,.084,.084);
      rod(iron,.011,[u[0],y+.029,u[2]],u);
    }
  }else{
    for(const s of [-1,1]){
      const u=x+.322*s;
      for(const t of [-1,1])rod(steel,.028,[u,y+.04,z+.875*t],[u,y+1.057,z+.875*t]);
      rod(steel,.024,[u,y+1.057,z-.876],[u,y+1.057,z+.876]);
      for(let i=-2;i<=2;i++)rod(iron,.006,[u,y+1.057,z+.271*i],[x,y+.438,z+.271*i+(i>1?.26:0)]);
    }
    for(let i=-2;i<=2;i++)sphere(i===2?gold:0x6d8183,x,y+.388+(i>1?.063:0),z+.271*i+(i>1?.26:0),.135,.135,.135);
  }
}
