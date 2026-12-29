import {surface,randomStream} from './classroom-kit.js?v=42';

const half=Math.PI/2;
const ink=0x293845,linen=0xf8edd5,metal=0x929d99;
const books=[['数 学','#225152'],['语 文','#ae5134'],['地 理','#3b6f84'],['物 理','#203e64'],
  ['英 语','#82414a'],['化 学','#55724c'],['历 史','#b37f47'],['生 物','#3c6d68']];

let titles;
function spineArt(){
  titles??=books.map(([label,color])=>surface(52,448,c=>{
    c.fillStyle=color;c.fillRect(0,0,52,448);
    c.fillStyle='#f7edcc';c.fillRect(0,45,52,202);
    c.fillRect(0,19,52,3);c.fillRect(0,420,52,4);
    c.font='bold 34px "Noto Serif CJK SC", serif';c.textAlign='center';
    c.fillStyle=color;
    c.fillText(label[0],26,113);c.fillText(label.at(-1),26,163);
    c.fillStyle='#fff4db';c.font='bold 24px serif';
    c.fillText('笔',26,345);c.fillText('记',26,376);
    c.fillStyle='#00000031';c.fillRect(43,0,9,448);
  }));
  return titles;
}

// Small desk accessories share a set of printed spines across all lessons.
export function studyProps({box,round,rod,panel,contact},variant){
  const next=randomStream(3256+variant*747),titles=spineArt();
  function files(x,y,z){
    contact(x,y,z,.279,.364);
    box(ink,x,y+.004,z,.17,.006,.214);
    for(const s of [-1,1]){
      const v=z+s*.105;
      box(ink,x-.011,y+.084,v,.147,.166,.004);
      box(0x476576,x-.009,y+.086,v+s*.003,.125,.131,.002);
    }
    let v=z-.102;
    for(let i=0;i<8;i++){
      const t=.018+.01*next(),h=.212+next()*.071;
      if(v+t>z+.101)break;
      const n=(i+Math.floor(next()*books.length))%books.length;
      const cx=x+(next()-.5)*.027,cy=y+.007+h/2;
      box(linen,cx,cy,v+t/2,.169,h-.004,t-.003);
      for(const dz of [.001,t-.001])box(books[n][1],cx,cy,v+dz,.178,h,.002);
      box(books[n][1],cx+.088,cy,v+t/2,.005,h,t);
      panel(titles[n],cx+.0912,cy,v+t/2,t,h,half);
      if(next()>.6)box(0xf6b467,cx+.036,cy+h/2,v+t/2,.025,.023,.001);
      v+=t+.002;
    }
  }
  function stationery(x,z,index){
    if(index%4===2){
      // A milled ruler with 5 mm subdivisions, paper sleeve and eraser.
      const cx=x+.063,v=z-.062;
      contact(cx,.76,v,.059,.231);
      box(0xc3b79c,cx,.764,v,.036,.006,.173);
      for(let i=0;i<=30;i++){
        const len=i%2?.007:.012;
        box(ink,cx-.017+len/2,.7672,v-.075+i*.005,len,.0005,.00065);
      }
      round(linen,x-.014,.769,z-.102,.029,.017,.052,0,.19);
      box(0x2d6c73,x-.014,.769,z-.104,.03,.018,.032,0,.19);
    }
    if(index%5===2){
      const v=z-.237;
      contact(x+.12,.76,v,.129,.126);
      for(let i=0;i<3;i++)box([0xe4a579,0x9fc7bd,0xffdd89][i],x+.122,.764+i*.006,v,.073,.006,.073,0,.12);
      for(let i=0;i<3;i++)box(0x9a6b4c,x+.103+i*.008,.7792,v-.003,.002,.0005,.041-i*.006,0,.12);
    }
    if(index%7===0){
      const u=x-.125,v=z+.014;
      rod(0x51626a,.034,[u,.761,v],[u,.863,v]);
      for(let i=0;i<6;i++){
        const a=i*2.4,dx=Math.sin(a),dz=Math.cos(a),y=.902+next()*.054;
        rod([0x9b3a30,ink,linen,0xcf8538][i%4],.0045,[u,.768,v],[u+dx*.04,y,v+dz*.04]);
        rod(metal,.0049,[u+dx*.04,y-.008,v+dz*.04],[u+dx*.04,y,v+dz*.04]);
      }
    }
  }
  function satchel(x,z,side,edge,color){
    // Keep the pack below the tabletop, outside the pair and clear of a
    // moving chair. Even the front pocket stays within the .495 m collider.
    const v=d=>z+(edge+d)*side,zip=0x263240;
    box(metal,x,.641,v(-.032),.042,.081,.023);
    rod(metal,.007,[x,.615,v(-.032)],[x,.615,v(.044)]);
    rod(metal,.007,[x,.615,v(.044)],[x,.65,v(.044)]);
    for(const k of [-1,1]){
      rod(zip,.013,[x,.632,v(.025)],[x+.069*k,.525,v(.032)]);
      round(zip,x+.081*k,.346,v(.018),.045,.324,.035);
    }
    round(color,x,.334,v(.076),.295,.397,.115);
    round(zip,x,.338,v(.107),.298,.387,.008);
    round(color,x,.277,v(.14),.262,.195,.043);
    box(zip,x,.329,v(.163),.219,.006,.004);
    box(0xe7dabb,x,.276,v(.163),.093,.042,.005);
    rod(metal,.005,[x+.077,.331,v(.164)],[x+.068,.294,v(.162)]);
    for(const k of [-1,1])box(0xa79375,x+k*.103,.445,v(.138),.017,.103,.008);
  }
  function bookBag(x,z,side,tint,edge){
    // A textile tote supported by the hook under the desktop. Keep it on
    // the outer edge of a pair of desks so it never touches the next chair.
    const v=z+(edge+.026)*side,hook=z+(edge-.036)*side;
    box(metal,x,.626,hook,.04,.056,.019);
    rod(metal,.006,[x,.604,hook],[x,.604,v]);
    rod(metal,.006,[x,.604,v],[x,.638,v]);
    for(const s of [-1,1]){
      rod(tint,.008,[x,.622,v-.008*side],[x+.081*s,.413,v+.034*s]);
      rod(tint,.008,[x,.622,v-.008*side],[x+.081*s,.413,v-.034*s]);
    }
    round(tint,x,.263,v,.24,.306,.084,0,0,.013*side);
    round(0xe5d6ae,x,.419,v,.209,.031,.048,0,0,.013*side);
    box(0x847359,x,.433,v,.174,.009,.008);
    for(const s of [-1,1])box(0x223241,x+.078*s,.259,v+.039*side,.017,.287,.011);
    round(0xc8ba94,x,.272,v+.044*side,.099,.044,.006);
  }
  return {files,stationery,satchel,bookBag};
}

