// Branches are rooted in the planting plan. Bark, not a leaf card, forms
// the winter silhouette. The same forks sit under the summer canopy.
import * as T from './three.js';
import {deciduous} from './seasons.js?v=19';

const up=new T.Vector3(0,1,0);
const polar=(a,r,h,t)=>new T.Vector3(a.x+Math.cos(t)*r,a.y+h,a.z+Math.sin(t)*r);

export function bareWood(trees,simple,bark){
  const group=new T.Group(),cells=new Map(),joint=new T.Object3D(),axis=new T.Vector3();
  group.name='落叶木 · 枝干';
  const mat=new T.MeshLambertMaterial({color:simple?0xffffff:0xe8dbca,map:bark||null});
  const frost={value:0};
  if(!simple)mat.onBeforeCompile=shader=>{
    shader.uniforms.branchSnow=frost;
    shader.fragmentShader='uniform float branchSnow;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 worldUp=inverseTransformDirection(normalize(vNormal),viewMatrix);
      float ice=smoothstep(.37,.9,worldUp.y)*sqrt(branchSnow);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.87,.94),ice);
    `);
  };
  for(const [kind,x,y,z,w,h] of trees){
    if(!deciduous(kind))continue;
    const distance=Math.max(Math.abs(x),Math.abs(z)),shrub=kind==='red';
    if(distance>(simple?198:345)||simple&&shrub)continue;
    const near=!simple&&distance<183;
    const narrow=kind==='poplar';
    let seed=(Math.round(x*79)*12582917^Math.round(z*117)*16777619)>>>0;
    const rand=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
    const id=Math.floor(x/56)+32*Math.floor(z/56);
    if(!cells.has(id))cells.set(id,[]);
    const cell=cells.get(id);
    const colour=new T.Color(simple?0x87694e:narrow?0xf2e2d4:0xded3c8).multiplyScalar(.83+.3*rand());
    const angle=rand()*Math.PI*2;
    // Taper the crown towards the top. Upper shoots stay inside the summer
    // tree silhouette even though they keep their coordinates year-round.
    function shape(v){
      const top=Math.max(0,(v.y-y)/h-.68);
      const s=1-Math.min(.67,top*1.16);
      return new T.Vector3(x+(v.x-x)*s,v.y-h*top*.52,z+(v.z-z)*s);
    }
    function span(a,b,r){
      if(!shrub){a=shape(a);b=shape(b)}
      axis.subVectors(b,a);
      joint.position.lerpVectors(a,b,.5);
      joint.scale.set(r,axis.length()+r*.52,r);
      joint.quaternion.setFromUnitVectors(up,axis.normalize());
      joint.updateMatrix();
      cell.push([joint.matrix.clone(),colour]);
    }
    // A spreading hedge grows from a stool, unlike the tall central stem of a poplar.
    let base=new T.Vector3(x,y-.036,z);
    if(shrub){
      for(let j=0;j<11;j++){
        const a=angle+j*2.4;
        const fork=polar(base,w*rand()*.22,h*(.28+rand()*.17),a);
        span(base,fork,.023);
        for(const side of [-1,1])span(fork,polar(fork,w*(.12+.13*rand()),h*(.31+.22*rand()),a+side*.63),.012);
      }
      continue;
    }
    const radius=Math.min(.226,h*(simple?.021:.016));
    const spread=narrow?.345:.382;
    const n=near?(narrow?14:11):simple?7:6;
    let start=polar(base,w*.022,h*(narrow?.26:.30),angle);
    span(base,start,radius*1.18);
    for(let j=0;j<n;j++){
      const q=j/n,a=angle+2.4*j+rand()*.55;
      const next=polar(start,w*.015,h*(narrow?.68:.615)/n,a);
      span(start,next,radius*(1-.86*q));
      const reach=w*spread*(.78+.27*rand())*Math.sqrt(1-q*q);
      const rise=h*Math.min((narrow?.35:.19)+.16*rand(),1-(start.y-y)/h);
      const root=radius*(.43-.25*q)*(simple?1.55:1);
      const bend=polar(start,reach*.43,rise*(.28+rand()*.22),a);
      const end=polar(bend,reach*.52,rise*.63,a+rand()*.66-.33);
      span(start,bend,root);span(bend,end,root*.66);
      if(!near){
        if(simple)span(bend,polar(bend,reach*.37,rise*.54,a+1.04),root*.57);
      }else{
        // Alternating side forks and finer upward shoots, with a bent rather
        // than radial profile at the crown edge.
        for(let k=0;k<5;k++){
          const side=k%2===0?1:-1;
          const from=k===4?end:new T.Vector3().lerpVectors(k===0?start:bend,k===0?bend:end,k===0?.65:(k-1)*.31);
          const turn=a+side*(.7+rand()*1.18);
          const length=(.11+.12*rand())*w*(1-.47*q);
          const lift=Math.max(.13*h*(1-.6*q),rise*.43)*(.52+rand()*.59);
          const elbow=polar(from,length*.58,lift*.51,turn);
          const tip=polar(elbow,length*.40,lift*.49,turn+side*.48);
          span(from,elbow,root*.39);span(elbow,tip,root*.27);
          for(let m=0;m<3;m++){
            const origin=m===0?elbow:tip;
            const az=turn+(m-1)*1.3+rand()*.68;
            const t=polar(origin,length*(.14+rand()*.40),lift*(.2+.42*rand()),az);
            span(origin,t,root*.187);
            if(m!==1)span(t,polar(t,length*.205,lift*.26,az-1.27),root*.107);
          }
        }
      }
      start=next;
    }
  }
  const geo=new T.CylinderGeometry(.57,1,1,simple?4:6,1,true);
  for(const list of cells.values()){
    const mesh=new T.InstancedMesh(geo,mat,list.length);
    list.forEach(([matrix,tint],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,tint)});
    mesh.receiveShadow=mesh.castShadow=true;
    group.add(mesh);
  }
  return {group,frost};
}
