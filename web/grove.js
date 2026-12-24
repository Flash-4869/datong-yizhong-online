// Detailed garden only. All origins come from the campus planting plan.
// Keep a full silhouette behind the smaller sprays to retain fine twigs
// in the distance. The near crowns have depth from either side of a path.
import {crownTips} from './understory.js?v=26';
import {bareWood} from './branches.js?v=19';
import {deciduous} from './seasons.js?v=19';
import * as T from './three.js';
import {beds,paths,contains} from './layout.js?v=11';

const height={tree:.69,broad:.68,poplar:.61,pine:.47,autumn:.68,red:.62,shrub:.62,grass:.45};
const tau=Math.PI*2,up=new T.Vector3(0,1,0);

function sprayGeometry(top){
  const g=new T.PlaneGeometry(1,1,top?3:6,top?3:5);
  const {position:p,normal:n}=g.attributes;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i);
    // Arching tips, soft normals across a crown instead of hard planes.
    if(top)p.setXYZ(i,x,.18-1.28*(x*x+y*y)+.038*Math.sin(x*23+y*6),-y);
    else p.setXYZ(i,x,y+.5,(.17*Math.cos(6.4*x)-.17+.046*Math.sin(13.*x+y*9.))*Math.max(0,y+.48));
    const v=new T.Vector3(x,.65+y*.55,top?-y:.28).normalize();
    n.setXYZ(i,v.x,v.y,v.z);
  }
  return g;
}

// Punch out irregular, leaf-sized groups in both the visible pass and
// its shadow. Tie them to the texture so they never crawl as the eye moves.
function seasonalMask(shader,state){
  shader.uniforms.gardenSeason=state;
  shader.fragmentShader=`
    uniform vec4 gardenSeason;
    float budHash(vec2 p){
      vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
  `+shader.fragmentShader.replace('#include <alphatest_fragment>',`
    #include <alphatest_fragment>
    if(gardenSeason.x<.999){
      vec2 uvLeaf=vMapUv*vec2(156.,197.);
      vec2 tile=floor(uvLeaf),f=fract(uvLeaf);
      float bud=mix(mix(budHash(tile),budHash(tile+vec2(1.,0.)),f.x),
                    mix(budHash(tile+vec2(0.,1.)),budHash(tile+1.),f.x),f.y);
      if(bud>.12+gardenSeason.x*.76)discard;
    }
  `);
}

