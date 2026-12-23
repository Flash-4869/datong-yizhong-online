// Detailed garden only. All origins come from the campus planting plan.
// Keep a full silhouette behind the smaller sprays to retain fine twigs
// in the distance. The near crowns have depth from either side of a path.
import * as T from './three.js';
import {beds} from './layout.js?v=11';

const height={tree:.69,broad:.68,poplar:.61,pine:.47,autumn:.68,red:.62,shrub:.62,grass:.45};
const tau=Math.PI*2,up=new T.Vector3(0,1,0);

function sprayGeometry(top){
  const g=new T.PlaneGeometry(1,1,top?3:2,top?3:1);
  const {position:p,normal:n}=g.attributes;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i);
    // Arching tips, soft normals across a crown instead of hard planes.
    if(top)p.setXYZ(i,x,.18-1.28*(x*x+y*y)+.038*Math.sin(x*23+y*6),-y);
    else p.setXYZ(i,x,y+.5,-.08*x*x);
    const v=new T.Vector3(x,.65+y*.55,top?-y:.28).normalize();
    n.setXYZ(i,v.x,v.y,v.z);
  }
  return g;
}

function foliage(map,top,time,wind,snow){
  const m=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:top?.33:.26,toneMapped:false});
  m.customProgramCacheKey=()=>top?'crown':'spray';
  m.onBeforeCompile=shader=>{
    shader.uniforms.gardenTime=time;shader.uniforms.gardenWind=wind;shader.uniforms.gardenSnow=snow;
    shader.vertexShader='uniform float gardenTime; uniform vec2 gardenWind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 base=instanceMatrix[3].xyz;
      float phase=base.x*.46+base.z*.55;
      float breeze=sin(1.47*gardenTime+phase)+.34*sin(2.6*gardenTime-phase*1.7);
      transformed.xz+=gardenWind*${top?'.008':'.005*uv.y*uv.y'}*breeze*(.77+.23*uv.x);
    `);
    shader.fragmentShader='uniform float gardenSnow;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        // Use the photographed light on individual sprays as a mask. The
        // upper, outward facing leaves catch snow before their shaded undersides.
        if(gardenSnow>0.){
          float edgeLight=dot(diffuseColor.rgb,vec3(.21,.7,.09));
          float coat=smoothstep(.038,.28,edgeLight+.085*vMapUv.y)*sqrt(gardenSnow);
          vec3 frost=mix(vec3(.32,.42,.54),vec3(.89,.94,.99),smoothstep(.05,.45,edgeLight));
          diffuseColor.rgb=mix(diffuseColor.rgb,frost,coat*.86);
        }`)
      .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
      .replace('#include <emissivemap_fragment>',`
        totalEmissiveRadiance=diffuseColor.rgb*.20*hemisphereLights[0].skyColor;
      `);
  };
  return m;
}

