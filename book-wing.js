import {bookBays,glazedBay} from './window-bays.js?v=39';
import {surface,randomStream} from './classroom-kit.js?v=42';
import {sign} from './classroom-art.js?v=47';
import {bookRows,archiveTables,archive as plan} from './buildings/library.js?v=47';
import {half,oak,walnut,pine,ivory,iron,gold,railCeiling,seatChair,picture,poster,
  notebook} from './room-craft.js?v=47';

const bronze=0x725433,dark=0x283c39,plum=0x814239;
function portico({timber,box,light,panel}){
  const {x:cx,w}=plan.door;
  for(const z of [-7.18,-8.861]){
    for(const x of [cx+w/2-.058,cx-w/2+.067]){
      timber(oak,x,1.374,z,.141,2.757,.222);
      box(gold,x,1.374,z,.026,2.749,.242);
    }
    timber(walnut,cx+.005,2.776,z,2.573,.154,.238);
    box(pine,cx+.005,3.184,z,2.238,.486,.295);
    const near=z>-8;
    panel(sign(near?'开 架 书 库   ↑':'借 阅 台   ·   出 口','#1b4d45','#ffe3a3'),
      cx+.005,3.182,z+(near?.152:-.152),2.184,.438,near?0:Math.PI);
    light(cx+.005,3.434,z,2.188,.027,.194);
  }
  for(const x of [cx+w/2-.052,cx-w/2+.056]){
    box(ivory,x,1.427,-8.046,.144,2.854,1.659);
    box(oak,x,.553,-8.046,.18,1.106,1.659);
  }
  box(ivory,cx+.002,2.864,-8.046,2.551,.179,1.659);
  light(cx+.002,2.762,-8.046,1.397,.028,.247);
  timber(oak,cx+.002,-.039,-8.046,2.547,.081,1.666);
}
function libraryWall({box,timber,glass,rod,board},h){
  // Span of the two rear mullion groups relative to the original east door.
  const lo=.902,hi=3.035;
  for(const [a,b] of [[.428,2.957],[5.868,12.356],[15.263,17.637]]){
    box(ivory,-(a+b)*.5,h*.5,-21.032,b-a,h,.129);
    box(pine,-(a+b)*.5,.104,-20.96,b-a,.209,.07);
  }
  for(const d of [4.4125,13.8095]){
    const x=-d;
    box(ivory,x,lo*.5,-21.359,2.924,lo,.786);
    box(ivory,x,(h+hi)*.5,-21.359,2.924,h-hi,.786);
    for(const t of [-1,1]){
      box(ivory,x+t*1.424,1.939,-21.355,.067,hi-lo,.781);
      box(iron,x+t*1.412,1.939,-21.674,.085,hi-lo,.092);
      rod(bronze,.015,[x+t*.579,1.634,-21.481],[x+t*.579,1.924,-21.481]);
      for(const y of [1.674,1.891])rod(bronze,.012,[x+t*.579,y,-21.481],[x+t*.468,y,-21.645]);
    }
    board(0xb9ac93,x,lo,-21.245,3.058,.074,.861);
    glass(x,1.969,-21.67,2.818,hi-lo,.014);
    for(const t of [-1,1])box(iron,x+.469*t,1.965,-21.661,.068,hi-lo,.108);
    for(const y of [lo,1.353,2.573,hi])box(iron,x,y,-21.659,2.886,.063,.092);
    timber(walnut,x,hi+.115,-20.901,3.253,.156,.199);
    for(let j=0;j<6;j++)box(0xe1d6bc,x,hi-.03-.058*j,-21.086,2.818,.013,.107,.344);
  }
}

