import {glazedBay,arenaSlits,slitRows} from './window-bays.js?v=39';
import {surface} from './classroom-kit.js?v=42';
import {sign,tiles} from './classroom-art.js?v=47';
import {gallerySections,galleryRows,galleryAisles,rowRise,reception} from './indoor-plan.js?v=47';
import {half,oak,walnut,steel,pine,ivory,iron,gold,wall,railCeiling,picture,poster,
  notebook} from './room-craft.js?v=47';
import {court} from './court.js?v=47';

const sea=0x295763,frame=0x758888,crimson=0xa9302e,velvet=0x871d23;
function lobby(kit,r){
  const {panel,glass,box,rod,light,timber,board,contact,plant}=kit;
  const w=8.721,h=4.364;
  wall(kit,1.741,-w,w,h,[[0,r.span,3.545]],ivory,sea);
  railCeiling(kit,0,6.02,-w,w,h,2,5);
  box(0xc3c5bd,-3.077,-.079,0,6.16,.158,w*2);
  panel(tiles(6.036,w*2),-3.019,.001,0,6.036,w*2,0,-half);
  for(const s of [-1,1]){
    box(ivory,-.864,1.796,s*4.65,1.73,3.593,.116);
    box(sea,-.864,.132,s*4.65,1.73,.264,.176);
    box(0xe0d7c3,-3.918,h/2,s*w,4.39,h,.144);
    timber(walnut,-3.918,.572,s*w,4.39,1.144,.232);
    plant(-2.159,s*8.132,1.116);
    const v=s*reception.v;
    contact(-reception.d,0,v,1.642,reception.length+.35);
    timber(walnut,-reception.d,.469,v,.83,.932,reception.length-.14);
    board(0xb18357,-reception.d,.971,v,reception.width,.099,reception.length);
    for(let j=-10;j<=10;j++)timber(oak,-4.327,.477,v+j*.109,.062,.746,.081);
    for(const y of [.188,.821])box(gold,-4.289,y,v,.031,.02,reception.length-.24);
    const color=s===1?'#254959':'#9c4334';
    box(walnut,-4.283,.547,v,.055,.394,1.719);
    panel(sign(s===1?'报 到 咨 询':'资 料 领 取',color),-4.248,.547,v,1.628,.353,half);
    for(const k of [-1,1]){
      const z=v+k*.81;
      box(steel,-4.581,1.129,z,.044,.211,.486,0,0,.21);
      panel(sign(s===1?'咨 询':'资 料',color),-4.55,1.129,z,.433,.136,half,.21);
      for(let j=0;j<(s===1?1:6);j++)notebook(kit,-4.875,1.021+.032*j,z,.041*j,s>0?sea:crimson);
    }
    picture(kit,-1.898,2.168,v+.727*s,-half,poster(s===1?'新生报到':'校园活动','演 运 中 心    /    西 门',
      s===1?['按现场指引入场','请在门厅依次等候','保管好随身物品']:['演讲与交流','运动与观赛','爱护场内设施'],s===1?1:2),1.231,1.692);
  }
  // The inner wind lobby is glazed between three clear openings.
  for(const [z,b] of [[-4.194,4.28],[4.194,4.28],[0,4.113],[-reception.sideDoor,2.24],[reception.sideDoor,2.24]]){
    const open=z===0||Math.abs(z)>6;
    if(!open){
      glass(-6.039,1.434,z,.02,2.869,b);
      for(let i=-1;i<=1;i++)box(iron,-6.016,1.447,z+1.07*i,.135,2.894,.059);
      for(const y of [.126,1.179])box(sea,-6.016,y,z,.142,.117,b);
    }
    glass(-6.039,3.632,z,.02,1.442,b);
    for(const y of [2.904,4.329])box(iron,-6.016,y,z,.136,.091,b);
    for(const s of [-1,1])box(iron,-6.016,2.178,z+s*b*.5,.149,4.356,.071);
  }
  for(const z of [-reception.sideDoor,0,reception.sideDoor]){
    box(sea,-6.015,3.273,z,.227,.443,1.788);
    panel(sign(z===0?'主 场 地':'看 台','#1f4e55'),-5.886,3.273,z,1.712,.378,half);
    panel(sign('西 门 出 口','#186147'),-6.139,3.273,z,1.714,.379,-half);
    light(-5.91,3.521,z,.156,.047,1.777);
  }
  for(let i=-9;i<=9;i++){
    rod(iron,.018,[-5.88,4.313,i*.907],[-5.88,3.879,i*.907]);
    box(0xdad9cf,-5.88,3.819,i*.907,.132,.111,.132);
  }
}

