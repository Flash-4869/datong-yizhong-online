import {surface,randomStream} from './classroom-kit.js?v=42';

// Original student-style displays. Topics rotate across wings and floors.
// Printed labels are examples for the reconstruction, never student data.
function display(n){
  const rand=randomStream(174+n),paper='#fcf3dc';
  const pigments=['#244760','#23675c','#954731','#35597f'];
  const ink=pigments[n];
  return surface(1344,512,(c,w,h)=>{
    const rect=(x,y,a,b,col)=>{c.fillStyle=col;c.fillRect(x,y,a,b)};
    const disk=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
    const path=(xy,color,line=2)=>{
      c.beginPath();for(const [x,y] of xy)c.lineTo(x,y);
      if(!line){c.fillStyle=color;c.fill()}
      else{c.strokeStyle=color;c.lineWidth=line;c.stroke()}
    };
    const print=(str,x,y,size,fg=ink)=>{
      c.font='bold '+size+'px "Noto Serif CJK SC", serif';c.fillStyle=fg;c.fillText(str,x,y);
    };
    rect(0,0,w,h,paper);rect(0,0,705,h,ink);
    if(!n){
      for(let i=0;i<305;i++)disk(rand()*705,rand()*480,rand()*1.8,'#a3bdda');
      for(const r of [97,164,247]){c.beginPath();c.arc(380,257,r,0,Math.PI*2);c.strokeStyle='#7f9cb246';c.lineWidth=2;c.stroke()}
      const dipper=[[97,189],[197,155],[261,167],[326,226],[382,337],[525,325],[547,212],[326,226]];
      path(dipper,'#aecbdb',3);
      for(const [x,y] of dipper){disk(x,y,16,'#f6c87445');disk(x,y,7,'#ffdfa7')}
      disk(589,98,39,'#f9d192');disk(604,85,37,ink);
      for(let i=0;i<2;i++){
        const coords=Array.from({length:48},(_,j)=>[j*15,402+41*i-15*Math.sin(.42*j+i)+rand()*15]);
        path([...coords,[705,h],[0,h]],i?'#102b42':'#1a3c52',0);
      }
    }else if(n===1){
      for(let k=0;k<5;k++){
        const x=89+k*131,y=209+100*Math.cos(k*1.76);
        c.save();c.translate(x,y);c.rotate(-.65+k*.26);
        path([[0,131],[0,-10]],'#efbe67',4);
        for(let i=-29;i<=29;i++){
          const a=i*.054,r=118+Math.sin(i*1.8)*3-36*Math.exp(-i*i*.073);
          path([[0,0],[r*Math.sin(a),-r*Math.cos(a)]],i%2?'#f8cc70':'#d09545',5);
        }
        c.restore();
      }
      print('银 杏    Ginkgo biloba',44,470,32,paper);
    }else if(n===2){
      disk(169,135,77,'#e4a460');
      rect(0,410,705,102,'#693f36');
      for(let i=0;i<3;i++){
        const y=311-93*i,r=265-i*47;
        rect(355-r*.73,y,r*1.46,101,'#582f29');
        for(let j=-3;j<=3;j++)rect(348+j*(r*.207),y+12,14,85,'#e8af6e');
        path([[355-r,y-16],[355-r*.77,y-11],[355,y-70],[355+r*.77,y-11],[355+r,y-16],
          [355+r*.74,y+11],[355-r*.74,y+11]],'#273d40',0);
        path([[355-r,y-15],[355-r*.77,y-9],[355,y-70],[355+r*.77,y-9],[355+r,y-15]],paper,4);
      }
      for(let i=0;i<18;i++)rect(i*40,391,29,22,'#5b3e32');
    }else{
      for(let i=0;i<12;i++)for(let k=0;k<9;k++)disk(44+i*56,34+k*54,2,'#fff9e177');
      path([[54,49],[54,438],[658,438]],paper,3);
      for(let i=0;i<3;i++){
        const p=Array.from({length:97},(_,j)=>[62+j*5.94,428-j*(96-j)*(.146-i*.042)]);
        path(p,['#f8c785','#ffe9cd','#90d7c8'][i],5);
        for(let j=0;j<=96;j+=12)disk(...p[j],7,paper);
      }
    }
    const copy=[
      ['天 文','寻找北斗七星','晴朗的夜晚，向北看。','先找到斗口的两颗星，','再把它们之间的连线延长。','你能找到北极星吗？'],
      ['自 然','一片银杏叶','沿叶柄往上，叶脉分成两支，','接着，每一支又分成两支。','拾起一片落叶，对着阳光，','看看分叉能延伸到哪里。'],
      ['建 筑','古城的屋檐','从城墙望去，屋脊层层相叠。','檐口伸出墙面，向两侧扬起，','远处的山与近处的楼阁，','在天际连成一幅剪影。'],
      ['物 理','球的飞行轨迹','从操场边看一次投篮。','忽略空气阻力时，水平方向','的速度不变，竖直方向的速度','随时间均匀变化。']
    ][n];
    print('博 学 楼   /   '+copy[0]+'   0'+(n+1),765,71,24);
    print(copy[1],764,162,59);
    rect(765,198,508,3,ink);
    copy.slice(2).forEach((line,i)=>print(line,766,262+i*52,32,'#303f40'));
    rect(765,470,55,8,'#c2854e');
  });
}

