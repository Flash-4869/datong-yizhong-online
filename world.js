import {diningFloor,westPass} from './dining-plan.js?v=43';
import {exposureMap} from './snow-cover.js?v=37';
import {miniature} from './miniature.js?v=43';
import {inShelter} from './landmarks.js?v=43';
import {addFacilities,onCourt,occupied} from './facilities.js?v=43';
import {students} from './students.js?v=19';
import {alignSurfaces} from './surfaces.js?v=43';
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
  const {grove}=await import('./grove.js?v=43');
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
  return (x,z,simple)=> Math.abs(x)<188 && Math.abs(z)<182 && !occupied(x,z,simple) &&
    (westPass(x,z)??(inShelter(x,z)||onCourt(x,z)||renewedGround(x,z)||pixels[4*(Math.floor(x*4+800)+1600*Math.floor(z*4+800))]===0));
}

function daylight(scene,sky,renderer,lightweight,simple,syncSun,air){
  let dome;
  if(simple){
    dome=new T.Mesh(new T.SphereGeometry(1400,48,32),new T.MeshBasicMaterial({
      map:sky,side:T.BackSide,depthWrite:false,fog:false
    }));
    dome.renderOrder=1000;dome.frustumCulled=false;
    scene.add(dome);
  }
  // The photographic panorama is only used for indirect light.
  if(!simple&&sky){
    scene.environment=sky;
    scene.environment.mapping=T.EquirectangularReflectionMapping;
  }
  const sun=new T.DirectionalLight();
  const hemi=new T.HemisphereLight();
  scene.add(sun,hemi);
  renderer.shadowMap.autoUpdate=false;
  sun.castShadow=true;
  const shadowSize=Math.min(renderer.capabilities.maxTextureSize,lightweight?2048:4096);
  sun.shadow.mapSize.set(shadowSize,shadowSize);
  Object.assign(sun.shadow.camera,{left:-234,right:234,top:164,bottom:-148,near:30,far:850});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias=-.000025;
  sun.shadow.normalBias=simple?(lightweight?.105:.065):lightweight?.041:.027;

  // In first person spend texels on the nearby branches, handrails and
  // window returns. Translate the projection in whole texels to avoid shimmer.
  const focus=new T.Vector3(),basis=new T.Matrix4(),center=new T.Vector3();
  function localShadows(position,inside){
    // Resolve window mullions, desk legs and railings as the nearest casters
    // while walking indoors. Keep the wider projection for outdoor views.
    const area=inside?32:lightweight?83:107;
    const span=area*2/shadowSize;
    basis.lookAt(sun.position,center,sun.up).transpose();
    focus.copy(position).applyMatrix4(basis);
    const c=sun.shadow.camera;
    // Keep at least 24 m of shadow coverage in every direction around the
    // indoor camera. Reuse the rest while crossing a door or turning a corner.
    const guard=inside?area/4:22;
    if(!renderer.shadowMap.needsUpdate&&Math.abs(c.right-c.left-area*2)<.001&&
        Math.abs(focus.x-c.left-area)<guard&&Math.abs(focus.y-c.bottom-area)<guard)return;
    sun.shadow.normalBias=inside?(lightweight?.013:.008):lightweight?.041:.027;
    sun.shadow.bias=inside?-.000008:-.000025;
    const x=Math.round(focus.x/span)*span,y=Math.round(focus.y/span)*span;
    Object.assign(c,{left:x-area,right:x+area,top:y+area,bottom:y-area});
    c.updateProjectionMatrix();
    renderer.shadowMap.needsUpdate=true;
  }

  // Keep each pane's original material split to vary brightness room by room.
  const panes={window:.46,window2:.04,window3:.72,glass:.23,
    '#7a8587':.035,'#687780':.31,'#7e8f94':.14,'#8099b5':.24};
  const lit=[],leaves=[],lawns=new Map();
  // grass.jpg is a neutral linear texture. Keep its grain, field stripes and
  // painted lines, and change only the underlying plant colour.
  const winter={grass:new T.Color(2.05,1.32,.47),
    turf:new T.Color(1.24,1.08,.41),turf2:new T.Color(1.74,1.51,.61)};
  scene.traverse(obj=>{
    if(!obj.isMesh)return;
    const m=obj.material;
    if(Object.hasOwn(winter,m.name)){
      const green=m.name==='grass'?new T.Color(.52,1.03,.26):m.color.clone();
      lawns.set(m,[green,winter[m.name]]);
    }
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
  let groundHaze;
  const smooth=T.MathUtils.smoothstep;
  function setClimate(state){
    const {hour,sun:position,sky:conditions,season}=state;
    const {elevation,east,up,south}=position;
    const {clouds,rain,snow,fog}=conditions;
    const day=smooth(elevation,-8,7);
    const overcast=smooth(clouds,.13,1);
    const direct=(1-.92*overcast)*(fog?.25:1);
    const sunUp=smooth(elevation,-.833,19);
    const warm=smooth(elevation,-7,0)*(1-smooth(elevation,1,19))*(1-.82*overcast);
    const lamps=1-smooth(elevation,-4,6);
    sun.position.set(east,up,south).multiplyScalar(400);
    sun.intensity=((simple?1.95:3.88)*sunUp+(simple?.72:2.03)*warm*smooth(elevation,-.833,1.5))*direct;
    tint(sun.color,simple?0xffdfbd:0xffe7c7,0xff8338,warm);
    hemi.intensity=(simple?.32+1.8*day:.43+.85*day)+overcast*day*(simple?.25:.58);
    tint(hemi.color,0x7699ee,simple?0xe5efff:0xc3daff,day).lerp(new T.Color(0xffcfb1),warm*.40);
    tint(hemi.groundColor,0x70648e,simple?0xf1e4d4:0xe3ccab,day);
    scene.environmentIntensity=.035+day*(.68-.22*overcast);
    tint(scene.fog.color,0x1d3053,simple?0xe3eee9:0xbdd1e3,day)
      .lerp(new T.Color(0xffae84),warm*.79)
      .lerp(new T.Color(0x91a1ae),day*overcast*.67);
    groundHaze=(simple?.00295:.00241+.00163*warm+.00046*(1-day))+.00065*(1-day)+.00095*clouds+.0037*rain+.0051*snow+(fog?.018:0);
    if(dome)tint(dome.material.color,0x314869,0xffffff,day).lerp(new T.Color(0xffb486),warm*.87)
      .multiplyScalar(1-.27*overcast);
    for(const [m,power,base] of lit)m.emissiveIntensity=base+power*lamps;
    for(const m of leaves)tint(m.color,0x41527d,0xffffff,day).lerp(new T.Color(0xffbd97),warm*.75);
    for(const [m,[green,straw]] of lawns)m.color.copy(green).lerp(straw,season.dry);
    air?.update(position,conditions,day,warm);
    syncSun?.(hour,day,conditions,lamps,warm,season.dry,state);
    renderer.shadowMap.needsUpdate=true;
  }
  function positionSky(position,time,inside){
    if(dome)dome.position.copy(position);
    if(!simple)localShadows(position,inside);
    air?.move(position,time);
    const haze=T.MathUtils.lerp(groundHaze,simple?.00082:.0006,smooth(position.y,12,125));
    scene.fog.density=T.MathUtils.lerp(haze,.00032,smooth(position.y,370,850));
  }
  return {positionSky,setClimate,sun};
}

async function detailed(scene,data,software,lightweight,onProgress,renderer,eagerInteriors){
  const update=import('./patch.js?v=38').then(m=>m.component(location.search)).catch(e=>{
    console.warn('Using existing entrance',e);
    return null;
  });
  const texCache=new Map();
  const glb=new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder);
  const {loadFinishes,finishCampus}=await import('./finishes.js?v=43');
  const {clearApproach}=await import('./entry-layout.js?v=43');
  const {prepareFacades,facadeObstacle,floorHeight,extraPlants}=await import('./facades.js?v=43');
  const [gltf,sky,materials,garden,bake,entrance]=await Promise.all([
    glb.loadAsync('./campus.glb?v=3',e=>onProgress(Math.round(80*Math.min(1,e.loaded/(e.total||8540916))))),
    software?null:texture('./sky.jpg'),readJSON('./maps.json'),
    surroundings(scene,[data[0].filter(p=>!clearApproach(p)).concat(extraPlants),data[1]],lightweight),
    loadFinishes(lightweight).catch(err=>{console.warn('Using base materials',err);return null}),
    import('./gate.js?v=43').then(m=>m.loadEntrance(glb,texture))
      .catch(err=>{console.warn('Using existing south gate',err);return null})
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
      pending.push(texCache.get(file).then(t=>{
        m.map=t;
        m.color.fromArray(color);
        // Lift the grey brick out of the deep brown shadows below the sills.
        if(key==='schoolbrick')m.color.multiply(new T.Color(1.24,1.39,1.52));
        m.needsUpdate=true;
      }));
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
  entrance?.removeOriginal(gltf.scene);
  const fadeGrass=(await import('./understory.js?v=43')).lawn(scene,gltf.scene,lightweight);
  const facadeMaterials=prepareFacades(gltf.scene);
  const optics=await import('./optics.js?v=42');
  const water=optics.mirrorState();
  const finish=bake&&finishCampus(gltf.scene,bake,water,facadeMaterials.stone);
  const {addArchitecture}=await import('./architecture.js?v=43');
  const {addClassroom}=await import('./classroom.js?v=43');
  const {addCommons}=await import('./commons.js?v=43');
  const {interiorStream}=await import('./interior-stream.js?v=42');
  const stream=interiorStream(renderer);
  // A headless model export has no visitor to trigger proximity jobs.
  const queue=eagerInteriors?null:stream;
  const school=addCommons(gltf.scene,addClassroom(gltf.scene,queue),queue);
  school.stream=stream;
  const halos=(await import('./lamplight.js?v=26')).lamps(scene);
  const lights=addArchitecture(gltf.scene,!entrance,facadeMaterials);
  const {fitGrounds}=await import('./grounds.js?v=43');
  const grounds=fitGrounds(gltf.scene);
  const fittings=(await import('./patina.js?v=42')).fitWeather(gltf.scene,bake?.reflection,stream);
  if(entrance)gltf.scene.add(entrance.group);
  const banks=finish&&(await import('./snowbanks.js?v=37')).snowbanks(gltf.scene,bake.exposure);
  function syncSun(hour,day,sky,lamps,warm,dry,state){
    finish?.(hour,day,sky,warm,dry);
    banks?.(sky);
    fittings(sky,day,warm,dry);
    lights(lamps);
    grounds(hour,day);
    school.update(hour,day,sky,state);
    halos(lamps,sky);
    entrance?.lighting(lamps,day,sky);
  }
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
  function animateGarden(...args){garden(...args);fadeGrass(...args)}
  return {optics,water,model:gltf.scene,sky,garden:animateGarden,syncSun,entrance,facadeObstacle,school,floorHeight};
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

export async function makeWorld(canvas,{eagerInteriors=false}={}){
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
  let current,drawBody,climate;
  async function select(name,onProgress){
    if(!cache.has(name)){
      const scene=new T.Scene(),simple=name==='simple';
      scene.fog=new T.FogExp2(0xc5d0da,.00205);
      const [emblem,exposure]=simple?await Promise.all([texture('./bo-emblem.webp').catch(()=>null),exposureMap()]):[];
      const {optics,water,model,sky,garden,syncSun,entrance,facadeObstacle,school,floorHeight}=simple?{...miniature(data,lightweight,emblem,exposure),sky:paperSky()}:
        await detailed(scene,data,software,lightweight,onProgress,renderer,eagerInteriors);
      if(!simple)drawBody=(await import('./body.js?v=43')).firstPersonBody();
      addFacilities(model,simple);
      scene.add(model);
      const resolution=simple?null:(await import('./regions.js?v=12')).motionResolution(lightweight,software);
      const population=simple?null:(await import('./campus-life.js?v=43')).campusLife();
      const wardrobe=new Map();
      function dress(uniform){
        if(population)return population;
        if(!wardrobe.has(uniform))wardrobe.set(uniform,students(undefined,uniform));
        return wardrobe.get(uniform);
      }
      const air=simple?null:(await import('./atmosphere.js?v=43')).atmosphere(scene);
      const compose=optics?.cameraPass(renderer,lightweight,water,school.stream.tracks);
      cache.set(name,{compose,scene,model,name,garden,resolution,dress,entrance,facadeObstacle,school,floorHeight,...daylight(scene,sky,renderer,lightweight,simple,syncSun,air)});
    }
    current?.school?.stream.pause(true);
    current=cache.get(name);
    current.school?.stream.pause(false);
    renderer.shadowMap.type=name==='simple'&&lightweight?T.PCFShadowMap:T.PCFSoftShadowMap;
    renderer.shadowMap.enabled=!software||name==='real';
    renderer.toneMapping=name==='real'?T.NeutralToneMapping:T.NoToneMapping;
    renderer.toneMappingExposure=name==='real'?1.14:1;
    if(climate)setClimate(climate);
    renderer.shadowMap.needsUpdate=true;
  }
  function setClimate(state){
    climate=state;
    if(!current)return;
    const life=current.dress(state.season.uniform);
    if(current.life!==life){
      current.life?.group.removeFromParent();
      current.life=life;
      current.scene.add(life.group);
    }
    life.setClimate?.(state);
    current.setClimate(state);
  }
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
  function draw({x,y,z,yaw,pitch,level=diningFloor(x,z)??2},fov,active,motion){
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
    if(current.school?.focus(x,z,level))renderer.shadowMap.needsUpdate=true;
    const floor=current.school?.floor(x,z,level)??current.floorHeight?.(x,z)??0;
    camera.position.set(x+lean*Math.cos(yaw),floor+y+(motion?.up||0),z+lean*Math.sin(yaw));
    camera.rotation.set(pitch,-yaw,motion?.roll||0,'YXZ');
    const time=reduced.matches?0:performance.now()/1000;
    const inside=current.school?.path(x,z,level)===true;
    current.positionSky(camera.position,time,inside);
    if(renderer.shadowMap.needsUpdate)current.school?.shadowDrawn();
    current.entrance?.approach(x,z);
    current.garden?.(camera.position,time,climate.sky,climate.season);
    if(current.name==='real')current.life.update(time,{x,y,z,level,floor},current.sun,camera);
    else current.life.update(time,false,current.sun);
    if(current.name==='real')
      current.school.reflect(renderer,camera,current.life.group,time,width,height);
    if(current.compose)current.compose(current.scene,camera,climate,time,width,height,inside);
    else renderer.render(current.scene,camera);
    if(motion&&current.name==='real')drawBody(renderer,camera,motion,climate,current.sun);
  }
  function animationDelay(y){
    if(reduced.matches||y>115)return 0;
    if(software)return current.name==='real'?650:135;
    return y>40?100:lightweight?50:33;
  }
  function walkable(x,z,level=diningFloor(x,z)??2){
    const path=current?.school?.path(x,z,level);
    if(path!==undefined)return path;
    if(current?.facadeObstacle?.(x,z))return false;
    return current?.entrance?.walkable(x,z)??free(x,z,current?.name!=='real');
  }
  function advance(pose,x,z){
    if(!current?.school)return walkable(x,z);
    const level=current.school.nextLevel(pose,x,z);
    if(!walkable(x,z,level))return false;
    if(level!==2||diningFloor(x,z,level))pose.level=level;
    else if(pose.level)delete pose.level;
    return true;
  }
  return {draw,free:walkable,advance,setClimate,hit,project,select,animationDelay};
}
