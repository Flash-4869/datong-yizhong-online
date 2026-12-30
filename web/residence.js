import {glazedBay} from './window-bays.js?v=39';
import {sign,tiles,exercise} from './classroom-art.js?v=46';
import {southHome,studyDesks} from './indoor-plan.js?v=46';
import {half,oak,walnut,steel,pine,ivory,iron,gold,wall,openFrame,railCeiling,
  seatChair,picture,poster,notebook} from './room-craft.js?v=46';

const birch=0xc3a57d,sea=0x43837c,linen=0xf7f0df,navy=0x334b6c;

function entry(kit,r,south){
  const {plant,box,timber,board,rod,round,light,panel,contact}=kit;
  const hue=south?pine:navy,h=r.height;
  wall(kit,1.221,-5.9,5.9,h,[[0,4.201,2.83]],ivory,hue);
  for(const s of [-1,1]){
    glazedBay(kit,{u:s*6.155,wall:-1.221,face:-.935,side:true,width:.51,
      lo:.63,hi:3.106,height:h,frame:walnut,paint:ivory});
    box(ivory,-.6,1.59,s*2.114,1.26,3.18,.114);
    box(hue,-.6,.979,s*2.114,1.26,.043,.163);
    box(hue,-.6,.096,s*2.114,1.26,.192,.159);
    plant(-1.891,s*5.349,1.339);
    for(const [z,width] of [[1.316,.281],[3.142,.895],[6.139,.61]]){
      const y=south?1.179:1.04;
      timber(birch,-8.014,y*.5,s*z,.179,y,width);
    }
    picture(kit,-1.39,1.793,s*3.468,-half,
      poster(s>0?'安 静 休 息':'日 常 整 理','公 寓    /    生 活 提 示',
        s>0?['放轻脚步','关门轻一些','给室友留一份安静']:['保持桌面整洁','随手整理寝具','让房间通风透气'],south?0:1));
  }
  wall(kit,8.01,-6.457,6.457,h,[[-4.718,2.18,2.46],[0,2.34],[4.718,2.18,2.46]],ivory,hue);
  openFrame(kit,8.01,0,2.34);
  box(walnut,-7.897,2.79,0,.137,.367,1.388);
  panel(sign(south?'学 生 寝 室':'公 共 自 习 室',south?'#29544b':'#2c486a'),-7.821,2.79,0,1.329,.31,half);
  for(let i=-4;i<=4;i++){
    const x=-4.97+i*.623;
    timber(birch,x,.508,6.401,.613,1.01,.094);
    box(hue,x,1.016,6.401,.62,.052,.135);
  }
  // Upholstered lobby bench with an open shelf under the seat.
  contact(-4.574,0,5.12,4.63,1.672);
  for(let i=0;i<3;i++){
    const x=-3.54-1.095*i;
    board(oak,x,.256,5.183,1.099,.229,1.045);
    round(south?sea:navy,x,.433,5.134,1.071,.161,.914);
    round(south?sea:navy,x,.719,5.578,1.073,.687,.172,-.145);
    for(const t of [-1,1])for(const s of [-1,1])box(iron,x+.417*s,.086,5.183+t*.39,.072,.168,.074);
  }
  for(const t of [-1,1]){
    board(oak,-4.635+1.685*t,.433,5.198,.098,.562,.984);
    round(south?sea:navy,-4.635+1.685*t,.736,5.198,.146,.068,.998);
  }
  for(let i=0;i<3;i++){
    const x=-3.788-i*1.214;
    picture(kit,x,1.979,6.363,Math.PI,poster(['书 香','同 窗','晨 光'][i],'向 阳 街    /    生 活',
      [['翻开书页','读一段文字','留一句摘抄'],['从一句问候开始','分享身边的小事','记住校园的四季'],['从宿舍到操场','沿着树影慢慢走','听见清晨的风']][i],i+1));
  }
  contact(-5.178,0,-3.495,3.591,1.64);
  timber(oak,-5.087,.51,-3.299,2.475,1.027,.731);
  board(birch,-5.087,1.031,-3.299,2.547,.078,.852);
  for(let i=0;i<25;i++)timber(walnut,-3.872-.101*i,.516,-2.918,.064,.811,.032);
  timber(oak,-4.163,.504,-4.765,.653,1,2.268);
  board(birch,-4.163,1.03,-4.789,.818,.082,2.337);
  panel(sign('值 班 台',south?'#29544b':'#2c486a'),-3.732,.644,-4.582,1.083,.238,half);
  box(hue,-5.012,.118,-2.913,2.51,.139,.042);
  notebook(kit,-5.335,1.073,-3.381,.15,0x8b4034);
  box(iron,-4.327,1.089,-4.428,.257,.038,.28);
  rod(iron,.026,[-4.327,1.092,-4.428],[-4.327,1.405,-4.428]);
  round(iron,-4.327,1.415,-4.428,.057,.313,.53,0,.183);
  for(let i=0;i<4;i++){
    const x=-5.01-i*.337;
    box(0xd2aa7e,x,1.18,-3.072,.309,.216,.258);
    box(gold,x,1.293,-3.072,.05,.014,.26);
    box(ivory,x,1.171,-2.942,.087,.039,.009);
  }
  seatChair(kit,-5.498,-4.885,-half,hue);
  // Individually recessed cubbies, without assigned names or room numbers.
  const x=-5.703;
  timber(0x7a553b,x,1.133,-6.297,2.28,2.26,.055);
  for(let i=0;i<=6;i++)timber(birch,x, .109+i*.351,-6.13,2.28,.046,.397);
  for(let i=-3;i<=3;i++)timber(birch,x+.374*i,1.154,-6.13,.036,2.126,.397);
  for(let j=0;j<13;j++){
    const u=x+((7*j%6)-2.5)*.374,y=.201+(j*5%7%6)*.351;
    box(j%3?oak:ivory,u,y,-6.122,.262,.126,.311);
  }
  box(hue,-5.677,2.494,-6.312,2.23,.282,.147);
  panel(sign('物 品 暂 存',south?'#21554c':'#2b4967'),-5.677,2.494,-6.229,1.38,.268,0);
  light(-4.993,3.085,-4.907,.184,.061,2.059);
}

