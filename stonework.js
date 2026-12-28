// Solid cut stone, in site coordinates. A real bevel keeps the highlight the
// same width in metres on a long tread and on a short corner piece.
import * as T from './three.js';

export function stoneMaterial(){
  return new T.MeshStandardMaterial({name:'cutstone',vertexColors:true,roughness:.8});
}

export function stonework(group,material){
  const vertices=[],colors=[],indices=[],ambient=[];
  let seed=1735;
  function face(a,b,c,d,color,shade){
    const i=vertices.length/3;
    vertices.push(...a,...b,...c,...d);
    indices.push(i,i+1,i+2,i,i+2,i+3);
    for(let k=0;k<4;k++){
      colors.push(color.r,color.g,color.b);
      ambient.push(shade);
    }
  }
  // Centre, width, height and depth. Fall is the gradient in local +z.
  function slab(tint,x,y,z,w,h,d,turn=0,bevel=.007,fall=0){
    const sin=Math.sin(turn),cos=Math.cos(turn);
    const cut=Math.min(bevel,w*.16,h*.35,d*.16);
    const color=new T.Color(tint).multiplyScalar(.93+.135*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296));
    const ring=(inset,dy)=>[[-1,1],[1,1],[1,-1],[-1,-1]].map(([sx,sz])=>{
      const u=sx*(w*.5-inset),v=sz*(d*.5-inset);
      return [x+u*cos+v*sin,y+dy+v*fall,z+v*cos-u*sin];
    });
    const bottom=ring(0,-h/2),rim=ring(0,h/2-cut),top=ring(cut,h/2);
    face(...top,color,235);
    face(bottom[3],bottom[2],bottom[1],bottom[0],color,85);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      face(bottom[i],bottom[j],rim[j],rim[i],color,178);
      face(rim[i],rim[j],top[j],top[i],color,221);
    }
  }
  function finish(){
    if(!vertices.length)return;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setAttribute('siteCavity',new T.Uint8BufferAttribute(ambient,1,true));
    g.setIndex(indices);
    g.computeVertexNormals();
    const mesh=new T.Mesh(g,material);
    mesh.name=group.name+' · 石作';
    mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);
  }
  return {slab,finish};
}