// Original, anonymous classroom notices. No actual student roster or timetable.
export function rota(){
  return surface(608,728,(c,w,h)=>{
    c.fillStyle='#e9e0cc';c.fillRect(0,0,w,h);
    c.fillStyle='#135951';c.fillRect(19,18,570,142);
    c.fillStyle='#fff6dd';c.font='bold 62px "Noto Serif CJK SC", serif';
    c.fillText('本 周 值 日',61,114);
    c.font='bold 30px "Noto Sans CJK SC", sans-serif';c.fillStyle='#27574e';c.textAlign='center';
    const labels=['星期','黑板','地面','门窗','整理'];
    for(let i=0;i<6;i++){
      c.fillStyle=i===0?'#d4a662':i%2?'#fffcf0':'#e9f0e9';
      c.fillRect(25,183+i*71,558,70);
      for(let j=0;j<5;j++){
        c.fillStyle='#293e3d';
        c.fillText(i===0?labels[j]:j===0?'周'+'一二三四五'[i-1]:'一二三四五'[(i+j-2)%5]+'组',81+j*111,230+i*71);
      }
    }
    c.font='28px "Noto Sans CJK SC", sans-serif';c.fillStyle='#795645';c.fillText('离开教室前请关灯、关窗',304,674);
  });
}

