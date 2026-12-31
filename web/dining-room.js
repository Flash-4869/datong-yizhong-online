import {flight,passage,table,lineUp} from './buildings/dining.js?v=46';
import {lunchTables,serviceWindows,benchX,benchZ} from './commons-layout.js?v=47';
import {surface,randomStream} from './classroom-kit.js?v=42';
import {sign,tiles} from './classroom-art.js?v=47';
import {wayThrough} from './room-craft.js?v=47';
import {buildStair,upperRoom,columnCover,returnStation,serviceShutter} from './meal-wing.js?v=47';

const half=Math.PI/2,china=0xe9e7dc,oak=0xc18a52,iron=0x435354;
const steel=0xaeb8b6,base=0x526962,teal=0x285951,brass=0xd5ab63;
const foodColors=['#a54a2b','#19635a','#88402e','#275364'];
const windows=['刀 削 面','家 常 菜','米 饭','热 汤'];

function menu(i){
  const notes=[
    ['刀削面','西红柿鸡蛋面','素卤面'],['炒青菜','土豆烧牛肉','西红柿炒蛋'],
    ['大米饭','小米饭','杂粮饭'],['紫菜蛋花汤','小米粥','蔬菜汤']
  ];
  return surface(640,480,c=>{
    c.fillStyle='#f5e9cf';c.fillRect(0,0,640,480);
    c.fillStyle=foodColors[i];c.fillRect(0,0,640,94);
    c.font='bold 46px "Noto Sans CJK SC", sans-serif';c.fillStyle='#fffadd';
    c.fillText('今日供应',43,66);
    notes[i].forEach((name,j)=>{
      const y=184+101*j;
      c.fillStyle=foodColors[i];c.fillRect(51,y-31,19,19);
      c.fillStyle='#39362e';c.fillText(name,115,y);
      c.fillStyle='#caad86';c.fillRect(53,y+31,538,3);
    });
  });
}

function servingSign(i){
  const color=foodColors[i];
  return surface(1280,224,c=>{
    c.fillStyle=color;c.fillRect(0,0,1280,224);
    c.fillStyle='#f7db9b';c.fillRect(13,12,1254,3);c.fillRect(13,209,1254,3);
    c.fillStyle='#fcecc7';c.font='bold 97px serif';c.fillText('0'+(i+1),70,146);
    c.fillRect(241,54,2,119);
    c.textAlign='center';c.font='bold 119px "Noto Serif CJK SC", serif';c.fillText(windows[i],672,152);
    // Bowl, chopsticks and curls of steam.
    c.beginPath();c.arc(1101,101,69,0,Math.PI);c.fill();
    c.fillRect(1052,165,95,9);
    for(let j=0;j<3;j++){
      c.beginPath();const x=1073+25*j;c.moveTo(x,84);
      c.bezierCurveTo(x+13,67,x-17,62,x+7,42);
      c.strokeStyle='#f9d386';c.lineWidth=7;c.stroke();
    }
    for(let j=0;j<2;j++){
      c.beginPath();c.moveTo(1128+j*11,122);c.lineTo(1188+j*17,48);
      c.strokeStyle='#fff2bb';c.lineWidth=6;c.stroke();
    }
  });
}

