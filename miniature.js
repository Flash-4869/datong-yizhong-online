// Simplified campus. All lengths use the same metre grid as the Blender export.
// One printed ground plane keeps paint, paths and contact shadows coplanar.
import * as T from './three.js';
import {westGate,inGateApproach} from './dining-plan.js?v=47';
import {snowField,snowOnPaper} from './snow-cover.js?v=37';
import {bareWood} from './branches.js?v=19';
import {deciduous} from './seasons.js?v=19';
import {footprint,roofs,teachingBays,shelter,tennisCourts} from './landmarks.js?v=47';
import {beds,paths,outline} from './layout.js?v=11';

const tau=2*Math.PI;
function sheet(width,height){
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  return canvas.getContext('2d');
}
function picture(ctx){
  const tex=new T.CanvasTexture(ctx.canvas);
  tex.colorSpace=T.SRGBColorSpace;
  tex.anisotropy=4;
  return tex;
}

function blend(a,b,amount){
  return '#'+new T.Color(a).lerp(new T.Color(b),amount).getHexString();
}
function athletics(c,dry){
  c.save();
  c.translate(120.8,-70.6);
  c.fillStyle='#67a297';c.fillRect(-51.3,-88.6,97.7,178);
  const stadium=r=>{
    c.beginPath();
    c.arc(0,-42,r,Math.PI,tau);
    c.arc(0,42,r,0,Math.PI);
    c.closePath();
  };
  stadium(46.5);c.fillStyle='#df795e';c.fill();
  c.strokeStyle='#fff3d8';c.lineWidth=.18;
  for(let i=0;i<=8;i++){stadium(36+1.24*i);c.stroke()}
  for(let i=0;i<9;i++){
    c.fillStyle=i%2?blend(0x87be83,0xc5b978,dry):blend(0x76b47e,0xb4ad6c,dry);c.fillRect(-35.3,-54.5+i*12.1,70.6,12.2);
  }
  const ring=(x,z,r)=>{c.beginPath();c.arc(x,z,r,0,tau);c.stroke()};
  c.lineWidth=.35;c.strokeStyle='#f9ffe5';c.strokeRect(-31.6,-52,63.2,104);
  ring(0,0,9);c.strokeRect(-31.6,0,63.2,0);
  for(const s of [-1,1]){
    c.strokeRect(-19,s*52,38,-s*16);
    c.strokeRect(-8.8,s*52,17.6,-s*5.4);
    c.beginPath();c.arc(0,41*s,9,Math.PI*(s>0?1.19:.19),Math.PI*(s>0?1.81:.81));c.stroke();
    c.fillStyle='#eed6a7';c.fillRect(-4.5,s*67,9,s*2.4);
  }
  c.restore();
  c.fillStyle='#67a599';c.fillRect(134.75,25,32.5,100);
  for(let i=0;i<6;i++){
    c.save();
    c.translate(151,33.5+16.6*i);
    c.fillStyle='#599d92';c.fillRect(-14,-7.5,28,15);
    c.lineWidth=.26;c.strokeStyle='#fffbe0';c.strokeRect(-14,-7.5,28,15);
    ring(0,0,1.8);c.strokeRect(0,-7.5,0,15);
    for(const side of [0,1]){
      c.rotate(side*Math.PI);
      c.fillStyle='#cd705e';c.fillRect(8.3,-2.45,5.7,4.9);c.strokeRect(8.3,-2.45,5.7,4.9);
      ring(8.3,0,1.8);
      c.beginPath();c.arc(12.4,0,6.4,Math.PI*.44,Math.PI*1.56);c.stroke();
    }
    c.restore();
  }

}
function terrain(c,dry){
  const size=c.canvas.width;c.resetTransform();
  c.scale(size/400,size/400);c.translate(200,200);
  function slab(x,z,w,d,color){
    c.fillStyle=color;c.fillRect(x-w/2,z-d/2,w,d);
  }
  c.fillStyle='#e2e2d7';c.fillRect(-200,-200,400,400);
  const grass=blend(0xadcc8c,0xddbc7c,dry),walk='#f6ebd6',stone='#e3dac7';
  for(const x of [-184,186])slab(x,0,21,400,'#a6b3b0');
  for(const z of [-175,171])slab(0,z,400,19,'#97aaa9');
  for(let x=-197;x<200;x+=8)for(const z of [-175,171])slab(x,z,4,.35,'#fff9e5');
  for(let x=-27;x<=-5;x+=1.65)slab(x,171,.86,17,'#e7e9df');
  slab(1,-7,340,309,stone);
  slab(-13,-7,143,300,walk);
  slab(-14,100,104,59,'#f0dfc9');
  for(const x of [-95,-84,60])slab(x,-6,5,300,'#c5c7be');
  for(const z of [-117,11,81])slab(-12,z,304,5,walk);
  for(const [x,z,w,d] of [
    [-151,-102,7,37],[-105,-102,7,37],[-129,53.5,65,55],
    [-45,43,38,11],[21,43,38,11],[-44,-72,38,10],[20,-72,38,10],
    [-132,144,57,4],[95,107,9,66],[144,138,40,12],[-61,-147,32,22],
    [-100,158,136,5],[95,158,134,5],[-164,0,4,283]
  ]){
    slab(x,z,w+1,d+1,'#d2cbbb');slab(x,z,w,d,grass);
  }
  for(const z of [-72,43])slab(-13,z,134,3.9,walk);
  slab(-129,51.3,62,4.6,walk);
  slab(-134.25,westGate.z,78.5,4.6,'#c5c7be');
  slab(-130,17.7,9.2,2.84,walk);
  slab(-138,52.5,4.55,50,walk);
  for(const x of [-88.6,-79.8,55.5,64.3]){
    for(const [a,b] of [[-62,-24],[-11,41],[54,70],[81,96],[104,139]]){
      if(x===55.5&&a===104)continue;
      slab(x,(a+b)/2,3.14,b-a,grass);
    }
  }
  // A paved court between the two dormitories, with a central tree bed.
  slab(-128,-100,38,43,'#e6dcc8');
  c.fillStyle='#c9bdae';c.beginPath();c.arc(-129,-102,10,0,tau);c.fill();
  for(const z of [87,114])for(let x=-54;x<=26;x+=20){
    c.strokeStyle='#cfbfa7';c.lineWidth=.25;c.strokeRect(x-1.5,z-1.5,3,3);
  }

  // Soft paving joints at the entrances. Preserve a plain background for
  // the classroom windows above them.
  for(const [x,z,w,d] of [[-15.85,153,64,15],[-14,100,103,50]]){
    for(let i=-Math.floor(w/8);i<=w/8;i++)slab(x+i*4,z,.12,d,'#67574030');
    for(let i=-Math.floor(d/8);i<=d/8;i++)slab(x,z+i*4,w,.12,'#67574030');
  }
  for(const [strips,color,border] of [[paths,'#fff6e3','#cdbb9f'],[beds,grass,'#c2bba6']]){
    c.lineWidth=.44;c.fillStyle=color;c.strokeStyle=border;
    for(const strip of strips){
      c.beginPath();
      for(const [x,z] of outline(strip,1.5))c.lineTo(x,z);
      c.closePath();c.fill();c.stroke();
    }
  }
  athletics(c,dry);
  slab(shelter.x,shelter.z,shelter.w,shelter.d,'#649589');
  for(const x of tennisCourts){
    const z=-141;
    slab(x,z,15.8,32,'#599887');
    slab(x,z,10.97,23.77,'#478cc0');
  }
  for(const [x,z,w,d] of roofs){
    for(let i=1;i<=6;i++)slab(x+i*.42,z-i*.32,w+i*1.4,d+i*1.3,'rgba(62,75,68,.047)');
  }
  function shade(x,z,w){
    c.save();c.translate(x+w*.14,z);c.scale(w,w*.79);
    const g=c.createRadialGradient(0,0,.05,0,0,.82);
    g.addColorStop(0,'rgba(22,62,52,.32)');g.addColorStop(1,'rgba(22,62,52,0)');
    slab(0,0,1.66,1.66,g);c.restore();
  }
  return shade;
}

