// Supplement hand-authored walls and furniture with narrow cross sections of
// the static scene. Sample the same axes used by the route search. On each
// axis, adjacent half-cells meet exactly. Preserve risers below knee height.
import * as T from '../web/three.js';
import {readFileSync} from 'node:fs';
import {alignSurfaces} from '../web/surfaces.js';
import {addLandscape} from '../web/landscape.js';
import {removeOriginal,buildEntrance} from '../web/gate.js';
import {prepareFacades} from '../web/facades.js';
import {addArchitecture} from '../web/architecture.js';
import {addClassroom} from '../web/classroom.js';
import {addCommons} from '../web/commons.js';
import {fitGrounds} from '../web/grounds.js';
import {addFacilities} from '../web/facilities.js';

// Keep this order aligned with detailed() in world.js. Old table-tennis
// tables under the bicycle shelter and the old gate are removed here too.
// Textures, the high plaque and moving people do not define the floor.
export async function standingScene(){
  const data=readFileSync(new URL('../web/campus.glb',import.meta.url));
  const {scene}=await new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder)
    .parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
  const stub=new Proxy({},{get:(_,k)=>{
    if(k==='createImageData')return (w,h)=>({data:new Uint8ClampedArray(w*h*4)});
    if(k==='measureText')return ()=>({width:100});
    return ()=>stub;
  }});
  const doc=globalThis.document,shape=globalThis.Path2D;
  try{
    // Skip canvas painting only. Instantiate every interior, even ones
    // normally streamed in when a visitor approaches the entrance.
    globalThis.document={createElement:()=>({getContext:()=>stub})};
    globalThis.Path2D=class {};
    alignSurfaces(scene);
    addLandscape(scene);
    removeOriginal(scene);
    const gate=buildEntrance(new T.Group(),new T.Texture(),new T.Texture());
    gate.approach(-15.875,143.2);
    const facades=prepareFacades(scene);
    addCommons(scene,addClassroom(scene,null),null);
    addArchitecture(scene,false,facades);
    fitGrounds(scene);
    scene.add(gate.group);
    addFacilities(scene,false);
    scene.updateMatrixWorld(true);
    return scene;
  }finally{
    if(doc===undefined)delete globalThis.document;else globalThis.document=doc;
    if(shape===undefined)delete globalThis.Path2D;else globalThis.Path2D=shape;
  }
}

const bottom=.38,top=1.944;
export function standingBarriers(scene,{flags,height,plane,width,depth,x0,z0,metre}){
  const half=.5/metre;
  const blocked=new Set(),decks=new Uint8Array(plane);
  for(let i=0;i<flags.length;i++)if(flags[i])decks[i%plane]|=1<<Math.floor(i/plane);

  // Endpoints (u,y) and (p,q) are the triangle's intersection with
  // this grid row. Interpolate the clipped heights over each half-cell.
  function cut(alongX,row,u,y,p,q){
    if(u>p){[p,u]=[u,p];[q,y]=[y,q]}
    const origin=alongX?x0:z0;
    const first=Math.max(0,Math.ceil((u-origin-half)*metre));
    const last=Math.min((alongX?width:depth)-1,Math.floor((p-origin+half)*metre));
    for(let column=first;column<=last;column++){
      const pos=alongX?row*width+column:column*width+row;
      let bits=decks[pos];
      if(!bits)continue;
      const x=origin+column/metre;
      const a=u===p?y:y+(q-y)*Math.max(0,(x-half-u)/(p-u));
      const b=u===p?q:y+(q-y)*Math.min(1,(x+half-u)/(p-u));
      for(let i=pos;bits;bits>>>=1,i+=plane){
        if((bits&1)&&Math.max(a,b)>=height[i]+bottom&&Math.min(a,b)<=height[i]+top)
          blocked.add(i);
      }
    }
  }
  function scan(alongX,a,b,c){
    const across=alongX?'z':'x',along=alongX?'x':'z';
    if(a[across]>b[across])[a,b]=[b,a];
    if(b[across]>c[across])[b,c]=[c,b];
    if(a[across]>b[across])[a,b]=[b,a];
    const origin=alongX?z0:x0;
    const span=c[across]-a[across];
    if(span<1e-8)return; // handled on the other axis
    const first=Math.max(0,Math.ceil((a[across]-origin)*metre));
    const last=Math.min((alongX?depth:width)-1,Math.floor((c[across]-origin)*metre));
    for(let row=first;row<=last;row++){
      const v=origin+row/metre;
      const t=(v-a[across])/span;
      const edge=v<b[across]?a:c;
      const f=b[across]===edge[across]?0:(v-b[across])/(edge[across]-b[across]);
      cut(alongX,row,a[along]+t*(c[along]-a[along]),a.y+t*(c.y-a.y),
        b[along]+f*(edge[along]-b[along]),b.y+f*(edge.y-b.y));
    }
  }
  const matrix=new T.Matrix4(),local=new T.Matrix4();
  const pts=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
  scene.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const {attributes:{position},index,drawRange}=mesh.geometry;
    const end=Math.min(drawRange.start+drawRange.count,index?.count??position.count);
    for(let j=0;j<(mesh.isInstancedMesh?mesh.count:1);j++){
      if(mesh.isInstancedMesh){
        mesh.getMatrixAt(j,local);
        matrix.multiplyMatrices(mesh.matrixWorld,local);
      }else matrix.copy(mesh.matrixWorld);
      for(let i=drawRange.start;i+2<end;i+=3){
        for(let k=0;k<3;k++){
          pts[k].fromBufferAttribute(position,index?index.getX(i+k):i+k).applyMatrix4(matrix);
        }
        const [a,b,c]=pts;
        if(Math.max(a.y,b.y,c.y)<bottom)continue;
        scan(true,a,b,c);
        scan(false,a,b,c);
      }
    }
  });
  return [...blocked].sort((a,b)=>a-b);
}