function spectators(kit){
  const {box,round,rod,contact}=kit;
  for(const side of [-1,1]){
    for(const center of gallerySections){
      // A row at court level, then two rows on a demountable steel frame.
      for(let j=0;j<3;j++){
        const y=j*rowRise,z=side*galleryRows[j];
        box(0x7d898a,-center,y*.5-.023,z-side*.206,5.691,y+.046,1.286);
        if(j>0)box(0xcbc3a0,-center,y+.013,z-side*.815,5.656,.029,.052);
        box(iron,-center,y+.24,z,5.357,.062,.085);
        for(let i=-3.5;i<4;i++){
          const x=-(center+i*.679);
          contact(x,y,z,.784,.911);
          box(iron,x,y+.139,z,.071,.276,.089);
          box(iron,x,y+.02,z,.237,.042,.311);
          round(0x382d35,x,y+.356,z,.543,.106,.458);
          round(crimson,x,y+.431,z,.519,.095,.455);
          round(iron,x,y+.691,z+.244*side,.555,.602,.078,-side*.147);
          round(j===1?0xc14133:crimson,x,y+.727,z+.208*side,.546,.577,.09,-side*.147);
          for(const k of [-1,1]){
            const u=x+.279*k;
            rod(iron,.021,[u,y+.28,z],[u,y+.615,z]);
            round(0x26313c,u,y+.618,z,.062,.056,.353);
          }
          box(gold,x,y+.914,z+.33*side,.103,.041,.017,-side*.147);
        }
      }
    }
    for(let i=0;i<5;i++)box(0xd7b36f,-8.59,.009,(11.105+.546*i)*side,1.192,.014,.046);
    for(const d of galleryAisles){
      for(let j=1;j<galleryRows.length;j++){
        const lip=galleryRows[j]-.849;
        for(let step=0;step<3;step++){
          const a=lip-.9+.3*step,h=rowRise*(j-1+(step+1)/3);
          const length=step<2?.3:j===1?.686:1.586;
          box(0x808b8f,-d,h*.5-.024,side*(a+length/2),1.109,h+.048,length);
          box(0xeac17b,-d,h+.006,side*(a+.037),1.078,.012,.069);
        }
      }
    }
    // Only the free ends need handrails. Nothing crosses a row entrance.
    for(const d of [9.59,36.667]){
      for(let i=0;i<=3;i++){
        const a=11.08+i*.98,h=.27*i;
        rod(steel,.024,[-d,h-.154,side*a],[-d,h+.931,side*a]);
      }
      rod(steel,.035,[-d,.931,side*11.08],[-d,1.741,side*14.02]);
    }
  }
}