function openAtlas(n){
  return surface(896,544,(c,w,h)=>{
    const title=['大同古城','云冈石窟','恒山风物'][n];
    const ink=['#34535c','#774838','#346553'][n];
    const rows=[['从城门走入街巷','看屋脊划出的天际线','抬头辨认木构的层次'],
      ['沿武州山南麓','从崖面到洞窟','留意光线与造像的关系'],['沿山径拾级而上','看山峦远近的颜色','画出峰谷的轮廓']][n];
    const rnd=randomStream(86+n);
    c.fillStyle='#fff2d5';c.fillRect(0,0,w,h);
    c.fillStyle=ink;c.font='bold 24px "Noto Sans CJK SC",sans-serif';c.fillText('平城笔记    /    0'+(n+1),36,61);
    c.font='bold 58px "Noto Serif CJK SC",serif';c.fillText(title,36,162);
    c.fillRect(38,189,346,4);
    c.font='30px "Noto Serif CJK SC",serif';
    rows.forEach((v,i)=>c.fillText(v,36,268+i*63));
    c.fillStyle='#bb712d';c.fillRect(40,446,25,41);c.fillRect(73,446,8,41);
    c.save();c.beginPath();c.rect(486,52,371,429);c.clip();
    c.fillStyle='#ddd3b0';c.fillRect(486,52,371,429);
    c.fillStyle='#b35634';c.beginPath();c.arc(738,147,51,0,Math.PI*2);c.fill();
    for(let k=0;k<4;k++){
      c.beginPath();c.moveTo(472,508);
      for(let i=0;i<=52;i++)c.lineTo(476+i*8,178+k*64+33*Math.cos(i*.182+n)+rnd()*21);
      c.lineTo(892,517);c.closePath();c.fillStyle=['#c89e6e','#a1956b','#6d8774',ink][k];c.fill();
    }
    if(n===0){
      c.fillStyle=ink;c.fillRect(487,347,371,184);
      for(let i=0;i<13;i++)c.fillRect(493+i*31,322,19,25);
      c.fillRect(564,224,197,137);
      for(let i=0;i<3;i++){
        c.beginPath();c.moveTo(507+20*i,315-51*i);c.lineTo(663,258-51*i);
        c.lineTo(816-i*20,315-51*i);c.closePath();c.fill();c.strokeStyle='#edcf8f';c.lineWidth=4;c.stroke();
      }
      c.fillStyle='#132d3d';c.beginPath();c.arc(664,433,38,Math.PI,0);c.lineTo(702,492);c.lineTo(626,492);c.fill();
    }else if(n===1){
      c.fillStyle='#a47a53';c.fillRect(521,251,328,187);
      c.fillStyle=ink;
      for(let j=0;j<4;j++){const x=573+j*77;c.beginPath();c.arc(x,341,26,Math.PI,0);c.lineTo(x+26,438);c.lineTo(x-26,438);c.fill()}
    }
    c.restore();
    const g=c.createLinearGradient(388,0,492,0);
    for(const [p,v] of [[0,'#6e553000'],[.46,'#66432939'],[.5,'#472c1f78'],[.538,'#79522a37'],[1,'#8e613000']])g.addColorStop(p,v);
    c.fillStyle=g;c.fillRect(388,0,104,h);
  });
}

function localReading(kit){
  const {box,timber,board,rod,sphere,light,contact,panel}=kit;
  const pages=Array.from({length:3},(_,i)=>openAtlas(i));
  for(const [k,v] of archiveTables.entries()){
    const {x,w,d,chair,pitch}=plan.table;
    contact(x,0,v,2.127,4.31);
    board(0xc09265,x,.772,v,w,.074,d);
    for(const t of [-1,1]){
      timber(walnut,x,.379,v+1.435*t,.81,.763,.076);
      box(gold,x,.05,v+1.435*t,.849,.078,.102);
    }
    for(let i=-1;i<=1;i++){
      const u=v+i*pitch;
      seatChair(kit,chair,u,half,i===0?plum:pine);
      kit.stage('reading',()=>{
        contact(-15.182,.81,u,.617,.823);
        box(0xffefd6,-15.196,.833,u,.332,.047,.53);
        panel(pages[(1+i+k)%3],-15.196,.859,u,.535,.334,half,-half);
        notebook(kit,-15.26,.811,u-.39,half+.123,i===0?iron:plum);
      });
      if(i===1)kit.stage('shelved',()=>{
        contact(-15.205,.81,u,.379,.342);
        notebook(kit,-15.205,.811,u,half,plum);
      });
      rod(bronze,.106,[-15.589,.811,u],[-15.589,.848,u]);
      rod(gold,.016,[-15.589,.846,u],[-15.589,1.18,u]);
      rod(gold,.013,[-15.589,1.182,u],[-15.413,1.271,u]);
      sphere(pine,-15.413,1.266,u,.118,.098,.183);
      light(-15.413,1.21,u,.168,.036,.286);
    }
    picture(kit,-17.465,2.041,v,half,pages[k],2.39,1.449);
  }
  for(let i=0;i<3;i++){
    const x=-7.582-i*1.734;
    picture(kit,x,1.984,-20.901,0,poster(['古建筑','石窟艺术','山川地理'][i],'大 同    /    地 方 文 献',
      [['古城街巷','木构屋脊','楼阁与城墙'],['山崖与洞窟','浮雕与纹样','北魏的平城'],['地形与水系','山林的四季','塞外的风']][i],i),1.164,1.608);
  }
  box(pine,-9.344,3.244,-20.86,4.721,.499,.101);
  panel(sign('大 同   ·   地 方 文 献','#1d5045','#ffdf9a'),-9.344,3.245,-20.795,2.641,.483,0);
  // A book trolley is kept in the recess behind the display, clear of the aisle.
  for(const t of [-1,1]){
    const x=-9.322+t*.624;
    for(const k of [-1,1]){
      const z=-20.698+.185*k;
      rod(iron,.023,[x,.12,z],[x,1.079,z]);
      rod(dark,.077,[x,.081,z-.03],[x,.081,z+.03]);
    }
    rod(iron,.023,[x,1.079,-20.881],[x,1.079,-20.513]);
  }
  for(let j=0;j<2;j++){
    const x=-9.322,y=.238+j*.469;
    timber(oak,x,y,-20.68,1.354,.059,.458);
    for(let k=0;k<17;k++)box([pine,iron,plum,walnut][(k+j)%4],x-.506+.047*k,y+.17,-20.635,.042,.274,.221);
    for(let k=0;k<4;k++)notebook(kit,x+.412,y+.03+.033*k,-20.621,.08*k);
  }
}

