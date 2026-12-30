import {surface,randomStream} from './classroom-kit.js?v=42';
import {sign,tiles,chalkboard,exercise} from './classroom-art.js?v=46';
import {lectureRows,lecturePairs} from './indoor-plan.js?v=46';
import {half,oak,walnut,steel,pine,ivory,iron,gold,wall,openFrame,railCeiling,
  seatChair,picture,poster,notebook} from './room-craft.js?v=46';

const blue=0x345574,ash=0xbb9060,edge=0x192e3b;
function floorPaint(){
  return surface(1024,848,(c,w,h)=>{
    const rnd=randomStream(446);
    c.fillStyle='#827e75';c.fillRect(0,0,w,h);
    for(let j=0;j<12;j++)for(let k=0;k<14;k++){
      const x=k*w/14,y=j*h/12;
      c.fillStyle=['#758384','#868f8a','#7c8d8d','#7e8987'][(3*j+k+Math.floor(3*rnd()))%4];
      c.fillRect(x,y,w/14-.68,h/12-.68);
      c.fillStyle='#263e4d19';
      for(let i=0;i<24;i++){
        if((k+j)%2)c.fillRect(x+i*3,y,1,h/12);
        else c.fillRect(x,y+i*2.92,w/14,1);
      }
    }
  });
}
function lens(kit,x,y,z,dir){
  const {round,rod,disc,box}=kit;
  rod(iron,.028,[x,y,z],[x,3.48,z]);
  disc(edge,x,y+.066,z,.125,.093,.125);
  round(0xecece4,x,y-.017,z,.211,.167,.27);
  for(const s of [-1,1])round(iron,x,y-.11,z+.102*s,.153,.178,.066);
  rod(edge,.105,[x-.08*dir,y-.142,z],[x+.114*dir,y-.142,z]);
  rod(0x465b6b,.072,[x+.112*dir,y-.142,z],[x+.14*dir,y-.142,z]);
  rod(0x11233a,.056,[x+.14*dir,y-.142,z],[x+.147*dir,y-.142,z]);
  box(0xb94735,x+.107*dir,y-.014,z+.055,.02,.015,.03);
}
function presentation(kit){
  const {timber,box,panel,round,light,rod,board,contact,disc}=kit;
  const z=-2.35;
  // Acoustic fins and the two chalk rails behind a central interactive board.
  box(0x674837,-15.943,1.72,z,.072,3.44,9.504);
  for(let i=-52;i<=52;i++)timber(i%3?ash:oak,-15.892,1.72,z+.09*i,.074,3.44,.066);
  for(const y of [.195,.764,2.596,3.307])box(walnut,-15.843,y,z,.047,.039,9.46);
  for(const s of [-1,1]){
    box(iron,-15.76,1.749,z+1.951*s,.174,1.5,2.246);
    for(const key of ['practical','standby']){
      kit.stage(key,()=>panel(chalkboard(s<0,1,key==='practical'?'writing':'wiped'),-15.659,1.749,z+1.951*s,2.17,1.431,half));
    }
    round(edge,-15.697,2.304,z+3.841*s,.305,.567,.367);
    for(const y of [2.229,2.433])rod(0x526066,.107,[-15.544,y,z+3.841*s],[-15.529,y,z+3.841*s]);
    const v=z+2.263*s;
    for(const t of [-1,1])rod(steel,.012,[-15.104,3.48,v+t*.59],[-15.104,2.981,v+t*.59]);
    box(ivory,-15.104,2.99,v,.208,.062,1.83);
    light(-15.104,2.949,v,.128,.027,1.817);
  }
  box(edge,-15.693,1.758,z,.153,1.406,2.389);
  const screen=surface(1000,562,(c,w,h)=>{
    c.fillStyle='#f7f3e8';c.fillRect(0,0,w,h);
    c.fillStyle='#214465';c.fillRect(0,0,w,87);
    c.fillStyle='#edf5f1';c.font='bold 39px "Noto Sans CJK SC",sans-serif';c.fillText('运动的描述     /     速度和时间',46,57);
    c.fillStyle='#23556a';c.font='29px "Noto Sans CJK SC",sans-serif';c.fillText('每隔相等的时间，记录一次小车的位置。',50,160);
    c.fillStyle='#16756a';c.fillRect(68,305,852,6);
    for(let i=0;i<6;i++){
      const x=102+i*54+i*i*20;
      c.fillStyle=i===5?'#a64b30':'#337c7b';c.fillRect(x-21,261,43,25);
      c.beginPath();c.arc(x,294,10,0,2*Math.PI);c.fill();
      c.fillStyle='#16354a';c.font='22px "Noto Sans CJK SC",sans-serif';c.fillText(i+' s',x-16,348);
    }
    c.fillStyle='#dae4e1';c.fillRect(40,401,912,111);
    c.fillStyle='#183653';c.font='bold 31px "Noto Sans CJK SC",sans-serif';c.fillText('观察    相邻两次记录之间的位移有什么规律？',77,471);
  });
  kit.stage('practical',()=>panel(screen,-15.61,1.758,z,2.29,1.289,half));
  kit.stage('standby',()=>{
    box(0x1d2d35,-15.61,1.758,z,.012,1.289,2.29);
    box(0xaf493b,-15.602,1.124,z-1.097,.004,.016,.027);
  });
  box(steel,-15.574,.992,z,.207,.064,6.213);
  box(0x9d542e,-15.55,1.059,z+1.181,.093,.071,.191);
  for(let j=0;j<5;j++)rod(j%2?ivory:gold,.011,[-15.55+.019*j,1.035,z-1.818],[-15.55+.019*j,1.035,z-1.736]);
  // Teaching console with a visualiser, gooseneck microphone and confidence monitor.
  const x=-14.97,v=-4.61;
  contact(x,0,v,1.659,2.37);
  timber(walnut,x,.49,v,.731,.945,1.484);
  for(let j=-9;j<=9;j++)timber(ash,x+.371,.521,v+j*.072,.025,.737,.048);
  for(const s of [-1,1])box(edge,x,.506,v+.728*s,.813,.968,.077);
  board(ash,x,.982,v,.907,.066,1.64);
  round(iron,x+.103,1.135,v-.28,.052,.366,.553,0,0,-.69);
  box(0x305166,x+.076,1.156,v-.28,.008,.314,.513,0,0,-.69);
  box(0x33464e,x-.188,1.051,v-.27,.17,.049,.445);
  disc(iron,x+.22,1.041,v+.043,.07,.042,.07);
  rod(iron,.011,[x+.22,1.056,v+.043],[x+.16,1.362,v+.043]);
  rod(iron,.013,[x+.16,1.362,v+.043],[x-.08,1.441,v+.043]);
  rod(edge,.023,[x-.08,1.441,v+.043],[x-.164,1.465,v+.043]);
  round(ivory,x,1.041,v+.46,.393,.053,.39);
  rod(steel,.021,[x+.148,1.042,v+.59],[x+.148,1.424,v+.59]);
  rod(steel,.02,[x+.148,1.424,v+.59],[x-.043,1.417,v+.423]);
  round(iron,x-.043,1.402,v+.423,.094,.062,.086);
  lens(kit,-15.561,3.13,z,1);
}
function lecture(kit){
  const {box,panel,board,timber,contact,rod,disc,round,glass}=kit;
  panel(floorPaint(),-9.92,.0031,-2.35,11.988,9.526,0,-half);
  for(const wallZ of [-7.127,2.386]){
    for(let i=0;i<12;i++){
      const x=-4.436-i*.994;
      box(i%3===0?0x758b91:0x9ba5a1,x,1.877,wallZ,.975,1.782,.069);
      timber(oak,x,.506,wallZ,.981,.906,.068);
      box(iron,x,1,wallZ,.989,.041,.101);
      timber(ash,x,2.87,wallZ,.989,.116,.123);
    }
  }
  const rnd=randomStream(8483),page=exercise(1);
  for(const d of lectureRows)for(const v of lecturePairs){
    const x=-d;
    contact(x,0,v,1.401,2.523);
    board(0xd1a978,x,.771,v,.573,.047,1.687);
    box(0x576267,x-.236,.577,v,.042,.307,1.558);
    for(let i=-3;i<=3;i++)box(0x364246,x-.261,.615+i*.032,v,.009,.011,1.348);
    for(const s of [-1,1]){
      const z=v+s*.42;
      box(edge,x,.042,v+.689*s,.487,.069,.073);
      box(iron,x-.041,.392,v+.689*s,.091,.736,.061);
      box(steel,x-.041,.712,v+.689*s,.423,.036,.059);
      seatChair(kit,x+.46,z,half,blue);
      kit.stage('practical',()=>{
        if(rnd()>.32)notebook(kit,x-.028,.795,z-.186,rnd()*.3+1.41,s<0?0x743522:blue);
        if(rnd()>.24){
          panel(page,x+.019,.798,z+.045,.271,.205,half,-half);
          rod(0x234452,.005,[x-.089,.801,z+.234],[x+.047,.801,z+.218]);
        }
      });
    }
    disc(edge,x-.155,.812,v,.062,.03,.062);
    rod(iron,.007,[x-.155,.828,v],[x-.134,.99,v]);
    rod(iron,.009,[x-.134,.99,v],[x-.03,1.057,v]);
    rod(edge,.015,[x-.03,1.057,v],[x+.013,1.081,v]);
  }
  for(const s of [-1,1]){
    const z=-2.35+s*2.902;
    lens(kit,-4.265,3.049,z,-1);
    for(const d of [7.36,10.449,13.46]){
      rod(iron,.009,[-d,3.476,z],[-d,2.922,z]);
      disc(iron,-d,2.894,z,.056,.082,.056);
    }
  }
  // A short strip of smoked observation glazing with equipment beneath it.
  box(iron,-3.974,1.792,-5.492,.128,1.353,2.494);
  box(0x273f49,-4.047,1.788,-5.492,.03,1.239,2.376);
  glass(-4.065,1.8,-5.492,.022,1.201,2.36);
  for(const z of [-6.242,-5.49,-4.738]){
    if(z> -4.75)continue;
    round(edge,-4.301,.505,z,.614,.973,.687);
    for(let j=0;j<8;j++){
      box(iron,-4.616,.122+j*.11,z,.03,.093,.633);
      box(0x5d9a70,-4.636,.122+j*.11,z-.194,.014,.017,.061);
    }
  }
  presentation(kit);
}