// Combine repeated shapes per material, including thousands of window bays.
function parts(root){
  const lists=new Map(),node=new T.Object3D();
  const add=(shape)=>(x,y,z,w,h,d,color,tilt=0,turn=0)=>{
    node.position.set(x,y,z);node.rotation.set(0,turn,tilt);node.scale.set(w,h,d);
    node.updateMatrix();
    if(!lists.has(shape))lists.set(shape,[]);
    lists.get(shape).push([node.matrix.clone(),color]);
  };
  function finish(){
    for(const [shape,items] of lists){
      const round=shape==='cylinder';
      const geometry=round?new T.CylinderGeometry(.5,.5,1,12):
        shape==='crown'?new T.DodecahedronGeometry(.55):new T.BoxGeometry();
      const mat=new T.MeshLambertMaterial({name:shape});
      const group=new T.InstancedMesh(geometry,mat,items.length);
      items.forEach(([matrix,color],i)=>{
        group.setMatrixAt(i,matrix);group.setColorAt(i,new T.Color(color));
      });
      group.castShadow=!['window','window2','remote'].includes(shape);
      group.receiveShadow=shape!=='remote';
      root.add(group);
    }
  }
  return {box:add('wall'),column:add('cylinder'),crown:add('crown'),glass:add('window'),
    shade:add('window2'),remote:add('remote'),finish};
}

