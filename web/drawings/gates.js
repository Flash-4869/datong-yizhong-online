import {shelter} from '../landmarks.js?v=43';
import {diningShell,southFront,westGate} from '../dining-plan.js?v=43';
import {ink,seq,paper} from './pen.js?v=45';

function south(p){
  const axis=-15.85,pier=7.28,outer=22.56,back=137.8,front=142.35;
  const a=axis-outer,b=axis+outer;
  p.dash([[a,135.84],[b,135.84],[b,144.48],[a,144.48],[a,135.84]],'survey',.39);
  for(const side of [-1,1]){
    const x=axis+side*pier,house=axis+side*19.02;
    const left=house-2.91,right=house+2.91;
    p.rect(left,137.16,right,142.98,'wall','url(#@-hatch)');
    for(const z of [137.16,142.98])p.window('z',z,house,4.85,6);
    for(const y of [left,right])p.window('x',y,140.07,4.62,6);
    p.label(house,140.04,'门房',4.26,'room');
    for(const z of [back,front]){
      p.box(x,z,1.4,1.4,'rail',paper);
      p.box(x,z,.886,.886,'rail',ink);
    }
    const m=axis+side*11.865;
    p.box(m,front,8.152,.19,'rail','none');
    for(const u of seq(-3.92,3.92,24))p.line(m+u,front-.14,m+u,front+.14,'fit');
    p.box(axis+side*10.217,143.42,6.526,.149,'rail');
    p.dash([[axis,143.42],[x,143.42]],'survey',.25);
    for(const u of [-.86,.86]){
      const c=axis+side*4.98;
      p.line(c,143.42,c-side*.84,143.42+u*.35,'way');
      p.line(c,143.42,axis+side*.97,143.42,'way');
    }
    for(const u of [7.28,11.26,14.81])p.dash([[axis+side*u,135.84],[axis+side*u,144.48]],'survey',.32);
    p.label(m,138.87,'侧栏',5.37,'quiet');
  }
  p.entrance('z',143.42,axis,1,'',.3);
  p.label(axis,139.03,'校门通道',9.46,'major');
  p.label(axis,141.126,'通往楼前广场',10.6,'path');
  p.label(axis+3.34,145.12,'向阳街',4.9,'street');
  Object.assign(p,{scale:150,bounds:[a,135.84,b,144.48],
    x:[a+6.45,axis-pier,axis+pier,b-6.45],z:[back,front],
    details:[['西侧门房与侧栏',a+4.08,140.09,125],['活动门与门柱',axis+pier,142.406,75]],
    notes:[['复原依据','正门影像可核对玻璃雨棚、钢架、门柱与铁艺格栅。'],
      ['读图','虚线为雨棚投影和滑门位置，箭头示意模型开合。'],
      ['绘制范围','门房仅绘外轮廓及窗带，内部未建模。']]});
}
function west(p){
  const {x,z}=westGate,d=diningShell.x;
  p.rect(d-12.4,southFront-5,d+12.4,southFront,'edge','url(#@-hatch)');
  p.door('z',southFront,d,4.38,1,4);
  p.stair('z',southFront+2.55,southFront+.93,d-4.8,d+4.8,4,false);
  p.entrance('z',southFront,d,1,'',2.86);
  p.label(d,southFront-2.68,'学生食堂 · 南门',20,'major');
  p.dash([[x-7,z],[d+12.4,z]],'survey',.6);
  for(const s of [-1,1]){
    const v=z+3.65*s;
    p.box(x,v,.968,.968,'rail',ink);
    p.box(x+.502,v+s*2.027,.14,3.142,'rail','none');
    p.line(x,v+s*.51,x,z+s*9.462,'wall');
    p.line(x+.789,z+2.244*s,d+12.4,z+2.244*s,'rail');
    p.line(x-7.068,z+3.06*s,x-1.8,z+3.06*s,'edge');
    p.dash([[x-7.068,z+3.06*s],[x-7.068,z+9.462*s]],'edge',.54);
    for(const u of [x-1.55,x-.97])p.line(u,z-2.27,u,z+2.27,'survey');
  }
  for(let j=-4;j<=4;j++)p.box(d+j*.702,z,.423,3.713,'shade','#d7e4e5');
  p.entrance('x',x,z,-1,'',1.92);
  p.label(x-4.41,z,'西门',3.64,'room');
  p.label(x+18.45,z,'食 堂 南 侧 校 道',21,'path');
  Object.assign(p,{scale:225,bounds:[x-7.068,southFront-5,d+12.4,z+9.462],wide:true,
    x:[x,d-12.4,d],z:[southFront,z-2.244,z+2.244],
    details:[['校园西门 · 滑门与门柱',x,z,150,-90],['食堂南门与过街线',d,southFront+2.285,150]],
    notes:[['校友确认','出食堂南门，向西沿门前道路可到校园西门。'],['图面衔接','食堂首层与南侧踏步见 B201，图中仅绘局部。'],
      ['模型示意','西门的形式、门宽和标线依据模型，实际情况待核。']]});
}
function bikes(p){
  const {x,z,w,d}=shelter;
  const a=x-w/2,b=x+w/2,c=z-d/2,t=z+d/2,span=w/10;
  const ys=[-8,-4,4,8];
  for(const u of seq(a,b,10)){
    for(const v of [c,z,t])p.column(u,v,.27);
    p.dash([[u,c],[u,t]],'survey',.33);
  }
  for(const v of [c,t])p.line(a,v,b,v,'rail');
  for(let j=0;j<10;j++){
    const mid=a+(j+.5)*span;
    for(const dv of ys){
      const v=z+dv,s=Math.sign(dv);
      p.box(mid,v,4.65,2.1,'edge','none');
      p.line(mid-2.3,v+s*1.011,mid+2.3,v+s*1.011,'rail');
      for(let i=-2;i<=2;i++){
        const u=mid+i*.91;
        p.box(u,v+s*.81,.212,.413,'fit');
        p.line(u-.142,v-s*.808,u+.142,v-s*.808,'fit');
        if((j*17+ys.indexOf(dv)*7+(i+2)*13)%11<6)continue;
        p.box(u,v,.075,1.716,'seat',ink,.028);
        p.line(u-.271,v-s*.489,u+.271,v-s*.489,'seat');
        p.box(u,v+s*.233,.189,.246,'seat',paper,.056);
      }
    }
  }
  p.label(x,z,'棚 下 主 通 道',18,'path');
  p.label(x,c+1.082,'北侧 · 柳航里',15,'quiet');
  p.label(x,t-1.034,'南侧 · 校内',15,'quiet');
  Object.assign(p,{scale:275,bounds:[a,c,b,t],x:seq(a,b,10),z:[z-6,z,z+6],
    details:[['标准跨与双排车位',x+span*.5,z-6,125],['车架局部',x+span*.5,z+4,60]],
    notes:[['校友确认','北侧临柳航里的白棚为自行车棚。'],['棚下布置','依模型画出十个开间、四排车架及中央通道。'],
      ['模型示意','车辆仅为场景陈设，停车位与柱距均未实测。']]});
}
export function gates(p,{id,index}){
  if(id==='bike')bikes(p);
  if(id==='gate')(index===1?south:west)(p);
}
