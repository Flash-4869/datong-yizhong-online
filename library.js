import {glazedBay} from './window-bays.js?v=39';
import {surface,randomStream} from './classroom-kit.js?v=42';
import {exercise,textbooks,sign} from './classroom-art.js?v=46';
import {readingTable,readingSeats,rotunda,stacks,chairOffset,windowStools,openToGallery,angle,archive,link as corridor} from './buildings/library.js?v=46';

import {bookWingRoom} from './book-wing.js?v=46';
const half=Math.PI/2;
const oak=0xbb8351,cherry=0x815138,green=0x1d5045,pine=0x315d51;
const aged=0xc09759,bronze=0x625840,cream=0xeae4d4,leaf=0xf1e4cb;
const black=0x253337;

function bindings(){
  const names=['唐诗选','简明世界史','山西地理','自然笔记','古代建筑','数学之美','星空图鉴','科学小史','散文选','云冈石窟','植物志','现代物理'];
  const colors=['#823d32','#293e54','#407268','#a0804d','#694d42','#274b53',
    '#355375','#95743f','#733a4b','#8b553a','#456d51','#325461'];
  return names.map((title,i)=>surface(64,384,c=>{
    c.fillStyle=colors[i];c.fillRect(0,0,64,384);
    c.fillStyle=i%3===2?'#fff4d7':'#ebc880';
    for(const y of [21,28,259,355])c.fillRect(0,y,64,4);
    c.textAlign='center';c.font='bold 32px "Noto Serif CJK SC", serif';
    for(let k=0;k<title.length;k++)c.fillText(title[k],32,84+k*39);
    c.fillStyle='#fdf2db';c.fillRect(4,285,56,49);
    c.fillStyle='#332d27';c.font='bold 21px sans-serif';c.fillText('0'+(i+1),32,318);
    const g=c.createLinearGradient(0,0,64,0);
    for(const [p,col] of [[0,'#211a165e'],[.22,'#ffebcd1f'],[1,'#19161159']])g.addColorStop(p,col);
    c.fillStyle=g;c.fillRect(0,0,64,384);
  }));
}

function stacksBuilder({box,timber,panel,contact}){
  const maps=bindings(),next=randomStream(165842);
  const tint=[0x833f30,0x343d52,0x3e746d,0x997b4d,0x674d42,0x23434b,
    0x355475,0x97763f,0x733b48,0x8e5336,0x496a48,0x335361];
  return (x,z,a,span,n,name,rows=5)=>{
    const c=Math.cos(a),s=Math.sin(a),h=.197+rows*.372;
    const pt=(u,y,v)=>[x+u*c+v*s,y,z-u*s+v*c];
    const block=(col,u,y,v,w,h,d)=>timber(col,...pt(u,y,v),w,h,d,0,a);
    contact(x,0,z,span*1.169,1.095,a);
    box(cherry,...pt(0,h/2,-.169),span,h,.05,0,a);
    block(black,0,.057,0,span,.108,.36);
    for(let j=0;j<=n;j++)block(oak,span*(j/n-.5),h*.5,.018,.044,h,.364);
    for(let i=0;i<=rows;i++){
      const y=.117+i*.372;
      block(oak,0,y,0,span,.038,.39);
      block(i===rows?cherry:aged,0,y+.003,.197,span,.011,.005);
      if(i===rows)break;
      for(let j=0;j<n;j++){
        const end=span*((j+1)/n-.5)-.028;
        for(let u=span*(j/n-.5)+.028;u<end-.045;){
          const w=Math.min(.027+next()*.04,end-u),height=.226+next()*.095;
          const index=Math.floor(next()*maps.length),v=.167-next()*.056;
          const cy=y+.019+height/2;
          box(tint[index],...pt(u+w/2,cy,v-.112),w,height,.224,0,a);
          panel(maps[index],...pt(u+w/2,cy,v+.001),w,height,a);
          u+=w+.002+(next()>.948?.077:0);
        }
      }
    }
    block(cherry,0,h-.024,0,span+.063,.074,.423);
    if(name){
      const w=Math.min(1.316,span-.04);
      block(green,0,h+.102,.016,w,.27,.093);
      panel(sign(name,'#194b43','#ffdda0'),...pt(0,h+.102,.066),w-.048,.238,a);
    }
  };
}

