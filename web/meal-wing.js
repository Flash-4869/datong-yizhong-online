import {flight,starts,run} from './buildings/dining.js?v=46';
import {glazedBay} from './window-bays.js?v=39';
import {surface} from './classroom-kit.js?v=42';
import {sign,tiles} from './classroom-art.js?v=46';
import {upperTables,mealRise} from './indoor-plan.js?v=47';
import {half,steel,iron,ivory,pine,oak,railCeiling,picture,poster,wayThrough} from './room-craft.js?v=47';

const mint=0x9cbab0,white=0xe8ede7,aluminum=0x82938f,grain=0xe2bc87,clay=0xa7462d;
let columnNote;
export function columnCover({box,timber,panel},x,z,h){
  columnNote??=surface(208,682,(c,w,h)=>{
    c.fillStyle='#3f906f';c.fillRect(0,0,w,h);
    c.strokeStyle='#e6f0d6';c.lineWidth=4;c.strokeRect(11,12,w-22,h-24);
    c.font='bold 41px "Noto Serif CJK SC",serif';c.fillStyle='#f8f2cd';c.textAlign='center';
    ['珍惜盘中餐','粒粒皆辛苦'].forEach((t,i)=>{
      for(let j=0;j<t.length;j++)c.fillText(t[j],139-68*i,134+105*j);
    });
    for(let k=-2;k<=2;k++){
      c.beginPath();c.ellipse(103+k*13,613-Math.abs(k)*7,5,15,.15*k,0,Math.PI*2);c.stroke();
    }
  });
  box(0x916544,x,h*.5,z,.449,h,.449);
  for(const s of [-1,1]){
    for(let i=-5;i<=5;i++){
      timber(grain,x+i*.043,h*.5,z+s*.23,.035,h,.031);
      timber(i%2?0xd9af76:grain,x+s*.23,h*.5,z+i*.043,.031,h,.035);
    }
    box(white,x+s*.253,2.095,z,.031,1.324,.419);
    panel(columnNote,x+s*.272,2.095,z,.399,1.285,s*half);
    box(white,x,2.095,z+s*.253,.419,1.324,.031);
    panel(columnNote,x,2.095,z+s*.272,.399,1.285,s===1?0:Math.PI);
  }
  for(const y of [.114,h-.086]){
    box(steel,x,y,z,.512,.208,.512);
    box(iron,x,y+.095,z,.517,.017,.517);
  }
}

export function returnStation({box,rod,round,panel,light}){
  const x=-4.901,z=11.686;
  box(aluminum,x,.483,z,2.473,.961,.741);
  box(iron,x,.098,z-.343,2.51,.112,.091);
  round(steel,x,.99,z,2.644,.102,.893);
  for(const s of [-1,1]){
    const u=x+s*.607;
    box(0xa8b5b1,u,.526,z-.392,1.186,.684,.067);
    box(iron,u-.42*s,.671,z-.432,.146,.037,.031);
    box(white,u,1.055,z,.893,.041,.538);
    box(iron,u,1.076,z,.824,.016,.466);
    for(let i=0;i<6;i++){
      const y=1.09+i*.034;
      round(i%2?steel:aluminum,u-.117*s,y,z,.424,.028,.301);
    }
    rod(steel,.027,[x+1.202*s,1.02,z+.185],[x+1.202*s,2.468,z+.185]);
  }
  box(pine,x,2.201,z+.189,2.497,.53,.15);
  panel(sign('餐 具 回 收','#285f54'),x,2.198,z+.104,2.24,.458,Math.PI);
  light(x,1.953,z+.079,2.372,.038,.16);
}