function roomShell(kit,{depth:d,height:h}){
  const {box,timber,rod,glass,panel,light,plant}=kit;
  const halfWidth=-flight.south-.007;
  box(base,-d/2,-.092,0,d,.178,halfWidth*2);
  panel(tiles(d,halfWidth*2),-d/2,0,0,d,halfWidth*2,0,-half);
  box(0xeee8d8,-d/2,h+.052,0,d,.109,halfWidth*2);
  for(const s of [-1,1]){
    const z=s*halfWidth;
    const door=s>0?passage:flight.lower;
    for(const [a,b] of [[0,door.d-door.w/2],[door.d+door.w/2,d]]){
      const u=-(a+b)*.5,len=b-a;
      box(china,u,h/2,z,len,h,.16);
      box(0xa7bcb1,u,.558,z,len,1.116,.188);
      box(oak,u,1.139,z,len,.093,.231);
      box(base,u,.106,z,len,.207,.237);
    }
    if(s<0)box(china,-door.d,(h+2.95)/2,z,door.w+.004,h-2.95,.16);
    else{
      box(china,-door.d,(h+2.51)/2,z,door.w,h-2.51,.16);
      wayThrough(kit,'z',z,-door.d,door.w,-1,'南门 ↗   西区 →','← 打饭窗口   楼梯 ↗','#22564b');
    }
    box(base,-10.43,.002,s*1.579,16.61,.003,.054);
    box(brass,-10.43,.002,s*1.626,16.61,.003,.026);
    for(let i=0;i<6;i++){
      const x=-1.827-i*3.436;
      if(s>0&&Math.abs(x+door.d)<door.w/2)continue;
      timber(oak,x,2.491,z-s*.095,.243,h,.156);
      box(teal,x,.599,z-s*.113,.248,1.199,.165);
    }
    // Side returns join the curtain wall to the original brick shell.
    for(const [v,len] of [[5.366,1.447],[11.712,1.059]]){
      box(china,-.876,h/2,s*v,.206,h,len);
      box(base,-.876,.513,s*v,.233,1.033,len);
    }
    const v=s*8.759;
    glass(-.73,2.509,v,.011,3.69,4.824);
    for(let i=-2;i<=2;i++)box(iron,-.729,2.453,v+1.199*i,.124,3.743,.068);
    for(const y of [.614,1.548,3.354,4.265])box(iron,-.73,y,v,.126,.07,4.868);
    for(const y of [.298,4.638])box(china,-.88,y,v,.198,.714,5.542);
    box(0xc3c5ba,-.787,.619,v,.563,.173,5.089);
    for(const k of [-1,1])box(china,-.788,2.389,v+k*2.486,.336,3.829,.187);
    box(steel,-.388,2.316,s*4.645,.899,4.617,.092);

    plant(-2.071,5.047*s,1.18);
    plant(-2.042,11.244*s,1.27);
    plant(-17.811,11.409*s,.93);
  }
  box(china,-.427,4.715,0,.87,.566,9.47);
  // A suspended acoustic grid and pendant lights scaled to the table rows.
  for(let j=0;j<18;j++){
    const x=-.527-1.217*j;
    box(0xbaaf9b,x,h-.02,0,.022,.044,24.3);
  }
  for(let j=-9;j<=9;j++)box(0xbaaf9b,-d*.5,h-.021,1.218*j,d,.041,.019);
  for(const x of [-3.011,-7.94,-11.424,-15.431]){
    box(china,x,h-.106,0,.286,.261,24.3);
    for(const z of [-8.898,-4.446,0,4.446,8.898]){
      for(const s of [-1,1])rod(iron,.009,[x,3.975,z+s*1.036],[x,h-.128,z+s*1.036]);
      box(iron,x,3.921,z,.314,.158,2.761);
      light(x,3.849,z,.287,.051,2.714);
      for(const s of [-1,1])box(oak,x+.163*s,3.928,z,.019,.128,2.751);
    }
  }
  const phrases=['光 盘 行 动','爱 惜 粮 食','按 需 取 餐','文 明 就 餐'];
  for(let i=0;i<4;i++){
    const x=-3.58-i*3.429,map=sign(phrases[i],foodColors[i]);
    if(i===0)continue;
    box(oak,x,2.234,-12.058,2.703,.749,.091);
    panel(map,x,2.234,-12.004,2.608,.639);
  }
}

// Visible in the 2022 dining report: light counter fronts, divided glass,
// green vertical panels and pole displays. No real account data or payments.
function windowEquipment({box,round,metal,rod,panel,stage,contact},open,notice,z){
  const frame=0x394348,alloy=0xb5c2c3;
  // A fixed receiver post and a display on the public side of the screen.
  const v=z-.89;
  contact(-19.118,1.038,v,.302,.291);
  metal(frame,-19.122,1.057,v,.242,.04,.271);
  rod(steel,.044,[-19.143,1.071,v],[-19.143,1.136,v]);
  rod(frame,.026,[-19.143,1.072,v],[-19.143,1.555,v]);
  rod(alloy,.032,[-19.143,1.337,v],[-19.143,1.386,v]);
  round(frame,-19.107,1.536,v,.093,.233,.356,0,0,-.074);
  box(0x19272c,-19.052,1.536,v,.021,.194,.312,0,0,-.074);
  stage('meal',()=>{
    panel(open,-19.039,1.536,v,.304,.184,half,.074);
    box(0x8ae7ac,-19.044,1.437,v+.131,.008,.005,.019);
  });
  box(frame,-19.098,1.124,v,.155,.112,.174,0,0,-.32);
  box(0x527577,-19.052,1.172,v,.094,.009,.138,0,0,-.32);
  for(const side of [-1,1]){
    const t=z+1.665*side;
    // Sliding window rails, offset panes and latches.
    metal(alloy,-19.248,1.895,t,.058,1.029,.04);
    metal(alloy,-19.22,1.764,t,.032,.048,.124);
    metal(frame,-19.202,1.729,t-.03*side,.024,.103,.013);
    metal(steel,-19.248,1.271,t,.108,.188,.099);
  }
  metal(alloy,-19.259,2.372,z,.084,.04,3.355);
  metal(alloy,-19.264,1.301,z,.091,.032,3.37);
  metal(0x586269,-19.239,1.318,z,.008,.009,3.36);
  const u=z-2.125;
  box(china,-19.23,1.875,u,.082,1.499,.733);
  panel(notice,-19.185,1.875,u,.694,1.45,half);
}

