import {studyProps,teachingRig} from './study-props.js?v=34';
import {desks} from './classroom-layout.js?v=30';
import {randomStream} from './classroom-kit.js?v=34';
import {exercise,subjects,sign,textbooks} from './classroom-art.js?v=34';

const graphite=0x344448,steel=0x7d9195,cream=0xe6ded1;
const spines=[0x364d67,0xaccacc,0x397c77,0xb95b3e,0xc8924f,0xf3dcad,0x699ca6];
const bags=[0x23334d,0x33453e,0x923c36,0x2e4659,0x443846,0x716158];
const half=Math.PI/2;

export function furnish(kit,variant=0){
  const {box,round,board,rod,panel,sphere,contact,metal,upholstery}=kit;
  const {files,stationery,satchel,bookBag}=studyProps(kit,variant);
  const woven=[[0x3f628b,0x5278a5,0x4d698c,0x385578],[0x305075,0x3b6996,0x4c7394,0x375e88],
    [0x576c8c,0x456383,0x4a678f,0x5d7e99]][variant%3];
  const next=randomStream(3956+variant*793),page=exercise(variant),books=textbooks(),title=sign(subjects[variant],'#447778');
  const pick=xs=>xs[Math.floor(next()*xs.length)];

  function stack(x,y,z,n){
    for(let i=0;i<n;i++){
      const cover=pick(spines),height=.015+.022*next(),r=(next()-.5)*.23;
      x+=.015*next()-.0075;
      box(cream,x,y+height/2,z,.24,height-.004,.174,0,r);
      for(const offset of [.001,height-.001])box(cover,x,y+offset,z,.244,.002,.178,0,r);
      box(cover,x-.087*Math.sin(r),y+height/2,z-.087*Math.cos(r),.244,height,.005,0,r);
      y+=height;
      if(i===n-1)panel(books[Math.abs(Math.round(5*x+17*z))%books.length],x,y+.0007,z,.177,.243,half+r,-half);
    }
  }

  function desk({x,z},i){
    const tone=pick([0xe7c28c,0xeac68e,0xe4b988,0xf1cd99]);
    // 600 × 450 top, 760 writing height, 440 seat height (millimetres).
    box(0x677c80,x,.708,z,.427,.058,.582);
    const cloth=(i*7+Math.floor(i/6)*3+variant*4)%11<4+variant%4;
    board(tone,x,cloth?.7415:.744,z,.45,cloth?.027:.032,.6);
    board(0xb48659,x,.726,z,.449,.008,.598);
    if(cloth){
      const tint=woven[(i+variant)%4];
      upholstery(tint,x,.757,z,.453,.006,.603);
      for(const s of [-1,1]){
        upholstery(tint,x+.224*s,.735,z,.008,.048,.593);
        upholstery(tint,x,.735,z+s*.301,.441,.047,.007);
        box(0x95acc0,x+.219*s,.7602,z,.001,.0004,.554);
        box(0x95acc0,x,.7602,z+s*.287,.434,.0004,.001);
      }
      box(0xe3ddd2,x+.2278,.734,z-.229,.001,.017,.066);
    }else{
      for(const s of [-1,1]){
        box(0x859297,x-.169,.761,z+s*.147,.019,.002,.008);
        rod(0x6b7471,.006,[x+.187,.759,z+s*.269],[x+.187,.761,z+s*.269]);
      }
      box(0x9f764a,x-.169,.76,z,.018,.002,.29);
    }
    if((i*5+3*variant)%9<2)kit.stage('study',()=>bookBag(x-.063,z,i%2?1:-1,bags[(i+variant)%bags.length]));
    round(steel,x-.015,.556,z,.391,.019,.556);
    metal(steel,x-.193,.626,z,.029,.139,.559);
    if(next()>.2)stack(x+.015,.566,z-.113,1+Math.floor(next()*3));
    const cx=x+.389+next()*.058;
    for(const s of [-1,1]){
      const u=z+.26*s;
      metal(steel,x-.064,.398,u,.039,.586,.029);
      metal(steel,x-.071,.624,u,.369,.133,.017);
      metal(steel,x-.064,.217,u,.05,.359,.039);
      for(let j=0;j<5;j++)box(0x46585a,x-.062,.144+j*.048,u+.021*s,.01,.009,.003);
      box(graphite,x-.064,.397,u,.055,.024,.044);
      metal(steel,x,.042,u,.379,.035,.041);
      for(const end of [-1,1]){
        box(graphite,x+end*.193,.031,u,.064,.06,.054);
      }
    }
    metal(steel,x-.116,.251,z,.034,.033,.52);
    kit.stage('chairs',()=>{
      for(const s of [-1,1]){
        const v=z+.164*s;
        for(const end of [-1,1]){
          rod(steel,.014,[cx+end*.168,.029,v],[cx+end*.125,.426,v]);
          rod(graphite,.018,[cx+end*.168,.003,v],[cx+end*.166,.04,v]);
        }
        rod(steel,.013,[cx-.15,.159,v],[cx+.15,.159,v]);
        rod(steel,.014,[cx+.125,.422,v],[cx+.203,.835,v]);
        // Rivets of the pressed plywood back.
        rod(0x78848a,.008,[cx+.147,.742,v],[cx+.192,.742,v]);
      }
      rod(steel,.012,[cx-.135,.29,z-.164],[cx-.135,.29,z+.164]);
      board(tone,cx,.427,z,.357,.026,.383);
      board(tone,cx+.161,.737,z,.22,.024,.4,0,0,1.39);
    });
    if(i%7===4||i===7||i===19)kit.stage('study',()=>satchel(cx+.182,z,pick(bags)));
    if((i+variant)%5===1||i===34)files(x-.101,.761,z+.167);
    else if(next()<.61){
      contact(x-.074,.76,z+.175,.385,.283);
      stack(x-.074,.761,z+.175,1+Math.floor(next()*5));
    }
    // A few workbooks stay behind, the rest go home or into the desk.
    if(i%6===3)kit.stage('packed',()=>{
      contact(x+.011,.76,z-.088,.36,.253);
      box(0xefdfbc,x+.011,.773,z-.088,.247,.021,.179);
      panel(books[i%books.length],x+.011,.784,z-.088,.179,.247,half,-half);
    });
    kit.stage('study',()=>{
      stationery(x,z,i);
      if(i%4!==2){
        const r=(next()-.5)*.2;
        const open=i%3!==0;
        contact(x+.055,.76,z-.065,.367,.299,r);
        box(0xfff5da,x+.059,.772,z-.065,.236,.021,.191,0,r);
        if(!open)box(0x477675,x+.059,.783,z-.065,.239,.002,.194,0,r);
        if(open){
          panel(page,x+.059,.784,z-.065,.186,.235,half+r,-half);
          const pen=pick([0x232f40,0xdc8554,0x344895]),k=i%2?1:-1;
          contact(x+.071,.784,z-.061,.175,.029,half*.5*k);
          rod(pen,.005,[x+.123,.791,z-.065-.052*k],[x+.026,.791,z-.065+.039*k]);
          rod(0xb3babe,.0053,[x+.026,.791,z-.065+.039*k],[x+.016,.791,z-.065+.048*k]);
          rod(0x2e3541,.006,[x+.123,.791,z-.065-.052*k],[x+.096,.791,z-.065-.027*k]);
        }else panel(title,x+.036,.785,z-.065,.134,.031,half+r,-half);
      }
      if(i%4===1||i===16){
        const zc=z-.227,body=pick([0xa2bfba,0x426584,0xede8d6,0xc27c62,0x394343]);
        contact(x-.162,.76,zc,.157,.145);
        rod(body,.037,[x-.162,.761,zc],[x-.162,.962,zc]);
        rod(0xb9b8ad,.036,[x-.162,.948,zc],[x-.162,.963,zc]);
        rod(graphite,.038,[x-.162,.962,zc],[x-.162,.996,zc]);
        rod(0xc7c3bc,.026,[x-.162,.996,zc],[x-.162,.998,zc]);
        box(graphite,x-.125,.979,zc,.012,.018,.019);
        box(0xd6d3c6,x-.125,.913,zc,.004,.02,.018);
      }else if(i%3===0){
        contact(x-.148,.76,z-.138,.138,.311);
        round(pick(bags),x-.148,.79,z-.138,.076,.057,.214);
        box(0xc9a97e,x-.132,.818,z-.132,.005,.003,.18);
        box(graphite,x-.128,.821,z-.054,.012,.005,.032,0,.15);
        box(cream,x-.107,.788,z-.076,.003,.015,.038);
      }
    });
  }

  function rostrum(){
    box(0x8c6146,1.977,.066,64.5,1.62,.132,5.55);
    for(let i=0;i<11;i++)box(i%3?0xc59262:0xbd8857,1.247+i*.146,.124,64.5,.145,.022,5.546);
    box(0xe9d7aa,2.773,.138,64.5,.027,.011,5.54);
    box(0x493832,2.139,.194,64.5,.52,.119,1.492);
    box(0x885238,2.139,.587,64.5,.545,.746,1.54);
    box(0xa36740,2.416,.594,64.5,.024,.609,1.336);
    for(const s of [-1,1])box(0x693f2e,2.43,.6,64.5+s*.686,.06,.738,.062);
    for(let i=0;i<=12;i++)box(0x83492c,2.432,.61,63.908+i*.099,.007,.533,.008);
    board(0xbc8656,2.164,.974,64.5,.702,.075,1.74);
    box(graphite,2.153,1.041,64.28,.343,.057,.522);
    box(0x262728,2.242,1.188,64.28,.039,.277,.49,0,0,-.21);
    box(0x36464d,2.218,1.188,64.28,.01,.249,.459,0,0,-.21);
    stack(2.079,1.012,64.995,3);
    for(let i=0;i<5;i++)for(let j=0;j<12;j++){
      box(0x677579,2.048+i*.017,1.073,64.15+j*.021,.014,.008,.018);
    }
    box(0x8b5639,1.922,1.086,64.683,.114,.149,.134);
    for(let i=0;i<6;i++){
      const u=1.916+Math.sin(i*5)*.032,v=64.681+Math.cos(i*5)*.043;
      rod(pick(spines),.005,[u,1.129,v],[u+.008,1.214+.028*Math.sin(i),v+.013]);
    }
    rod(graphite,.011,[2.383,1.01,64.67],[2.363,1.274,64.67]);
    rod(graphite,.009,[2.363,1.274,64.67],[2.227,1.36,64.67]);
    sphere(0x20242b,2.22,1.36,64.67,.042,.021,.021,0,0,-.5);
  }

  function bookcase(){
    box(0x785442,10.14,.445,64.5,.066,.887,3.98);
    for(const y of [.079,.438,.85])board(0xbb885b,10,.012+y,64.5,.397,.043,4.02);
    for(let i=0;i<=5;i++)box(0x916641,10,.449,62.535+.786*i,.352,.831,.041);
    for(let i=0;i<10;i++){
      let z=62.586+i%5*.786;
      const count=6+next()*9,y=i<5?.113:.472;
      for(let j=0;j<count&&z<63.21+i%5*.786;j++){
        const w=.022+next()*.042,h=.202+next()*.095;
        box(pick(spines),9.962,y+h/2,z,.227,h,w);
        box(0xeadbb9,9.847,y+.064,z,.006,.032,w*.83);
        z+=w+.003;
      }
    }
    const end=variant%2?1:-1;
    stack(10,.884,64.5-end*1.22,3+variant%4);
    // Paper files, labelled boxes or notebooks help distinguish the room
    // even when the chalkboard is empty and school bags have gone home.
    for(let j=0;j<2+variant%3;j++){
      const u=64.29+j*.18,h=.216+(j+variant)%3*.036;
      box(0xb89972,9.986,.885+h*.5,u,.314,h,.177);
      box(0x504940,9.99,.886+h,u,.28,.004,.154);
      box(pick(spines),9.827,.886+h*.47,u,.007,h*.89,.163);
      box(0xf3ebcf,9.822,.886+h*.64,u,.007,.063,.112);
      for(let k=0;k<3;k++)box(0x7d755d,9.816,.886+h*.64+(k-1)*.013,u,.003,.004,.067+k*.01);
    }
    for(const [x,y,z,s] of [[9.87,0,67.78,1],[10,.884,64.5+end*1.43,.48+.035*(variant%4)]]){
      const p=[0xab5638,0xa07047,0x467067,0xc7b485][variant%4];
      rod(p,.185*s,[x,y,z],[x,y+.323*s,z]);
      rod(p,.212*s,[x,y+.292*s,z],[x,y+.36*s,z]);
      rod(0x372c22,.189*s,[x,y+.357*s,z],[x,y+.364*s,z]);
      for(let j=0;j<24;j++){
        const a=j*2.4,b=.27+(j%7)*.17;
        const u=x+Math.cos(a)*b*.206*s,v=z-Math.sin(a)*b*.206*s;
        const cy=y+s*(.64+next()*.37-.23*b);
        rod(0x466437,.005*s,[x,y+.34*s,z],[u,cy,v]);
        sphere(pick([0x51782e,0x769d49,0x425f30]),u,cy,v,.031*s,.227*s,.082*s,0,a,-b);
      }
    }
  }
  teachingRig(kit);
  desks.forEach((place,i)=>kit.atDesk(i,()=>desk(place,i)));
  rostrum();
  bookcase();
}