// A neutral, unassigned scoreboard in the illustrated sports configuration.
function scoreboard(kit){
  const {box,timber,panel}=kit;
  const board=surface(1280,492,(c,w,h)=>{
    c.fillStyle='#17232a';c.fillRect(0,0,w,h);
    c.textAlign='center';
    c.fillStyle='#e3e7d7';c.font='bold 58px "Noto Sans CJK SC", sans-serif';
    for(const [i,name] of [[.17,'主  队'],[.5,'比赛时间'],[.83,'客  队']])c.fillText(name,i*w,88);
    c.strokeStyle='#718288';c.lineWidth=4;
    for(const x of [22,885])c.strokeRect(x,126,373,328);
    c.fillStyle='#ffa448';c.font='bold 225px monospace';
    for(const x of [208,1072])c.fillText('00',x,368);
    c.fillStyle='#fe6751';c.font='bold 135px monospace';
    c.fillText('10:00',640,264);
    c.fillStyle='#b9e794';c.font='bold 52px "Noto Sans CJK SC", sans-serif';
    c.fillText('第  1  节',640,393);
    c.fillStyle='#081a2163';
    for(let i=0;i<w;i+=5)c.fillRect(i,0,1,h);
    for(let i=0;i<h;i+=5)c.fillRect(0,i,w,1);
  });
  box(iron,-6.332,6.946,0,.314,2.692,6.813);
  box(frame,-6.49,6.946,0,.058,2.581,6.69);
  kit.stage('match',()=>panel(board,-6.524,6.946,0,6.592,2.528,-half));
  kit.stage('idle',()=>box(0x17252a,-6.524,6.946,0,.012,2.528,6.592));
  for(const s of [-1,1]){
    kit.rod(iron,.046,[-6.337,8.256,s*2.879],[-6.337,11.44,s*2.879]);
    for(let j=0;j<12;j++)timber(j%3?0xc4a275:0xae8857,-6.223,6.9,s*(5.12+j*.396),.092,3.208,.368);
    box(sea,-6.222,5.196,s*7.294,.108,.129,4.68);
  }
}

// Local z runs north. The lobby stays open beneath the scoreboard, and the
// return of the projecting corner stays clear on both sides of the facade.
function westWall(kit){
  const {box}=kit,wall=-6.087,height=11.43;
  for(const [a,b,lo=0] of [[-14.9,-13.715],[-9.805,-8.54],[-8.54,-4.85,4.36],
    [4.85,8.54,4.36],[8.54,10.24],[13.92,14.9]]){
    box(ivory,wall,(lo+height)/2,(a+b)/2,.196,height-lo,b-a);
  }
  const bay={wall,side:true,paint:ivory,outerGrid:true,height};
  glazedBay(kit,{...bay,u:0,face:-.225,width:9.7,y:4.36,lo:0,hi:6.82,height:height-4.36});
  glazedBay(kit,{...bay,u:-11.76,face:-.845,width:3.91,lo:.649,hi:11.15});
  // A single light well for the nine small windows, with masonry between
  // them at the facade only. Each square keeps its own metal liner.
  const face=-.685;
  glazedBay(kit,{...bay,u:12.08,face,width:3.68,lo:2.726,hi:6.47});
  for(const z of arenaSlits){
    const u=51.65-z;
    if(u<13)box(ivory,face-.145,4.598,u+.74,.237,3.744,.78);
    for(const y of slitRows){
      const b=y-.371;
      if(b<6)box(ivory,face-.145,b+.78,u,.237,.952,.708);
      for(const s of [-1,1]){
        box(frame,face-.122,b,u+.344*s,.259,.638,.042);
        box(frame,face-.122,b+.301*s,u,.259,.04,.71);
      }
    }
  }
}

