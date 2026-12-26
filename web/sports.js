import {basketCarts} from './street-layout.js?v=30';
import * as T from './three.js';
import {surface,randomStream} from './classroom-kit.js?v=30';

const ivory=0xe5e1cb,coal=0x263335,steel=0x9baba8,leaf=0x1c6056;
const half=Math.PI/2;

function pebbledBall(){
  const rand=randomStream(847);
  return surface(512,256,(c,w,h)=>{
    c.fillStyle='#ae4a1d';c.fillRect(0,0,w,h);
    for(let i=0;i<21000;i++){
      c.fillStyle=i%3?'#f597496b':'#6831158d';
      c.fillRect(rand()*w,rand()*h,2,1.6);
    }
    c.strokeStyle='#311f14';c.lineWidth=5;
    for(let j=0;j<5;j++){
      c.beginPath();c.moveTo(j*w/4,0);c.lineTo(j*w/4,h);c.stroke();
    }
    for(const s of [-1,1]){
      c.beginPath();for(let x=0;x<=w;x++)c.lineTo(x,h/2+s*(53+34*Math.cos((x/w)*4*Math.PI)));
      c.stroke();
    }
  });
}

function football(){
  // Project the twenty triangles of an icosahedron onto a stitched football.
  const geo=new T.IcosahedronGeometry(1,0);
  const vertices=geo.attributes.position,points=[];
  for(let j=0;j<vertices.count;j++){
    const p=new T.Vector3().fromBufferAttribute(vertices,j);
    if(!points.some(q=>q.distanceTo(p)<.001))points.push(p);
  }
  geo.dispose();
  return surface(384,192,(c,w,h)=>{
    const p=new T.Vector3(),v=c.createImageData(w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const a=2*Math.PI*x/w,b=Math.PI*y/h;
      p.set(-Math.cos(a)*Math.sin(b),Math.cos(b),Math.sin(a)*Math.sin(b));
      let first=-2,second=-2;
      for(const q of points){
        const d=p.dot(q);
        if(d>first){second=first;first=d}
        else second=Math.max(d,second);
      }
      const black=first-second>.18,join=first-second<.019;
      v.data.set(black?[32,57,67,255]:join?[142,146,137,255]:[240,236,213,255],4*(y*w+x));
    }
    c.putImageData(v,0,0);
  });
}

function playBalls(kit){
  const {contact,print}=kit,mesh=new T.SphereGeometry(1,28,16);
  const basket=pebbledBall(),pitch=football();
  return (x,y,z,foot=false,ground=false)=>{
    const r=foot?.111:.119;
    print(mesh,foot?pitch:basket,x,y+r,z,r,r,r,Math.sin(z),z,x);
    if(ground)contact(x,y,z,.496,.396);
  };
}

function marker({box,print,contact},x,z,y,size){
  box(coal,x,y+.012,z,.31,.024,.31);
  contact(x,y,z,.475,.493);
  print(cone.shape,cone.map,x,y+.024+size/2,z,1,size,1);
}
let cone;
function drills(kit){
  cone??={
    shape:new T.CylinderGeometry(.037,.125,1,14),
    map:surface(96,128,c=>{
      c.fillStyle='#e35c23';c.fillRect(0,0,96,128);
      c.fillStyle='#fff8e5';c.fillRect(0,34,96,18);c.fillRect(0,76,96,14);
    })
  };
  // Cones stay off the racing lanes and outside the penalty arc.
  for(let i=0;i<5;i++)marker(kit,113.093+i*1.428,-20.376,.042,.299);
  for(const [x,z] of [[139.24,32.18],[139.64,32.24],[160.923,51.74],[136.58,82.156]])marker(kit,x,z,.05,.365);
}