function windowSigns(){
  const open=surface(384,224,(c,w,h)=>{
    c.fillStyle='#eaf6fa';c.fillRect(0,0,w,h);
    c.fillStyle='#237162';c.fillRect(0,0,w,59);
    c.textAlign='center';c.font='bold 34px "Noto Sans CJK SC", "PingFang SC", sans-serif';c.fillStyle='#ffffff';
    c.fillText('学生餐厅',w/2,41);
    c.fillStyle='#214953';c.font='bold 52px "Noto Sans CJK SC", "PingFang SC", sans-serif';
    c.fillText('请 刷 卡',w/2,140);
    c.fillStyle='#41877e';c.fillRect(78,178,228,5);
  });
  const notice=surface(288,600,(c,w,h)=>{
    c.fillStyle='#469277';c.fillRect(0,0,w,h);
    c.strokeStyle='#e0e4c4';c.lineWidth=3;c.strokeRect(11,11,w-22,h-22);
    c.font='bold 43px "Noto Serif CJK SC", serif';c.fillStyle='#fff5d9';c.textAlign='center';
    ['一粥一饭来之不易','按需取餐珍惜粮食'].forEach((line,i)=>{
      [...line].forEach((glyph,j)=>c.fillText(glyph,189-90*i,88+j*65));
    });
  });
  return {open,notice};
}

function foodTrays({metal,rod,disc,sphere,box,round},z,i){
  const rng=randomStream((i+1)*757);
  for(let j=0;j<6;j++){
    const v=z+(j-2.5)*.495,x=-19.581;
    const dish=(i+j)%4;
    // Rolled stainless rim around a recessed pan and a separate ladle.
    round(iron,x,1.067,v,.479,.053,.399);
    round(0xb2bebe,x,1.091,v,.486,.027,.404);
    round(0x596664,x,1.102,v,.449,.019,.367);
    round([0xa16935,0x486541,0xd7c7a2,0xb05324][dish],x,1.111,v,.41,.009,.339);
    const tint=[[0xb46126,0xd59e53,0x784326],[0x508139,0x94b658,0xd2d889],
      [0xeee4c9,0xfcf4dc,0xe5d8be],[0xad4221,0xd0792c,0xf1c762]][dish];
    for(let k=0;k<28;k++){
      const a=x+(rng()-.5)*.346,b=v+(rng()-.5)*.289;
      const hue=tint[k%3],y=1.117+rng()*.012;
      if(dish===0)box(hue,a,y,b,.039,.032,.046,0,k*2.4,.18);
      else sphere(hue,a,y,b,.04,.01+rng()*.013,.018+rng()*.012,0,k*2.4);
    }
    disc(steel,x+.024,1.128,v,.064,.026,.054);
    rod(steel,.009,[x+.025,1.135,v],[x-.134,1.338,v+.083]);
    rod(0x454d50,.015,[x-.124,1.328,v+.08],[x-.173,1.392,v+.108]);
    metal(steel,x+.244,1.071,v,.011,.048,.145);
  }
}

