// Small geometry near eye level. Grow on the existing branch tips and lawn
// faces so the ground cover follows edits to the campus, including curved paths.
import * as T from './three.js';
import {onApproach} from './entry-layout.js?v=47';

const tau=Math.PI*2;
function sampler(seed){
  return ()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
}

// A curled blade, or a spray of folded leaves around a small fork. The
// slight variation in surface normal keeps points of light when backlit.
function spray(grass){
  const rng=sampler(grass?331:227),pos=[],rgb=[],faces=[];
  for(let i=0;i<(grass?28:31);i++){
    const angle=tau*rng(),c=Math.cos(angle),s=Math.sin(angle);
    const out=grass?.14*rng():.30*Math.sqrt(rng());
    const height=grass?0:rng()*.46-.26;
    const w=grass?.006+rng()*.007:.027+rng()*.031;
    const length=grass?.02+rng()*.064:.072+rng()*.106;
    const lift=grass?.05+rng()*.11:.18*rng()-.065;
    const start=pos.length/3;
    function tip(r,a,y,k){
      pos.push(c*(out+r)-a*s,height+y,s*(out+r)+a*c);
      rgb.push(k,k*(.88+rng()*.17),k*(.57+rng()*.38));
    }
    if(grass){
      tip(0,w,0,.36);tip(0,-w,0,.34);
      tip(length*.25,-w*.68,lift*.67,.97);tip(length,0,lift,1.41);
      tip(length*.25,w*.68,lift*.67,1.08);
    }else{
      tip(0,0,0,.44);tip(length*.41,-w,lift*.56,.85);
      tip(length*.56,0,lift*.71+.031,1.28);tip(length,-w*.08,lift,1.04);
      tip(length*.54,w,lift*.58,.85);
    }
    for(const j of [0,1,2,2,3,4,0,2,4])faces.push(start+j);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setIndex(faces);g.computeVertexNormals();
  return g;
}

// Cull whole clusters, then shrink individual sprays at the distance limit.
function scatter(scene,grass,lightweight){
  const groups=new Map(),cells=[],unit=new T.Object3D(),rng=sampler(grass?127:539);
  const limit=grass?(lightweight?12:20):(lightweight?21:33);
  const size=grass?12:22;
  function add(x,y,z,scale,colour){
    const ix=Math.floor(x/size)*128+Math.floor(z/size);
    if(!groups.has(ix))groups.set(ix,[]);
    unit.position.set(x,y,z);
    unit.rotation.set(grass?0:rng()-.5,tau*rng(),grass?0:rng()-.5);
    unit.scale.setScalar(scale);unit.updateMatrix();
    groups.get(ix).push([unit.matrix.clone(),new T.Color(colour).multiplyScalar(.61+.74*rng())]);
  }
  function finish(){
    const geometry=spray(grass);
    const material=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
    const growth={value:1},clock={value:0};
    material.customProgramCacheKey=()=>'sprays-'+limit;
    material.onBeforeCompile=s=>{
      s.uniforms.growth=growth;s.uniforms.leafTime=clock;
      s.vertexShader='uniform float growth,leafTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        vec3 center=instanceMatrix[3].xyz;
        float range=1.-smoothstep(${limit-6}.,${limit}.,distance(center,cameraPosition));
        vec3 transformed=position*(range*growth);
        transformed.x+=sin(leafTime*1.57+center.z*.67+center.x*.28)*transformed.y*.11;
      `);
      s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`
        // Diffuse transmission through the back of a leaf.
        totalEmissiveRadiance=diffuseColor.rgb*hemisphereLights[0].skyColor*.143;
      `);
    };
    for(const rows of groups.values()){
      const mesh=new T.InstancedMesh(geometry,material,rows.length);
      rows.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
      mesh.receiveShadow=true;mesh.computeBoundingSphere();
      mesh.name=grass?'草坪 · 草叶':'树冠 · 嫩梢';
      scene.add(mesh);cells.push(mesh);
    }
    groups.clear();
    const ochre=new T.Color(2.65,1.02,.48),straw=new T.Color(1.78,1.02,.59);
    return (eye,time,sky,season)=>{
      const snow=sky.cover?.grass||0;
      growth.value=grass?(1-.45*season.dry)*Math.max(0,1-2.6*snow):season.leaves;
      clock.value=time;
      material.color.setRGB(1,1,1).lerp(grass?straw:ochre,grass?season.dry:season.autumn);
      for(const cluster of cells){
        const {center,radius}=cluster.boundingSphere;
        cluster.visible=growth.value>.02&&center.distanceTo(eye)<radius+limit;
      }
    };
  }
  return {add,finish};
}

export function crownTips(scene,branches,lightweight){
  const tips=scatter(scene,false,lightweight),m=new T.Matrix4(),p=new T.Vector3();
  const rng=sampler(65749);
  for(const mesh of branches.children){
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m);
      const e=m.elements;
      const r=Math.hypot(e[0],e[1],e[2]);
      if(r>.016||r<.003||e[13]<2.3||Math.abs(e[12])>173||Math.abs(e[14])>171)continue;
      if(rng()>(lightweight?.09:.215))continue;
      p.set(0,.5,0).applyMatrix4(m);
      tips.add(p.x,p.y,p.z,.66+.89*rng(),[0x709637,0xa2b64b,0x679443,0x9ba944][i%4]);
    }
  }
  return tips.finish();
}

export function lawn(scene,root,lightweight){
  const tufts=scatter(scene,true,lightweight),rng=sampler(4359);
  const tri=new T.Triangle(),p=new T.Vector3(),edge=new T.Vector3();
  root.updateMatrixWorld(true);
  root.traverse(o=>{
    if(!o.isMesh||o.material.name!=='grass')return;
    const {index,attributes:{position}}=o.geometry;
    for(let i=0;i<(index||position).count;i+=3){
      for(const [k,v] of [tri.a,tri.b,tri.c].entries()){
        v.fromBufferAttribute(position,index?index.getX(i+k):i+k).applyMatrix4(o.matrixWorld);
      }
      if(tri.a.y>.15||Math.abs(tri.getNormal(edge).y)<.98)continue;
      const count=Math.floor(tri.getArea()*(lightweight?2.1:4.9)+rng());
      for(let j=0;j<count;j++){
        const r=Math.sqrt(rng()),u=rng();
        p.copy(tri.a).multiplyScalar(1-r).addScaledVector(tri.b,r*u).addScaledVector(tri.c,r*(1-u));
        if(Math.abs(p.x)>170||Math.abs(p.z)>166)continue;
        if(p.x> -96.38&&p.x< -90.5&&p.z> -81&&p.z<87)continue;
        if(p.x> -99.88&&p.x< -96.35&&p.z>21.95&&p.z<81.23)continue;
        // Scatter runs before the door openings and paving are cut.
        const size=.53+.61*rng();
        if(!onApproach(p.x,p.z))tufts.add(p.x,p.y-.016,p.z,size,j%3?0x81933d:0x909849);
      }
    }
  });
  return tufts.finish();
}