function foliage(map,top,time,wind,snow,state,kind){
  const m=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:top?.33:.26,toneMapped:false});
  const leaf=deciduous(kind);
  const species={value:new T.Vector3(leaf?1:0,kind==='grass'?1:0,kind==='autumn'?1:0)};
  m.customProgramCacheKey=()=>'garden19-'+top+'-'+leaf;
  m.onBeforeCompile=shader=>{
    if(leaf)seasonalMask(shader,state);
    else{
      shader.uniforms.gardenSeason=state;
      shader.fragmentShader='uniform vec4 gardenSeason;\n'+shader.fragmentShader;
    }
    shader.uniforms.species=species;
    shader.uniforms.gardenTime=time;shader.uniforms.gardenWind=wind;shader.uniforms.gardenSnow=snow;
    shader.vertexShader='uniform float gardenTime; uniform vec2 gardenWind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 base=instanceMatrix[3].xyz;
      float phase=base.x*.46+base.z*.55;
      float breeze=sin(1.47*gardenTime+phase)+.34*sin(2.6*gardenTime-phase*1.7);
      transformed.xz+=gardenWind*${top?'.008':'.005*uv.y*uv.y'}*breeze*(.77+.23*uv.x);
    `);
    shader.fragmentShader='uniform vec3 species; uniform float gardenSnow;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        float brightness=dot(diffuseColor.rgb,vec3(.21,.7,.09));
        if(species.x>.5){
          // Re-use the fine cutout, but let even the original yellow trees
          // come into green leaf before the autumn colour change.
          vec3 barkColour=diffuseColor.rgb;
          diffuseColor.rgb=mix(diffuseColor.rgb,brightness*vec3(.51,1.10,.28),species.z);
          diffuseColor.rgb=mix(diffuseColor.rgb,brightness*vec3(1.32,1.98,.38),gardenSeason.y*.93);
          vec3 russet=mix(vec3(3.85,1.53,.235),vec3(3.38,.58,.085),species.z);
          diffuseColor.rgb=mix(diffuseColor.rgb,brightness*russet,gardenSeason.z);
          diffuseColor.rgb=mix(barkColour,diffuseColor.rgb,smoothstep(.28,.52,vMapUv.y));
        }else{
          vec3 dry=mix(vec3(.88,.89,.54),vec3(1.87,1.23,.47),species.y);
          diffuseColor.rgb=mix(diffuseColor.rgb,brightness*dry,gardenSeason.w*.93);
        }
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
        float transmission=pow(max(0.,dot(directionalLights[0].direction,normalize(-vViewPosition))),3.);
        totalEmissiveRadiance=diffuseColor.rgb*(.217*hemisphereLights[0].skyColor+
          vec3(.82,1.,.43)*transmission*.247*directionalLights[0].color);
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
  const seasonal=[],state={value:new T.Vector4(1,0,0,0)};
  const branches=bareWood(trees,false,bark);
  scene.add(branches.group);
  const tips=crownTips(scene,branches.group,lightweight);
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
      if(kind==='pine')branch(x,y-.08,z,0,h*.65,0,radius*1.22);
      const count=bush?(lightweight?2:3):(lightweight?6:10);
      for(let j=0;j<count;j++){
        const a=angle+2.4*j;
        const level=j/count;
        const reach=w*(bush?.174:.243)*(narrow?1-level*.65:1-level*.18);
        const dx=Math.cos(a)*reach,dz=Math.sin(a)*reach;
        const dy=h*(bush?.49+level*.175:(narrow?.45:.573)+level*(narrow?.41:.24));
        if(kind==='pine')branch(x,y+.33*h,z,dx*.89,(dy-.33*h)*.88,dz*.89,radius*.34);
        const span=w*(bush?.50:narrow?.46:.385)*(.93+random()*.18);
        const gain=brightness*(.79+level*.41);
        if(bush)place(tops,x+dx,y+dy,z+dz,span,h*.62,a+.5,(j%2?-1:1)*(.60+random()*.49),gain);
        else place(clusters,x+dx,y+dy-h*.105,z+dz,span*1.34,h*(.206+random()*.075),a+.5,(random()-.5)*1.32,gain);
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
      const mesh=new T.InstancedMesh(idx===2?sprays:planes[idx],foliage(textures[k][idx%2],idx===1,time,wind,snow,state,kind),list.length);
      list.forEach(([matrix,r,g,b],i)=>{
        mesh.setMatrixAt(i,matrix);
        mesh.setColorAt(i,color.setRGB(r,g,b));
      });
      mesh.name='树冠 · '+kind;
      seasonal.push({mesh,leaf:deciduous(kind),top:idx===1&&!bush});
      mesh.castShadow=!low&&(idx===0||idx===2&&!lightweight);
      if(mesh.castShadow&&deciduous(kind)){
        const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,
          map:mesh.material.map,alphaTest:mesh.material.alphaTest,side:T.DoubleSide});
        depth.onBeforeCompile=shader=>seasonalMask(shader,state);
        mesh.customDepthMaterial=depth;
      }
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
  const update=shoots(scene,trees,lightweight,snow);
  const fallen=leafLitter(scene,trees,lightweight);
  const summer=new T.Color(0x8c9040),straw=new T.Color(0xc39a50);
  let last;
  return (camera,seconds,sky,season)=>{
    if(last!==season.midnight){
      state.value.set(season.leaves,season.spring,season.autumn,season.dry);
      tufts.material.color.copy(summer).lerp(straw,season.dry);
      last=season.midnight;
    }
    branches.frost.value=snow.value=sky.cover?.canopy||0;
    fallen(season,sky.cover?.grass||0);
    wind.value.set(.4+.63*sky.dx,.63*sky.dz).clampLength(0,5);
    time.value=seconds;
    update(camera,season);
    tips(camera,seconds,sky,season);
    for(const {mesh,leaf,top} of seasonal){
      mesh.visible=(!top||camera.y>12)&&(!leaf||season.leaves>.01);
    }
  };
}

// Small curled leaves collect underneath the teaching garden trees and
// along the edges of the paved walks. Use the same heights as landscape.js.
function leafLitter(scene,trees,lightweight){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute([
    0,.014,-.52, -.29,.12,-.15, -.26,.078,.21, 0,.072,.56,
    .28,.105,.18, .27,.095,-.2, 0,0,.05
  ],3));
  geo.setIndex([0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6]);
  geo.computeVertexNormals();
  const leaves=[],palette=[0xba6228,0xe1a744,0xc08333,0xd09047,0x935728,0xca5424];
  const point=new T.Object3D();
  let seed=1125;
  const random=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
  for(const [kind,x,,z,w] of trees){
    if(!deciduous(kind)||kind==='red')continue;
    const street=Math.abs(x+93.5)<5.7&&z> -81&&z<87;
    if(!street&&!beds.some(b=>contains(b,x,z)))continue;
    for(let i=0;i<(lightweight?96:185);i++){
      const r=(.08+.92*random())*w,angle=tau*random();
      const px=x+r*Math.cos(angle),pz=z+r*Math.sin(angle);
      const lawn=beds.some(b=>contains(b,px,pz));
      let level=lawn?.111:.05;
      if(street){
        const gutter=Math.abs(px+93.458);
        if(gutter<2.78){
          if(gutter<2.1&&random()<.90)continue;
          level=.036;
        }else if(gutter>3.11&&gutter<6.4)level=.07;
        else continue;
      }else if(!lawn&&!paths.some(p=>contains(p,px,pz)))continue;
      point.position.set(px,level+random()*.004,pz);
      point.rotation.y=random()*tau;
      point.scale.setScalar(.075+.12*random());
      point.updateMatrix();
      leaves.push({order:random(),matrix:point.matrix.clone(),color:new T.Color(palette[i%palette.length])});
    }
  }
  leaves.sort((a,b)=>a.order-b.order);
  const mesh=new T.InstancedMesh(geo,new T.MeshLambertMaterial({side:T.DoubleSide}),leaves.length);
  leaves.forEach(({matrix,color},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)});
  mesh.receiveShadow=true;mesh.computeBoundingSphere();
  scene.add(mesh);
  return (season,snow)=>{
    mesh.count=Math.floor(leaves.length*season.litter*Math.max(0,1-2*snow));
    mesh.visible=mesh.count>0;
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

function shoots(scene,trees,lightweight,snow){
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.uniforms.shootSnow=snow;
    shader.fragmentShader='uniform float shootSnow;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float upward=inverseTransformDirection(normalize(vNormal),viewMatrix).y;
      float frost=smoothstep(.18,.86,abs(upward))*sqrt(shootSnow);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.83,.92,.99),frost);
    `);
  };
  const g=sprig(),groups=new Map(),cells=[],twig=new T.Object3D();
  let state=481;
  const rand=()=>(state=Math.imul(state,1664525)+1013904223>>>0)/4294967296;
  function shoot(x,y,z,r,c,type){
    const id=type+':'+(Math.floor(x/24)+Math.floor(z/24)*64);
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
        (.16+rand()*.16)*Math.min(w,1.45),kind==='red'?0x984932:j%3?0x647c37:0x839547,kind);
    }
  }
  // Existing terracotta planters on the main stair landing.
  for(let i=-3;i<=3;i++){
    for(let j=0;j<84;j++){
      const a=j*2.4,h=rand(),r=(.11+.32*h)*Math.sqrt(rand());
      const x=-13.15+.82*i+Math.cos(a)*r,z=73.96+Math.sin(a)*r;
      const y=2.94+h*.77-.19*r;
      shoot(x,y,z,.16+rand()*.155,j%3?0x587435:0x859349,'pot');
      if(j%3===0)shoot(x,y+.136,z,.082+rand()*.067,j%4?0xcd452a:0xf7ab56,'flower');
    }
  }
  for(const [key,entries] of groups){
    const obj=new T.InstancedMesh(g,material,entries.length);
    entries.forEach(([m,c],i)=>{obj.setMatrixAt(i,m);obj.setColorAt(i,c)});
    obj.receiveShadow=true;obj.computeBoundingSphere();
    scene.add(obj);cells.push({obj,type:key.split(':')[0]});
  }
  const colour=new T.Color(0xb79465);
  return (camera,season)=>{
    material.color.setHex(0xffffff).lerp(colour,season.dry*.74);
    for(const {obj,type} of cells){
      const b=obj.boundingSphere;
      const alive=type==='shrub'||(type==='flower'?season.dry<.4:season.leaves>.12);
      obj.visible=alive&&b.center.distanceTo(camera)<b.radius+(lightweight?23:39);
    }
  };
}
