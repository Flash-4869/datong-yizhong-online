import * as T from './three.js';
import {roomField} from './indoor-light.js?v=34';
import {indoorFinish} from './interior-finish.js?v=34';
import {glaze} from './window-light.js?v=34';
import {roomSetting} from './indoor-routine.js?v=34';

export function randomStream(seed){
  return ()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
}

// Prepare printed surfaces in separate time slices on an approach. Materials
// are shared between rooms, so the pending paint belongs to the texture, not
// to whichever room first created it. Non-streamed builders remain synchronous.
const painters=new WeakMap();
let stagingArt=false;
export function surface(width,height,paint){
  const map=new T.CanvasTexture(null);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  function* draw(){
    const c=document.createElement('canvas');
    c.width=width;c.height=height;
    const work=paint(c.getContext('2d',{willReadFrequently:true}),width,height);
    if(work?.next)yield* work;
    map.image=c;
    map.needsUpdate=true;
    painters.delete(map);
  }
  const task=draw();
  if(stagingArt)painters.set(map,task);
  else while(!task.next().done){/* synchronous build */}
  return map;
}

export function deferSurfaces(build){
  const before=stagingArt;
  stagingArt=true;
  try{return build()}finally{stagingArt=before}
}

export function* buildSurfaces(group,build,preview){
  deferSurfaces(build);
  const maps=new Set(),floors=new Set(),printed=new Set();
  group.traverse(mesh=>{
    const map=mesh.material?.map;
    if(!painters.has(map))return;
    // Paint the signs seen through doors before the large terrazzo overlays.
    // Only withhold an unfinished print, never the underlying room or glass.
    (map.userData.floor?floors:maps).add(map);
    if(preview&&mesh.material.alphaTest>0){
      printed.add(mesh.material);
      mesh.material.visible=false;
    }
  });
  yield;
  for(const map of [...maps,...floors]){
    // A nearer room may finish a shared sheet between two slices.
    while(painters.has(map)){
      const {done}=painters.get(map).next();
      yield done?map:undefined;
    }
    for(const material of printed)if(material.map===map)material.visible=true;
  }
}

// A small bevel catches the window on the front edge of each plywood top.
// Its local coordinates are also the grain coordinates.
function plywood(){
  const outline=new T.Shape(),r=.055;
  outline.moveTo(r,0);
  for(const [x,y,a] of [[1-r,r,-.5],[1-r,1-r,0],[r,1-r,.5],[r,r,1]]){
    outline.absarc(x,y,r,Math.PI*a,Math.PI*(a+.5),false);
  }
  outline.closePath();
  return new T.ExtrudeGeometry(outline,{depth:.78,bevelSize:.01,bevelThickness:.11,
    bevelSegments:2,curveSegments:3,steps:1}).center().rotateX(-Math.PI/2);
}

// A long-cut ash veneer with irregular latewood bands, pores and rubbed edges.
// Generate one sheet per session. All rooms sample it in local board coordinates.
let veneer;
function woodgrain(){
  const rand=randomStream(425);
  veneer??=surface(768,768,(c,w,h)=>{
    c.fillStyle='#fff5e4';c.fillRect(0,0,w,h);
    for(let i=0;i<980;i++){
      const x=rand()*w,y0=rand()*h*1.6-h,span=h*(.4+rand());
      c.beginPath();
      for(let y=y0;y<y0+span;y+=9){
        const bow=Math.sin(x*.034+y*.014)*1.5+9*Math.sin(x*.027+y*.006)+
          Math.exp(-(((x-262)/77)**2+((y-264)/135)**2))*(x-262)*1.58;
        c.lineTo(x+bow+rand()*.78,y);
      }
      c.strokeStyle=i%3===0?'#a35e231a':i%3===1?'#6e411412':'#ffffff63';
      c.lineWidth=.4+rand()**3*5;c.stroke();
    }
    for(let i=0;i<5300;i++){
      c.fillStyle=i%3?'#6e3c1824':'#ffffff90';
      c.fillRect(rand()*w,rand()*h,rand()*1.5,rand()*6);
    }
    for(let i=0;i<55;i++){
      const x=rand()*w,y=rand()*h,l=rand()**3;
      c.beginPath();c.moveTo(x,y);c.lineTo(x+(rand()-.5)*l*64,y+l*84);
      c.strokeStyle=rand()<.6?'#fffefac2':'#74554237';c.lineWidth=.4+rand();c.stroke();
    }
  });
  return veneer;
}