export function buildStair(kit){
  const {box,rod,panel,light}=kit;
  const {mid,front,back,tread,count,lower,upper:top,width:stepWidth}=flight,high=10.512;
  const surface=0xbcbdb4,rise=mealRise/(2*count);
  // The profile is also used in commonsHeight, with a continuous eye height.
  box(surface,-(front+starts[0])/2-.0095,-.073,mid,starts[0]-front,.15,4.382);
  for(let j=0;j<2;j++){
    const from=starts[j],base=j*mealRise/2;
    for(let i=0;i<count;i++){
      const d=from+(i+.5)*tread,y=base+(i+1)*rise;
      // The cap sits on the stair core. Coincident top faces cause
      // z-fighting in the viewer and black self-shadowing in Cycles.
      box(surface,-d,(y-.044)*.5,mid,tread,y-.044,stepWidth-.015);
      box(0xd7d7cc,-d,y-.022,mid,tread+.003,.044,stepWidth);
      for(const k of [0,1])box(iron,-d+.091+.037*k,y+.003,mid,.017,.007,4.266);
    }
    for(const s of [-1,1]){
      const v=mid+2.066*s;
      for(let i=0;i<=count;i+=3){
        const x=-from-tread*i,y=base+rise*i;
        rod(iron,.023,[x,y,v],[x,y+1.044,v]);
      }
      for(const y of [.488,1.047])rod(steel,.033,[-from,base+y,v],[-from-run,base+mealRise/2+y,v]);
      if(!j)for(const y of [.488,1.047])rod(steel,.033,[-starts[0]-run,base+mealRise/2+y,v],[-starts[1],base+mealRise/2+y,v]);
    }
  }
  for(const [a,b,y] of [[starts[0]+run,starts[1],mealRise/2],[starts[1]+run,back,mealRise]]){
    box(surface,-(a+b)/2,(y-.048)/2,mid,b-a,y-.048,4.406);
    box(0xd7d7cc,-(a+b)/2,y-.024,mid,b-a,.048,4.417);
  }
  // The stair spans two aligned windows, with the floor band between.
  const width=4.054;
  for(const s of [-1,1])box(ivory,-front,high/2,mid+s*(4.483+width)/4,.182,high,(4.483-width)/2);
  for(const [y,height,lo,hi] of [[0,5.31,.634,4.266],[5.31,high-5.31,.994,5.168]]){
    glazedBay(kit,{u:mid,wall:-front,face:-.738,width,side:true,outerGrid:true,y,height,lo,hi});
  }
  // Upper landing opens straight into the west dining area and right
  // into the original north servery. The lower storey stays closed here.
  box(ivory,-back,mealRise/2,mid,.182,mealRise,4.483);
  for(const s of [-1,1])box(ivory,-back,mealRise+1.26,mid+s*(4.483+flight.exit)/4,.182,2.52,(4.483-flight.exit)/2);
  const lintel=mealRise+2.52;
  box(ivory,-back,(high+lintel)/2,mid,.182,high-lintel,4.483);
  wayThrough(kit,'x',-back,mid,flight.exit,1,'二层西区 ↑   窗口 →','下楼 ↓   窗口 ←','#21554a',mealRise);
  box(pine,-2.906,5.15,mid,.102,.551,2.403);
  panel(sign('一 层 餐 厅   ←','#21554a'),-2.967,5.15,mid,2.346,.485,-half);
  box(ivory,-10.821,high+.07,mid,16.119,.14,4.466);
  box(ivory,-10.821,7.73,flight.south,16.119,5.568,.179);
  box(ivory,-10.821,2.801,flight.north,16.119,5.608,.157);
  const color=0x6f9084;
  for(const [d,v,y,a,label] of [[lower.d,flight.south+.035,0,0,'二 层 餐 厅 ↑'],[top.d,flight.north-.026,mealRise,Math.PI,'一 层 出 口 ↑']]){
    const upper=y>1,w=upper?top.w:lower.w;
    for(const s of [-1,1])box(color,-d+s*w*.5,y+1.494,v,.093,2.987,.252);
    box(pine,-d,y+3.196,v,w+.185,.528,.265);
    panel(sign(label,'#21554a'),-d,y+3.191,v+(upper?-.142:.142),w,.47,a);
  }
  for(let j=0;j<4;j++){
    const d=4.29+j*4.307,y=3.94+j*1.819;
    for(const s of [-1,1])rod(iron,.012,[-d,high,mid+s*.712],[-d,y,mid+s*.712]);
    box(steel,-d,y,mid,.243,.097,1.764);
    light(-d,y-.064,mid,.201,.041,1.687);
  }
  for(const [i,d] of [6.565,10.448,13.581].entries()){
    const y=[3.181,4.973,6.819][i];
    for(const s of [-1,1]){
      const v=mid+s*2.071;
      picture(kit,-d,y,v,s<0?0:Math.PI,poster(['五谷杂粮','三餐有时','光盘行动'][i],'食 堂    /    食 物 小 记',
        [['谷子脱壳后叫小米','莜麦是裸燕麦','荞麦也可以磨粉'],['从一份早餐开始','蔬菜搭配主食','不忘适量饮水'],['按需取餐','不够再添','餐具送回回收处']][i],i),1.059,1.451);
    }
  }
}

function upperWindows({box,glass,rod},h){
  // The front plane is 0.88 m back from the first-floor entrance leaves.
  const x=-.889,w=4.7599,lo=.689,hi=4.992;
  for(const [a,b] of [[16.639,18.059],[22.819,23.899],[28.659,29.2]]){
    box(white,x,h/2,-(a+b)/2,.197,h,b-a);
  }
  for(const v of [-20.439,-26.279]){
    glass(-.738,2.837,v,.011,hi-lo,w);
    box(ivory,x,.345,v,.214,.69,w);
    box(steel,x,.639,v,.522,.097,w+.31);
    box(steel,x,hi+.051,v,.351,.118,w+.138);
    for(let i=-2;i<=2;i++)box(0x733f37,-.746,2.833,v+i*w/4,.116,hi-lo,.067);
    for(const y of [lo,lo+.934,hi-.9,hi])box(0x733f37,-.746,y,v,.111,.064,w+.068);
    for(const s of [-1,1]){
      box(0xc7c8c1,x,2.836,v+s*2.398,.349,4.307,.134);
      rod(steel,.019,[-.873,1.931,v+s*.152],[-.873,2.297,v+s*.152]);
    }
  }
}

