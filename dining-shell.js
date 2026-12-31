import {southEntry} from './buildings/dining.js?v=47';
// Shared by the GLB clipping pass and the exterior grilles. The east
// entrance, stair and existing serveries already have their own inner kit.
import {diningShell,southFront,westGate} from './dining-plan.js?v=47';

const {x,z,w,d}=diningShell;
export const diningFaces=[
  {name:'east',x:x+w/2,z,angle:Math.PI/2,width:d},
  {name:'west',x:x-w/2,z,angle:-Math.PI/2,width:d},
  {name:'south',x,z:southFront,angle:0,width:w},
  {name:'north',x,z:z-d/2,angle:Math.PI,width:w}
];
export const diningCuts=[
  {box:[westGate.x-.5,westGate.x+.5,-.07,2.55,westGate.z-3.3,westGate.z+3.3],
    materials:['frame','concrete','schoolbrick','stone']},
  {box:[x-southEntry.cut,x+southEntry.cut,.28,4.65,southFront-.22,southFront+.49]}
];
for(const face of diningFaces){
  const east=face.name==='east',south=face.name==='south',span=face.width/10;
  const c=Math.cos(face.angle),s=Math.sin(face.angle);
  face.bays=[];
  function pane(center,width,lo,hi,kind='room'){
    face.bays.push({center,width,lo,hi,kind});
    const u=face.x+c*center,v=face.z-s*center;
    const side=Math.abs(s)>.5,dx=side?.21:width/2,dz=side?width/2:.21;
    diningCuts.push({box:[u-dx,u+dx,lo,hi,v-dz,v+dz],materials:['schoolbrick']});
  }
  if(east)pane(0,10.14,5.79,11.64,'curtain');
  for(let j=0;j<10;j++){
    const center=(j-4.5)*span;
    for(const [lo,hi] of [[1,4.65],[6.67,10.98]]){
      if(east&&(Math.abs(center)<span||lo===1&&Math.abs(center)<2*span||lo>6&&j>=8))continue;
      if(south&&lo===1&&Math.abs(center)<span)continue;
      pane(center,span-1.08,lo,hi,east&&j===7?'stair':'room');
    }
  }
}
