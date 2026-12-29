// Local player faces -Z. Vertex-coloured meshes pivot at shoulders, wrists,
// hips, knees and ankles. Fingers uncurl with a second pose during a jump.
import * as T from './three.js';
import {armPose,eyeHeight} from './walk.js?v=43';

const navy=0x193a72,blue=0x254c8b,ink=0x0e244b,white=0xf3f5ee;
const skin=0xe9ad87,knuckle=0xe5a17d,sole=0xc5cdd0,gold=0xffc16a;
const {sin,cos,PI}=Math;
const {clamp,smoothstep}=T.MathUtils;
const up=new T.Vector3(0,1,0);
const mat=new T.MeshLambertMaterial({vertexColors:true});

// Elliptical sections [distance, radii X/Y, offset X/Y, bend]. The bend
// rotates the cross section around X so the fingers can fold under the palm.
function profile(rows,color,n=24){
  const positions=[],indices=[],colors=[];
  for(const [i,[d,w,h,x=0,y=0,b=0]] of rows.entries()){
    for(let j=0;j<n;j++){
      const a=2*PI*j/n,u=cos(a),v=sin(a);
      positions.push(x+w*u,y+h*v*cos(b),-d-h*v*sin(b));
      const shade=typeof color==='function'?color(u,v,i):color;
      const tint=new T.Color(shade).multiplyScalar(.92+.08*v);
      colors.push(tint.r,tint.g,tint.b);
      if(!i)continue;
      const p=(i-1)*n+j,q=(i-1)*n+(j+1)%n;
      indices.push(p,p+n,q,q,p+n,q+n);
    }
  }
  const end=(rows.length-1)*n;
  // Duplicate the cap rim so its flat normals and colour stay off the seams.
  for(const ring of [0,end]){
    const cap=positions.length/3;
    for(let j=0;j<n;j++){
      const k=3*(ring+j),c=3*(ring+Math.floor(n*.75));
      positions.push(positions[k],positions[k+1],positions[k+2]);
      colors.push(colors[c],colors[c+1],colors[c+2]);
    }
    for(let j=1;j<n-1;j++){
      if(ring===0)indices.push(cap,cap+j,cap+j+1);
      else indices.push(cap,cap+j+1,cap+j);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
function paint(g,color){
  const c=new T.Color(color),values=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<values.length;i+=3)c.toArray(values,i);
  g.setAttribute('color',new T.BufferAttribute(values,3));
  return g;
}
function oval(color,x,y,z,w,h,d){
  return paint(new T.SphereGeometry(1,14,10).scale(w,h,d).translate(x,y,z),color);
}
function box(color,x,y,z,w,h,d,rz=0){
  return paint(new T.BoxGeometry(w,h,d).rotateZ(rz).translate(x,y,z),color);
}
function mesh(parent,...pieces){
  for(const g of pieces)g.deleteAttribute('uv');
  const part=new T.Mesh(T.mergeGeometries(pieces),mat);
  parent.add(part);
  return part;
}

function hand(parent,winter){
  const palm=profile([
    [-.021,.021,.017],[-.009,.028,.022],[.008,.031,.024],[.034,.04,.025,0,-.002],
    [.064,.044,.023,0,-.001],[.084,.043,.021],[.094,.035,.016],[.10,.023,.011]
  ],(u,v,i)=>i>=5?knuckle:v<-.45?0xf1b491:skin);
  const fingers=[],extended=[];
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.021,length=[.96,1,.95,.79][i],r=[.0117,.012,.011,.0098][i];
    const z=.082-Math.abs(i-1)*.004;
    const curve=[
      [0,.88,0,0],[.014,1.04,.002,.05],[.027,.91,.000,.34],
      [.037,.96,-.007,.96],[.044,.84,-.022,1.43],[.043,.84,-.033,1.92],
      [.035,.74,-.043,2.48],[.024,.68,-.046,2.95],[.018,.36,-.046,3]
    ];
    const tint=(u,v,j)=>j===3||j===5?knuckle:skin;
    const knucklePad=oval(skin,x,.009,-z-.003,r*.96,.011,r*1.3);
    fingers.push(profile(curve.map(([d,k,y,b])=>[z+d*length,r*k,r*k,x+(i-1.5)*d*.056,y*length,b]),tint,14),knucklePad);
    // Open the fingers slightly for balance during a jump.
    extended.push(profile(curve.map(([,k],j)=>{
      const t=j/(curve.length-1);
      return [z+.09*t*length,r*k,r*k,x+(i-1.5)*t*.009,-.018*t*t,.38*t];
    }),tint,14),knucklePad);
  }
  const thumb=profile([
    [.014,.011,.01,-.02,-.004],[.037,.02,.018,-.035,-.008],
    [.051,.016,.016,-.043,-.013],[.063,.014,.014,-.051,-.011],
    [.079,.013,.014,-.053,-.008],[.094,.012,.012,-.049,-.006],
    [.104,.011,.01,-.045,-.004],[.109,.005,.004,-.042,-.004]
  ],skin,18);
  const nail=oval(0xf1c4a9,0,0,0,.006,.0016,.008).rotateZ(.72).rotateY(-.29).translate(-.056,.003,-.097);
  const hand=mesh(parent,palm,thumb,nail,...fingers);
  if(winter){
    const c=hand.geometry.attributes.color;
    const yarn=new T.Color(0x242e41);
    for(let i=0;i<c.count;i++){
      const shade=.73+c.getX(i)*.34;
      c.setXYZ(i,yarn.r*shade,yarn.g*shade,yarn.b*shade);
    }
    hand.scale.set(1.08,1.12,1.025);
  }
  for(const g of extended)g.deleteAttribute('uv');
  const open=T.mergeGeometries([palm,thumb,nail,...extended]);
  for(const key of ['position','normal'])hand.geometry.morphAttributes[key]=[open.attributes[key]];
  hand.updateMorphTargets();
  return hand;
}

// The watch and wrist stay anchored when switching thickness and sleeve length.
function sleeveParts(uniform){
  if(uniform==='summer')return [profile([
    [-.37,.061,.062],[-.315,.069,.065],[-.252,.067,.061],[-.158,.053,.05],
    [-.077,.042,.038],[-.042,.041,.037],[.002,.032,.026]
  ],skin)];
  if(uniform==='winter')return [
    profile([[-.383,.087,.089],[-.289,.092,.09],[-.253,.089,.087],[-.244,.083,.081],
      [-.232,.088,.086],[-.19,.086,.083],[-.165,.078,.074],[-.159,.073,.069],
      [-.151,.079,.075],[-.118,.078,.074],[-.094,.074,.071],[-.084,.065,.063],
      [-.076,.069,.065],[-.062,.058,.057],[-.059,.047,.044]
    ],(u,v,i)=>i===3||i===7||i===11?0x132c53:0x183561,36),
    profile([[-.067,.051,.048],[-.061,.052,.048],[-.032,.044,.039],[-.026,.038,.035]],
      (u,v)=>Math.cos(36*Math.atan2(v,u))>0?0x102346:0x183159,72)
  ];
  const fabric=profile([
    [-.39,.078,.079],[-.29,.078,.075],[-.265,.083,.08],[-.25,.081,.078],
    [-.206,.07,.067],[-.176,.077,.07,.003],[-.158,.068,.065],
    [-.126,.066,.066,-.003],[-.112,.069,.069],[-.093,.058,.061],
    [-.075,.06,.057],[-.067,.045,.041]
  ],(u,v,i)=>u<-.25&&u>-.65&&v>0?white:u<-.68&&v>0?blue:i===6||i===9?0x173362:navy,36);
  const cuff=profile([[-.077,.049,.045],[-.069,.048,.044],[-.033,.041,.036],[-.029,.037,.034]],ink);
  const trims=[.046,.052].map(d=>profile([[-d-.002,.045,.041],[-d,.045,.041]],white));
  return [fabric,cuff,...trims];
}
function sleeve(parent,left,uniform){
  const arm=mesh(parent,...sleeveParts(uniform));
  if(left){
    const strap=profile([[-.044,.047,.042],[-.042,.047,.042],[-.016,.04,.036],[-.012,.039,.033]],0x182334);
    const dial=new T.Group();arm.add(dial);
    dial.position.set(0,.039,.028);
    dial.rotation.x=-.12;
    const disc=(r,y,h,c)=>paint(new T.CylinderGeometry(r,r,h,32).translate(0,y,0),c);
    const marks=Array.from({length:12},(_,i)=>box(i%3?white:gold,0,0,-.0155,.0013,.0007,i%3?.002:.004).rotateY(i*PI/6).translate(0,.0063,0));
    mesh(arm,strap);
    mesh(dial,disc(.022,0,.009,0x344454),disc(.020,.0044,.002,0xc2cbd1),disc(.018,.0054,.001,ink),...marks);
    const hourHand=mesh(dial,box(gold,0,.007,-.0045,.002,.0009,.011));
    const minuteHand=mesh(dial,box(white,0,.008,-.006,.0014,.0008,.014));
    arm.setTime=h=>{hourHand.rotation.y=-h*PI/6;minuteHand.rotation.y=-h*2*PI};
  }
  return arm;
}
function shoe(parent){
  const soleShape=[[-.071,.024],[-.052,.045],[-.02,.049],[.053,.046],[.123,.056],[.175,.051],[.194,.039],[.205,.021]];
  const layer=(y,h,color)=>profile(soleShape.map(([z,w])=>[z,w,h,0,y+Math.max(0,z-.138)*.21]),color);
  const upper=profile([
    [-.065,.033,.043,0,.013],[-.041,.046,.055,0,.02],[.014,.044,.058,0,.022],
    [.061,.046,.046,0,.01],[.128,.053,.034,0,-.003],[.174,.05,.031,0,-.006],
    [.19,.038,.026,0,-.009],[.2,.019,.016,0,-.014]
  ],(u,v,i)=>i===0||i===3&&Math.abs(u)>.72?navy:white);
  const laces=[0,1,2,3,4].map(i=>box(0xfdfef9,0,.002,0,.06-i*.002,.005,.007,i%2?.07:-.07)
    .rotateX(-.36).translate(0,.068-i*.006,-.048-i*.016));
  return mesh(parent,layer(-.052,.023,sole),layer(-.043,.02,white),upper,
    oval(0x9aabb9,0,.04,-.078,.029,.011,.055).rotateX(-.09),...laces,
    box(navy,0,.036,-.128,.031,.004,.009),box(gold,0,.039,-.128,.016,.003,.003));
}
function leg(parent,winter){
  const stripe=(u,v,i)=>winter?(u>.975?0x526886:0x183561):u>.94?white:u>.83?blue:i===3?0x153260:navy;
  const thigh=mesh(parent,profile([
    [-.055,.034,.036],[.006,.093,.101],[.1,.103,.109],[.28,.09,.095],[.33,.084,.088],[.36,.09,.094],[.482,.079,.079]
  ],stripe,32).rotateX(PI/2));
  const shin=mesh(parent,profile([
    [-.048,.074,.075],[.02,.083,.085],[.07,.084,.082],[.23,.072,.078],
    [.32,.061,.064],[.35,.065,.07],[.37,.057,.058],[.39,.058,.061],[.402,.046,.046]
  ],stripe,32).rotateX(PI/2),oval(white,0,.406,0,.039,.072,.04));
  const foot=shoe(parent);
  const hip=new T.Vector3(),knee=new T.Vector3(),ankle=new T.Vector3(),axis=new T.Vector3();
  function connect(part,a,b){
    part.position.copy(a);
    axis.subVectors(b,a);
    part.scale.y=axis.length()/.432;
    part.quaternion.setFromUnitVectors(up,axis.normalize());
  }
  return (s,m)=>{
    // A foot travels back at ground speed during contact, then swings forward.
    const t=(m.phase+(s===1?0:.5))%1,contact=.5-.13*m.quick;
    const swing=Math.max(0,(t-contact)/(1-contact));
    const reach=(1.59+.64*m.quick)*contact*.5*m.amount;
    const step=reach*(t<contact?1-2*t/contact:-cos(PI*swing))*(1-m.lift);
    const raise=sin(PI*swing)*(.135+.114*m.quick)*m.amount;
    hip.set(.105,.957+m.up,.302);
    ankle.set(.12+s*m.side*step*.7,.113+raise+(.16+.048*s)*m.lift,
      .199-step*m.forward-m.lift*(.05+.115*s));
    axis.subVectors(ankle,hip);
    const bend=Math.sqrt(Math.max(.0006,.425**2-axis.lengthSq()*.25));
    axis.normalize();
    knee.set(0,0,-1).addScaledVector(axis,axis.z).normalize().multiplyScalar(bend);
    knee.addScaledVector(hip,.5).addScaledVector(ankle,.5);
    connect(thigh,hip,knee);connect(shin,knee,ankle);
    foot.scale.setScalar(1.12);foot.position.copy(ankle);
    foot.rotation.set(-raise*.97-.22*m.lift,-.09,0);
  };
}

function arm(parent,left,uniform){
  const pivot=new T.Group();
  parent.add(pivot);
  const winter=uniform==='winter',summer=uniform==='summer';
  const forearm=sleeve(pivot,left,uniform),palm=hand(pivot,winter);
  const shoulder=mesh(pivot,profile(summer?
    [[-.015,.078,.08],[.14,.081,.083],[.17,.083,.082],[.176,.069,.067],[.32,.067,.064]]:
    [[-.015,.078,.08],[.14,.081,.083],[.32,.079,.079]],
    (u,v,i)=>winter?0x183561:summer?(i>2?skin:i===2?navy:white):i===0||u>.62?white:navy).rotateX(PI/2));
  if(winter)shoulder.scale.x=shoulder.scale.z=1.19;
  const elbow=new T.Vector3(),axis=new T.Vector3();
  return (s,m,pitch,aspect,fov,hour)=>{
    const pose=armPose(s,m),reach=pose.reach;
    const portrait=smoothstep(1-aspect,0,.57);
    const low=smoothstep(-pitch,0,1.18);
    // A level camera crops the lower periphery. Bring just the forward arc
    // into view, tapering off in a wider field of view or when looking down.
    const arc=.65-(.22*m.quick*(1-m.lift)+.31*m.lift)-.009*(fov-63);
    pivot.position.y=eyeHeight+m.up;
    pivot.rotation.x=arc*smoothstep(reach,0,.84)*(1-low);

    const breath=.004*sin(m.time*2.24+s*.45);
    const start=shoulder.position;
    start.set(.22,-.265+breath,.18-.045*reach+.055*low);
    elbow.set(.27+.026*m.lift,start.y-.31*cos(pose.shoulder),start.z-.31*sin(pose.shoulder));
    axis.subVectors(elbow,start);
    shoulder.scale.y=axis.length()/.31;
    shoulder.quaternion.setFromUnitVectors(up,axis.normalize());

    // The sleeve runs backwards from the cuff to the elbow along local +Z.
    const yaw=.065+(.064+.15*portrait)*reach+s*m.sway*.13;
    forearm.rotation.set(pose.forearm-PI/2,yaw,-.47+.36*reach,'YXZ');
    forearm.position.set(0,0,-.315).applyQuaternion(forearm.quaternion).add(elbow);
    forearm.setTime?.(hour);
    palm.position.set(0,0,.031).applyQuaternion(forearm.quaternion).add(forearm.position);
    palm.rotation.set(pose.wrist-PI/2+m.nod*.05,yaw,-1.31+.68*reach+1.05*m.lift,'YXZ');
    palm.morphTargetInfluences[0]=pose.open;
  };
}

function outfit(uniform){
  const winter=uniform==='winter';
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,1,.045,4);
  const fill=new T.HemisphereLight(0xf0f5ff,0xd8c4b4,1.9);
  const sun=new T.DirectionalLight(0xfff1df,1.58);
  scene.add(fill,sun);
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d'),shade=ctx.createRadialGradient(32,32,2,32,32,31);
  shade.addColorStop(0,'rgba(13,19,40,.37)');shade.addColorStop(1,'rgba(13,19,40,0)');
  ctx.fillStyle=shade;ctx.fillRect(0,0,64,64);
  const shadow=new T.Mesh(new T.PlaneGeometry(.98,1.18).rotateX(-PI/2),new T.MeshBasicMaterial({
    transparent:true,depthWrite:false,map:new T.CanvasTexture(canvas)
  }));
  scene.add(shadow);
  const limbs=[-1,1].map(s=>{
    const side=new T.Group();
    side.scale.x=s;
    scene.add(side);
    return {s,arm:arm(side,s===-1,uniform),leg:leg(side,winter)};
  });
  const coat=mesh(scene,profile([[0,.191,.134],[.058,.198,.144],[.19,.216,.15],[.40,.221,.171]],
    (u,v,i)=>winter?0x183561:uniform==='summer'||Math.abs(v)>.99&&u<.01?white:i===0?ink:navy,48).rotateX(PI/2));
  if(winter)coat.scale.set(1.08,1,1.11);
  return function draw(renderer,view,m,{hour,sun:solar},key){
    const day=smoothstep(solar.elevation,-8,7);
    fill.intensity=.58+1.35*day;
    sun.intensity=.18+.5*key.intensity;
    sun.color.copy(key.color);
    sun.position.copy(key.position).applyAxisAngle(up,-view.rotation.y);
    camera.aspect=view.aspect;
    camera.fov=clamp(view.fov,58,96);
    camera.rotation.set(view.rotation.x,0,m.roll,'YXZ');
    camera.position.set(m.lean,eyeHeight+m.up,0);
    camera.updateProjectionMatrix();
    coat.position.set(0,.88+m.up,.46);
    shadow.position.set(0,.025-m.height,.16);
    shadow.material.opacity=1-.65*m.lift;
    for(const limb of limbs){
      limb.arm(limb.s,m,view.rotation.x,camera.aspect,camera.fov,hour);
      limb.leg(limb.s,m);
    }
    // Keep the near plane of the campus unchanged for distant running lanes.
    // A short second pass also prevents a wall cutting the hands in half.
    renderer.autoClear=false;
    renderer.clearDepth();
    renderer.render(scene,camera);
    renderer.autoClear=true;
  };
}

export function firstPersonBody(){
  const looks=new Map();
  return (renderer,view,m,climate,key)=>{
    const {uniform}=climate.season;
    if(!looks.has(uniform))looks.set(uniform,outfit(uniform));
    looks.get(uniform)(renderer,view,m,climate,key);
  };
}