function vault(kit){
  const {box,rod,timber,disc,light}=kit;
  box(0xd4d4c9,-24.981,11.516,0,37.732,.168,29.815);
  box(0xced4d0,-24.981,-.096,0,37.732,.192,29.815);
  westWall(kit);
  for(const s of [-1,1]){
    // Two opposite exits beside the first banks. Keep all spectator seats.
    for(const [a,b] of [[6.095,7.425],[9.355,43.823]]){
      box(ivory,-(a+b)/2,5.722,s*14.86,b-a,11.445,.179);
      box(0x223f51,-(a+b)/2,1.558,s*14.723,b-a,3.116,.205);
    }
    box(ivory,-8.39,6.952,s*14.86,1.93,8.984,.179);
    box(0x223f51,-8.39,2.788,s*14.723,1.93,.656,.205);
    box(0xb68d58,-24.959,3.093,s*14.661,37.68,.1,.197);
    for(let i=0;i<112;i++)timber(i%2?0xd3bb98:0xbe986f,-6.35-i*.334,4.819,14.717*s,.317,3.27,.051);
    for(let i=0;i<10;i++){
      const x=-8.04-i*3.758;
      // End the pier at the header, above the sign on the south aisle.
      const bottom=i===0?3.055:2.661;
      box(frame,x,(11.265+bottom)/2,14.721*s,.306,11.265-bottom,.444);
      box(0x536770,x,6.98,14.49*s,.453,.22,.611);
      for(let j=0;j<7;j++){
        const y=7.117+j*.369;
        box(j%2?0xb4c4c3:0xc4cec9,x,y,14.732*s,3.356,.345,.086);
        box(0x8b9c9b,x,y+.164,14.651*s,3.337,.032,.144);
      }
    }
    for(const y of [6.731,9.777])box(frame,-24.959,y,14.571*s,37.68,.119,.433);
    for(let j=0;j<2;j++){
      const v=s*(8.796+j*3.418);
      rod(0xaab9b8,.294,[-6.229,10.186,v],[-43.649,10.186,v]);
      for(let i=0;i<17;i++){
        const x=-7.411-i*2.199;
        rod(iron,.303,[x,10.186,v],[x+.059,10.186,v]);
        if(i%3===0)box(0x374e56,x,9.92,v,.852,.112,.347);
      }
    }
  }
  for(let i=0;i<=8;i++){
    const x=-6.87-i*4.437;
    for(const y of [9.67,11.274])box(frame,x,y,0,.281,.244,29.442);
    for(let k=-9;k<9;k++){
      const a=k*1.625,b=(k+1)*1.625;
      rod(0x8fa3a3,.065,[x,9.741,a],[x,11.205,b]);
      rod(0xa9b5b3,.04,[x,11.188,a],[x,9.749,b]);
      box(0x596f73,x,10.451,a,.106,1.613,.106);
    }
    for(const z of [-11.531,-7.049,-3.206,3.206,7.049,11.531]){
      rod(iron,.026,[x,9.67,z],[x,9.08,z]);
      disc(iron,x,9.06,z,.19,.217,.19);
      disc(steel,x,8.92,z,.297,.122,.297);
      for(let j=-1;j<=1;j++)light(x+j*.162,8.847,z,.141,.041,j===0?.549:.382);
    }
  }
  for(let j=-9;j<=9;j++)box(0x869896,-24.887,11.267,1.581*j,37.21,.163,.092);
}

