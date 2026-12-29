// Test the completed main view's depth without reading back pixels. A probe
// never writes colour, depth or shadows. Unsupported or stale = draw normally.
import * as T from './three.js';

export function depthChecks(renderer,tracks){
  const gl=renderer.getContext?.();
  const target=gl?.ANY_SAMPLES_PASSED_CONSERVATIVE;
  if(!target||!gl.createQuery||!gl.getQueryParameter)return null;
  const material=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false});
  const scene=new T.Scene(),cube=new T.BoxGeometry(),hidden=[];
  const frustum=new T.Frustum(),matrix=new T.Matrix4();
  let frame=0,cursor=0;
  function probe(geometry){
    const mesh=new T.Mesh(geometry,material);
    const p={mesh,query:null,pending:false,hit:true,frame:-100,
      position:new T.Vector3(),rotation:new T.Quaternion()};
    mesh.frustumCulled=false;
    mesh.visible=false;
    mesh.onBeforeRender=(_r,_s,camera)=>{
      p.query??=gl.createQuery();
      if(!p.query)return;
      p.position.copy(camera.position);
      p.rotation.copy(camera.quaternion);
      p.fov=camera.fov;p.aspect=camera.aspect;
      p.frame=frame;
      gl.beginQuery(target,p.query);
      p.pending=true;
    };
    mesh.onAfterRender=()=>{if(p.pending)gl.endQuery(target)};
    scene.add(mesh);
    return p;
  }
  // All paving that can sample the ground mirror has y < .23 (patina.js).
  // A slightly higher plane covers the view through doors and windows too.
  const ground=probe(new T.PlaneGeometry(900,900));
  ground.mesh.rotation.x=-Math.PI/2;
  ground.mesh.position.y=.24;
  const probes=tracks.map(()=>probe(cube));
  renderer.domElement?.addEventListener?.('webglcontextrestored',()=>{
    for(const p of [ground,...probes]){p.pending=false;p.query=null;p.hit=true;p.frame=-100}
  });

  function read(p,camera,turn=.022){
    if(p.pending){
      if(!gl.getQueryParameter(p.query,gl.QUERY_RESULT_AVAILABLE))return false;
      p.hit=!!gl.getQueryParameter(p.query,gl.QUERY_RESULT);
      p.pending=false;
    }
    return frame-p.frame<=12&&camera.position.distanceToSquared(p.position)<.09&&
      camera.quaternion.angleTo(p.rotation)<turn&&p.fov===camera.fov&&p.aspect===camera.aspect;
  }
  function start(camera,wet){
    frame++;
    ground.mesh.visible=false;
    if(!wet)return true;
    const valid=read(ground,camera);
    ground.mesh.visible=!ground.pending;
    return !valid||ground.hit;
  }
  function mask(camera){
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    let count=0;
    for(let i=0;i<tracks.length;i++){
      const index=(i+cursor)%tracks.length,track=tracks[index],p=probes[index];
      const {group}=track,{mesh}=p;
      mesh.visible=track.inView=false;
      if(!group.visible||!group.children.length)continue;
      if(!p.box){
        // Include frames, rails and a margin for movement between frames.
        // Stable bounds use the whole classroom, never just the near desks.
        p.box=new T.Box3().setFromObject(group).expandByScalar(.65);
        p.box.getCenter(mesh.position);p.box.getSize(mesh.scale);
      }
      if(frustum.intersectsBox(p.box)){
        track.inView=true;
        const distance=p.box.distanceToPoint(camera.position);
        if(distance<1.5)continue;
        // At long range even a small turn may reveal the edge of a room.
        const valid=read(p,camera,Math.min(.045,.38/distance));
        track.inView=!valid||p.hit;
        if(!p.pending&&(!valid||frame-p.frame>=8)&&(frame===1||count<14)){
          mesh.visible=true;
          count++;
        }
      }
      // Shadow casters outside the eye's view still matter. The mirror and
      // shadow passes must both see the unmasked scene.
      if(!track.inView&&!renderer.shadowMap.needsUpdate){
        group.visible=false;
        hidden.push(group);
      }
    }
    cursor+=14;
    return count>0||ground.mesh.visible;
  }
  function restore(){
    for(const group of hidden)group.visible=true;
    hidden.length=0;
  }
  function test(camera){
    const clear=renderer.autoClear;
    renderer.autoClear=false;
    try{renderer.render(scene,camera)}
    finally{renderer.autoClear=clear}
  }
  return {start,mask,restore,test};
}
