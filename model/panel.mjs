import {readFileSync} from 'node:fs';
import {recognize} from '../web/inspection.js';
if(process.argv[2]==='classify'){
  const weights=JSON.parse(readFileSync(new URL('../web/survey/views.json',import.meta.url)));
  console.log(JSON.stringify(recognize(readFileSync(0),weights).slice(0,2)));
}

import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {panelParts,palette,layout,samePanel,existing} from '../web/panel.js';

if(process.argv[2]==='prepare'){
  const root=process.argv[3], m=JSON.parse(readFileSync(join(root,'observation.json')));
  const data=layout(m);
  if(!data)throw Error('Invalid measurements');
  writeFileSync(join(root,'recipe.json'),JSON.stringify({
    base:existing,unchanged:samePanel(data),proposal:data,parts:panelParts(data),palette
  }));
  if(process.argv.includes('--from-web'))await extractFacade(root);
}

// A worker without the private .blend can use the checked-in web model.
// Extract a bounded section of the teaching block and retain material groups.
async function extractFacade(root){
  const T=await import('../web/three.js');
  const file=readFileSync(new URL('../web/campus.glb',import.meta.url));
  const loader=new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder);
  const {scene}=await loader.parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'');
  scene.updateMatrixWorld(true);
  const groups=[], buffers=[];
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  const inside=p=>p.x>=-55&&p.x<=29&&p.z>=50&&p.z<=80&&p.y>=2&&p.y<=25;
  scene.traverse(o=>{
    if(!o.isMesh)return;
    const {position}=o.geometry.attributes,ix=o.geometry.index,points=[];
    const read=(v,i)=>v.fromBufferAttribute(position,ix?ix.getX(i):i).applyMatrix4(o.matrixWorld);
    for(let i=0;i<(ix?.count??position.count);i+=3){
      read(a,i);read(b,i+1);read(c,i+2);
      if(!inside(a)&&!inside(b)&&!inside(c))continue;
      for(const v of [a,b,c])points.push(v.x,-v.z,v.y);
    }
    if(!points.length)return;
    groups.push([o.material.name,o.material.color.toArray(),points.length/9]);
    buffers.push(Buffer.from(new Float32Array(points).buffer));
  });
  writeFileSync(join(root,'facade.json'),JSON.stringify(groups));
  writeFileSync(join(root,'facade.bin'),Buffer.concat(buffers));
}
