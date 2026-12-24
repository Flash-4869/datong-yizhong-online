import * as T from './three.js';

export function randomStream(seed){
  return ()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
}

export function surface(width,height,paint){
  const c=document.createElement('canvas');
  c.width=width;c.height=height;
  paint(c.getContext('2d'),width,height);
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

function woodgrain(){
  const next=randomStream(425);
  return surface(512,512,c=>{
    c.fillStyle='#f5eade';c.fillRect(0,0,512,512);
    for(let i=0;i<1550;i++){
      const x=next()*540,y=next()*630-120;
      c.beginPath();c.moveTo(x,y);
      c.bezierCurveTo(x+next()*5,y+70,x-2,y+104,x+1,y+next()*365);
      c.strokeStyle=next()<.37?'#a66c3316':'#ffffff36';
      c.lineWidth=.4+next()*1.5;c.stroke();
    }
  });
}

export function roomKit(group,teaching=true){
  // Ceiling bounce is local to this room. Leave the outdoor lights,
  // sun shadows and exposure of the rest of campus alone.
  const light={value:new T.Vector2()};
  function finish(map=null,roughness=.72){
    const m=new T.MeshStandardMaterial({map,roughness,envMapIntensity:.15});
    if(!teaching)m.defines={...m.defines,PASSAGE:1};
    m.onBeforeCompile=shader=>{
      shader.uniforms.roomLight=light;
      shader.vertexShader='varying vec3 vRoom;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        vec4 pRoom=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          pRoom=instanceMatrix*pRoom;
        #endif
        vRoom=pRoom.xyz;
        #ifdef PASSAGE
          vRoom.z=58.;
          vRoom.y=mod(vRoom.y-.919+.05,3.9)-.05;
        #endif
        #include <project_vertex>`);
      shader.fragmentShader='uniform vec2 roomLight; varying vec3 vRoom;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        float edge=min(min(vRoom.x-1.14,10.26-vRoom.x),min(vRoom.z-60.54,68.46-vRoom.z));
        float room=step(60.5,vRoom.z);
        float sky=smoothstep(60.,69.,vRoom.z)*room*roomLight.x;
        float corner=mix(1.,.78+.22*smoothstep(0.,.44,edge),room);
        float foot=mix(1.,.65+.35*smoothstep(.02,.48,vRoom.y),room);
        float upRoom=inverseTransformDirection(normal,viewMatrix).y;
        float bounce=.65+.28*upRoom+.16*smoothstep(.2,2.2,vRoom.y);
        float streak=.5+.5*cos(2.793*(vRoom.z-64.5));
        float lamp=.88+.12*streak+.18*smoothstep(2.2,3.35,vRoom.y)*streak;
        #ifdef PASSAGE
          foot=mix(.68,1.,smoothstep(.04,.62,vRoom.y));
          if (upRoom>.96) foot=1.;
        #endif
        vec3 fill=vec3(1.,.928,.803)*bounce*lamp*roomLight.y+vec3(.18,.232,.292)*sky;
        outgoingLight=(outgoingLight+diffuseColor.rgb*fill)*corner*foot;
        #include <opaque_fragment>`);
    };
    return m;
  }
  const solid=finish(),wood=finish(woodgrain(),.45);
  const glow=new T.MeshBasicMaterial({color:0xffffff});
  const glass=new T.MeshStandardMaterial({color:0x90b2bd,envMapIntensity:.45,roughness:.12,
    transparent:true,opacity:.105,side:T.DoubleSide,depthWrite:false});
  const cube=new T.BoxGeometry(),plank=plywood(),tube=new T.CylinderGeometry(1,1,1,12);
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
  function panel(map,x,y,z,w,h,ry=0,rx=0){
    if(!materialMaps.has(map))materialMaps.set(map,finish(map));
    add(sheet,materialMaps.get(map),0xffffff,x,y,z,w,h,1,rx,ry);
  }
  function build(){
    for(const [geometry,paints] of batches)for(const [material,list] of paints){
      const mesh=new T.InstancedMesh(geometry,material,list.length);
      list.forEach(([matrix,color],i)=>{
        mesh.setMatrixAt(i,matrix);
        mesh.setColorAt(i,color);
      });
      mesh.castShadow=material!==glass&&material!==glow&&geometry!==sheet;
      mesh.receiveShadow=material!==glass&&material!==glow;
      group.add(mesh);
    }
    batches.clear();
    return (_hour,day,sky)=>{
      light.value.set(day,teaching?.64-day*(.51-.19*sky.clouds):.54-day*.18);
      glow.color.setRGB(3.6,3.56,3.26).multiplyScalar(1-.64*day);
    };
  }
  return {
    build,rod,panel,box:add.bind(null,cube,solid),board:add.bind(null,plank,wood),
    round:add.bind(null,plank,solid),light:add.bind(null,cube,glow,0xffffff),
    glass:add.bind(null,cube,glass,0xffffff),sphere:add.bind(null,leaf,solid)
  };
}