function parquet(){
  const rand=randomStream(14815);
  return surface(1024,2048,(c,w,h)=>{
    c.fillStyle='#745139';c.fillRect(0,0,w,h);
    for(let x=0;x<w;x+=24){
      for(let y=-rand()*158;y<h;y+=184){
        c.fillStyle=['#cba172','#c39b74','#c0986a','#cea672','#d2a978'][Math.floor(rand()*5)];
        c.fillRect(x,y,23.5,183.25);
        for(let i=0;i<24;i++){
          c.fillStyle=rand()<.6?'#fff2bf18':'#52351515';
          c.fillRect(x+rand()*23,y+rand()*132,rand()*1.5,rand()*51);
        }
      }
    }
    const g=c.createLinearGradient(0,0,w,0);
    g.addColorStop(0,'#281c168c');g.addColorStop(.25,'#37231613');
    g.addColorStop(.7,'#68493200');g.addColorStop(1,'#38291672');
    c.fillStyle=g;c.fillRect(0,0,w,h);
  });
}

function link(kit,{depth:d,height:h}){
  const {box,timber,panel,glass,light,rod,plant}=kit;
  box(cherry,-d/2,-.084,3.57,d,.158,21.716);
  panel(parquet(),-d/2,-.001,3.57,d,21.714,0,-half);
  box(cream,-d/2,h+.036,3.57,d,.073,21.716);
  // The west curtain wall looks across the courtyard. Retain the masonry
  // return at the round reading room and the original exterior mullions.
  const {west,westLight,north,sideLights,east}=corridor;
  const {door}=archive;
  glazedBay(kit,{u:westLight.z,wall:west,face:-7.488,width:westLight.span,lo:.37,hi:3.808,height:h,side:true,frame:black});
  box(cream,west,h/2,10.54,.14,h,7.76);
  box(cherry,west,.102,10.54,.184,.201,7.76);
  glazedBay(kit,{u:-(d+6.12)/2,wall:north,face:-7.38,width:d-6.12,
    lo:.934,hi:2.992,height:h,bars:[2.395],frame:black});
  for(const [a,b] of [[0,-door.x-door.w/2],[-door.x+door.w/2,6.12]]){
    box(cream,-(a+b)/2,h/2,north,b-a,h,.169);
    box(cherry,-(a+b)/2,.102,-7.193,b-a,.201,.046);
  }
  box(cream,door.x+.002,3.338,north,door.w+.016,1.07,.169);
  // The recessed east facade preserves the stone gallery at +4.4 m.
  // One opening for the four glazed bays, two side returns behind them.
  for(const s of [-1,1]){
    box(cream,-.781,h/2,s*3.831,1.626,h,.148);
    box(cherry,-.792,.071,s*3.758,1.563,.142,.054);
    box(green,-.134,1.886,s*3.794,.263,3.732,.167);
  }
  box(cream,-.783,3.779,0,1.584,.19,7.68);
  box(oak,-.78,0,0,1.578,.021,7.614);
  for(let i=0;i<6;i++){
    const x=-.14-i*.236;
    box(cherry,x,.013,0,.014,.009,7.596);
  }
  for(const [z,length,count] of sideLights){
    const mid=east;
    glass(mid,1.945,z,.011,3.21,length);
    for(let j=0;j<=count;j++){
      const u=z-length/2+length*j/count;
      box(black,mid,1.938,u,.151,3.41,.053);
      box(aged,mid-.083,1.938,u,.031,3.41,.012);
    }
    for(const y of [.332,1.546,2.72,3.544])box(black,mid,y,z,.132,.06,length);
    box(cream,mid,.14,z,.16,.312,length);
    box(cream,mid,h-.133,z,.16,.35,length);
    box(oak,mid,.313,z,.314,.05,length);
  }
  box(cream,-1.526,1.936,11.492,.118,3.872,5.382);
  for(let j=0;j<30;j++)timber(oak,-1.624,1.92,8.899+.176*j,.074,3.82,.067);
  box(green,-1.703,2.16,10.477,.083,.573,2.653);
  panel(sign('开 卷 有 益','#204f46','#f6d6a0'),-1.749,2.16,10.477,2.478,.469,-half);
  for(let j=0;j<7;j++){
    const z=-6.43+j*3.192;
    timber(oak,-4.414,h-.074,z,5.672,.145,.118);
    for(const x of [-5.54,-2.88]){
      box(bronze,x,h-.049,z+1.293,.247,.089,1.908);
      light(x,h-.107,z+1.293,.195,.036,1.854);
    }
  }
  for(const x of [-6.861,-1.873])timber(oak,x,h-.074,3.572,.11,.161,21.398);
  for(const z of [3.487,12.429])plant(-6.448,z,.85);
  for(const z of [4.439,11.994])plant(-2.231,z,.693);
  // A pair of brass suspension rods carries the direction sign.
  for(const x of [-5,-3.218])rod(aged,.011,[x,3.002,3.13],[x,h,3.13]);
  box(green,-4.109,2.89,3.13,2.158,.423,.078);
  panel(sign('圆 厅 阅 览 区   ↑','#184e45'),-4.109,2.89,3.084,2.044,.373,Math.PI);
  panel(sign('借 阅 台   ·   出 口','#184e45'),-4.109,2.89,3.176,2.044,.373);
}