function basketball(kit,ball){
  const {box,rod,round,contact}=kit;
  for(let j=0;j<6;j++)for(const side of [-1,1]){
    const z=34.2+16.35*j,x=150+side*12.84;
    // Original 1.80 m boards, rims and woven nets are preserved. These are
    // the edge padding, fixing bolts and seams of their padded uprights.
    for(const s of [-1,1]){
      box(ivory,x-.009*side,3.522,z+s*.873,.021,1.041,.038);
      box(leaf,x,2.98,z+s*.728,.108,.074,.383);
      for(const y of [3.117,3.889]){
        rod(steel,.024,[x+.048*side,y,z+.566*s],[x-.032*side,y,z+.566*s]);
      }
      box(0xb3482b,x-.126*side,3.019,z+s*.064,.193,.065,.023);
    }
    const u=150+side*14.094;
    for(const a of [-1,1]){
      box(0x123d3b,u-side*.003,1.102,z+a*.399,.023,1.416,.021);
      box(0x19665b,u+side*.13,1.885,z+a*.385,.407,.069,.069);
      for(const y of [.638,1.592]){
        rod(steel,.013,[u+.047*side,y,z+a*.363],[u-.013*side,y,z+a*.363]);
      }
    }
    for(const y of [.505,1.753])box(0x174a43,u-side*.009,y,z,.031,.023,.791);
    for(let i=0;i<4;i++)box(i%2?ivory:0xd9ab64,u-side*.021,.874+i*.069,z,.012,.028,.416-i*.047);
    contact(150+side*15.174,.052,z,3.177,2.216);
  }
  for(const [x,z] of basketCarts){
    contact(x,.052,z,1.139,1.975);
    for(const s of [-1,1]){
      for(const a of [-1,1]){
        const v=z+.535*a;
        rod(steel,.018,[x+.189*s,.133,v],[x+.189*s,1.057,v]);
        rod(coal,.055,[x+.157*s,.106,v],[x+.217*s,.106,v]);
        rod(steel,.015,[x+.187*s,.234,v],[x-.187*s,.845,v]);
      }
      for(const y of [.241,.564,.897]){
        rod(leaf,.017,[x+.083*s,y,z-.542],[x+.083*s,y,z+.542]);
        rod(steel,.014,[x+.185*s,y+.075,z-.547],[x+.185*s,y+.075,z+.547]);
        rod(steel,.015,[x-.201,y+.007,z+s*.534],[x+.201,y+.007,z+s*.534]);
      }
      rod(rubberGrip,.022,[x-.211,1.052,z+s*.536],[x+.211,1.052,z+s*.536]);
    }
    for(const y of [.225,.548,.881])for(let j=-1;j<=1;j++){
      if(y>.8&&j===-1)continue;
      ball(x,y,z+j*.265);
    }
    round(0x253a43,x,.167,z,.398,.041,1.126);
  }
  ball(137.873,.051,36.047,false,true);
  ball(159.813,.051,49.774,false,true);
}
const rubberGrip=0x27353e;

function footballGoals(kit,ball){
  const {box,rod,round,contact}=kit;
  for(const sign of [-1,1]){
    const z=-70.6+sign*52.50;
    for(const s of [-1,1]){
      const x=120.8+s*3.72;
      contact(x,.044,z,.584,.449);
      // Lacing clips and a tensioning brace down to the rear anchor.
      for(let j=0;j<8;j++)box(j%2?ivory:steel,x,.242+.284*j,z+.063*sign,.042,.031,.046);
      rod(steel,.009,[x+s*.016,2.513,z+.937*sign],[x+s*.017,.116,z+sign*1.825]);
      for(const h of [.178,2.372])rod(steel,.009,[x+s*.054,h,z],[x+s*.069,h,z]);
      for(const i of [0,1]){
        const v=z+sign*(.137+1.531*i);
        box(steel,x,.074,v,.195,.036,.282);
        for(const k of [-1,1])rod(0x434b4b,.012,[x+k*.068,.072,v],[x+k*.068,.103,v]);
      }
      round(0x50706a,x-s*.416,.138,z+1.864*sign,.672,.137,.274);
      for(const off of [.23,.61])box(coal,x-s*off,.151,z+1.864*sign,.056,.143,.282);
    }
    for(let i=-13;i<=13;i++)box(steel,120.8+i*.27,2.497,z+.043*sign,.023,.049,.069);
  }
  for(const [x,z] of [[121.921,-19.59],[124.02,-17.883],[117.56,-121.622]])ball(x,.043,z,true,true);
}

function drains({box}){
  const rim=0x74726a;
  for(const side of [-1,1]){
    const x=120.8+side*36.214;
    for(let i=0;i<70;i++){
      const z=-112.1+i*1.2;
      box(0x3b4342,x,.04,z,.222,.018,1.187);
      for(const s of [-1,1])box(rim,x+s*.11,.049,z,.022,.019,1.195);
      for(let j=-5;j<=5;j++)box(0x858681,x,.05,z+.107*j,.218,.021,.047);
    }

  }
}

export function fitSports(kit){
  const ball=playBalls(kit);
  basketball(kit,ball);
  footballGoals(kit,ball);
  drills(kit);
  drains(kit);
}