function counter(kit){
  const {box,timber,rod,panel,contact,glass,light,sphere}=kit;
  const steelBlue=0x728685,{open,notice}=windowSigns();
  box(0xa3afaa,-21.566,2.545,0,.197,5.095,24.34);
  // Tiled prep wall and an open shelf behind each staffed-width counter.
  for(let i=0;i<10;i++)box(0x88978e,-21.451,.391+i*.291,0,.013,.013,23.851);
  for(let i=0;i<45;i++)box(0x88978e,-21.452,1.557,(i-22)*.557,.014,3.114,.009);
  box(0xe5dfc5,-19.757,.504,0,1.184,1.008,23.057);
  box(steel,-19.709,.979,0,1.472,.116,23.316);
  box(iron,-19.132,.097,0,.088,.194,23.04);
  for(let j=0;j<144;j++)timber(0xe0b874,-19.149,.441,(j-71.5)*.16,.047,.471,.129);
  for(const y of [.206,.686,.904])kit.metal(steel,-19.123,y,0,.081,.034,23.044);
  box(china,-19.119,.798,0,.091,.18,23.046);
  for(let j=0;j<=48;j++)box(0xb6b8ad,-19.072,.798,(j-24)*.476,.008,.181,.009);
  // Pale, divided fanlights over a stainless serving counter.
  box(0xc0d3cb,-19.973,3.629,0,2.74,2.18,23.653);
  glass(-18.559,3.629,0,.041,2.185,23.626);
  for(let j=-10;j<=10;j++)box(steel,-18.529,3.651,j*1.164,.112,2.232,.057);
  for(const y of [2.707,3.915,4.62])box(china,-18.525,y,0,.115,.059,23.713);
  box(teal,-18.658,2.555,0,.321,.095,23.704);
  box(steel,-19.885,2.459,0,2.812,.143,23.574);
  box(steel,-18.644,4.798,0,.406,.166,23.735);
  for(let j=0;j<5;j++){
    const z=(j-2)*5.3;
    box(china,-19.623,1.659,z,.633,2.668,.985);
    box(0x657b70,-19.641,.657,z,.652,1.313,.993);
    box(steel,-19.52,1.991,z,.458,1.309,1.014);
  }
  for(const [i,z] of serviceWindows.entries()){
    const col=foodColors[i];
    box(col,-18.458,3.301,z,.171,.797,4.172);
    panel(servingSign(i),-18.366,3.301,z,4.111,.746,half);
    box(iron,-19.215,1.894,z+2.224,.084,.608,.849);
    panel(menu(i),-19.17,1.894,z+2.224,.784,.565,half);
    serviceShutter(kit,-19.379,z,3.262,2.434);
    kit.stage('meal',()=>light(-19.764,2.37,z,.238,.055,3.77));
    light(-18.499,4.563,z,.052,.025,4.847);
    box(steel,-21.027,.798,z,.773,1.552,4.219);
    box(steelBlue,-21.009,1.604,z,.818,.074,4.248);
    for(let j=0;j<7;j++){
      const v=z+(j-3)*.526;
      for(let k=0;k<3+j%3;k++){
        const y=1.653+k*.05;
        rod(0xddddcc,.136,[-20.957,y,v],[-20.957,y+.045,v]);
        rod(0x6b8b88,.137,[-20.957,y+.044,v],[-20.957,y+.049,v]);
      }
    }
    glass(-19.296,1.849,z,.019,1.073,3.326);
    box(steel,-19.294,1.303,z,.043,.036,3.396);
    for(const s of [-1,1]){
      const v=z+s*1.679;
      box(steel,-19.29,1.691,v,.052,1.351,.052);
      // Waist-high guide rails leave each window independently accessible.
      const u=z+lineUp.side*s;
      for(const x of [-lineUp.start,-17.012,-lineUp.end]){
        contact(x,0,u,.373,.344);
        rod(steelBlue,.126,[x,.003,u],[x,.042,u]);
        rod(steel,.038,[x,.035,u],[x,.953,u]);
        sphere(steel,x,.95,u,.043,.043,.043);
      }
      for(const y of [.461,.949])rod(steel,.032,[-lineUp.start,y,u],[-lineUp.end,y,u]);
      for(let j=0;j<=6;j++){
        const x=-15.753-j*.408;
        box(j%2?0xeee0b4:0xb08c5b,x,.003,u,.376,.004,.064);
      }
    }
    windowEquipment(kit,open,notice,z);
    kit.stage('meal',()=>foodTrays(kit,z,i));
  }
}


