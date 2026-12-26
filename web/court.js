import {surface,randomStream} from './classroom-kit.js?v=33';
import {half,iron,steel,ivory} from './room-craft.js?v=33';

// Scale in metres. Stagger each course independently. The paint is laid
// over the parquet, with the wood grain still visible under the coloured keys.
export function parquet(){
  return surface(2560,1600,(c,w,h)=>{
    const rnd=randomStream(934),tau=Math.PI*2;
    c.fillStyle='#88633c';c.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=9){
      for(let x=-133*rnd();x<w;){
        const span=86+Math.floor(rnd()*90);
        c.fillStyle=['#cda06c','#dfb682','#e9bd86','#ddb782','#dab178','#ddaf76','#d2a36a'][Math.floor(7*rnd())];
        c.fillRect(x,y,span-.83,8.31);
        for(let l=0;l<8;l++){
          c.fillStyle=l%3?'#8d573624':'#fff5de37';
          c.fillRect(x+rnd()*span*.49,y+7*rnd(),rnd()*.51*span,1);
        }
        x+=span;
      }
    }
    c.save();c.translate(w/2,h/2);c.scale(w/32,h/20);
    const line=(points)=>{
      c.beginPath();
      for(const p of points)c.lineTo(...p);
      c.stroke();
    };
    function circle(x,y,r,a=0,b=tau,fill=false){
      c.beginPath();c.arc(x,y,r,a,b);
      if(fill)c.fill();else c.stroke();
    }
    c.lineWidth=.05;
    c.fillStyle='#255763ed';
    for(const t of [-1,1]){
      c.fillRect(-16,7.49*t,32,2.52*t);
      c.fillRect(13.99*t,-7.51,2.01*t,15.02);
    }
    c.strokeStyle='#fff7e0';
    c.strokeRect(-14,-7.5,28,15);line([[0,-7.5],[0,7.5]]);
    for(const t of [-1,1]){
      c.save();c.scale(t,1);
      c.fillStyle='#326b77e6';c.fillRect(8.2,-2.45,5.8,4.9);
      c.strokeRect(8.2,-2.45,5.8,4.9);
      circle(8.2,0,1.8,Math.PI/2,1.5*Math.PI);
      c.setLineDash([.29,.21]);circle(8.2,0,1.8,-Math.PI/2,Math.PI/2);c.setLineDash([]);
      const a=Math.asin(6.6/6.75),x=12.425-6.75*Math.cos(a);
      circle(12.425,0,6.75,Math.PI-a,Math.PI+a);
      circle(12.425,0,1.3,Math.PI/2,Math.PI*1.5);
      for(const m of [-1,1]){
        line([[x,6.6*m],[14,6.6*m]]);line([[12.425,1.3*m],[12.8,1.3*m]]);
        for(const l of [9.24,10.04,10.84,11.68,12.49])line([[l,m*2.45],[l,m*2.61]]);
        line([[5.67,m*7.5],[5.67,m*7.68]]);
      }
      c.restore();
    }
    c.fillStyle='#1c545ded';circle(0,0,1.809,0,tau,true);circle(0,0,1.8);
    c.strokeStyle='#dca966';circle(0,0,1.528);
    c.textAlign='center';c.textBaseline='middle';
    c.fillStyle='#fff1d3';c.font='bold 1.9px "Noto Serif CJK SC",serif';
    // Set the glyph in pixel coordinates to avoid tiny-font hinting.
    c.save();c.rotate(-half);c.scale(.01,.01);
    c.font='bold 184px "Noto Serif CJK SC",serif';c.fillText('博',0,-5);
    c.restore();
    c.restore();
  });
}

function hoop(kit,x,s){
  const {box,rod,glass}=kit;
  const orange=0xd35325,steelBlue=0x325a68;
  // Hinged suspension frames keep both end runoffs free.
  const dx=x+s*1.428;
  for(const t of [-1,1]){
    const v=.428*t;
    rod(steelBlue,.069,[dx,9.832,v],[dx,3.347,v]);
    rod(steelBlue,.054,[x+s*2.448,9.832,v],[dx,5.848,v]);
    rod(steel,.042,[dx,4.387,v],[x+.069*s,3.459,v]);
    rod(steelBlue,.054,[dx,3.363,v],[x+.037*s,3.363,v]);
    for(let j=0;j<4;j++)rod(iron,.019,[dx,4.404+1.28*j,v],[dx,5.684+j*1.28,-v]);
    box(0x994e30,dx,9.825,v,.48,.213,.329);
  }
  box(steelBlue,dx,9.945,0,2.429,.131,1.165);
  box(steelBlue,dx,4.422,0,.161,.155,1.146);
  glass(x,3.45,0,.038,1.05,1.8);
  for(const [a,b,w] of [[.9,.525,.055],[.295,.225,.046]]){
    const y=a>.3?3.45:3.3;
    for(const t of [-1,1]){
      box(ivory,x-.023*s,y,a*t,.047,b*2,w);
      box(ivory,x-.023*s,y+b*t,0,.047,w,a*2);
    }
  }
  for(const t of [-1,1])box(iron,x+.022*s,3.444,.93*t,.076,1.099,.052);
  box(iron,x,3.999,0,.088,.063,1.889);
  box(steelBlue,x,2.911,0,.128,.098,1.889);
  box(orange,x-.104*s,3.037,0,.211,.066,.144);
  box(orange,x-.057*s,3.082,0,.064,.184,.16);
  const p=(a,j=0)=>[x-s*.378+(.23-.021*j)*Math.cos(a),3.05-j*.106,(.23-.021*j)*Math.sin(a)];
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12;
    rod(orange,.012,p(a),p(a+Math.PI/12));
    if(i%2===1)continue;
    for(let j=0;j<4;j++){
      const b=a+j*Math.PI/12;
      for(const t of [-1,1])rod(ivory,.0037,p(b,j),p(b+t*Math.PI/12,j+1));
    }
  }
  const clock=surface(320,218,(c,w,h)=>{
    c.fillStyle='#141b22';c.fillRect(0,0,w,h);
    c.font='bold 148px monospace';c.textAlign='center';c.fillStyle='#ff7249';c.fillText('24',w/2,166);
  });
  box(iron,x+.075*s,4.428,0,.244,.696,.933);
  kit.panel(clock,x-.06*s,4.428,0,.844,.585,-s*half);
}
export function court(kit){
  const {box,panel}=kit;
  panel(parquet(),-22.18,.006,0,32,20,0,-half);
  for(const s of [-1,1]){
    hoop(kit,-22.18+s*12.8,s);
    box(0x295563,-22.18,.001,s*12.39,32,.005,4.779);
  }
}