function circulation(kit,stack){
  const {box,timber,panel,contact,rod,board}=kit;
  // Keep sightlines over the low shelves along the courtyard.
  stack(-6.925,0,half,4.853,5,'馆 藏 推 荐',2);
  stack(-6.921,8.036,half,7.952,8,'人 文 社 科',2);
  for(const [i,z] of stacks.entries()){
    stack(-5.272,z,0,2.918,3,i?'文 学':'历 史');
    stack(-5.272,z-.384,Math.PI,2.918,3,'');
  }
  const x=-4.953;
  contact(x,0,0,2.373,5.189);
  box(cherry,x,.51,0,.867,1.022,4.136);
  box(pine,x+.442,.524,0,.027,.762,4.029);
  for(let j=-17;j<=17;j++)timber(oak,x+.469,.518,j*.114,.044,.753,.025);
  for(const y of [.102,.957])box(aged,x+.454,y,0,.059,.032,4.082);
  board(0xbd8752,x,1.064,0,1.028,.111,4.204);
  box(green,x+.509,.533,0,.058,.379,1.772);
  panel(sign('借  阅  台','#194b43','#ffdfa3'),x+.542,.533,0,1.719,.351,half);
  box(black,x,1.133,.63,.284,.027,.409);
  box(black,x,1.282,.63,.049,.307,.055);
  box(black,x,1.438,.63,.061,.367,.617);
  box(0x34454a,x+.034,1.429,.63,.017,.302,.518);
  for(let j=0;j<8;j++)box(0x151b20,x+.044,1.504,.501+j*.037,.005,.043,.019);
  for(let j=0;j<2;j++){
    const z=-1.298+j*.436;
    for(let i=0;i<4+j;i++){
      box([green,oak,black][(i+j)%3],x,1.138+i*.036,z,.298,.036,.217,0,i*.035);
      box(leaf,x+.018,1.138+i*.036,z,.275,.026,.206,0,i*.035);
    }
    contact(x,1.119,z,.522,.361);
  }
  box(black,x+.294,1.174,-.321,.131,.114,.26);
  for(let i=0;i<2;i++)rod(aged,.012,[x+.314,1.123,1.28+i*.282],[x+.314,1.336,1.28+i*.282]);
  panel(sign('请 保 持 安 静','#21584c'),x+.331,1.313,1.42,.507,.126,half);
}

function drum(kit,stack){
  const {disc,box,glass,rod,timber,light,plant}=kit;
  const {x,z,r}=rotunda;
  const h=4.253;
  const pt=(a,d,y)=>[x+Math.cos(a)*d,y,z+Math.sin(a)*d];
  disc(oak,x,-.16,z,r+.09,.313,r+.09);
  disc(0x7f5839,x,-.013,z,r+.066,.023,r+.066);
  disc(aged,x,-.002,z,r-.763,.009,r-.763);
  disc(0x67452f,x,.001,z,r-.851,.011,r-.851);
  disc(0xb99065,x,.004,z,r-.906,.012,r-.906);
  disc(0x83613e,x,.012,z,4.823,.01,4.823);
  disc(0x284c46,x,.018,z,4.754,.01,4.754);
  disc(0xa49668,x,.023,z,4.669,.008,4.669);
  disc(0x3f6659,x,.028,z,4.628,.009,4.628);
  disc(cream,x,h+.102,z,r+.635,.208,r+.635);
  disc(cherry,x,h-.05,z,2.253,.127,2.253);
  disc(0xd4c3a3,x,h-.114,z,2.073,.079,2.073);
  // Glass follows the actual taper of the forty-sided external curtain wall.
  for(let i=-rotunda.segments/2;i<rotunda.segments/2;i++){
    const a=(i+.5)*angle,rotation=half-a;
    for(const d of [2.14,r-1.244]){
      const p=pt(a,d,h-.112);
      box(aged,...p,d*.159,.12,.074,0,rotation);
      light(p[0],p[1]-.067,p[2],d*.157,.019,.049,0,rotation);
    }
    if(i%2===0)timber(oak,...pt(a,4.659,h-.066),.113,.145,5.357,0,rotation);
    if(openToGallery(i))continue;
    const span=d=>2*d*Math.tan(angle/2)+.012;
    glass(...pt(a,r+.33,2.234),span(r+.63),4.2,.012,.136,rotation);
    box(black,...pt(a,r-.013,.382),span(r-.013),.663,.119,0,rotation);
    box(oak,...pt(a,r-.054,.725),span(r-.054),.075,.274,0,rotation);
    if(Math.cos(a)>.06&&(i%3===1||i%3===-1)){
      const [u,,v]=pt(a,r-.884,0);
      plant(u,v,.87);
    }
  }
  // Fan the backs of the shelves into the solid west arc. The opposite
  // glazing stays unobstructed, overlooking the real courtyard and plaza.
  for(let j=-3;j<=3;j++){
    const a=Math.PI+j*.306;
    const [u,,v]=pt(a,r-.628,0);
    stack(u,v,-half-a,1.934,2,['地 理','科 学','艺 术','大 同','文 学','历 史','诗 词'][j+3],6);
  }

}