const ivory=0xfff5dd, facade=0xd6bd9f, clay=0xd78568, slate=0x486474, pane=0x466b7a;
function architecture(root,{box,glass,shade,column,crown},emblem){
  // Projecting classroom bays and a light cornice give the four wings their rhythm.
  function building([x,z,w,d],floors,accent=clay,main=false){
    const h=floors*4, bays=Math.max(1,Math.round(w/9.4)),bay=(w-1)/bays;
    box(x,h/2,z,w,h,d,main?facade:0xe5d2b9);
    box(x,h+.23,z,w+.95,.46,d+.85,ivory);
    box(x,h+.56,z,w-.45,.25,d-.65,0xb5c2be);
    box(x,.4,z,w+.32,.8,d+.28,0xb19e8c);
    if(w>24&&d<50)box(x,h+1.1,z,w*.39,.95,d*.47,0xe5ded0);
    for(const side of [-1,1]){
      const face=z+side*(d/2+.09);
      for(let floor=0;floor<floors;floor++){
        const y=2.13+floor*4;
        box(x,y-1.28,face,w+.18,.38,.72,ivory);
        for(let j=0;j<bays;j++){
          const cx=x+(j-(bays-1)/2)*bay;
          const window=(floor+j)%4===0?shade:glass;
          window(cx,y,face,bay-.88,2.18,.24,(j+floor)%3===1?0x567d88:pane);
          if(main){
            box(cx,y,face+side*.15,.97,2.19,.15,accent);
            for(const s of [-1,1])box(cx+s*bay*.233,y,face+side*.14,.105,2.16,.12,0xb6c6bf);
          }
        }
      }
      const end=x+side*(w/2+.08);
      box(end,h/2,z,.2,h,d*.47,accent);
      for(let f=0;f<floors;f++)shade(end,f*4+2.15,z,.27,2,d*.33,slate);
    }
  }
  function canopy(x,z,depth,y){
    box(x,y-1,z,19,2.2,depth,slate);
    for(const s of [-1,1]){
      box(x+s*4.95,y+.65,z,10.45,.54,depth+.8,0x435667,-s*.18);
      box(x+s*4.95,y+.94,z,10.45,.12,depth+1,0x647e89,-s*.18);
    }
  }
  function portal(z,back,steps=false){
    const x=-13.15,front=z+9.45;
    for(const side of [-1,1]){
      box(x+side*8.62,10,z,2.2,20,18.95,0xc1ac96);
      box(x+side*8.62,10,front,1.6,20,.29,ivory);
    }
    glass(x,10,back,15.6,19,1,0x395665);
    for(let f=1;f<5;f++)box(x,f*4,back+.6,16,.39,.3,ivory);
    for(let i=-3;i<=3;i++)box(x+i*2.1,10,back+.6,.16,20,.4,slate);
    box(x,18,z,16,4,19,slate);
    glass(x,18,front+.16,15.9,2.96,.2,0x344f5f);
    for(let j=-7;j<=7;j++)box(x+j,18,front+.32,.075,3,.14,0x76939c);
    canopy(x,z,19.7,20.7);
    if(steps){
      for(let i=0;i<13;i++)box(x,2.15-i*.164,69.6+i*.75,19,.33,.8,ivory);
      for(const s of [-1,1])for(const dx of [3.5,9.4]){
        for(let i=0;i<13;i++)box(x+s*dx,2.53-i*.164,69.6+i*.75,.46,.68,.8,facade);
      }
      box(x,1.12,z,15,2.26,19,ivory);
    }
  }
  for(const bay of [footprint[1],...teachingBays,footprint[3]])building(bay,5,clay,true);
  for(const i of [5,6,8]){
    const [x,z,w,d]=footprint[i],wing=(w-19.5)/2;
    for(const s of [-1,1])building([x+s*(wing+19.5)/2,z,wing,d],5,clay,true);
    portal(z,z-6);
  }
  for(const s of [-1,1])building([-13.15+s*11.95,60,4.4,19],5,clay,true);
  for(const i of [4,7]){
    const [x,z,w,d]=footprint[i];
    glass(x,10,z,w,20,d,pane);
    for(let f=1;f<=5;f++)box(x,f*4,z,w+.34,.39,d+.4,ivory);
    for(const s of [-1,1])for(let k=-3;k<=3;k++)box(x+s*9.76,10,z+k*2,.3,20,.14,ivory);
    canopy(x,z,d,20.45);
  }
  portal(60,54,true);
  for(let i=12;i<footprint.length;i++){
    if(i>=15&&i<=17)continue;
    building(footprint[i],i<15?4:i===20?2:3,i>=17?0x74939d:clay);
  }
  // Match the bay spacing, entrance directions and dining hall skylight
  // of the existing detailed model. All distances are in metres.
  for(const i of [9,10]){
    const [x,z,w,d]=footprint[i],s=i===9?1:-1;
    building(footprint[i],5,0xbb8d72,true);
    const face=z+s*(d/2+3.1);
    box(x,2,face-s*1.6,10.8,4,3.3,ivory);
    glass(x,2,face+s*.15,9.4,3.5,.21,0x405d6e);
    for(let k=-4;k<=4;k++)box(x+k*1.1,2,face+s*.27,.085,3.46,.09,ivory);
    box(x,4.05,face-s,11,.21,3.5,slate);
    box(x,.15,face+s*.56,11.4,.3,1.2,0xb8a996);
    box(x,20.75,z,w-.4,.42,d-.6,0x657581);
  }
  column(-129,.18,-102,12,.36,12,ivory);
  building(footprint[11],3,0xb1896c);
  for(const x of [-155.98,-104.02]){
    for(let f=0;f<3;f++)for(let j=-5;j<=5;j++){
      glass(x,2.3+f*4,-13.1+5.14*j,.52,2.49,4.55,pane);
    }
    for(let i=1;i<4;i++)box(x,i*4,-13.1,.67,.28,58.6,ivory);
  }
  box(-102.4,2,-13.1,3.75,4,11.25,ivory);
  glass(-100.48,2,-13.1,.19,3.55,9.62,0x365364);
  for(let k=-4;k<=4;k++)box(-100.34,2,-13.1+k*1.1,.08,3.54,.09,ivory);
  box(-102,4.09,-13.1,4.59,.26,11.8,slate);
  for(let k=0;k<3;k++)box(-100.5+.29*k,.16-.05*k,-13.1,.74,.32-.1*k,11.6,0xb8a996);
  // Keep the miniature symbolic. Mark the centre of the south facade.
  glass(-130,1.97,16.514,8.94,3.67,.236,0x365364);
  for(const dx of [-4.45,-2.32,2.32,4.45])box(-130+dx,2,16.67,.159,3.95,.21,ivory);
  box(-130,4.12,17.49,10.11,.28,2.75,slate);
  for(const dx of [-4.47,4.47])box(-130+dx,2,18.3,.33,4,.33,slate);
  box(-130,.17,17.17,9.06,.34,2.21,0xb8a996);
  box(-130,12.8,-13.1,51.6,.41,58.5,0x75848a);
  box(-117.1,13.12,-19.1,10.45,.39,14.86,0x487c95);
  for(let j=-3;j<=3;j++)box(-117.1,13.34,-19.1+2*j,10.45,.09,.16,0xb8cfd4);
  // The library's glazed bridge is open at street level. The hall is circular.
  glass(-122.7,9.9,114.4,7.8,11.9,25.2,pane);
  for(const s of [-1,1]){
    for(let j=0;j<6;j++){
      const z=102+4.2*j;
      box(-122.7+s*3.9,10,z,.25,12,.19,ivory);
      if(j%2)column(-122.7+s*3.15,2,z,.55,4,.55,ivory);
    }
  }
  for(let f=1;f<=4;f++)box(-122.7,f*4,114.4,8.18,.3,25.2,ivory);
  column(-122.7,8,131.7,16.5,16,16.5,0x375466);
  for(let f=0;f<=4;f++)column(-122.7,4*f+.1,131.7,16.95,.34,16.95,0xbeccca);
  for(let j=0;j<12;j++){
    const a=j*tau/12;
    box(-122.7+Math.cos(a)*8.25,8,131.7+Math.sin(a)*8.25,.12,16,.12,0x8ba6ab);
  }
  box(-114.62,4.25,131,3.65,.27,5.75,ivory);
  box(-114.46,2,131,.32,3.9,4.5,0x263f50);
  for(let k=-2;k<=2;k++)box(-114.26,2,131+k, .09,3.91,.1,ivory);
  for(let k=0;k<3;k++)box(-114.31+k*.41,.26-k*.08,131,.85,.52-k*.16,4.9,ivory);
  // West-facing entrance of the activity centre, looking towards the main building.
  box(98.4,7.9,51.7,49.8,15.8,40.2,0xdac5ae);
  box(98.4,16,51.7,51,.54,41,ivory);
  for(const x of [73.32,123.48]){
    for(let f=0;f<3;f++)glass(x,2.6+f*5.12,51.7,.43,3.54,39,pane);
    for(let k=-4;k<=4;k++)box(x,7.8,51.7+k*4.84,.96,15.6,.48,ivory);
  }
  glass(72.75,2.26,51.7,.31,4,8.7,slate);
  for(let i=-3;i<=3;i++)box(72.54,2,51.7+i*1.31,.1,3.9,.11,ivory);
  box(71.95,4.31,51.7,2.86,.37,10.4,slate);
  for(let k=0;k<3;k++)box(72.28-k*.44,.27-k*.09,51.7,.72,.54-k*.18,10,ivory);
  // Blue roof of the southeast annex.
  box(104.5,13,86.75,47.5,.66,31.5,0x75a9b8);
  box(113.5,13,116.9,24.4,.66,29.3,0x75a9b8);
  for(let k=-3;k<=3;k++)box(104.5+5.7*k,13.4,86.75,.35,.19,31.3,0xc6e5e6);
  for(const side of [-1,1]){
    for(const x of [12,26,40,53]){
      const cx=-13.15+x*side;
      box(cx,.31,76.6,8,.59,2,ivory);
      for(let i=-3;i<=3;i++)crown(cx+i,1,76.6,1.68,1.36,1.55,i%2?0x719f57:0x83ac64,0,i);
    }
    for(let i=0;i<5;i++){
      const x=-15.85+side*(16+i*1.42);
      crown(x,.56,144.55,1.8,1.18,1.65,i%2?0x6f955f:0x86b969,0,i);
    }
  }
  // South gate and its suspended blue sign.
  const g=-15.85;
  for(const s of [-1,1]){
    const x=g+s*18.5;
    box(x,2,140,7.3,4,6,ivory);glass(x,2.35,140.1,7.45,1.58,6.1,pane);
    box(x,4,140,7.8,.48,6.6,slate);
    for(const dx of [5.6,20.7])for(const z of [137.7,142.5]){
      column(g+s*dx,5.44,z,.86,10.9,.86,ivory);
      column(g+s*dx,.53,z,1.25,1,1.25,facade);
    }
    for(let i=0;i<3;i++)box(g+s*(3.3+i*4),10.5,144,.18,1.7,.15,slate);
  }
  for(const s of [-1,1]){
    for(let i=0;i<=18;i++)box(g+s*(6+i*.45),1.11,143,.12,2.2,.12,slate);
    for(const y of [.25,1.96])box(g+s*10,y,143,8.4,.14,.21,slate);
    box(g+s*5.6,10.44,140.1,1.37,.53,8.53,ivory);
  }
  box(g,11,140.1,45.2,.74,8.6,slate);
  box(g,11.54,140.1,45.2,.38,8.6,0x80b3bc);
  for(let i=-10;i<=10;i++)box(g+i*2.2,11.76,140.1,.11,.18,8.6,slate);
  box(g,9.23,144.48,7.4,2.28,.29,0xeebb57);
  function sign(map,x,y,z,w,h,turn=0){
    const panel=new T.Mesh(new T.PlaneGeometry(w,h),
      new T.MeshBasicMaterial({map,alphaTest:.2}));
    panel.position.set(x,y,z);panel.rotation.y=turn;root.add(panel);
  }
  const name=sheet(960,270);
  name.fillStyle='#164974';name.fillRect(0,0,960,270);
  name.fillStyle='#ffdd7e';name.font='bold 183px "Noto Serif CJK SC",serif';
  name.textAlign='center';name.textBaseline='middle';
  [...'大同一中'].forEach((ch,i)=>name.fillText(ch,145+i*224,128));
  sign(picture(name),g,9.23,144.64,7.16,2.08);
  // The texture projects the original Blender crest, including its calligraphic 博.
  if(!emblem){
    const badge=sheet(256,256);
    badge.fillStyle='#a21c25';badge.strokeStyle='#f5c36c';badge.lineWidth=14;
    badge.beginPath();badge.arc(128,128,119,0,tau);badge.fill();badge.stroke();
    badge.textAlign='center';badge.textBaseline='middle';
    badge.font='bold 148px "KaiTi","Noto Serif CJK SC",serif';badge.fillStyle='#ffdf84';
    badge.fillText('博',128,128);
    emblem=picture(badge);
  }
  sign(emblem,-13.15,20.61,70.45,2.94,2.94);
  sign(emblem,-13.15,20.61,-44.25,2.54,2.54);
  for(const z of [16.15,-99.85])sign(emblem,-13.15,20.61,z,2.54,2.54,Math.PI);
  box(-14.53,.31,129.4,6.5,.62,3.4,slate);
  crown(-14.53,1.31,129,5,2,2.7,0x948d80);
  column(-14.53,10.25,125.54,.17,20.5,.17,0xcec4a5);
  box(-13,19.43,125.54,3,2,.07,0xe53d26);
  const flag=sheet(384,256);
  flag.fillStyle='#e63a29';flag.fillRect(0,0,384,256);flag.fillStyle='#ffdf5c';
  for(const [x,y,r,a] of [[5,5,3,0],[10,2,1,4.17],[12,4,1,4.57],[12,7,1,4.99],[10,9,1,5.39]]){
    flag.beginPath();
    for(let i=0;i<10;i++){
      const angle=a+i*Math.PI/5,rr=i%2?r*.382:r;
      flag.lineTo(12.8*(x+rr*Math.sin(angle)),12.8*(y-rr*Math.cos(angle)));
    }
    flag.fill();
  }
  sign(picture(flag),-13,19.43,125.59,3,2);
}

