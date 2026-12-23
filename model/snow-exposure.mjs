// Compile the winter exposure field from the corrected campus mesh.
// From the repository root: node model/snow-exposure.mjs (ImageMagick).
import {readFileSync,writeFileSync,mkdtempSync,unlinkSync,rmdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import * as T from '../web/three.js';
import {alignSurfaces} from '../web/surfaces.js';
import {addLandscape} from '../web/landscape.js';
import {inShelter} from '../web/landmarks.js';
import {sunPath} from '../web/climate.js';

const {scene}=await new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder)
  .parseAsync(readFileSync('web/campus.glb').buffer,'');
alignSurfaces(scene);
addLandscape(scene);
scene.updateMatrixWorld(true);

// Half-metre cells. Project the upper envelope vertically onto the paths.
// Leave out bollards and the low stair treads themselves.
const n=768,height=new Float32Array(n*n),grass=new Uint8Array(n*n);
const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
scene.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const {index,attributes:{position}}=mesh.geometry;
  const lawn=['grass','turf','turf2'].includes(mesh.material.name);
  const read=(v,i)=>{
    v.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(mesh.matrixWorld);
    v.x=v.x*2+n/2-.5;v.z=v.z*2+n/2-.5;
  };
  for(let i=0;i<(index||position).count;i+=3){
    read(a,i);read(b,i+1);read(c,i+2);
    const roof=Math.min(a.y,b.y,c.y)>2.45;
    if(!roof&&!lawn)continue;
    const bx=b.x-a.x,bz=b.z-a.z,cx=c.x-a.x,cz=c.z-a.z;
    const det=bx*cz-bz*cx;
    if(Math.abs(det)<1e-6)continue;
    const x0=Math.max(0,Math.ceil(Math.min(a.x,b.x,c.x))),x1=Math.min(n-1,Math.max(a.x,b.x,c.x));
    const z0=Math.max(0,Math.ceil(Math.min(a.z,b.z,c.z))),z1=Math.min(n-1,Math.max(a.z,b.z,c.z));
    for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
      const u=((x-a.x)*cz-(z-a.z)*cx)/det,v=((z-a.z)*bx-(x-a.x)*bz)/det;
      if(u<0||v<0||u+v>1)continue;
      const k=z*n+x;
      if(roof)height[k]=Math.max(height[k],a.y+u*(b.y-a.y)+v*(c.y-a.y));
      if(lawn)grass[k]=255;
    }
  }
});
const lit=new Float32Array(n*n),pixels=new Uint8Array(n*n*3);
const winter=Date.parse('2026-01-15T00:00:00+08:00');
let energy=0;
for(let k=0;k<n*n;k++){
  const x=(k%n+.5-n/2)/2,z=(Math.floor(k/n)+.5-n/2)/2;
  if(inShelter(x,z))height[k]=Math.max(height[k],3.85);
  if(Math.abs(x+15.85)<22.6&&Math.abs(z-140.15)<4.3)height[k]=Math.max(height[k],11);
}
// Integrate the visibility of the winter sun over the day. This is a
// retention mask, independent of the moving shadow map used for rendering.
for(let h=8;h<17.5;h+=.5){
  const {east,south,up}=sunPath(winter,h);
  if(up<.05)continue;
  const d=Math.max(Math.abs(east),Math.abs(south)),sx=east/d,sz=south/d,dh=.5*up/d;
  energy+=up;
  const shadow=new Uint8Array(n*n);
  const stepX=[],stepZ=[];
  for(let i=0;i*dh<55;i++){
    stepX.push(Math.round(i*sx));stepZ.push(Math.round(i*sz));
  }
  for(let k=0;k<height.length;k++){
    if(!height[k])continue;
    const x=k%n,z=Math.floor(k/n),end=Math.min(stepX.length,(height[k]-.1)/dh);
    for(let j=0;j<end;j++){
      const u=x-stepX[j],v=z-stepZ[j];
      if(u<0||v<0||u>=n||v>=n)break;
      shadow[v*n+u]=1;
    }
  }
  for(let i=0;i<lit.length;i++)if(!shadow[i])lit[i]+=up;
}
for(let i=0;i<lit.length;i++){
  pixels[3*i]=Math.round(255*lit[i]/energy);
  pixels[3*i+1]=height[i]?0:255;
  pixels[3*i+2]=grass[i];
}
const dir=mkdtempSync(tmpdir()+'/datong-snow-'),file=dir+'/exposure.rgb';
writeFileSync(file,pixels);
try{
  execFileSync('convert',['-size',n+'x'+n,'-depth','8',file,'-strip','PNG24:web/tex/snow-exposure.png']);
}finally{unlinkSync(file);rmdirSync(dir)}
