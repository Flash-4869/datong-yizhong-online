import * as T from './three.js';

// The GLB is batched by material. Clip the original triangles against each
// opening after the AO bake. Keep the same holes for rendering, picking and
// shadows, including in the fallback without the baked texture.
const openings=[
  // One pair of doors and both layers of curtain wall at the landing.
  {box:[-9.427,-7.958,4.815,7.47,57.28,57.98],materials:['window','window2','window3','silver','metal']},
  // Cross the solid partitions between the portal and the east wing.
  {box:[-7.52,1.18,4.77,8.2,54.16,57.31],materials:['darkstone','schoolbrick','brick']},
  // Remove the opaque back wall and placeholder panes. Keep the exported
  // opening lights, reveals, red centre panel and exterior mullions.
  {box:[1.9,9.5,5.29,7.43,68.45,69.24],materials:['brick','shadow','window','window3','#756f66']}
];

function subtract(triangle,box,keep){
  let inside=triangle;
  for(let i=0;i<6&&inside.length>=3;i++){
    const distance=p=>(p[i>>1]-box[i])*(i%2?-1:1);
    const out=[],next=[];
    let a=inside.at(-1),da=distance(a);
    for(const b of inside){
      const db=distance(b);
      if((da<0)!==(db<0)){
        const t=da/(da-db);
        const mid=a.map((v,j)=>v+(b[j]-v)*t);
        out.push(mid);next.push(mid);
      }
      (db<0?out:next).push(b);
      a=b;da=db;
    }
    for(let k=2;k<out.length;k++)keep.push(out[0],out[k-1],out[k]);
    inside=next;
  }
}

function clip(mesh,box){
  const g=mesh.geometry,index=g.index.array,attrs=Object.entries(g.attributes);
  const point=new T.Vector3(),position=g.attributes.position;
  const [x0,x1,y0,y1,z0,z1]=box;
  const bounds=new T.Box3(new T.Vector3(x0,y0,z0),new T.Vector3(x1,y1,z1));
  if(!g.boundingBox)g.computeBoundingBox();
  if(!bounds.intersectsBox(g.boundingBox.clone().applyMatrix4(mesh.matrixWorld)))return;
  const p=[new T.Vector3(),new T.Vector3(),new T.Vector3()],extent=new T.Box3();
  const fragments=[],skip=[];
  for(let i=0;i<index.length;i+=3){
    extent.makeEmpty();
    for(let k=0;k<3;k++){
      point.fromBufferAttribute(position,index[i+k]).applyMatrix4(mesh.matrixWorld);
      extent.expandByPoint(p[k].copy(point));
    }
    if(!bounds.intersectsBox(extent))continue;
    skip.push(i);
    if(bounds.containsBox(extent))continue;
    const tri=p.map((world,k)=>{
      const v=world.toArray();
      for(const [,attr] of attrs)for(let j=0;j<attr.itemSize;j++)v.push(attr.getComponent(index[i+k],j));
      return v;
    });
    subtract(tri,box,fragments);
  }
  if(!skip.length)return;
  const remaining=[];
  let start=0;
  for(const i of skip){
    for(;start<i;start++)remaining.push(index[start]);
    start+=3;
  }
  for(;start<index.length;start++)remaining.push(index[start]);
  g.setIndex(remaining);
  if(!fragments.length)return;
  const patch=new T.BufferGeometry();
  let offset=3;
  for(const [name,attr] of attrs){
    const a=new T.Float32BufferAttribute(new Float32Array(fragments.length*attr.itemSize),attr.itemSize);
    fragments.forEach((v,i)=>{
      for(let j=0;j<attr.itemSize;j++)a.setComponent(i,j,v[offset+j]);
    });
    patch.setAttribute(name,a);
    offset+=attr.itemSize;
  }
  const part=new T.Mesh(patch,mesh.material);
  part.castShadow=mesh.castShadow;part.receiveShadow=mesh.receiveShadow;
  mesh.add(part);
}

export function openClassroom(root){
  root.updateMatrixWorld(true);
  const walls=[];
  root.traverse(o=>{if(o.isMesh&&o.geometry.index)walls.push(o)});
  for(const {box,materials} of openings){
    for(const wall of walls)if(materials.includes(wall.material.name))clip(wall,box);
  }
}