function grounds({box,column,remote},houses){
  for(const x of tennisCourts){
    for(const s of [-1,1]){
      for(const offset of [5.485,4.115])box(x+s*offset,.016,-141,.084,.029,23.8,ivory);
      box(x,.016,-141+s*11.885,11,.029,.084,ivory);
      box(x,.016,-141+s*6.4,8.25,.029,.084,ivory);
    }
    box(x,.016,-141,.084,.029,12.8,ivory);
    for(const s of [-1,1])column(x+s*6.31,.58,-141,.12,1.16,.12,slate);
    for(let i=0;i<7;i++)box(x,.13+i*.14,-141,12.6,.036,.04,slate);
    for(let i=-31;i<=31;i++)box(x+i*.2,.58,-141,.021,.95,.035,slate);
    box(x,1.07,-141,12.6,.09,.07,ivory);
  }
  for(let j=0;j<=10;j++){
    const t=j*3.4;
    for(const x of [26,64])column(x,1.6,-158+t,.11,3.2,.11,0x39695c);
    for(const z of [-158,-124])column(26+t*1.12,1.6,z,.11,3.2,.11,0x39695c);
  }
  for(const y of [.4,1.3,2.2,3.1]){
    for(const x of [26,64])box(x,y,-141,.07,.07,34,0x39695c);
    box(45,y,-158,38,.07,.07,0x39695c);
    for(const x of [30,45,60])box(x,y,-124,x===45?15:8,.07,.07,0x39695c);
  }
  // White vaults over the bicycle racks. The equipment is shared with the detailed view.
  for(let i=0;i<10;i++){
    const x=shelter.x+(i-4.5)*6.62;
    for(let j=-3;j<=3;j++){
      const a=j*.233;
      box(x+4.56*Math.sin(a),1.72+4.56*Math.cos(a),shelter.z,1.12,.14,shelter.d,0xfffcf0,-a);
    }
  }
  for(let j=-5;j<=5;j++){
    const x=shelter.x+j*6.62;
    box(x,5,shelter.z,.19,.2,shelter.d,ivory);
    for(const dz of [-shelter.d/2,0,shelter.d/2])column(x,2.5,shelter.z+dz,.19,5,.19,ivory);
  }
  for(let i=0;i<6;i++){
    const z=33.5+16.6*i;
    for(const s of [-1,1]){
      const x=151+s*14;
      box(x,.43,z,1.4,.86,1.1,0x285e60);
      column(x,1.8,z,.23,3.6,.23,0x285e60);
      box(x-s*.67,3.28,z,1.5,.16,.15,0x285e60);
      box(x-s*1.3,3.52,z,.13,1.02,1.8,ivory);
      box(x-s*1.59,3.06,z,.54,.09,.57,clay);
    }
  }
  for(let k=0;k<6;k++){
    box(74.25-k*1.24,.27+.48*k,-67,1.27,.55,50,k%2?0x609fc0:0x4480a8);
  }
  for(const x of [87,154.6])for(const z of [-123,-18.2]){
    column(x,.8,z,.085,1.6,.085,ivory);
    box(x+.27,1.36,z,.52,.38,.024,0xda523c);
  }
  for(const z of [-122.6,-18.6]){
    box(120.8,2.42,z,7.45,.16,.15,ivory);
    for(const s of [-1,1])box(120.8+s*3.65,1.23,z,.16,2.46,.16,ivory);
  }
  for(const s of [-1,1]){
    if(s<0){
      for(const [a,b] of [[-160,westGate.z-3.63],[westGate.z+3.63,146]]){
        box(westGate.x,.6,(a+b)/2,.45,1.2,b-a,ivory);
      }
      for(const dz of [-3.63,3.63]){
        box(westGate.x,1.43,westGate.z+dz,.971,2.86,.971,slate);
        box(westGate.x,2.86,westGate.z+dz,1.18,.17,1.18,ivory);
      }
    }else box(171,.6,-7,.45,1.2,306,ivory);
    box(-15.85+s*(s<0?87:104),.6,144,s<0?130:164,1.2,.45,ivory);
    for(let z=-148;z<144;z+=21)if(s>0||Math.abs(z-westGate.z)>4.25)column(s<0?-168:171,.99,z,.92,2,.92,facade);
  }
  for(let x=-64;x<=35;x+=20)for(const z of [39,95]){
    if(z===95&&Math.abs(x+13)<14)continue;
    box(x,.48,z,2.62,.19,.72,0xaa7250);
    for(const s of [-1,1])box(x+s,.22,z,.19,.44,.44,slate);
  }
  for(const [x,,z,w,h,d] of houses){
    if(Math.max(Math.abs(x),Math.abs(z))>372||Math.abs(x)<175&&Math.abs(z)<182)continue;
    const height=Math.min(34,h);
    remote(x,height/2-1,z,w,height,d,0xd4d4ca);
    for(let y=3;y<height-2;y+=4)remote(x,y,z,w*.86,1.64,d+.14,0xa3b1b0);
  }
}
// Keep the paper cut-out look. Only the printed lawns and plant instances
// change on a new local date. Buildings and the stone monument stay fixed.
function plantLayer(root,trees,snow){
  const plants=trees.filter(([kind,x,,z],i)=>Math.max(Math.abs(x),Math.abs(z))<=198&&
    !inGateApproach(x,z)&&kind!=='grass'&&(!['red','shrub'].includes(kind)||i%3===0));
  const branches=bareWood(trees.filter(([,x,,z])=>!inGateApproach(x,z)),true);
  const roundBed=new T.Mesh(new T.CylinderGeometry(5.725,5.725,.13,24),new T.MeshLambertMaterial());
  roundBed.position.set(-129,.4,-102);
  snowOnPaper(roundBed.material,snow);
  roundBed.receiveShadow=true;root.add(roundBed);
  const crowns=new T.InstancedMesh(new T.DodecahedronGeometry(.55),
    new T.MeshLambertMaterial({name:'季节树冠'}),plants.length*2);
  crowns.castShadow=crowns.receiveShadow=true;
  root.add(branches.group,crowns);
  const greens=[0x78ae78,0x96bf76,0x639d79,0x78b488,0x5f9b75];
  const warm=[0xe8ae54,0xd97849,0xeabc62,0xc56137];
  const node=new T.Object3D(),tint=new T.Color();
  return (season,shade)=>{
    roundBed.material.color.setHex(0x8eb56c).lerp(new T.Color(0xd4ae68),season.dry);
    let index=0;
    function crown(x,y,z,w,h,a){
      node.position.set(x,y,z);node.scale.set(w,h,w);node.rotation.y=a;node.updateMatrix();
      crowns.setMatrixAt(index,node.matrix);crowns.setColorAt(index++,tint);
    }
    plants.forEach(([kind,x,y,z,w,h],i)=>{
      const shrub=kind==='red'||kind==='shrub',leaf=deciduous(kind);
      const width=w*(shrub?1.14:.87);
      const scale=leaf?Math.sqrt(season.leaves):1;
      shade(x,z,width*(.4+.6*scale));
      if(scale<.09)return;
      tint.setHex(kind==='red'?0xd37256:kind==='pine'?0x477f67:greens[i%greens.length]);
      if(leaf){
        tint.lerp(new T.Color(0xc3db79),season.spring*.61);
        tint.lerp(new T.Color(warm[i%warm.length]),season.autumn);
      }else tint.lerp(new T.Color(kind==='pine'?0x395f54:0x868c56),season.dry*.83);
      crown(x,y+h*(shrub?.48:.66),z,width*scale,h*(shrub?1:.75)*scale,i);
      if(kind==='broad'&&i%2===0)crown(x+w*.23,y+h*.58,z-w*.15,w*.59*scale,h*.46*scale,i);
    });
    crowns.count=index;crowns.visible=index>0;
    crowns.instanceMatrix.needsUpdate=true;
    if(crowns.instanceColor)crowns.instanceColor.needsUpdate=true;
    crowns.computeBoundingSphere();
  };
}
export function miniature([trees,houses],lightweight,emblem,exposure){
  const snow=snowField(exposure);
  const root=new T.Group(), shapes=parts(root);
  const size=lightweight?2048:3072,c=sheet(size,size);
  architecture(root,shapes,emblem);
  grounds(shapes,houses);
  for(const [kind,x,y,z,,h] of trees){
    if(kind==='pine'&&!inGateApproach(x,z)&&Math.max(Math.abs(x),Math.abs(z))<=198)
      shapes.column(x,y+h*.28,z,.25,h*.56,.25,0x907055);
  }
  shapes.finish();
  const applyPlants=plantLayer(root,trees,snow);
  const floor=new T.Mesh(new T.PlaneGeometry(400,400),new T.MeshLambertMaterial({map:picture(c)}));
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;root.add(floor);
  const field=sheet(lightweight?1024:1536,lightweight?3072:4096);
  const surface=new T.Mesh(new T.PlaneGeometry(100,286),
    new T.MeshLambertMaterial({map:picture(field),alphaTest:.5,polygonOffset:true,polygonOffsetUnits:-2}));
  surface.position.set(119,.004,-17);surface.rotation.x=-Math.PI/2;surface.receiveShadow=true;
  root.add(surface);
  snowOnPaper(floor.material,snow);snowOnPaper(surface.material,snow);
  const base=new T.Mesh(new T.PlaneGeometry(3200,3200),new T.MeshLambertMaterial({color:0xe1e2d8}));
  base.position.y=-.52;base.rotation.x=-Math.PI/2;root.add(base);
  let last,cover,rain;
  function garden(camera,time,sky,season){
    if(cover!==sky.cover||rain!==sky.rain){
      cover=sky.cover;rain=sky.rain;snow.update(sky);
    }
    if(last===season.midnight)return;
    last=season.midnight;
    applyPlants(season,terrain(c,season.dry));
    floor.material.map.needsUpdate=true;
    field.resetTransform();
    field.clearRect(0,0,field.canvas.width,field.canvas.height);
    field.scale(field.canvas.width/100,field.canvas.height/286);
    field.translate(-69,160);athletics(field,season.dry);
    surface.material.map.needsUpdate=true;
  }
  return {model:root,garden};
}
