import {paces} from '../walk.js?v=48';

// Keep the corner positions exact. Stopping at a deck threshold on a
// straight flight can leave the body just shy of the computed level.
export function walkingRoute(g,path,origin){
  const turns=[],plane=g.width*g.depth;
  for(let i=0;i<path.length;i++){
    const j=path[i];
    if(!i||i===path.length-1||(2*j-path[i-1]-path[i+1])%plane)turns.push(i);
  }
  const at=i=>g.point(path[i]);
  const last=path.length-1;
  const [x,z]=at(0);
  // Free movement rarely ends exactly on a sample. Walk the verified
  // short approach before following the first straight stretch.
  const approach=origin?Math.hypot(x-origin.x,z-origin.z):0;
  let next=approach?0:1,time=0,along=-approach*g.metre,stalled=0,blocked=false;
  let goal=next<turns.length?at(turns[next]):null;
  const length=last/g.metre+approach;
  // Follow each straight segment by operating the same stick as a person.
  // No pose writes, inclination shortcuts, or velocity resets at corners.
  function advance(dt,body,pose,move,fast){
    const factor=fast?1.85/paces[body.pace].speed:1;
    time+=Math.min(dt,.15)*60;
    while(goal&&!blocked&&time>=1){
      time-=1;
      const [x,z,level]=goal,dx=x-pose.x,dz=z-pose.z;
      const gap=Math.hypot(dx,dz);
      if(gap<.001&&!body.vx&&!body.vz){
        if(!body.finishStep(pose,x,z,move)||(pose.level??2)!==level){blocked=true;break}
        along=turns[next];
        goal=++next<turns.length?at(turns[next]):null;
        stalled=0;
        continue;
      }
      const progress=turns[next]-gap*g.metre;
      stalled=progress>along+.0001?0:stalled+1;
      if(stalled>150){blocked=true;break}
      along=Math.max(along,progress);
      const vx=(dx*4-body.vx*.36)*factor,vz=(dz*4-body.vz*.36)*factor;
      const sin=Math.sin(pose.yaw),cos=Math.cos(pose.yaw);
      body.advance(1/60,pose,vx*cos+vz*sin,vx*sin-vz*cos,fast,move,next===0?goal:undefined);
    }
  }
  // The camera may look ahead across a bend. The feet still pass through
  // the actual landing. Use the model floor to look down on descents.
  function look(dt,pose,ground){
    const n=Math.max(0,Math.round(along));
    const a=at(Math.max(0,n-3)),b=at(Math.min(last,n+13));
    const dx=b[0]-a[0],dz=b[1]-a[1],span=Math.hypot(dx,dz);
    if(!span)return;
    const dy=ground(...b)-ground(...a);
    const delta=Math.atan2(dx,-dz)-pose.yaw,t=1-Math.exp(-dt*5);
    const turn=Math.atan2(Math.sin(delta),Math.cos(delta))*t;
    pose.yaw+=Math.min(2.6*dt,Math.max(-2.6*dt,turn));
    const inclination=Math.max(-.43,Math.min(.18,.57*Math.atan2(dy,span)-.095));
    pose.pitch+=(inclination-pose.pitch)*t;
  }
  return {
    advance,look,length,
    get done(){return !goal},
    get blocked(){return blocked},
    get index(){return Math.max(0,Math.round(along))},
    get remaining(){return Math.max(0,(last-along)/g.metre)}
  };
}