function studyTable(kit){
  const {x,z}=rotunda;
  const {timber,rod,light,board,round,box,sphere,panel,contact}=kit;
  const page=exercise(1),covers=textbooks();
  function lamp(x,z){
    contact(x,.812,z,.347,.332);
    rod(bronze,.107,[x,.812,z],[x,.845,z]);
    rod(aged,.083,[x,.845,z],[x,.865,z]);
    rod(aged,.015,[x,.851,z],[x,1.177,z]);
    for(const s of [-1,1]){
      rod(aged,.011,[x,1.1,z],[x,1.215,z+s*.151]);
      sphere(aged,x,1.22,z+s*.165,.021,.024,.025);
    }
    sphere(0x166641,x,1.257,z,.11,.092,.174);
    light(x,1.203,z,.15,.027,.267);
  }
  function chair(u,v,s){
    contact(u,.033,v,.973,.855);
    for(const a of [-1,1]){
      for(const b of [-1,1])box(cherry,u+a*.186,.261,v+b*.209,.039,.475,.039);
      timber(cherry,u+s*.202,.671,v+a*.214,.044,.529,.048,0,0,-s*.079);
    }
    board(oak,u,.46,v,.462,.066,.515);
    round(pine,u,.493,v,.438,.036,.465);
    board(oak,u+s*.225,.811,v,.261,.049,.501,0,0,half-.081*s);
    round(pine,u+s*.206,.812,v,.212,.037,.437,0,0,half-.081*s);
  }
  for(const s of [-1,1]){
    for(const i of [-1,0,1]){
      const u=x+.513*s,v=z+i*2.839;
      timber(cherry,u,.388,v,.097,.719,.106);
      box(aged,u,.096,v,.11,.123,.113);
      contact(u,.033,v,.551,.524);
    }
    timber(cherry,x+.562*s,.674,z,.072,.134,6.161);
  }
  board(0xc4935b,x,.766,z,readingTable.w,.092,readingTable.d);
  box(aged,x,.818,z,.034,.012,6.056);
  for(const [i,dz] of readingSeats.entries()){
    const v=z+dz;
    lamp(x,v);
    for(const s of [-1,1]){
      const u=x+s*chairOffset(i);
      chair(u,v,s);
      if(i===2&&s<0)continue;
      kit.stage('reading',()=>{
        const a=half*s+.117*Math.sin(i*5+s);
        contact(x+s*.412,.812,v,.523,.579);
        if((i+s+2)%3===1){
          for(const k of [-1,1]){
            box(leaf,x+s*.407,.828,v+k*.105,.272,.028,.206,0,.001*k);
            panel(page,x+s*.407,.843,v+k*.105,.206,.267,s*half,-half);
          }
          rod(black,.006,[x+s*.523,.819,v+.266],[x+s*.387,.819,v+.227]);
        }else{
          box(leaf,x+s*.412,.833,v,.207,.042,.294,0,a);
          panel(covers[(i+s+4)%4],x+s*.412,.855,v,.211,.298,a,-half);
        }
      });
    }
  }
  // Narrow ledge and stools in the connecting gallery.
  board(oak,-2.01,.861,8.305,.735,.086,6.564);
  for(const [i,v] of windowStools.entries()){
    timber(cherry,-1.934,.401,v,.359,.818,.053);
    contact(-2.719,0,v,.797,.787);
    rod(bronze,.191,[corridor.stool,.004,v],[corridor.stool,.046,v]);
    rod(bronze,.045,[corridor.stool,.017,v],[corridor.stool,.486,v]);
    rod(pine,.234,[corridor.stool,.472,v],[corridor.stool,.546,v]);
    if(i%2)kit.stage('reading',()=>panel(page,-2.033,.906,v,.214,.281,-half,-half));
  }
}

export function buildLibrary(kit,room){
  const stack=stacksBuilder(kit);
  link(kit,room);
  circulation(kit,stack);
  drum(kit,stack);
  studyTable(kit);
  bookWingRoom(kit,room,stack,parquet);
}
