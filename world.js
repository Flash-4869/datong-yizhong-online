import {miniature} from './miniature.js?v=11';
import {inShelter} from './landmarks.js?v=11';
import {addFacilities,onCourt,occupied} from './facilities.js?v=11';
import {students} from './students.js?v=12';
import {alignSurfaces} from './surfaces.js?v=11';
import {planting,removePlant,renewedGround} from './layout.js?v=11';
import {addLandscape} from './landscape.js?v=11';
import * as T from './three.js';

const readJSON=async url=> (await fetch(url)).json();
const loader=new T.TextureLoader();
async function texture(path){
  const t=await loader.loadAsync(path);
  t.colorSpace=T.SRGBColorSpace;
  return t;
}
async function surroundings(scene,[trees,houses],lightweight){
  const {grove}=await import('./grove.js?v=12');
  const garden=await grove(scene,trees,texture,lightweight);
  // Distant residential facades follow the footprints and heights in the source.
  const canvas=document.createElement('canvas');
  canvas.width=512; canvas.height=384;
  const ctx=canvas.getContext('2d');
  function panel(c,x,y,w,h){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  panel('#bfbdb5',0,0,512,384);
  for(let j=0;j<4;j++)for(let i=0;i<8;i++){
    const x=i*64,y=j*96;
    panel(i%4===1?'#a5a7a2':'#d4cfc3',x,y,64,90);
    panel('#a09e97',x,y+1,64,5);
    panel('#777c7e',x+8,y+16,48,57);
    panel('#ece9db',x+5,y+72,54,4);
    panel('#918d87',x+6,y+76,54,7);
    for(let k=0;k<2;k++){
      const level=(i*11+j*7+k*3)%5;
      const u=x+13+21*k;
      panel(['#6d7980','#57676e','#74868c','#a09989','#85959a'][level],u,y+21,19,47);
      panel('#9ea5a2',u,y+32,19,2);
      if(level===3)panel('#b5b5ab',u,y+34,10,34);
      panel('#4e5960',u,y+21,19,5);
    }
    if(i%3===0){
      panel('#767471',x+42,y+58,21,15);
      panel('#c7c9c6',x+41,y+57,20,12);
    }
  }
  const wall=new T.CanvasTexture(canvas);
  wall.colorSpace=T.SRGBColorSpace;wall.wrapS=wall.wrapT=T.RepeatWrapping;
  const walls=new T.MeshLambertMaterial({map:wall,vertexColors:true});
  walls.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',`
      #include <fog_fragment>
      gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,.34*smoothstep(55.,270.,vFogDepth));
    `);
  };
  const roof=new T.MeshLambertMaterial({color:0xb2b2b1});
  const sides=[],tops=[];
  houses.forEach(([x,y,z,w,h,l])=>{
    const g=new T.BoxGeometry(w,h,l);
    g.translate(x,y,z);
    const tint=new T.Color([0xbec4c7,0xd3cfc8,0xaaaaa9,0xcebda8,0xb6b8b6][Math.abs(Math.round(x*13+z))%5]);
    const colors=new T.BufferAttribute(new Float32Array(24*3),3);
    g.setAttribute('color',colors);
    const uv=g.attributes.uv;
    for(let i=0;i<24;i++){
      colors.setXYZ(i,tint.r,tint.g,tint.b);
      uv.setXY(i,uv.getX(i)*Math.round((i<8?l:w)/3)/8,uv.getY(i)*Math.round(h/3.15)/4);
    }
    const ix=g.index.array;
    const top=g.clone();
    top.setIndex(Array.from(ix.slice(12,18)));tops.push(top);
    g.setIndex([...ix.slice(0,12),...ix.slice(24)]);sides.push(g);
  });
  for(const [geom,mat] of [[sides,walls],[tops,roof]]){
    const group=new T.Mesh(T.mergeGeometries(geom),mat);
    scene.add(group);
  }
  const ground=new T.Mesh(new T.PlaneGeometry(3400,3400),new T.MeshLambertMaterial({color:0x9c9d87}));
  ground.rotation.x=-Math.PI/2;ground.position.y=-.44;ground.receiveShadow=true;
  scene.add(ground);
  return garden;
}
async function walkMap(){
  const im=new Image();
  im.src='./walk.png';await im.decode();
  const sheet=document.createElement('canvas');
  sheet.width=im.width;sheet.height=im.height;
  const ctx=sheet.getContext('2d');
  ctx.drawImage(im,0,0);const pixels=ctx.getImageData(0,0,im.width,im.height).data;
  return (x,z)=> Math.abs(x)<188 && Math.abs(z)<182 && !occupied(x,z) &&
    (inShelter(x,z)||onCourt(x,z)||renewedGround(x,z)||pixels[4*(Math.floor(x*4+800)+1600*Math.floor(z*4+800))]===0);
}

// Keep the original HDR lighting direction at 14:00. Other hours are a visual
// approximation, with the sunlight entering from the east in the morning.
function daylight(scene,sky,renderer,lightweight,simple,syncSun){
  const domeGeometry=new T.SphereGeometry(1400,48,32);
  const uv=domeGeometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i));
  const dome=new T.Mesh(domeGeometry,new T.MeshBasicMaterial({
    map:sky,side:T.BackSide,depthWrite:false,fog:false,toneMapped:simple
  }));
  dome.renderOrder=1000;
  dome.frustumCulled=false;
  scene.add(dome);
  // A separate texture wrapper shares the sky pixels without changing the
  // ordinary UV mapping on the dome. Render the reflections once.
  if(!simple&&renderer.shadowMap.enabled){
    scene.environment=sky.clone();
    scene.environment.mapping=T.EquirectangularReflectionMapping;
  }
  const sun=new T.DirectionalLight();
  const hemi=new T.HemisphereLight();
  scene.add(sun,hemi);
  renderer.shadowMap.type=lightweight?T.PCFShadowMap:T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  sun.castShadow=true;
  const shadowSize=Math.min(renderer.capabilities.maxTextureSize,lightweight?2048:4096);
  sun.shadow.mapSize.set(shadowSize,shadowSize);
  Object.assign(sun.shadow.camera,{left:-234,right:234,top:164,bottom:-148,near:30,far:850});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias=-.000025;
  sun.shadow.normalBias=lightweight?.105:.065;

  // Keep each pane's original material split to vary brightness room by room.
  const panes={window:.46,window2:.04,window3:.72,glass:.23,
    '#7a8587':.035,'#687780':.31,'#7e8f94':.14,'#8099b5':.24};
  const lit=[],leaves=[];
  scene.traverse(obj=>{
    if(!obj.isMesh)return;
    const m=obj.material;
    if(obj.isInstancedMesh&&m.isMeshBasicMaterial)leaves.push(m);
    if(Object.hasOwn(panes,m.name)){
      m.emissive.setHex(m.name==='window3'?0xffd49b:0xffb970);
      lit.push([m,panes[m.name],0]);
    }else if(m.name==='gold'){
      lit.push([m,.85,m.emissiveIntensity]);
    }else if(m.name==='#e8dabb'){
      m.emissive.setHex(0xf5c984);
      lit.push([m,.85,0]);
    }
  });
  const tint=(color,first,second,k)=>color.setHex(first).lerp(new T.Color(second),k);
  let previous,groundHaze;
  function setHour(value){
    const hour=T.MathUtils.clamp(Number(value),0,24);
    if(!Number.isFinite(hour)||previous===hour)return;
    previous=hour;
    const phase=(hour-12)*Math.PI/12;
    const height=Math.cos(phase);
    const day=T.MathUtils.smoothstep(height,-.36,.28);
    const sunUp=T.MathUtils.smoothstep(height,-.045,.56);
    const warm=T.MathUtils.smoothstep(height,-.31,.04)*(1-T.MathUtils.smoothstep(height,.04,.61));
    const lamps=1-T.MathUtils.smoothstep(height,-.23,.17);
    const azimuth=phase+.332*Math.sin(phase*2);
    const elevation=.13+(simple?.81:.40)*Math.max(0,height);
    const distance=400*Math.cos(elevation);
    sun.position.set(-Math.sin(azimuth)*distance,400*Math.sin(elevation),Math.cos(azimuth)*distance);
    syncSun?.(hour,day);
    sun.intensity=(simple?1.95:3.38)*sunUp+.85*warm;
    tint(sun.color,simple?0xffdfbd:0xffe4c5,0xff863c,warm);
    hemi.intensity=simple?.25+1.86*day:.56+.90*day;
    tint(hemi.color,0x7699ee,simple?0xe5efff:0xc7dcff,day);
    tint(hemi.groundColor,0x70648e,0xf1e4d4,day);
    scene.environmentIntensity=.033+.70*day;
    tint(scene.fog.color,0x182b50,simple?0xe3eee9:0xc7d6e2,day).lerp(new T.Color(0xf7a47b),warm*.70);
    groundHaze=(simple?.00295:.00164)+.00063*(1-day);
    dome.rotation.y=.815-azimuth;
    tint(dome.material.color,0x253d65,0xffffff,day).lerp(new T.Color(0xffae84),warm*.89);
    for(const [m,power,base] of lit)m.emissiveIntensity=base+power*lamps;
    for(const m of leaves)tint(m.color,0x41527d,0xffffff,day).lerp(new T.Color(0xffbd97),warm*.75);
    renderer.shadowMap.needsUpdate=sun.intensity>0;
  }
  setHour(14);
  function positionSky(position){
    dome.position.copy(position);
    const haze=T.MathUtils.lerp(groundHaze,simple?.00082:.0006,T.MathUtils.smoothstep(position.y,12,125));
    scene.fog.density=T.MathUtils.lerp(haze,.00032,T.MathUtils.smoothstep(position.y,370,850));
  }
  return {positionSky,setHour,sun};
}

async function detailed(scene,data,software,lightweight,onProgress){
  const update=import('./patch.js?v=14').then(m=>m.component(location.search)).catch(e=>{
    console.warn('Using existing entrance',e);
    return null;
  });
  const texCache=new Map();
  const glb=new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder);
  const {loadFinishes,finishCampus}=await import('./finishes.js?v=12');
  const [gltf,sky,materials,garden,bake]=await Promise.all([
    glb.loadAsync('./campus.glb?v=3',e=>onProgress(Math.round(80*Math.min(1,e.loaded/(e.total||8540916))))),
    texture('./sky.jpg'),readJSON('./maps.json'),
    surroundings(scene,data,lightweight),
    loadFinishes(lightweight).catch(err=>{console.warn('Using base materials',err);return null})
  ]);
  onProgress(85);
  const pending=[];
  gltf.scene.traverse(o=>{
    if(!o.isMesh)return;
    const m=o.material, key=m.name;
    o.castShadow=o.receiveShadow=true;
    o.matrixAutoUpdate=false;o.updateMatrix();
    if(materials[key] && o.geometry.attributes.uv){
      const [file,color]=materials[key];
      if(!texCache.has(file))texCache.set(file,texture('./tex/'+file+'?v=3').then(t=>{
        t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;
        t.anisotropy=lightweight?2:4;return t;
      }));
      pending.push(texCache.get(file).then(t=>{m.map=t;m.color.fromArray(color);m.needsUpdate=true;}));
    }
    if(key.startsWith('window')||key==='glass'||key.startsWith('awning')){
      m.metalness=.46;m.roughness=.23;m.envMapIntensity=.58;
      m.color.multiplyScalar(1.18);
    }
    if(key==='gold'){m.metalness=.35;m.emissive.setHex(0x553507)}
    if(key==='silver'||key==='frame')m.metalness=.42;
    if(key.startsWith('#')||key==='gold'||key==='frame'||key==='metal')m.side=T.DoubleSide;
    if(['track','court','turf','turf2'].includes(key))m.side=T.DoubleSide;
  });
  await Promise.all(pending);
  if(software){
    gltf.scene.traverse(o=>{
      if(!o.isMesh)return;
      const m=o.material;
      o.material=new T.MeshLambertMaterial({name:m.name,map:m.map,color:m.color,side:m.side,
        transparent:m.transparent,opacity:m.opacity,alphaTest:m.alphaTest,emissive:m.emissive});
    });
  }
  alignSurfaces(gltf.scene);
  addLandscape(gltf.scene);
  const syncSun=bake&&finishCampus(gltf.scene,bake,software);
  // Attach after the vertex bake so existing meshes retain their original UVs
  // and baked occlusion. The review piece is completely reversible.
  const addition=await update;
  if(addition){
    addition.traverse(o=>{if(o.isMesh)o.receiveShadow=true});
    gltf.scene.add(addition);
  }
  const bar=document.getElementById('panelPreview');
  if(bar&&['study','base','job'].includes(new URLSearchParams(location.search).get('panel'))){
    const mode=new URLSearchParams(location.search).get('panel');
    const key=new URLSearchParams(location.search).get('job');
    bar.textContent=(mode==='base'?'原模型':addition?'试修预览':'试修加载失败，显示原模型')+' · 返回对照 ↗';
    bar.href='./studio.html'+(mode==='job'?'?queue='+encodeURIComponent(key):'');
    bar.hidden=false;
  }
  onProgress(95);
  return {model:gltf.scene,sky,garden,syncSun};
}

function paperSky(){
  const c=document.createElement('canvas');
  c.width=4;c.height=128;
  const ctx=c.getContext('2d');
  const gradient=ctx.createLinearGradient(0,0,0,c.height);
  gradient.addColorStop(0,'#72b9dd');gradient.addColorStop(.33,'#addded');
  gradient.addColorStop(.5,'#f6efdc');gradient.addColorStop(1,'#e1e2d8');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,c.width,c.height);
  const sky=new T.CanvasTexture(c);sky.colorSpace=T.SRGBColorSpace;
  return sky;
}

export async function makeWorld(canvas){
  const gl=canvas.getContext('webgl2',{antialias:!matchMedia('(pointer:coarse)').matches,alpha:false,powerPreference:'high-performance'});
  if(!gl)throw new Error('WebGL 2 unavailable');
  const diagnostic=gl.getExtension('WEBGL_debug_renderer_info');
  const software=diagnostic&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(diagnostic.UNMASKED_RENDERER_WEBGL));
  const lightweight=software||globalThis.matchMedia?.('(pointer: coarse)').matches||
    globalThis.navigator?.hardwareConcurrency<=4;
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:!lightweight,alpha:false,powerPreference:'high-performance'});
  renderer.shadowMap.enabled=!software;
  const camera=new T.PerspectiveCamera(48,1,.16,1800);
  const [free,data]=await Promise.all([walkMap(),readJSON('./surround.json')]);
  data[0]=data[0].filter(([,x,,z])=>!inShelter(x,z)&&!onCourt(x,z)&&!removePlant(x,z)).concat(planting);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const cache=new Map();
  let current,drawBody,hour=14;
  async function select(name,onProgress){
    if(!cache.has(name)){
      const scene=new T.Scene(),simple=name==='simple';
      scene.fog=new T.FogExp2(0xc5d0da,.00205);
      const emblem=simple?await texture('./bo-emblem.webp').catch(()=>null):null;
      const {model,sky,garden,syncSun}=simple?{model:miniature(data,lightweight,emblem),sky:paperSky()}:
        await detailed(scene,data,software,lightweight,onProgress);
      if(!simple)drawBody=(await import('./body.js?v=9')).firstPersonBody();
      addFacilities(model,simple);
      scene.add(model);
      const resolution=simple?null:(await import('./regions.js?v=12')).motionResolution(lightweight,software);
      const life=students(simple?undefined:(await import('./footfall.js?v=12')).footfall());
      cache.set(name,{scene,model,name,garden,resolution,life,...daylight(scene,sky,renderer,lightweight,simple,syncSun)});
    }
    current=cache.get(name);
    renderer.toneMapping=name==='real'?T.NeutralToneMapping:T.NoToneMapping;
    renderer.toneMappingExposure=name==='real'?1.14:1;
    current.scene.add(current.life.group);
    current.setHour(hour);
    renderer.shadowMap.needsUpdate=true;
  }
  function setHour(value){hour=value;current?.setHour(hour)}
  let lastW=0,lastH=0;
  const bounds={x:0,y:0,width:0,height:0};
  const caster=new T.Raycaster(),mouse=new T.Vector2(),ndc=new T.Vector3();
  function hit(clientX,clientY){
    const {x,y,width,height}=bounds;
    if(!width||!height)return null;
    mouse.set((clientX-x)/width*2-1,1-(clientY-y)/height*2);
    if(Math.abs(mouse.x)>1||Math.abs(mouse.y)>1)return null;
    caster.setFromCamera(mouse,camera);
    const pick=caster.intersectObject(current.model,true)[0];
    if(!pick)return null;
    const p=pick.point;
    return {x:p.x,y:p.y,z:p.z};
  }
  function project({x,y,z}){
    ndc.set(x,y,z).project(camera);
    return {
      x:bounds.x+(ndc.x+1)*bounds.width*.5,
      y:bounds.y+(1-ndc.y)*bounds.height*.5,
      visible:bounds.width>0&&Math.abs(ndc.z)<=1&&Math.abs(ndc.x)<=1&&Math.abs(ndc.y)<=1
    };
  }
  function draw({x,y,z,yaw,pitch},fov,active,motion){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const rect=canvas.getBoundingClientRect();
    bounds.x=rect.left;bounds.y=rect.top;bounds.width=rect.width;bounds.height=rect.height;
    const budget=current.resolution?current.resolution(active,performance.now()):
      software?(active?235000:1120000):lightweight?(active?490000:1440000):(active?1090000:2700000);
    const ratio=Math.min(devicePixelRatio,1.9,Math.sqrt(budget/(w*h)));
    const width=Math.round(w*ratio),height=Math.round(h*ratio);
    if(lastW!==width||lastH!==height){
      renderer.setSize(width,height,false);
      lastW=width;lastH=height;
    }
    camera.fov=fov+(motion?.fov||0);camera.aspect=w/h;camera.near=Math.max(.16,Math.min(220,(y-34)*.42));camera.updateProjectionMatrix();
    const lean=motion?.lean||0;
    camera.position.set(x+lean*Math.cos(yaw),y+(motion?.up||0),z+lean*Math.sin(yaw));
    camera.rotation.set(pitch,-yaw,motion?.roll||0,'YXZ');
    current.positionSky(camera.position);
    const time=reduced.matches?0:performance.now()/1000;
    current.garden?.(camera.position,time);
    current.life.update(time,current.name==='real',current.sun);
    renderer.render(current.scene,camera);
    if(motion&&current.name==='real')drawBody(renderer,camera,motion,hour);
  }
  function animationDelay(y){
    if(reduced.matches||y>115)return 0;
    if(software)return current.name==='real'?650:135;
    return y>40?100:lightweight?50:33;
  }
  return {draw,free,setHour,hit,project,select,animationDelay};
}
