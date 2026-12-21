import * as T from './three.js';
import {beds,paths,outline} from './layout.js?v=11';

// Merge all strips of one finish. UVs stay in the campus grid so tile joints
// line up at bends. Only the planter edges have vertical faces.
export function addLandscape(root){
  const materials={};
  root.traverse(o=>{
    if(o.isMesh)materials[o.material.name]=o.material;
  });
  const batches=new Map();
  function quad(finish,a,b,c,d){
    if(!batches.has(finish))batches.set(finish,[]);
    batches.get(finish).push(...a,...b,...c,...a,...c,...d);
  }
  function surface(b,y,finish){
    const points=outline(b,1.5);
    const p=i=>[points.at(i)[0],y,points.at(i)[1]];
    for(let i=0;i<points.length/2-1;i++)quad(finish,p(i),p(-1-i),p(-2-i),p(i+1));
  }
  function edge(b,y,width,finish,raised){
    const line=outline(b,1.5);
    for(let i=0;i<line.length;i++){
      const [x,z]=line[i],[u,v]=line[(i+1)%line.length];
      const scale=width/Math.hypot(u-x,v-z),dx=(z-v)*scale,dz=(u-x)*scale;
      const a=[x-dx,y,z-dz],d=[u-dx,y,v-dz];
      quad(finish,a,[x+dx,y,z+dz],[u+dx,y,v+dz],d);
      if(raised)quad(finish,a,d,[u-dx,0,v-dz],[x-dx,0,z-dz]);
    }
  }
  for(const bed of beds){
    surface(bed,.108,'grass');
    edge(bed,.155,.135,'stone',true);
  }
  for(const path of paths){
    surface(path,.047,'walk');
    edge(path,.055,.12,'trim',false);
  }
  for(const [finish,positions] of batches){
    const geometry=new T.BufferGeometry(),uv=[];
    const scale=finish==='grass'?3.2:4;
    for(let i=0;i<positions.length;i+=3)uv.push(positions[i]/scale,positions[i+2]/scale);
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geometry.computeVertexNormals();
    const material=materials[finish==='walk'||finish==='trim'?'paving':finish].clone();
    if(finish==='walk')material.color.multiplyScalar(1.48);
    if(finish==='trim')material.color.multiplyScalar(.61);
    const mesh=new T.Mesh(geometry,material);
    mesh.receiveShadow=true;
    root.add(mesh);
  }
}