function science(kit){
  const {box,timber,board,panel,rod,glass,disc,sphere,contact}=kit;
  const colors=[0x9a583b,0x2a635d,0x6186a4,0xb9baad];
  for(const side of [-1,1])for(let j=0;j<5;j++){
    const x=-5.194-j*2.14,v=4.86+side*1.931;
    contact(x,0,v,2.38,1.196);
    timber(oak,x,.453,v,2.075,.911,.65);
    for(const s of [-1,1]){
      timber(ash,x+s*.51,.45,v-.327*side,.984,.795,.038);
      box(iron,x+s*.143,.72,v-.366*side,.132,.034,.046);
      timber(ash,x+s*1.017,1.663,v,.047,1.446,.579);
    }
    for(const y of [.924,1.658,2.409])board(0xd6b989,x,y,v,2.079,.041,.625);
    glass(x,1.674,v-side*.314,1.994,1.408,.015);
    for(const y of [.957,1.689])for(let k=-1;k<=1;k++){
      const u=x+.594*k,color=colors[(j+k+1)%4];
      disc(edge,u,y+.025,v,.192,.051,.192);
      if(j===1){
        // A lens bench and the screen it projects onto.
        box(iron,u,y+.088,v,.397,.04,.153);
        for(const i of [-1,0,1]){
          const a=u+i*.166;
          rod(steel,.009,[a,y+.087,v],[a,y+.327,v]);
          if(!i){
            rod(color,.119,[a-.019,y+.339,v],[a+.019,y+.339,v]);
            rod(0x7db7c6,.096,[a-.025,y+.339,v],[a+.026,y+.339,v]);
          }else box(i>0?ivory:iron,a,y+.339,v,.025,.207,.179);
        }
      }else if(j===2){
        sphere(k===0?0x6ca4b5:0x7a9c8b,u,y+.214,v,.121,.157,.121);
        rod(steel,.045,[u,y+.331,v],[u,y+.425,v]);
        rod(walnut,.054,[u,y+.414,v],[u,y+.45,v]);
        rod(ivory,.009,[u,y+.443,v],[u,y+.574,v]);
        const a=u+.129,red=0xbd4d35;
        box(ivory,a,y+.303,v,.06,.501,.04);
        box(red,a,y+.209+(k+1)*.044,v-side*.025,.014,.239+(k+1)*.088,.009);
      }else if(j===3){
        const copper=0x985332;
        for(const t of [-1,1]){
          box(iron,u+.16*t,y+.16,v,.044,.242,.097);
          rod(steel,.017,[u+.16*t,y+.253,v],[u+.16*t,y+.414,v]);
        }
        if(k===0){
          box(0xc1a46a,u,y+.343,v,.357,.063,.105);
          for(let i=-5;i<=5;i++)rod(copper,.088,[u+i*.021-.008,y+.349,v],[u+i*.021+.008,y+.349,v]);
        }else{
          box(0xa03128,u-.082,y+.333,v,.154,.181,.166);
          box(0x245479,u+.082,y+.333,v,.154,.181,.166);
          rod(steel,.012,[u,y+.321,v],[u,y+.546,v]);
        }
      }else if(j===4){
        rod(steel,.015,[u,y+.02,v],[u,y+.537,v]);
        for(const t of [-1,1]){
          rod(gold,.017,[u,y+.25,v],[u+.19*t,y+.431,v]);
          sphere(color,u+.19*t,y+.431,v,.068,.068,.068);
        }
        sphere(0x96543a,u,y+.24,v,.104,.104,.104);
      }else{
        for(const s of [-1,1])rod(iron,.014,[u+s*.134,y+.028,v],[u+s*.134,y+.289,v]);
        rod(color,.214,[u,y+.292,v-.042],[u,y+.292,v+.042]);
        rod(steel,.063,[u,y+.292,v-.07],[u,y+.292,v+.07]);
        for(let n=0;n<8;n++){
          const a=n*Math.PI/4;
          rod(ivory,.013,[u,y+.292,v-side*.048],[u+.199*Math.cos(a),y+.292+.199*Math.sin(a),v-side*.048]);
        }
      }
    }
    const z=v-.364*side;
    const name=['力 学','光 学','热 学','电 磁 学','近 代 物 理'][j];
    panel(sign(name,'#23565b'),x,.705,z,.596,.134,side>0?Math.PI:0);
  }
  const x=-10.52,z=5.597;
  contact(x,0,z,2.77,1.73);
  timber(iron,x,.445,z,1.917,.889,.58);
  board(ash,x,.931,z,2.021,.091,.746);
  for(const i of [-1,1]){
    const a=x+i*.492;
    box(walnut,a,1.019,z,.88,.075,.446);
    if(i<0){
      for(const t of [-1,1]){
        const v=z+.155*t;
        for(const k of [-1,1])rod(gold,.012,[a+.349*k,1.055,v],[a+.349*k,1.663,v]);
        rod(gold,.012,[a-.349,1.663,v],[a+.349,1.663,v]);
        for(let k=-2;k<=2;k++)rod(iron,.003,[a+k*.102,1.65,v],[a+k*.102+(k===2?.183:0),k===2?1.276:1.231,z]);
      }
      for(let k=-2;k<=2;k++)sphere(steel,a+k*.102+(k===2?.183:0),k===2?1.276:1.231,z,.051,.051,.051);
    }else{
      for(const t of [-1,1])rod(iron,.014,[a-.382,1.109,z+t*.112],[a+.381,1.109,z+t*.112]);
      for(const k of [-1,0,1]){
        box(iron,a+.32*k,1.132,z,.092,.054,.304);
        rod(steel,.018,[a+.32*k,1.13,z],[a+.32*k,1.386,z]);
        if(k===0){
          rod(pine,.156,[a-.021,1.441,z],[a+.018,1.441,z]);
          rod(0x83bac2,.13,[a-.022,1.441,z],[a+.021,1.441,z]);
        }else box(k===1?iron:ivory,a+.32*k,1.441,z,.047,.333,.323);
      }
    }
  }
  box(iron,-15.465,.463,4.85,.584,.924,3.96);
  board(ash,-15.455,.944,4.85,.627,.064,4.019);
  for(let i=-1;i<=1;i++){
    picture(kit,-15.88,1.983,4.87+1.12*i,half,
      poster(['光 的 折 射','运 动 与 力','摆 的 周 期'][i+1],'物 理    /    观 察 与 实 验',
        [['改变入射角','记录折射方向','比较两种介质'],['观察小车的运动','标记相等的时间间隔','画出速度变化图'],['保持摆角很小','改变摆线的长度','记录十次全振动']][i+1],i+1));
  }
}