function backdrop(){
  return surface(2048,505,(c,w,h)=>{
    c.fillStyle='#f2efdf';c.fillRect(0,0,w,h);
    const red='#9b1f24',font='"Noto Serif CJK SC","Songti SC",serif';
    c.textAlign='center';
    c.fillStyle=red;c.font='bold 88px '+font;
    c.fillText('大  同  市  第  一  中  学  校',w/2,409);
    for(const [r,color] of [[122,'#8d2624'],[117,'#fff6dc'],[102,'#9b1f24'],[97,'#edc775'],[91,red]]){
      c.fillStyle=color;c.beginPath();c.arc(w/2,169,r,0,Math.PI*2);c.fill();
    }
    c.fillStyle='#ffd581';c.font='bold 141px '+font;c.fillText('博',w/2,211);
  });
}
function stage(kit){
  const {box,timber,rod,panel,board,round,disc,light}=kit,h=.84;
  const wood=0x854632;
  box(walnut,-41.495,h/2,0,4.644,h,29.752);
  for(let j=-44;j<=44;j++)timber(0xc99458,-41.487,h-.022,j*.334,4.631,.045,.332);
  for(let i=0;i<5;i++){
    const y=.168*(i+1),x=-37.824-.3*i;
    timber(wood,x,y*.5,0,.301,y,5.483);
    box(0xdfb579,x+.122,y+.006,0,.061,.012,5.488);
  }
  for(const t of [-1,1]){
    const v=t*2.765;
    for(let i=0;i<=5;i++){
      const y=.168*i,x=-37.706-.3*i;
      rod(gold,.025,[x,y,v],[x,y+.928,v]);
    }
    rod(gold,.036,[-37.706,.928,v],[-39.206,1.768,v]);
    box(0xb89662,-39.159,.791,t*8.728,.052,.082,11.881);
  }
  box(wood,-43.708,5.812,0,.167,11.417,29.748);
  for(let i=-30;i<=30;i++)timber(i%3?wood:walnut,-43.583,3.895,.469*i,.102,6.218,.464);
  box(gold,-43.44,4.054,0,.188,3.915,15.91);
  panel(backdrop(),-43.338,4.068,0,15.673,3.828,half);
  box(iron,-42.337,7.312,0,2.721,1.416,24.378);
  const marquee=surface(2048,108,(c,w,h)=>{
    c.fillStyle='#171a22';c.fillRect(0,0,w,h);
    c.fillStyle='#fa6141';c.font='bold 75px "Noto Sans CJK SC",sans-serif';
    c.textAlign='center';c.fillText('大 同 一 中     ·     校 园 科 普 讲 堂',w*.5,78);
    c.fillStyle='#34323961';
    for(let j=0;j<w;j+=4)c.fillRect(j,0,1,h);
    for(let j=0;j<h;j+=4)c.fillRect(0,j,w,1);
  });
  panel(marquee,-40.944,7.287,0,18.145,.982,half);
  for(let i=-5;i<=5;i++){
    disc(0x9eabb0,-41.672,6.622,i*1.58,.201,.084,.201);
    light(-41.672,6.569,i*1.58,.266,.036,.266);
  }
  // Individual velvet folds and a pelmet keep the stage and sports setups
  // in a single room, without assuming permanent seating in the actual venue.
  for(const s of [-1,1]){
    for(let k=0;k<33;k++){
      const z=s*(9.253+.164*k),x=-39.914-.154*Math.cos(k*1.49);
      rod([0x97242c,velvet,0x741622,0x991f26][k%4],.144,[x,.881,z],[x,8.748,z-.611*s]);
      rod(gold,.145,[x,.856,z],[x,.917,z]);
    }
    for(let i=0;i<6;i++){
      const x=-38.889+.041*i**1.6;
      round(0x20282b,x,7.68-.343*i,s*8.519,.646,.326,.896,0,0,-.038*i);
      box(0x384041,x+.31,7.682-.343*i,s*8.521,.044,.299,.837,0,0,-.038*i);
    }
    for(const t of [-1,1])rod(iron,.025,[-38.851,7.844,s*8.519+t*.29],[-38.851,9.731,s*8.519+t*.29]);
  }
  box(velvet,-39.871,9.892,0,.511,3.094,29.447);
  for(let i=-58;i<=58;i++)rod(i%3===1?0x751924:velvet,.144,[-39.584,8.302,.251*i],[-39.584,11.436,.251*i]);
  box(gold,-39.473,8.311,0,.107,.097,29.756);
  const x=-41.22;
  timber(0x622d21,x,h+.392,0,.833,.784,5.215);
  board(wood,x,h+.79,0,1.007,.071,5.276);
  for(let i=-2;i<=2;i++){
    const v=i*.973;
    box(0x4f2b27,x+.437,1.219,v,.059,.52,.883);
    round(iron,x-.793,1.258,v,.529,.081,.541);
    round(iron,x-1.033,1.638,v,.084,.722,.581);
    round(crimson,x-1.001,1.709,v,.102,.635,.535);
    rod(iron,.043,[x-.804,h,v],[x-.804,1.262,v]);
    rod(iron,.015,[x+.204,1.67,v+.322],[x+.063,1.916,v+.242]);
    rod(iron,.026,[x+.063,1.916,v+.242],[x-.092,1.993,v+.116]);
    box(crimson,x+.321,1.742,v,.048,.136,.289,0,0,.12);
    notebook(kit,x-.117,1.663,v,.02,0x572e26);
  }
  timber(wood,-40.414,1.366,6.47,.547,1.043,.818);
  board(walnut,-40.414,1.901,6.47,.719,.107,.924,0,0,.106);
  for(const s of [-1,1])rod(iron,.017,[-40.207,1.949,6.47+.224*s],[-40.532,2.252,6.47+.092*s]);
}
export function buildArena(kit,r){
  lobby(kit,r);
  vault(kit);
  scoreboard(kit);
  court(kit);
  spectators(kit);
  stage(kit);
}
