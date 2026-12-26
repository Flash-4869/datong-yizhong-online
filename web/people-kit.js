// A small, reusable set of solids. One dynamic draw per shape for the whole
// cast. Pose coordinates are in metres, +Z forward, +Y up. Local X is left.
import * as T from './three.js';

const axis=new T.Vector3(0,1,0),rotation=new T.Euler(),q=new T.Quaternion();
const delta=new T.Vector3(),tmp=new T.Matrix4();
export const vec=(x,y,z)=>new T.Vector3(x,y,z);
export function frame(parent,x,y,z,rx=0,ry=0,rz=0){
  const m=new T.Matrix4().makeRotationFromEuler(rotation.set(rx,ry,rz,'YXZ')).setPosition(x,y,z);
  return parent?m.premultiply(parent):m;
}
export const point=(m,x=0,y=0,z=0)=>vec(x,y,z).applyMatrix4(m);
export const lerp=(a,b,f)=>a+(b-a)*f;

// Two links bending towards a pole. The hands and feet are the targets,
// so a page, pen or tray can move without the fingers sliding through it.
export function joint(a,b,pole,upper,lower){
  const n=b.clone().sub(a);
  const d=Math.max(.0001,n.length());
  n.multiplyScalar(1/d);
  const x=Math.min(d,Math.max(0,(d*d+upper*upper-lower*lower)/(2*d)));
  const y=Math.sqrt(Math.max(0,upper*upper-x*x));
  pole.addScaledVector(n,-pole.dot(n)).normalize();
  return a.clone().addScaledVector(n,x).addScaledVector(pole,y);
}
function profile(p,n=12){
  return new T.LatheGeometry(p.map(([y,d])=>new T.Vector2(d/2,y)),n);
}
// Cross sections run from the shoulder (or thigh) to the cuff.
function shapes(){
  const jacket=profile([[-.5,0],[-.5,.87],[-.467,.94],[-.39,.96],[-.16,.93],
    [.19,1],[.356,.991],[.425,.913],[.49,.55],[.5,.35],[.5,0]],16);
  const quilt=[[-.5,0],[-.5,.87],[-.48,.91]];
  for(let i=0;i<5;i++){
    const base=-.48+i*.177,r=[.96,.924,.918,.96,.97][i];
    quilt.push([base+.025,r+.03],[base+.108,r+.043],[base+.174,r]);
  }
  quilt.push([.45,.929],[.5,.468],[.5,0]);
  const bib=new T.CylinderGeometry(.489,.503,.145,16);
  const pos=bib.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=Math.abs(pos.getX(i)),z=pos.getZ(i);
    pos.setY(i,pos.getY(i)-(z>0?.223:.063)*(1-2*x));
  }
  bib.computeVertexNormals();
  const canopy=profile([[0,0],[0,.99],[.024,1],[.64,.72],[.92,.36],[1,0]],12);
  canopy.computeVertexNormals();
  const torus=new T.TorusGeometry(.467,.033,5,20);
  const dome=new T.SphereGeometry(.5,16,7,0,Math.PI*2,0,1.72);
  return {
    box:new T.BoxGeometry(),ball:new T.SphereGeometry(.5,12,8),
    dot:new T.SphereGeometry(.5,7,5),tube:new T.CylinderGeometry(.5,.5,1,9),
    shoe:profile([[-.5,0],[-.5,.96],[-.31,1],[.16,.941],[.435,.688],[.5,.35],[.5,0]],12),
    sleeve:profile([[-.5,0],[-.5,.85],[-.32,1],[.23,.89],[.456,.84],[.5,.76],[.5,0]]),
    pants:profile([[-.5,0],[-.5,.88],[-.34,1],[.012,.916],[.36,.786],[.46,.833],[.5,.75],[.5,0]]),
    face:profile([[-.5,.08],[-.46,.46],[-.357,.696],[-.184,.924],[.015,.996],[.21,.998],[.39,.79],[.5,0]],16),
    jacket,quilt:profile(quilt,16),bib,dome,torus,canopy
  };
}
function cloth(){
  const material=new T.MeshLambertMaterial();
  // The building casts a deep exterior shadow. Approximate bounced interior
  // light on moving bodies, retaining sunlight at doors and under windows.
  material.onBeforeCompile=s=>{
    s.vertexShader='varying float indoorLift;\n'+s.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec3 anchor=instanceMatrix[3].xyz;
      bool room=(anchor.x > -73. && anchor.x < 47. && anchor.z > 53. && anchor.z < 70.)
        || (anchor.x < -119. && anchor.z > 105. && anchor.z < 139.)
        || (anchor.x < -104. && abs(anchor.z+13.098)<11.);
      indoorLift=room?1.:0.;`);
    s.fragmentShader='varying float indoorLift;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 up=normalize(mat3(viewMatrix)*vec3(.34,1.,.18));
      float n=dot(normal,up);
      outgoingLight=mix(outgoingLight,
        outgoingLight*.71+diffuseColor.rgb*(.458+.322*n)*vec3(1.,.936,.82),indoorLift);
      vec3 eye=normalize(vViewPosition);\n      float edge=pow(1.-clamp(dot(eye,normal),0.,1.),3.);\n      float shine=pow(max(0.,dot(normal,normalize(up+eye))),17.);\n      outgoingLight+=vec3(.74,.84,1.)*(.026*shine+.035*edge*max(0.,.36+n));\n      #include <opaque_fragment>`);
  };
  return material;
}
export function peopleKit(){
  const group=new T.Group(),solids=shapes(),fabric=cloth();
  group.name='校园一日';
  const contact=new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
    vertexShader:`varying vec2 at;
      void main(){
        at=position.xy*2.;
        gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 at;
      void main(){
        float shade=1.-smoothstep(.08,1.,length(at));
        gl_FragColor=vec4(.012,.019,.027,.48*shade*shade);
        #include <colorspace_fragment>
      }`
  });
  solids.shadow=new T.PlaneGeometry();
  const slots={},colors=new Map();
  let tag;
  function begin(){for(const v of Object.values(slots))v.n=0}
  function actor(id){tag=id}
  function grow(shape,v){
    const previous=v.mesh,capacity=previous?previous.instanceMatrix.count*2:128;
    const mesh=new T.InstancedMesh(solids[shape],shape==='shadow'?contact:fabric,capacity);
    mesh.name=shape;
    mesh.frustumCulled=false;
    mesh.receiveShadow=shape!=='shadow';
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.setColorAt(0,new T.Color());
    mesh.instanceColor.setUsage(T.DynamicDrawUsage);
    if(previous){
      mesh.instanceMatrix.array.set(previous.instanceMatrix.array);
      mesh.instanceColor.array.set(previous.instanceColor.array);
      group.remove(previous);
      previous.dispose();
    }
    group.add(mesh);
    v.mesh=mesh;
  }
  function piece(shape,color,m){
    const v=slots[shape]??={n:0,tags:[]};
    if(!v.mesh||v.n===v.mesh.instanceMatrix.count)grow(shape,v);
    if(!colors.has(color))colors.set(color,new T.Color(color));
    v.tags[v.n]=tag;
    v.mesh.setMatrixAt(v.n,m);
    v.mesh.setColorAt(v.n++,colors.get(color));
  }
  function add(shape,color,parent,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    tmp.makeRotationFromEuler(rotation.set(rx,ry,rz,'YXZ')).setPosition(x,y,z);
    tmp.scale(delta.set(w,h,d));
    if(parent)tmp.premultiply(parent);
    piece(shape,color,tmp);
  }
  function link(shape,color,parent,a,b,w,d=w,length=1){
    delta.subVectors(b,a);
    const h=delta.length();
    if(h<.00001)return;
    q.setFromUnitVectors(axis,delta.multiplyScalar(1/h));
    tmp.makeRotationFromQuaternion(q);
    tmp.setPosition((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);
    tmp.scale(delta.set(w,h*length,d));
    if(parent)tmp.premultiply(parent);
    piece(shape,color,tmp);
  }
  function end(){
    for(const {n,mesh} of Object.values(slots)){
      mesh.visible=n>0;
      mesh.count=n;
      if(!n)continue;
      for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
        attr.clearUpdateRanges();
        attr.addUpdateRange(0,n*attr.itemSize);
        attr.needsUpdate=true;
      }
    }
  }
  return {group,begin,actor,add,link,end,slots};
}