export function buildStudio(kit,r){
  const {box,timber,panel,plant}=kit,h=r.height,side=r.width/2;
  wall(kit,.044,-side,side,h,[[0,r.span,3.296]]);
  wall(kit,16,-side,side,h);
  box(0x948a77,-7.99,-.079,0,16.01,.158,r.width);
  panel(tiles(16,r.width),-8,.001,0,16,r.width,0,-half);
  railCeiling(kit,0,3.83,-side,side,h,1,4);
  railCeiling(kit,3.826,16,-side,2.49,h,4,3,true);
  railCeiling(kit,3.826,16,2.49,side,h,4,2);
  // Keep both lateral openings on the lobby side of the classroom wall.
  for(const z of [-side,side,2.49]){
    const inner=z===2.49;
    for(const [a,b] of inner?[[3.8,16]]:[[-.025,1.38],[3.34,16.025]]){
      const c=-(a+b)/2,w=b-a;
      box(ivory,c,h/2,z,w,h,.133);
      box(pine,c,.119,z,w,.238,.16);
      box(oak,c,.991,z,w,.043,.174);
    }
    if(!inner)box(ivory,-2.36,(h+2.46)/2,z,1.96,h-2.46,.133);
  }
  for(const s of [-1,1])plant(-.719,5.971*s,1.061);
  wall(kit,3.82,-side,side,h,[[-2.35,2.26],[4.84,2.26]]);
  for(const [v,name] of [[-2.35,'录 播 教 室'],[4.84,'物 理 演 示']]){
    openFrame(kit,3.82,v,2.26);
    box(walnut,-3.719,2.862,v,.098,.384,1.67);
    panel(sign(name,'#22444f'),-3.661,2.862,v,1.598,.327,half);
  }
  for(const [v,width] of [[-5.312,3.618],[1.248,4.832],[6.581,1.118]]){
    timber(ash,-3.732,.595,v,.058,1.19,width);
    timber(walnut,-3.68,1.165,v,.084,.064,width);
  }
  const hero=surface(1024,398,(c,w,h)=>{
    c.fillStyle='#1f3e4d';c.fillRect(0,0,w,h);
    c.fillStyle='#f7edd3';c.font='bold 81px "Noto Serif CJK SC",serif';c.fillText('观 察 与 实 验',70,156);
    c.font='32px "Noto Sans CJK SC",sans-serif';c.fillStyle='#e6be82';c.fillText('物 理     /     科 学 探 究',72,234);
    for(let j=0;j<8;j++){
      c.beginPath();c.ellipse(786,205,162,54,j*.39,0,2*Math.PI);
      c.strokeStyle='#b5d9d9';c.lineWidth=2;c.stroke();
    }
    c.fillStyle='#e0ac58';c.beginPath();c.arc(786,205,21,0,Math.PI*2);c.fill();
  });
  picture(kit,-3.667,2.132,1.268,half,hero,3.4,1.337);
  lecture(kit);science(kit);
}
