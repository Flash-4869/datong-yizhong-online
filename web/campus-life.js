// Only the detailed first-person world imports this module.
import * as T from './three.js';
import {frame,peopleKit} from './people-kit.js?v=31';
import {pupil} from './pupil.js?v=36';
import {gameBall} from './school-props.js?v=36';
import {schoolDay} from './school-day.js?v=31';
import {campusCast,footballAt} from './campus-scenes.js?v=36';
import {seatedHeight} from './classroom-layout.js?v=36';
import {footfall} from './footfall.js?v=31';

function outdoorShadows(group){
  const pass=footfall();
  const node=()=>({matrixWorld:null});
  const spots=Array.from({length:44},()=>{
    const actor={position:{y:0}},head=node(),hips=node();
    const limbs=[0,1].map(()=>({shoulder:node(),hand:node(),knee:node(),ankle:node()}));
    pass.track(actor,head,hips,limbs);
    return {actor,head,hips,limbs};
  });
  const project=pass.install(group);
  let n=0;
  function cast({head,body,limbs},y){
    const s=spots[n++];
    s.actor.position.y=y;
    s.head.matrixWorld=head;s.hips.matrixWorld=body;
    for(let i=0;i<2;i++)for(const key in s.limbs[i])s.limbs[i][key].matrixWorld=limbs[i][key];
  }
  return {cast,draw(sun){project(sun,n);n=0}};
}

// Exposed separately to produce pose references for the private .blend file.
// The arrays and their colours are identical to those submitted to WebGL.
export function poseCast(kit,day,t,people,view,shadows,camera){
  kit.begin();
  let match=false;
  const clip=new T.Frustum(),sphere=new T.Sphere(),matrix=new T.Matrix4();
  if(camera){
    camera.updateMatrixWorld();
    clip.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  }
  for(const p of people){
    match||=p.kind==='pass';
    const dx=view.x-p.x,dz=view.z-p.z,distance=Math.hypot(dx,dz);
    if(camera){
      sphere.center.set(p.x,p.y+.88,p.z);
      sphere.radius=1.48;
      if(!clip.intersectsSphere(sphere))continue;
      // The visitor always has priority. Keep the first-person lens out
      // of faces, even at the intersection of two walking routes.
      if(distance<.365&&Math.abs(camera.position.y-p.y-1.3)<1.13)continue;
    }
    const joints=pupil(kit,p,t,day.uniform,distance);
    if(!p.indoor)shadows?.cast(joints,p.y);
  }
  if(match){
    const {x,y,z,roll}=footballAt(t);
    kit.actor(2023);
    gameBall(kit,frame(null,x,y,z,0,.173,roll),false);
  }
  kit.end();
}

export function campusLife(){
  const kit=peopleKit(),shadows=outdoorShadows(kit.group);
  let day,reserved,cue,take,origin;
  function setClimate(climate){
    day=schoolDay(climate);
    if(take!==climate.take||cue!==climate.cue)origin=undefined;
    take=climate.take;cue=climate.cue;
  }
  function update(t,view,sun,camera){
    const {x,z,y,floor}=view;
    if(cue!==undefined){
      origin??=t;
      t=cue+(t-origin);
    }
    if(seatedHeight(y))reserved={x,z,floor};
    else if(reserved&&Math.hypot(reserved.x-x,reserved.z-z)>1.1)reserved=null;
    const people=campusCast(day,t,view,reserved);
    poseCast(kit,day,t,people,view,shadows,camera);
    shadows.draw(sun);
  }
  return {group:kit.group,setClimate,update};
}