export async function grove(scene,trees,texture,lightweight){
  const time={value:0},wind={value:new T.Vector2()},snow={value:0},actor=new T.Object3D(),wood=[],blades=[];
  const planes=[sprayGeometry(false),sprayGeometry(true)];
  const kinds=Object.keys(height);
  const textures=await Promise.all(kinds.map(kind=>Promise.all(
    ['', '-top'].map(suffix=>texture('./plants/'+kind+suffix+'.webp'))
  )));
  const bark=await texture('./tex/bark.jpg?v=3');
  const color=new T.Color();
  let seed=2509;
  function random(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
  function branch(x,y,z,dx,dy,dz,r){
    const d=new T.Vector3(dx,dy,dz);
    actor.position.set(x+dx/2,y+dy/2,z+dz/2);
    actor.scale.set(r,d.length(),r);
    actor.quaternion.setFromUnitVectors(up,d.normalize());
    actor.updateMatrix();
    wood.push(actor.matrix.clone());
  }
  function place(list,x,y,z,w,h,angle,pitch,gain){
    actor.position.set(x,y,z);
    actor.rotation.set(pitch,angle,0,'YXZ');
    actor.scale.set(w,h,w);
    actor.updateMatrix();
    const tint=random()-.5;
    list.push([actor.matrix.clone(),gain*(1+.33*tint),gain,gain*(1-.34*tint)]);
  }
  const sprays=planes[0].clone();
  const uv=sprays.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setY(i,.545+.455*uv.getY(i));
  const aerial=[];
  for(const [k,kind] of kinds.entries()){
    const bush=kind==='shrub'||kind==='red',low=kind==='grass';
    const narrow=kind==='pine'||kind==='poplar';
    const faces=[],tops=[],clusters=[];
    for(const [name,x,y,z,w,h] of trees){
      if(name!==kind)continue;
      const inside=Math.abs(x)<170&&Math.abs(z)<165;
      const angle=random()*tau,brightness=(.84+random()*.31)*(bush?1.04:1);
      for(let i=0;i<2;i++)place(faces,x,y-.009*h,z,w,h,angle+i*tau/4,0,brightness);
      if(low)continue;
      if(!inside){
        place(tops,x,y+h*height[kind],z,w,h,angle,0,brightness);
        continue;
      }
      const radius=Math.min(.22,h*.013);
      if(!bush)branch(x,y-.08,z,0,h*.65,0,radius*1.22);
      const count=bush?(lightweight?2:3):(lightweight?4:6);
      for(let j=0;j<count;j++){
        const a=angle+2.4*j;
        const level=j/count;
        const reach=w*(bush?.174:.195)*(narrow?1-level*.65:1-level*.18);
        const dx=Math.cos(a)*reach,dz=Math.sin(a)*reach;
        const dy=h*(bush?.49+level*.175:(narrow?.45:.573)+level*(narrow?.41:.24));
        if(!bush)branch(x,y+.33*h,z,dx*.89,(dy-.33*h)*.88,dz*.89,radius*.34);
        const span=w*(bush?.50:narrow?.46:.385)*(.93+random()*.18);
        const gain=brightness*(.79+level*.41);
        if(bush)place(tops,x+dx,y+dy,z+dz,span,h*.62,a+.5,(j%2?-1:1)*(.60+random()*.49),gain);
        else place(clusters,x+dx,y+dy-h*.105,z+dz,span*1.34,h*.245,a+.5,(random()-.5)*.88,gain);
      }
      place(tops,x,y+h*(bush?.73:narrow?.62:.735),z,(bush?.62:.85)*w,.48*h,angle,.14,brightness*1.05);
    }
    if(low){
      for(const bed of beds){
        const n=lightweight?3.3:7.3;
        for(let x=bed.left+.24;x<bed.right-.2;x+=1/n){
          for(const z of [bed.north(x)+.46,bed.south(x)-.46]){
            const s=.13+random()*.19;
            place(blades,x,.099,z+(random()-.5)*.40,s,.05+random()*.11,
              random()*.8-.4,.14,.63+random()*.39);
          }
        }
      }
    }
    for(const [idx,list] of [faces,tops,clusters].entries()){
      if(!list.length)continue;
      const mesh=new T.InstancedMesh(idx===2?sprays:planes[idx],foliage(textures[k][idx%2],idx===1,time,wind,snow),list.length);
      list.forEach(([matrix,r,g,b],i)=>{
        mesh.setMatrixAt(i,matrix);
        mesh.setColorAt(i,color.setRGB(r,g,b));
      });
      if(idx===1&&!bush)aerial.push(mesh);
      mesh.castShadow=!low&&idx===0;
      mesh.receiveShadow=true;
      scene.add(mesh);
    }
  }
  const trunks=new T.InstancedMesh(new T.CylinderGeometry(.46,1,1,7,1,true),
    new T.MeshLambertMaterial({color:0xc5bab1,map:bark}),wood.length);
  wood.forEach((m,i)=>trunks.setMatrixAt(i,m));
  trunks.castShadow=trunks.receiveShadow=true;
  scene.add(trunks);
  const tufts=new T.InstancedMesh(tuft(),new T.MeshLambertMaterial({
    color:0x8c9040,side:T.DoubleSide,vertexColors:true
  }),blades.length);
  blades.forEach(([m,r,g,b],i)=>{
    tufts.setMatrixAt(i,m);
    tufts.setColorAt(i,color.setRGB(r,g,b));
  });
  tufts.receiveShadow=true;
  scene.add(tufts);
  const update=shoots(scene,trees,lightweight);
  return (camera,seconds,sky)=>{
    snow.value=sky.snow;
    wind.value.set(.4+.63*sky.dx,.63*sky.dz).clampLength(0,5);
    time.value=seconds;
    update(camera);
    for(const top of aerial)top.visible=camera.y>12;
  };
}

function tuft(){
  const pos=[],rgb=[];
  for(let i=0;i<16;i++){
    const a=i*2.4,x=.41*Math.sin(a),z=.33*Math.cos(a),h=.63+.31*Math.cos(i*4.34);
    pos.push(x-.024,0,z,x*1.21,h,z*1.38,x+.024,0,z);
    rgb.push(.32,.30,.25,1.15,1.21,1,.47,.47,.31);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.computeVertexNormals();
  return g;
}

// Folded leaves at eye level. Place the more expensive small geometry in
// local batches, so the school-wide view only draws the larger silhouettes.
function sprig(){
  const p=[],rgb=[],ix=[];
  for(let j=0;j<13;j++){
    const f=j/13,a=j*2.39996,c=Math.cos(a),s=Math.sin(a);
    const len=.72-.32*f,lift=.13+.38*f,y=.4*f,w=.125-.036*f;
    const start=p.length/3;
    for(const [d,v,h,shade] of [[0,0,0,.35],[.56,-w,.067,.75],[.47,0,.144,1],[.56,w,.067,.81],[1,0,-.05,.94]]){
      p.push(len*c*d-v*s,y+lift*d+h,len*s*d+v*c);
      const light=shade*(.71+f*.53);
      rgb.push(light,light,light*.91);
    }
    for(const i of [0,1,2,0,2,3,1,4,2,2,4,3])ix.push(start+i);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setIndex(ix);g.computeVertexNormals();
  return g;
}

function shoots(scene,trees,lightweight){
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const g=sprig(),groups=new Map(),cells=[],twig=new T.Object3D();
  let state=481;
  const rand=()=>(state=Math.imul(state,1664525)+1013904223>>>0)/4294967296;
  function shoot(x,y,z,r,c){
    const id=Math.floor(x/24)+Math.floor(z/24)*64;
    if(!groups.has(id))groups.set(id,[]);
    twig.scale.setScalar(r);twig.position.set(x,y,z);
    twig.rotation.set(rand()-.5,rand()*tau,rand()-.5);
    twig.updateMatrix();
    groups.get(id).push([twig.matrix.clone(),new T.Color(c).multiplyScalar(.68+rand()*.77)]);
  }
  for(const [kind,x,y,z,w,h] of trees){
    if(!['shrub','red'].includes(kind)||Math.abs(x)>165||Math.abs(z)>165)continue;
    const count=lightweight?6:11;
    for(let j=0;j<count;j++){
      const a=j*2.4+x,rad=(.19+rand()*.23)*w;
      shoot(x+Math.sin(a)*rad,y+h*(.82+.1*rand()-.24*rad/w),z+Math.cos(a)*rad,
        (.16+rand()*.16)*Math.min(w,1.45),kind==='red'?0x984932:j%3?0x647c37:0x839547);
    }
  }
  // Existing terracotta planters on the main stair landing.
  for(let i=-3;i<=3;i++){
    for(let j=0;j<84;j++){
      const a=j*2.4,h=rand(),r=(.11+.32*h)*Math.sqrt(rand());
      const x=-13.15+.82*i+Math.cos(a)*r,z=73.96+Math.sin(a)*r;
      const y=2.94+h*.77-.19*r;
      shoot(x,y,z,.16+rand()*.155,j%3?0x587435:0x859349);
      if(j%3===0)shoot(x,y+.136,z,.082+rand()*.067,j%4?0xcd452a:0xf7ab56);
    }
  }
  for(const entries of groups.values()){
    const obj=new T.InstancedMesh(g,material,entries.length);
    entries.forEach(([m,c],i)=>{obj.setMatrixAt(i,m);obj.setColorAt(i,c)});
    obj.receiveShadow=true;obj.computeBoundingSphere();
    scene.add(obj);cells.push(obj);
  }
  return camera=>{
    for(const cell of cells){
      const b=cell.boundingSphere;
      cell.visible=b.center.distanceTo(camera)<b.radius+(lightweight?23:39);
    }
  };
}
