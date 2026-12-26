import * as T from './three.js';
import {roomField,probeGLSL} from './indoor-light.js?v=32';

export function randomStream(seed){
  return ()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
}

export function surface(width,height,paint){
  const c=document.createElement('canvas');
  c.width=width;c.height=height;
  // These are off-screen texture sources. Replaying thousands of small
  // strokes on an emulated GPU before WebGL reads them can stall first paint.
  paint(c.getContext('2d',{willReadFrequently:true}),width,height);
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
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
export function roomKit(group,teaching=true,sharedField){
  const light={value:new T.Vector2()};
  const commons=typeof teaching==='object';
  const field=sharedField||(commons&&roomField(group));
  function finish(map=null,roughness=.72){
    const m=new T.MeshStandardMaterial({map,roughness,envMapIntensity:.15});
    if(teaching==='outside'){
      m.envMapIntensity=.63;
      return m;
    }
    if(!teaching)m.defines={...m.defines,PASSAGE:1};
    if(commons)m.defines={...m.defines,READING_HALL:1};
    if(field)m.defines={...m.defines,ROOM_FIELD:1};
    m.onBeforeCompile=shader=>{
      if(field)Object.assign(shader.uniforms,field());
      shader.uniforms.roomLight=light;
      if(commons)shader.uniforms.hallDimensions={value:teaching};
      shader.vertexShader='varying vec3 vRoom;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        vec4 pRoom=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          pRoom=instanceMatrix*pRoom;
        #endif
        vRoom=pRoom.xyz;
        #include <project_vertex>`);
      shader.fragmentShader=probeGLSL+'uniform vec2 roomLight; uniform vec3 hallDimensions; varying vec3 vRoom;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 nRoom=inverseTransformDirection(normal,viewMatrix);
        float yRoom=vRoom.y;
        float edge,ceilingGap,windowLight,lamp,falloff;
        #ifdef PASSAGE
          yRoom=mod(yRoom-.919+.19,3.9)-.19;
          float lane=1.-smoothstep(.08,.83,abs(nRoom.y));
          float glow=.5+.5*cos(vRoom.x*2.18)*cos(vRoom.z*2.14);
          lamp=.48+.6*glow+.27*glow*smoothstep(2.3,3.1,yRoom);
          edge=1.;
          ceilingGap=abs(3.08-yRoom);
          windowLight=.09+.18*smoothstep(59.,69.,vRoom.z);
          falloff=.82-.13*lane;
        #elif defined(READING_HALL)
          // x=0 is the entrance facade. The tables sit in successive pools
          // of lamplight, with cooler daylight extending in from the doors.
          edge=min(hallDimensions.y-abs(vRoom.z),min(vRoom.x+hallDimensions.x,-vRoom.x));
          ceilingGap=hallDimensions.z-yRoom;
          float glow=(.5+.5*cos((vRoom.x+2.)*1.570796))*(.5+.5*cos(vRoom.z*1.570796));
          lamp=.59+.65*glow+.48*glow*smoothstep(.8,3.,yRoom);
          windowLight=smoothstep(-11.,1.,vRoom.x)*(.54+.38*nRoom.x);
          falloff=.51+.21*windowLight;
        #else
          edge=min(min(vRoom.x-1.17,10.23-vRoom.x),min(vRoom.z-60.61,68.45-vRoom.z));
          float pane=smoothstep(60.5,69.,vRoom.z);
          float stripe=.5+.5*cos(2.756*(vRoom.z-64.5));
          float band=.5+.5*cos(2.26*(vRoom.x-5.86));
          lamp=.51+.29*stripe+.36*band+.33*stripe*band*smoothstep(1.8,3.,yRoom);
          windowLight=(.08+.88*pane)*(.76+.53*nRoom.z);
          falloff=.65+.22*pane;
          ceilingGap=3.075-yRoom;
        #endif
        float baseFade=mix(.54,1.,smoothstep(.015,.48,yRoom));
        float foot=mix(baseFade,1.,smoothstep(.52,.95,nRoom.y));
        float border=.68+.32*smoothstep(-.17,.57,edge);
        float cornice=mix(.73+.27*smoothstep(-.04,.38,ceilingGap),1.,max(0.,-nRoom.y));
        float bounce=.69+.33*nRoom.y+.12*smoothstep(.5,1.84,yRoom);
        vec3 fill=vec3(1.,.842,.655)*bounce*lamp*roomLight.y+
          vec3(.27,.346,.42)*windowLight*roomLight.x;
        vec3 sunBeam=reflectedLight.directDiffuse+reflectedLight.directSpecular;
        vec3 indirect=(outgoingLight-sunBeam)*falloff+diffuseColor.rgb*fill;
        #ifdef ROOM_FIELD
          vec2 visibility=indoorVisibility(vRoom,nRoom);
          indirect*=visibility.x;
          indirect+=diffuseColor.rgb*vec3(.782,.62,.398)*visibility.y*(.49+.51*max(0.,nRoom.y));
        #endif
        outgoingLight=(sunBeam+indirect)*border*foot*cornice;
        #include <opaque_fragment>`);
    };
    return m;
  }
  const solid=finish(),wood=finish(woodgrain(),.45);
  const fabric=finish(null,.94);fabric.side=T.DoubleSide;
  const glow=new T.MeshBasicMaterial({color:0xffffff});
  const glass=new T.MeshStandardMaterial({color:0x90b2bd,envMapIntensity:.45,roughness:.12,
    transparent:true,opacity:.105,side:T.DoubleSide,depthWrite:false});
  const cube=new T.BoxGeometry(),plank=plywood(),tube=new T.CylinderGeometry(1,1,1,12);
  const drum=commons||teaching==='outside'?new T.CylinderGeometry(1,1,1,64):null;
  const leaf=new T.SphereGeometry(1,9,6),sheet=new T.PlaneGeometry();
  const batches=new Map(),transform=new T.Object3D(),v=new T.Vector3(),up=new T.Vector3(0,1,0);
  const materialMaps=new Map();
  function add(geometry,material,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    if(!batches.has(geometry))batches.set(geometry,new Map());
    const paints=batches.get(geometry);
    if(!paints.has(material))paints.set(material,[]);
    transform.position.set(x,y,z);transform.scale.set(w,h,d);
    if(rx?.isQuaternion)transform.quaternion.copy(rx);
    else transform.rotation.set(rx,ry,rz,'YXZ');
    transform.updateMatrix();
    paints.get(material).push([transform.matrix.clone(),new T.Color(color)]);
  }
  function rod(color,r,a,b){
    v.set(...b).sub(new T.Vector3(...a));
    const h=v.length();
    add(tube,solid,color,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,h,r,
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
    for(const [geometry,paints] of batches)for(const [material,list] of paints){
      const mesh=new T.InstancedMesh(geometry,material,list.length);
      list.forEach(([matrix,color],i)=>{
        mesh.setMatrixAt(i,matrix);
        mesh.setColorAt(i,color);
      });
      mesh.castShadow=material!==glass&&material!==glow&&geometry!==sheet;
      mesh.receiveShadow=material!==glass&&material!==glow&&material!==contactPaint;
      group.add(mesh);
    }
    batches.clear();
    return (_hour,day,sky)=>{
      const ceiling=commons?.66-.25*day:teaching?.56-day*(.442-.13*sky.clouds):.52-.31*day;
      light.value.set(day,ceiling);
      glow.color.setRGB(3.6,3.56,3.26).multiplyScalar(1-.64*day);
    };
  }
  return {
    contact:(x,y,z,w,d,ry=0,rx=-Math.PI/2)=>add(sheet,softContact(),0xffffff,x,y+(commons&&y===0?.0046:.0009),z,w,d,1,rx,ry),
    cloth:(geo,color,x,y,z)=>add(geo,fabric,color,x,y,z,1,1,1),
    build,rod,panel,print,box:add.bind(null,cube,solid),board:add.bind(null,plank,wood),
    timber:add.bind(null,cube,wood),disc:add.bind(null,drum,solid),
    round:add.bind(null,plank,solid),light:add.bind(null,cube,glow,0xffffff),
    glass:add.bind(null,cube,glass,0xffffff),sphere:add.bind(null,leaf,solid)
  };
}