// Display only: a shutter closes on the staff side of the serving ledge.
// The rails, glass and collision boundary stay in the same place.
export function serviceShutter(kit,x,z,width,top){
  const {metal,panel,box}=kit,base=1.08;
  const h=top-base;
  for(const s of [-1,1])metal(iron,x,base+h/2,z+(width+.075)*s/2,.069,h,.076);
  metal(steel,x,top,z,.143,.112,width+.147);
  kit.stage('shutters',()=>{
    const pitch=h/21;
    for(let j=0;j<21;j++){
      const y=base+(j+.5)*pitch;
      metal(j%2?0xb3bdbb:0xbec7c4,x,y,z,.034,pitch-.003,width);
      metal(0x7d8988,x+.019,y-.46*pitch,z,.012,.006,width);
    }
    metal(iron,x+.009,base+.022,z,.077,.06,width);
    box(0xd9dbcb,x+.044,1.795,z,.032,.273,1.218);
    panel(sign('暂 停 供 餐','#284f4d'),x+.063,1.795,z,1.172,.239,half);
  });
}

function mealCounter(kit){
  const {box,panel,glass,light,rod}=kit,x=-19.677;
  for(const [i,v] of [-19.567,-25.286].entries()){
    box(0x82a194,x,.51,v,1.08,1.024,5.762);
    box(iron,x+.518,.189,v,.134,.378,5.762);
    box(steel,x,1.014,v,1.246,.107,5.751);
    box(steel,-21.495,.866,v,.806,1.738,5.67);
    for(let j=0;j<9;j++){
      const u=v+.524*(j-4);
      for(let k=0;k<4;k++)rod(k%2?white:steel,.143,[-21.472,1.747+k*.049,u],[-21.472,1.791+k*.049,u]);
    }
    glass(-19.39,1.973,v,.026,1.219,4.606);
    for(const s of [-1,1])box(steel,-19.38,1.788,v+s*2.347,.082,1.482,.062);
    box(steel,-19.38,1.358,v,.053,.057,4.698);
    box(white,x+.178,3.771,v,1.253,2.489,5.739);
    for(let k=-2;k<3;k++)box(0xbec9c2,-18.839,3.752,v+k*1.079,.093,2.491,.039);
    box(i?pine:clay,-18.792,3.115,v,.169,.882,4.917);
    panel(sign(i?'餐 具 取 用':'面 食 窗 口',i?'#24604e':'#a4422c'),-18.698,3.114,v,4.819,.806,half);
    serviceShutter(kit,-19.472,v,4.568,2.504);
    kit.stage('meal',()=>{
      light(-19.655,2.472,v,.137,.061,4.288);
      for(let j=-2;j<=2;j++){
        const z=v+j*.661;
        if(i===0){
          box(steel,x,1.104,z,.589,.106,.484);
          box(iron,x,1.15,z,.574,.046,.455);
          for(let k=-1;k<=1;k++)rod(0xf3dda0,.072,[x+.132*k,1.166,z],[x+.132*k,1.21,z]);
        }else for(let k=0;k<6;k++)box(k%2?steel:aluminum,x,1.083+k*.031,z,.395,.03,.485);
      }
    });
  }
}
export function upperRoom(kit,tables){
  const {box,panel,plant}=kit;
  const h=5.018,a=.831,b=21.978,left=-29.2,right=flight.north+.014;
  const x=-(a+b)/2,v=(left+right)/2;
  box(mint,x,-.094,v,b-a,.181,right-left);
  panel(tiles(b-a,right-left),x,0,v,b-a,right-left,0,-half);
  railCeiling(kit,a,b,left,right,h,5,3,true);
  box(white,-b,h/2,v,.131,h,right-left);
  for(const [u,end,z] of [[a,flight.upper.d-flight.upper.w/2,right],[flight.upper.d+flight.upper.w/2,b,right]]){
    const mid=-(u+end)/2;
    box(ivory,mid,h/2,z,end-u,h,.151);
    box(mint,mid,.554,z,end-u,1.11,.189);
    box(iron,mid,.129,z,end-u,.236,.206);
    box(oak,mid,1.14,z,end-u,.046,.211);
  }
  box(white,-flight.upper.d,3.977,right,flight.upper.w+.025,2.104,.173);
  upperWindows(kit,h);
  for(const d of [4.181,11.201,14.711]){
    columnCover(kit,-d,-27.939,h);
    columnCover(kit,-d,-17.028,h);
  }
  for(const s of [-1,1]){
    const z=v+1.647*s;
    box(pine,-10.013,.003,z,17.863,.006,.046);
    box(0xd9a05c,-10.013,.003,z+.055*s,17.863,.006,.028);
    plant(-1.748,v+5.22*s,1.191);
  }
  tables(kit,upperTables.map(t=>({x:-t.d,z:t.v})));
  mealCounter(kit);
}