function linenSet(kit,x,y,z,side,i){
  const {round,box,sphere}=kit;
  const cover=[0x77a5bb,0x97a4a7,0xacc0b8,0x748db6][i%4];
  round(0xbfc4bf,x,y,z,1.912,.099,.863);
  round(linen,x,y+.038,z,1.922,.047,.864);
  round(cover,x-.146,y+.101,z,1.522,.095,.867);
  kit.stage('bedding',()=>{
    // A turned-down duvet: raised seams and folded edge are separate geometry.
    round(cover,x-.14,y+.2,z,1.582,.118,.856);
    for(let j=-4;j<=4;j++)round(0x9cb1ba,x-.14+j*.166,y+.261,z,.009,.005,.809);
    round(linen,x+.412,y+.266,z,.303,.047,.86);
    round(cover,x+.251,y+.27,z,.045,.047,.863);
  });
  for(let p=0;p<14;p++){
    const u=x+.533-p*.103;
    box(0xc9d6d7,u,y+.15,z,p%3===0?.016:.006,.005,.808);
    for(const s of [-1,1])box(0xbacbd2,u,y+.107,z+s*.433,.012,.081,.004);
  }
  round(0xe3ecdf,x+.528,y+.142,z,.182,.056,.855);
  sphere(0xddd7c5,x+.772,y+.123,z,.186,.122,.361,0,side*.08);
  round(linen,x+.768,y+.146,z,.321,.124,.594,0,.05*side);
  kit.stage('folded',()=>{
    round(cover,x-.721,y+.213,z,.364,.119,.663);
    round(cover,x-.727,y+.322,z,.355,.104,.641);
    box(0xdbe4d9,x-.53,y+.274,z,.007,.02,.631);
  });
}
function bunk(kit,x,s,j){
  const {rod,contact,box,round}=kit,z=s*2.273;
  const pole=0x94a4a1,frame=0x536869;
  contact(x,.003,z,2.765,1.621);
  for(const end of [-1,1]){
    for(const k of [-1,1]){
      const a=x+end*.996,b=z+k*.457;
      rod(pole,.03,[a,.021,b],[a,2.139,b]);
      rod(frame,.038,[a,.008,b],[a,.07,b]);
      rod(frame,.034,[a,2.112,b],[a,2.147,b]);
    }
    for(const y of [.813,2.093])rod(pole,.024,[x+end*.996,y,z-.458],[x+end*.996,y,z+.458]);
    for(let i=-2;i<=2;i++)for(const y of [.44,1.72]){
      const v=z+.169*i;
      rod(pole,.014,[x+end*.996,y,v],[x+end*.996,y+.362,v]);
    }
  }
  for(let i=0;i<2;i++){
    const y=.409+1.28*i;
    box(frame,x,y-.078,z,2.007,.079,.94);
    for(let k=0;k<12;k++)box(pole,x+.155*(k-5.5),y-.122,z,.049,.013,.838);
    linenSet(kit,x,y,z,s,j+i+1+s);
  }
  const v=z-s*.457;
  for(const k of [-1,1]){
    const u=x-.643+k*.156;
    rod(pole,.023,[u,.033,v-.104*s],[u,1.69,v]);
  }
  for(let k=0;k<6;k++){
    const y=.269+.266*k;
    rod(frame,.02,[x-.8,y,v-.107*(1-y/1.69)*s],[x-.482,y,v-.107*(1-y/1.69)*s]);
  }
  for(const y of [1.973,2.123])rod(pole,.021,[x-.316,y,v],[x+.969,y,v]);
  for(const t of [-.315,.13,.542,.96])rod(pole,.02,[x+t,1.665,v],[x+t,2.12,v]);
  for(const i of [-1,1]){
    const a=x+.228+i*.327;
    round(i>0?0x709092:0xa8b3b1,a,.12,z-.097*s,.541,.212,.582);
    box(ivory,a,.176,z-.385*s,.098,.033,.018);
  }
  for(const k of [-1,1]){
    const u=x+.531+k*.061,j=.134*k;
    round(navy,u,.026,v-.086*s,.104,.042,.237,0,j);
    round(0x697f9c,u,.068,v-.013*s,.111,.062,.094,0,j);
  }
}
function deskLight(kit,x,z,s){
  const {rod,round,disc,light}=kit;
  disc(iron,x,.837,z,.112,.032,.112);
  rod(iron,.012,[x,.847,z],[x,.989,z+.078*s]);
  rod(iron,.011,[x,.989,z+.078*s],[x,1.211,z-.091*s]);
  round(0xe3e4db,x,1.214,z-.121*s,.323,.045,.089);
  light(x,1.187,z-.121*s,.319,.012,.078);
}
function cabinet({timber,box,round},x,z,s,n){
  const w=.437*n;
  timber(0xa78962,x,1.071,z,w,2.127,.603);
  for(let i=0;i<n;i++){
    const u=x+.437*(i-(n-1)/2);
    timber(birch,u,1.103,z-.317*s,.421,1.994,.036);
    box(steel,u-.145,1.035,z-.371*s,.021,.207,.058);
    for(let j=0;j<4;j++)box(walnut,u,1.943-j*.031,z-.34*s,.22,.01,.009);
    round(i%2?sea:navy,u,2.291,z,.386,.299,.41);
    box(0xeee2c7,u,2.338,z-.212*s,.117,.063,.013);
  }
}
function reading(kit){
  const {box,board,timber,contact,panel}=kit,page=exercise(0);
  for(const side of [-1,1]){
    for(const d of studyDesks){
      const x=-d,z=2.104*side;
      contact(x,0,z,2.75,1.708);
      board(birch,x,.787,z,2.264,.063,.828);
      for(const k of [-1,1]){
        const u=x+.56*k;
        box(iron,x+1.02*k,.403,z,.064,.785,.719);
        timber(oak,u,.992,z+.338*side,1.122,.435,.049);
        deskLight(kit,u+.371*k,z+.195*side,side);
        seatChair(kit,u,1.485*side,side>0?Math.PI:0,side>0?sea:navy);
        kit.stage('reading',()=>{
          notebook(kit,u-.35*k,.819,z,.129*k,side>0?pine:navy);
          panel(page,u,.822,z,.294,.213,side>0?Math.PI:0,-half);
        });
      }
      for(const k of [-1,0,1])board(birch,x+k*1.105,1.028,z,.033,.416,.769);
      picture(kit,x,1.961,side*2.992,side>0?Math.PI:0,
        poster(d<12?'阅读摘记':'自习时间','学 习    /    一 页 计 划',
          d<12?['选一篇文章','写下自己的问题','与同学交换看法']:['复习当天内容','留时间整理笔记','离开前收好物品'],side>0?0:1),.659,.909);
    }
    cabinet(kit,-16.45,2.652*side,side,3);
  }
}
function windowBay(kit,r){
  const {box,timber,glass,rod,board}=kit;
  const x=-r.length,w=r===southHome?1.834:1.804,span=5.55;
  const lo=.7,hi=2.825;
  for(const s of [-1,1]){
    glazedBay(kit,{u:s*2.907,wall:x,face:-r.length-.19,side:true,width:.264,
      lo,hi,height:r.height,frame:walnut,paint:ivory});
    const v=s*(span+w)*.25;
    box(ivory,x,1.59,v,.164,3.18,(span-w)/2);
    box(pine,x,.105,v,.227,.21,(span-w)/2);
  }
  box(ivory,x,lo/2,0,.16,lo,w);
  box(ivory,x,(hi+3.18)/2,0,.162,3.18-hi,w);
  glass(x-.096,1.756,0,.012,hi-lo,w);
  board(0xa19f93,x+.017,lo,0,.48,.074,w+.198);
  for(const v of [-w/2,0,w/2]){
    box(0x66534b,x-.088,1.765,v,.117,hi-lo,.048);
    if(v!==0)box(iron,x+.009,1.543,v-.782*Math.sign(v),.041,.167,.033);
  }
  for(const y of [lo,hi-.641,hi])box(0x66534b,x-.088,y,0,.116,.057,w);
  rod(steel,.02,[x+.235,2.951,-1.789],[x+.235,2.951,1.789]);
  for(const s of [-1,1]){
    for(let i=0;i<18;i++){
      const v=s*(.797+i*.047);
      timber(i%3===0?0x698897:0x7f9ba6,x+.227+.068*Math.sin(i*1.4),1.688,v,.099,2.46,.076);
    }
    box(navy,x+.227,1.42,1.194*s,.214,.079,.864);
  }
}
export function buildResidence(kit,r){
  const {box,panel,timber,board}=kit,south=r===southHome,h=r.height;
  const len=r.length-8.01;
  box(0x98988e,-4.034,-.079,0,8.078,.158,12.951);
  panel(tiles(8.04,12.926),-4.02,.002,0,8.04,12.926,0,-half);
  box(0x9f9a8b,-8.001-len/2,-.079,0,len,.158,6.206);
  panel(tiles(len,6.196),-8.003-len/2,.002,0,len,6.196,0,-half);
  railCeiling(kit,0,8,-6.4,6.4,h,3,3);
  railCeiling(kit,8,r.length,-3.09,3.09,h,3,2,true);
  for(const s of [-1,1]){
    for(const [x,v,w] of [[-4.603,6.463,6.903],[-8.001-len/2,3.103,len]]){
      box(ivory,x,h/2,s*v,w,h,.131);
      box(south?pine:navy,x,.099,s*v,w,.198,.17);
      box(south?sea:oak,x,1.021,s*v,w,.024,.182);
    }
  }
  entry(kit,r,south);
  windowBay(kit,r);
  if(!south){reading(kit);return}
  for(const s of [-1,1]){
    bunk(kit,-10.56,s,0);bunk(kit,-12.98,s,1);
    cabinet(kit,-16.478,2.624*s,s,4);
    timber(oak,-18.852,.398,s*1.056,.611,.796,.198);
    deskLight(kit,-18.998,s*.69,s);
    notebook(kit,-18.792,.822,.321*s,-.29*s,s>0?sea:navy);
  }
  board(birch,-18.843,.788,0,.765,.065,2.388);
}