function tableware(kit){
  const rand=randomStream(37011);
  const {box,rod,round,sphere,contact}=kit;
  function noodleBowl(x,z){
    contact(x,.775,z,.386,.386);
    const y=.779;
    for(let i=0;i<5;i++)rod(i===3?0x497678:china,.061+.01*i,[x,y+i*.019,z],[x,y+.021+i*.019,z]);
    rod(0xc6772f,.09,[x,.873,z],[x,.879,z]);
    for(let j=0;j<8;j++){
      const a=j*2.4;
      sphere(j%3?0xffd987:0x649552,x+Math.sin(a)*.037,.883,z+Math.cos(a)*.049,.011,.008,.026,0,a);
    }
  }
  return (x,z,variant,s)=>{
    contact(x,.775,z,.431,.534);
    round(steel,x,.782,z,.268,.015,.387);
    round(0x73878a,x,.79,z,.243,.007,.36);
    if(variant===0)noodleBowl(x,z);
    else if(variant===1&&s<0){
      rod(china,.134,[x,.794,z],[x,.818,z]);
      rod(0xdddacb,.12,[x,.818,z],[x,.823,z]);
      for(let j=0;j<26;j++){
        const a=j*2.401,r=.013+.081*rand();
        sphere([0xcd7146,0xe7b85e,0xfff1ce,0x6e9549][j%4],x+Math.cos(a)*r,.828+rand()*.024,z+Math.sin(a)*r,
          .024,.014,.027,0,a);
      }
    }
    else{
      const v=z+s*.079;
      round(0xbccbc6,x,.798,v,.239,.024,.186);
      round(0x718a87,x,.808,v,.214,.016,.167);
      for(let j=0;j<5;j++){
        const a=j*2.38;
        sphere(0xf0e8d8,x+.041*Math.sin(a),.824,v+.029*Math.cos(a),.049,.027,.041);
      }
      for(const k of [-1,1]){
        const u=x+k*.061;
        round(0xbfc9c7,u,.8,z-s*.106,.116,.019,.134);
        round(0x718a87,u,.812,z-s*.106,.097,.011,.113);
        for(let j=0;j<9;j++){
          const c=k===1?[0x608f45,0x91ae57,0x537343]:[0xd59b4e,0xad5831,0xe5aa51];
          box(c[j%3],u+(rand()-.5)*.073,.823+rand()*.018,z-s*.111+(rand()-.5)*.078,.031,.021,.026,0,j*2.4);
        }
      }
    }
    for(const j of [0,1]){
      const u=x+s*(.153+j*.014);
      rod(0x9e6636,.0035,[u,.78,z-.095],[u+s*.007,.78,z+.146]);
    }
  };
}

function tables(kit,list=lunchTables){
  const {rod,disc,round,box,contact}=kit,serve=tableware(kit);
  list.forEach(({x,z},i)=>{
    contact(x,0,z,2.784,2.35);
    // White laminate, four orange round seats, grey triangular bracing.
    box(iron,x,.674,z,.31,.093,1.452);
    round(0xbabeb9,x,.729,z,table.w-.005,.055,table.d);
    round(0xfffdf8,x,.751,z,table.w,.046,table.d);
    for(const s of [-1,1]){
      const v=z+s*benchZ;
      kit.metal(0x515965,x,.114,v,1.627,.072,.079);
      rod(steel,.046,[x,.125,v],[x,.703,v]);
      for(const k of [-1,1]){
        const u=x+benchX*k;
        box(0x343c43,u,.036,v,.157,.07,.093);
        kit.metal(steel,u,.074,v,.158,.015,.095);
        contact(u,0,v,.394,.278);
        rod(iron,.036,[u,.108,v],[u,.409,v]);
        const a=[x+k*.55,.117,v],b=[x+k*.197,.691,v];
        kit.metal(0x515965,(a[0]+b[0])/2,.404,v,.069,.681,.079,0,0,.552*k);
        for(const side of [-1,1]){
          const w=v+side*.041;
          rod(steel,.014,[x+k*.55,.136,w],[x+k*.55,.136,w+side*.007]);
          rod(steel,.014,[x+k*.215,.659,w],[x+k*.215,.659,w+side*.007]);
        }
        disc(iron,u,.391,v,.132,.052,.132);
        disc(0xc45216,u,.417,v,.216,.031,.216);
        disc(i%3?0xf58218:0xe97219,u,.447,v,table.r,.046,table.r);
        disc(0xff9833,u,.467,v,.217,.013,.217);
        disc(0xf98c22,u,.473,v,.206,.006,.206);
        if((i*11+s*5+k*3)%5===0||i===3&&k>0)kit.stage('meal',()=>serve(x+.198*k,v,(i+3+s)%3,k));
      }
    }
    if(i%3!==1){
      box(0x516b65,x,.815,z,.119,.079,.196);
      box(china,x,.861,z,.078,.029,.102,0,0,.082);
      contact(x,.775,z,.211,.293);
    }
    if(i%4===2)rod(0x879895,.041,[x-.094,.775,z-.176],[x-.094,.902,z-.176]);
  });
}

export function buildCanteen(kit,room){
  roomShell(kit,room);
  counter(kit);
  tables(kit);
  // Directly join the table ends on both sides. Preserve the aisle next to
  // every stool and the walking path used by the existing lunch animation.
  for(const x of [-6.18,-9.67,-13.16])for(const t of [-1,1]){
    const z=t*7.165;
    kit.box(iron,x,.664,z,.223,.118,1.532);
    kit.box(0xf4f4ee,x,.739,z,.874,.071,1.187);
    if(x!==-9.67)columnCover(kit,x,z,room.height);
  }
  returnStation(kit);
  buildStair(kit);
}

export function buildUpperCanteen(kit){
  upperRoom(kit,tables);
}