function fireBox({box,rod,panel,glass},sign,x,y,z){
  const red=0x96352d;
  box(0x7e807d,x,y+1.142,z+.08,.931,1.428,.142);
  box(red,x,y+1.142,z+.16,.859,1.355,.032);
  box(0x593a33,x,y+1.182,z+.181,.718,.922,.018);
  rod(0xb4aa8c,.304,[x,y+1.203,z+.195],[x,y+1.203,z+.227]);
  rod(red,.243,[x,y+1.203,z+.23],[x,y+1.203,z+.24]);
  rod(0x514a40,.055,[x,y+1.203,z+.242],[x,y+1.203,z+.255]);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    box(0x442b27,x+.162*Math.cos(a),y+1.203+.162*Math.sin(a),z+.245,.057,.101,.006,0,0,a);
  }
  glass(x,y+1.182,z+.257,.717,.927,.008);
  box(0xbd4635,x,y+1.186,z+.265,.72,.162,.009);
  panel(sign('消 火 栓',red),x,y+1.186,z+.272,.584,.157);
  rod(0xb9beb6,.016,[x+.389,y+1.084,z+.206],[x+.389,y+1.307,z+.206]);
  for(const s of [-1,1])box(red,x+s*.392,y+1.178,z+.22,.073,.968,.095);
}

export function gallery(kit,sign){
  const {box,rod,glass,panel,contact}=kit,boards=[0,1,2,3].map(display);
  return ({x,dz,east,number},n,y,color,art)=>{
    const z=54.32+dz,wood=0x916444;
    const u=x-3.102;
    box(0x754b34,u,y+1.834,z+.047,2.833,1.093,.089);
    box(0xd4b887,u,y+1.834,z+.095,2.764,1.011,.014);
    panel(boards[(n+number+Number(east))%4],u,y+1.834,z+.108,2.695,.984);
    glass(u,y+1.834,z+.118,2.713,.998,.007);
    for(const s of [-1,1])box(wood,u,y+1.834+s*.534,z+.081,2.898,.061,.128);
    // Feed and return pipes stop at the wing's joints.
    const pipe=0xb5b6a3;
    for(const h of [.158,.683]){
      rod(pipe,.034,[x-4.65,y+h,z+.105],[x+1.534,y+h,z+.105]);
      for(let i=0;i<3;i++)rod(0x858b7e,.044,[x-4.4+i*2.34,y+h,z+.105],[x-4.362+i*2.34,y+h,z+.105]);
    }
    rod(pipe,.038,[x-4.414,y,z+.105],[x-4.414,y+3.046,z+.105]);
    for(const a of [-1,1]){
      const cx=x+a*.834;
      contact(cx,y,z+.131,2.408,.518);
      box(0x929584,cx,y+.483,z+.123,1.577,.534,.098);
      for(let i=-9;i<=9;i++)box(0xd8d4c2,cx+i*.085,y+.488,z+.151,.073,.599,.147);
      for(const s of [-1,1])box(pipe,cx+s*.622,y+.109,z+.126,.057,.219,.077);
      rod(0x965849,.045,[cx+.826,y+.763,z+.09],[cx+.826,y+.763,z+.2]);
    }
    fireBox(kit,sign,x+4.128,y,z);
    const cx=x+2.49;
    box(color,cx,y+1.88,z+.032,1.761,1.103,.048);
    panel(sign((east?'东':'西')+'翼   /   '+n+' F',color),cx,y+2.103,z+.061,1.645,.464);
    const direction=east?'← 中央楼梯     东楼梯 →':'← 西楼梯     中央楼梯 →';
    panel(sign(direction,color),cx,y+1.547,z+.061,1.658,.321);
    box(0xebddbe,cx,y+1.785,z+.063,1.651,.009,.006);
    // Pinboard on the classroom side, set back from both door swings.
    const v=60.443+dz;
    box(0x714428,x,y+1.692,v,4.617,1.048,.058);
    box(0xb88b5d,x,y+1.692,v-.038,4.51,.967,.023);
    for(let i=0;i<3;i++){
      const cx=x+(1-i)*1.451,h=y+1.681+(i===1?.013:-.013),angle=.017*(i-1);
      box(0x8f633d,cx-.018,h-.015,v-.051,1.227,.849,.005,0,0,-angle);
      panel(art[(i+n+number)%3],cx,h,v-.056,1.222,.848,Math.PI,0,angle);
      rod(color,.021,[cx,h+.386,v-.053],[cx,h+.386,v-.072]);
    }
    box(wood,x,y+1.178,v-.069,4.658,.035,.145);
  };
}