export function bookWingRoom(kit,room,stack,parquet){
  const {box,timber,panel,rod,light,plant}=kit,h=room.height;
  portico(kit);
  const {west,east,side,eastDoor,westDoor,north,south,door}=plan;
  const len=east-west+.03,depth=south-north,x=(west+east)/2-.002,z=(north+south)/2;
  box(0xae825e,x,-.085,z,len,.166,depth);
  panel(parquet(),x,.001,z,len,depth,0,-half);
  railCeiling(kit,.443,17.587,-21.038,-8.735,h,5,4,true);
  // The east opening faces the upper landing, just beyond the last stack.
  for(const [u,a,b] of [[west,north,westDoor.z-westDoor.w/2],[west,westDoor.z+westDoor.w/2,south],
    [east,north,eastDoor.z-eastDoor.w/2],[east,eastDoor.z+eastDoor.w/2,side.z-side.w/2],[east,side.z+side.w/2,south]]){
    const mid=(a+b)/2;
    box(ivory,u,h/2,mid,.121,h,b-a);
    timber(oak,u,.483,mid,.167,.965,b-a);
    box(pine,u,.092,mid,.203,.184,b-a);
  }
  box(ivory,west,(h+3.588)/2,westDoor.z,.121,h-3.588,westDoor.w+.001);
  box(ivory,east,(h+2.46)/2,side.z,.121,h-2.46,side.w);
  libraryWall(kit,h);
  function pier(a,b){
    box(ivory,(a+b)/2,h/2,-8.74,b-a,h,.157);
    box(pine,(a+b)/2,.109,-8.74,b-a,.218,.181);
  }
  let left=-17.621;
  for(const [cx,width] of bookBays){
    const u=cx-room.x;
    pier(left,u-width/2);
    glazedBay(kit,{u,wall:-8.74,face:-8.371,width,lo:.934,hi:2.992,
      height:h,columns:width>3?3:2,bars:[2.395]});
    left=u+width/2;
  }
  pier(left,door.x-door.w/2-.005);
  pier(door.x+door.w/2,east+.011);
  box(ivory,door.x-.004,3.334,south+.0095,door.w+.04,1.082,.157);
  const labels=['中 外 文 学','历 史 地 理','自 然 科 学','艺 术 设 计'];
  const sides=['I','K','N','J'];
  for(const [i,d] of bookRows.entries()){
    const {z:v,d:span,w}=plan.shelf;
    for(const s of [-1,1]){
      stack(-d+.198*s,v,s*half,span,6,s===1?labels[i]:'',5);
      const u=v+span*.5*s;
      timber(walnut,-d,1.028,u,w,2.088,.079);
      box(pine,-d,1.569,u+.049*s,.669,.689,.046);
      const a=s===1?0:Math.PI;
      panel(sign(labels[i].split(' ').join(''),'#194e45'),-d,1.47,u+.076*s,.613,.15,a);
      panel(sign(sides[i]+' · 0'+(i+1),'#194e45','#f3c989'),-d,1.723,u+.076*s,.62,.17,a);
      box(gold,-d,1.597,u+.078*s,.482,.009,.006);
    }
    for(const t of [-1,1])rod(bronze,.011,[-d,2.865,-10.24+.389*t],[-d,h,-10.24+.389*t]);
    box(bronze,-d,2.791,-10.24,.113,.339,1.322);
    panel(sign(labels[i],'#204f48','#ffdd99'),-d+.06,2.789,-10.24,1.261,.307,half);
    light(-d,2.611,-10.24,.072,.018,1.281);
  }
  stack(-.756,-14.48,-half,5.51,6,'新 书 推 荐',4);
  plant(-4.52,-20.237,.813);
  localReading(kit);
}