// Soft occlusion baked in the immediate support plane. Non-shadow light
// catchers are excluded from the editable geometry export.
let contactPaint;
function softContact(){
  if(contactPaint)return contactPaint;
  const map=surface(96,96,c=>{
    const g=c.createRadialGradient(48,48,0,48,48,48);
    for(const [t,a] of [[0,.87],[.43,.72],[.69,.39],[1,0]])g.addColorStop(t,'rgba(31,19,9,'+a+')');
    c.fillStyle=g;c.fillRect(0,0,96,96);
  });
  contactPaint=new T.MeshBasicMaterial({map,transparent:true,opacity:.66,depthWrite:false});
  contactPaint.name='indirect-contact';
  return contactPaint;
}

// The local coordinates of each kit are stable across instances of a room.
// Add diffuse light from the windows and fittings, keeping the real directional
// shadow and moving sun. Passages have stacked floors and shared stair volumes.
export function roomKit(group,teaching=true,sharedField,zone=teaching?'teaching':'passage',mirror=null){
  const commons=typeof teaching==='object';
  const field=sharedField||((commons||!teaching)&&roomField(group));
  const roomSky={value:new T.Vector3(1,0,0)},roomPower={value:new T.Vector3(.4,0,0)};
  const windowSun={value:new T.Vector3()};
  const env={field,roomSky,roomPower,windowSun};
  function finish(map=null,roughness=.72,type=map?'print':'solid'){
    const m=new T.MeshStandardMaterial({map,roughness,envMapIntensity:.15});
    if(teaching!=='outside')m.userData.finish=type;
    return indoorFinish(m,teaching,env,type);
  }
  const solid=finish(),wood=finish(woodgrain(),.45,'wood');
  const metal=finish(null,.36,'metal');
  const fabric=finish(null,.94,'cloth');fabric.side=T.DoubleSide;
  const glow=new T.MeshBasicMaterial({color:0xffffff});
  const deskGlow=new T.MeshBasicMaterial({color:0xffffff});
  glow.userData.fixture='ceiling';
  deskGlow.userData.fixture='task';
  const glass=new T.MeshStandardMaterial({color:0x90b2bd,envMapIntensity:.45,roughness:.12,
    transparent:true,opacity:.105,side:T.DoubleSide,depthWrite:false});
  if(teaching!=='outside')glaze(glass,roomSky,roomPower,mirror);
  const cube=new T.BoxGeometry(),plank=plywood(),tube=new T.CylinderGeometry(1,1,1,12);
  const drum=commons||teaching==='outside'?new T.CylinderGeometry(1,1,1,64):null;
  const leaf=new T.SphereGeometry(1,9,6),sheet=new T.PlaneGeometry();
  const layers=new Map(),transform=new T.Object3D(),v=new T.Vector3(),up=new T.Vector3(0,1,0);
  const materialMaps=new Map();
  let staging='',desk=-1;
  function stage(name,render){
    const old=staging;
    staging=name;
    try{render()}finally{staging=old}
  }
  function atDesk(slot,render){
    desk=slot;
    try{render()}finally{desk=-1}
  }
  function add(geometry,material,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    if(!layers.has(staging))layers.set(staging,new Map());
    const batches=layers.get(staging);
    if(!batches.has(geometry))batches.set(geometry,new Map());
    const paints=batches.get(geometry);
    if(!paints.has(material))paints.set(material,[]);
    transform.position.set(x,y,z);transform.scale.set(w,h,d);
    if(rx?.isQuaternion)transform.quaternion.copy(rx);
    else transform.rotation.set(rx,ry,rz,'YXZ');
    transform.updateMatrix();
    paints.get(material).push([transform.matrix.clone(),new T.Color(color),desk]);
  }
  function rod(color,r,a,b){
    v.set(...b).sub(new T.Vector3(...a));
    const h=v.length();
    const brushed=teaching!=='outside'&&[0x7d9195,0x929d99,0xa9afad,0x78848a,0xb3babe,0xb9b8ad,
      0x899697,0x859297,0x979c9b,0x9a9c99,0x637377,0x65747b].includes(color);
    add(tube,brushed?metal:solid,color,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,h,r,
      new T.Quaternion().setFromUnitVectors(up,v.normalize()));
  }
  function print(geometry,map,x,y,z,w,h,d,rx=0,ry=0,roll=0){
    if(!materialMaps.has(map)){
      const paint=finish(map,.59);
      paint.alphaTest=.46;
      materialMaps.set(map,paint);
    }
    add(geometry,materialMaps.get(map),0xffffff,x,y,z,w,h,d,rx,ry,roll);
  }
  function panel(map,x,y,z,w,h,ry=0,rx=0,roll=0){
    print(sheet,map,x,y,z,w,h,1,rx,ry,roll);
  }
  function build(){
    const pieces=[];
    for(const [staging,batches] of layers)for(const [geometry,paints] of batches)for(const [material,list] of paints){
      const mesh=new T.InstancedMesh(geometry,material,list.length);
      if(teaching!=='outside')mesh.userData.zone=zone;
      if(staging)mesh.userData.staging=staging;
      if(list.some(item=>item[2]>=0))mesh.userData.slots=new Int8Array(list.length);
      list.forEach(([matrix,color,slot],i)=>{
        if(mesh.userData.slots)mesh.userData.slots[i]=slot;
        mesh.setMatrixAt(i,matrix);
        mesh.setColorAt(i,color);
      });
      mesh.castShadow=material!==glass&&!material.isMeshBasicMaterial&&geometry!==sheet;
      mesh.receiveShadow=material!==glass&&!material.isMeshBasicMaterial;
      group.add(mesh);
      if(staging)pieces.push(mesh);
    }
    layers.clear();
    return (_hour,day,sky,state)=>{
      if(teaching==='outside'){
        glow.color.setRGB(3.6,3.56,3.26).multiplyScalar(1-.64*day);
        return;
      }
      const status=state||{phase:'lesson',minute:500,regular:true,meal:false,cloud:sky.clouds||0,
        light:day,direct:day,daylight:day,warmth:0,wet:0,frost:0,sun:{}};
      const setting=roomSetting(zone,status);
      const {ceiling,task,quiet}=setting;
      const {east=0,south=0,up=0}=status.sun;
      windowSun.value.set(east/Math.max(.05,south),up/Math.max(.05,south),
        status.direct*T.MathUtils.smoothstep(south,.06,.29));
      roomSky.value.set(status.daylight,status.warmth,status.wet>.06?-status.wet:status.frost);
      roomPower.value.set(ceiling,task,quiet?.68:.16*(1-status.light));
      glow.color.setRGB(1.01,.957,.843).multiplyScalar(.18+ceiling*4.19);
      deskGlow.color.setRGB(1,.82,.57).multiplyScalar(.16+task*5.8);
      for(const mesh of pieces)applyStage(mesh,setting);
    };
  }
  return {
    stage,atDesk,
    upholstery:add.bind(null,plank,fabric),
    contact:(x,y,z,w,d,ry=0,rx=-Math.PI/2)=>add(sheet,softContact(),0xffffff,x,y+(commons&&y===0?.0046:.0009),z,w,d,1,rx,ry),
    cloth:(geo,color,x,y,z)=>add(geo,fabric,color,x,y,z,1,1,1),
    build,rod,panel,print,
    joinery:(geo,color,...args)=>add(geo,wood,color,...args),
    casting:(geo,color,...args)=>add(geo,metal,color,...args),
    box:add.bind(null,cube,solid),board:add.bind(null,plank,wood),
    timber:add.bind(null,cube,wood),disc:add.bind(null,drum,solid),
    round:add.bind(null,plank,solid),metal:add.bind(null,cube,metal),
    light:(x,y,z,...args)=>add(cube,y>.92&&y<1.53?deskGlow:glow,0xffffff,x,y,z,...args),
    glass:add.bind(null,cube,glass,0xffffff),sphere:add.bind(null,leaf,solid)
  };
}

export function applyStage(mesh,setting){
  const key=mesh.userData.staging;
  if(key==='chairs'){
    mesh.position.x=setting.props.packed?-.112:0;
  }else if(key)mesh.visible=setting.props[key];
}