export function chalkTools({box,rod,sphere,contact}){
  const next=randomStream(135);
  // Felt eraser rail with brass end stops, used chalk and a fine dusting.
  for(let i=0;i<96;i++){
    const x=1.325+.072*next(),z=62.34+4.33*next(),r=.0015+next()*.004;
    sphere(i%7?0xe9e4d8:0xedc475,x,.992,z,r,.0018,r*1.6);
  }
  for(const s of [-1,1])box(metal,1.334,.994,64.5+s*2.277,.152,.038,.022);
  for(let i=0;i<7;i++){
    const x=1.329+next()*.052,z=64.09+next()*.48;
    rod([0xc8e3e9,0xfcdb85,linen][i%3],.006,[x,.998,z],[x-.009,.998,z+.03+next()*.063]);
  }
  // Timber set square and metre rule hung on two pegs beside the board.
  const wood=0xc48c4e;
  rod(metal,.011,[1.165,1.997,61.661],[1.246,1.997,61.661]);
  box(wood,1.215,1.636,61.654,.014,.82,.077);
  for(let i=0;i<40;i++)box(ink,1.223,1.253+i*.0196,61.683,.002,.002,i%5?.013:.026);
  rod(metal,.012,[1.165,1.973,62.132],[1.248,1.973,62.132]);
  box(wood,1.214,1.67,62.117,.019,.662,.051);
  box(wood,1.214,1.364,61.947,.019,.051,.379);
  box(wood,1.214,1.67,61.948,.019,.716,.044,.517);
  // Switches and cable duct clear the open door.
  box(0xaca490,1.184,1.303,61.05,.022,.198,.302);
  for(let i=-1;i<=1;i++)box(linen,1.204,1.31,61.05+i*.087,.027,.126,.07);
  box(linen,1.185,2.245,61.056,.018,1.69,.038);
  contact(2.173,1.012,64.28,.54,.76);
  contact(2.082,1.012,65,.39,.265);
}

// A ceiling projector and a retracted screen leave the chalkwork visible.
// Cable paths, lens centre, bracket and ventilation slots are independent parts.
export function teachingRig({box,rod,round,sphere}){
  const x=4.337,z=64.5;
  box(0xd3d0be,2.779,3.047,z+.131,3.186,.035,.062);
  box(0xb6b3a3,x,3.032,z+.054,.208,.054,.273);
  for(const s of [-1,1])for(const k of [-1,1]){
    rod(ink,.009,[x+.074*s,2.991,z+.054+.093*k],[x+.074*s,3.027,z+.054+.093*k]);
  }
  rod(ink,.023,[x,2.661,z],[x,3.016,z]);
  rod(metal,.032,[x,2.723,z],[x,2.914,z]);
  rod(0x303337,.012,[x,2.989,z+.108],[x,2.916,z+.052]);
  rod(ink,.011,[x,2.917,z+.052],[x+.047,2.677,z+.045]);
  rod(ink,.011,[x+.047,2.677,z+.045],[x+.145,2.618,z+.069]);
  box(ink,x,2.665,z,.218,.027,.381);
  round(0xd6d8d2,x,2.594,z,.304,.143,.437,0,0,.067);
  round(linen,x,2.551,z,.314,.051,.441,0,0,.067);
  for(let i=0;i<14;i++){
    box(0x506063,x+.162,2.617,z-.154+i*.021,.011,.057,.011,0,0,.067);
    box(0x5a6468,x-.122+i*.017,2.591,z+.217,.009,.068,.011,0,0,.067);
  }
  rod(ink,.067,[x-.145,2.581,z-.087],[x-.188,2.571,z-.087]);
  rod(metal,.058,[x-.184,2.571,z-.087],[x-.197,2.569,z-.087]);
  rod(0x224863,.049,[x-.197,2.569,z-.087],[x-.207,2.567,z-.087]);
  sphere(0x92b5b4,x-.206,2.565,z-.087,.011,.031,.031);
  box(0x288b63,x+.165,2.588,z-.177,.011,.017,.014);
  for(const s of [-1,1]){
    rod(ink,.01,[1.308,2.471,z+1.511*s],[1.205,2.538,z+1.511*s]);
    box(ink,1.349,2.462,z+s*1.593,.123,.114,.047);
  }
  rod(0xe9e7dd,.056,[1.348,2.463,z-1.573],[1.348,2.463,z+1.573]);
  rod(metal,.017,[1.371,2.398,z-1.534],[1.371,2.398,z+1.534]);
  rod(ink,.004,[1.387,2.42,z+1.563],[1.387,2.003,z+1.563]);
  sphere(ink,1.388,1.997,z+1.563,.009,.019,.009);
  // Conduits continue to the power rail above both blackboard speakers.
  for(const v of [61.714,67.286]){
    box(0xd6d5ca,1.188,2.863,v,.027,.389,.047);
    box(0x929a99,1.22,2.719,v,.115,.051,.213);
  }
}
