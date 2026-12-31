import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../web/three.js';
import {openClassroom} from '../web/classroom-openings.js';
import {buildHalls} from '../web/school-halls.js';
import {classrooms,classDoors,levels,wings,stairs,run,axis,elevation,nextLevel,roomView,stairView,currentRoom,
  lower,entryView,inHall,desks,frontDoor,plazaDoors,roomStart,schoolPath,schoolFloor,landing,seatedAt,nearbySeat,savedSeat,
  hallView,hallWindows} from '../web/classroom-layout.js';

function walk(...points){return walkLevel(2,...points)}
function walkLevel(level,...points){
  const pose={x:points[0][0],z:points[0][1],level};
  let y=schoolFloor(...points[0],level);
  for(let n=1;n<points.length;n++){
    const [x,z]=points[n-1],[u,v]=points[n];
    const count=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)/.034));
    for(let i=0;i<=count;i++){
      const p=[x+(u-x)*i/count,z+(v-z)*i/count];
      pose.level=nextLevel(pose,...p);
      [pose.x,pose.z]=p;
      assert.equal(schoolPath(...p,pose.level),true,'blocked '+p+' on '+pose.level);
      const h=schoolFloor(...p,pose.level);
      assert.ok(Math.abs(h-y)<.14,'floor jump '+p);
      y=h;
    }
  }
  return pose.level;
}
test('both flights reach the eastern portal, both doors and the two inner aisles',()=>{
  for(const x of [-19.5,-7.25]){
    walk([x,79.53],[x,66],[frontDoor,66],[frontDoor,55.74],[2.08,55.74],[2.08,61.29],
      [2.97,61.29],[2.97,63.36],[9.4,63.36],[9.4,65.64],[2.97,65.64],[2.97,67.8],
      [9.27,67.8],[9.27,61.45],[roomStart.x,roomStart.z],[9.38,60.58],[9.38,55.74]);
  }
  for(const p of [[-13,71],[-8.87,75],[-10.25,57.7],[.96,59],[5,60.54],
    [2.15,64.5],[9.76,64.5],[5.2,68.34],[2.27,69.23]])assert.equal(schoolPath(...p),false,'leak '+p);
  assert.equal(schoolFloor(-7,79.43),0);
  assert.equal(schoolFloor(-7,67),landing);
  assert.equal(schoolFloor(1.65,64.5),landing+.135);
  assert.equal(schoolPath(-13,90),undefined);
  assert.equal(schoolPath(-123,110),undefined);
});
test('each desk is solid, has an accessible seat and round-trips through a shared view',()=>{
  assert.equal(new Set(desks.map(d=>[d.x,d.z].join(','))).size,36);
  assert.equal(nearbySeat(roomStart.x,roomStart.z),30);
  for(const [i,{x,z}] of desks.entries()){
    const seat=seatedAt(i);
    assert.equal(schoolPath(x,z),false);
    assert.equal(schoolPath(seat.x,seat.z),false);
    assert.equal(schoolFloor(seat.x,seat.z),landing);
    const aisle=savedSeat({x:+seat.x.toFixed(4),y:seat.y,z:+seat.z.toFixed(4)});
    assert.equal(schoolPath(aisle.x,aisle.z),true);
    assert.equal(nearbySeat(aisle.x,aisle.z),i);
    assert.equal(savedSeat({...seat,x:seat.x+.05}),undefined);
    assert.equal(savedSeat({...seat,y:1.65}),undefined);
  }
});

test('the GLB admits light through the chosen windows and keeps adjacent walls intact',async()=>{
  const bytes=readFileSync(new URL('../web/campus.glb',import.meta.url));
  const {scene}=await new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder).parseAsync(bytes.buffer,'');
  scene.traverse(o=>{if(o.isMesh)o.material.side=T.DoubleSide});
  openClassroom(scene);scene.updateMatrixWorld(true);
  const hit=(x,y,z,dx,dz,distance)=>{
    const r=new T.Raycaster(new T.Vector3(x,y,z),new T.Vector3(dx,0,dz),0,distance);
    return r.intersectObject(scene,true).length>0;
  };
  for(const door of plazaDoors)for(const x of [door-.302,door,door+.302])assert.equal(hit(x,6.4,60,0,-1,5),false);
  for(const z of [54.67,55.5,56.89])assert.equal(hit(-9,6.42,z,1,0,18.9),false);
  for(const x of [2.55,3.51,4.44,6.88,7.64,8.95])assert.equal(hit(x,6.29,67,0,1,3),false);
  assert.ok(hit(5.69,6.29,67,0,1,3));
  assert.ok(hit(3.46,5,67,0,1,3));
  assert.ok(hit(3.46,8,67,0,1,3));
  // The fixed pane no longer has a baked opaque insert. Its collision
  // boundary stays closed and the neighbouring open leaf remains usable.
  assert.equal(hit(-10.4,6.4,60,0,-1,5),false);
  assert.equal(schoolPath(-10.4,57.59,2),false);
  assert.equal(schoolPath(frontDoor,57.59,2),true);
  // Both views cross the full shell, including the original opaque inserts.
  for(const level of [4,5]){
    const y=elevation(level)+1.65;
    for(const dx of [-4.59,-.68,.68,4.59])assert.equal(hit(axis+dx,y,55.52,0,1,12.8),false);
  }
  assert.ok(hit(axis,elevation(5)+1.65,55.52,0,1,12.8)); // retained central post
  assert.ok(hit(axis+.68,elevation(3)+1.65,55.52,0,1,3));
  assert.ok(hit(axis+9.41,elevation(5)+1.65,55.52,0,1,12.8));
  // Walk under the original treads. Verify the soffit cut from both sides,
  // the single door through the foundation and the retained staircase above.
  for(const z of [68.57,70.26,71.67]){
    assert.equal(hit(axis-11.85,1.72,z,1,0,23.7),false);
    assert.ok(hit(axis,2.46,z,0,1,4.8));
  }
  assert.equal(hit(axis,1.72,71.62,0,-1,15.1),false);
  assert.ok(hit(axis+3.1,1.72,69,0,-1,3));
  assert.ok(hit(axis,1.72,71.62,0,1,3));
  const ray=new T.Raycaster(new T.Vector3(axis+6,6,70),new T.Vector3(0,-1,0),0,2.5);
  assert.ok(ray.intersectObject(scene,true).length);
  for(const level of levels){
    const y=elevation(level);
    assert.equal(hit(axis-17,y+1.65,55.71,1,0,34),false);
    for(const {x,dz} of wings){
      assert.equal(hit(x+.232,y+1.65,55.41+dz,0,-1,3.19),false);
      for(const d of [-1,1])assert.equal(hit(x+2.31*d,y+1.65,67+dz,0,1,2.3),false);
    }
    if(level>=2&&level<=4){
      for(const d of [-1,1])assert.equal(hit(axis+d*6.64,y+1.65,56.1,0,1,3),false);
    }
    for(const side of [-1,1]){
      // The old end window and its projecting sill were separate meshes.
      const end=wings.find(b=>b.number===4&&b.east===(side>0));
      for(const h of [.39,1.6])assert.equal(hit(end.x,y+h,64.55,side,0,9),false);
    }
  }
});

test('both upper halls have clear glazing, solid rails and a continuous route from the stairs',t=>{
  const ctx=new Proxy({},{get:()=>()=>ctx});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  t.after(()=>{delete globalThis.document});
  const halls=new T.Group();
  buildHalls(halls,[new T.Texture(),new T.Texture(),new T.Texture()]);
  halls.updateMatrixWorld(true);
  // Check the procedural room walls too. A hole alone cannot pass.
  function pane(x,y,z,dx,dz,distance){
    const ray=new T.Raycaster(new T.Vector3(x,y,z),new T.Vector3(dx,0,dz),0,distance);
    const hits=ray.intersectObject(halls,true);
    assert.ok(hits.length&&hits.every(h=>h.object.material.transparent&&!h.object.material.depthWrite),
      'blocked or missing pane at '+[x,y,z]);
  }
  for(const level of levels){
    const y=elevation(level)+1.65;
    for(const {x,dz} of wings){
      pane(x+.232,y,55.41+dz,0,-1,3.19);
      assert.equal(schoolPath(x,54.24+dz,level),false);
    }
    for(const d of [-1,1]){
      const x=stairs[d+1].x;
      pane(x-3.19*d,y,65,0,-1,8);
      pane(x-3.27*d,y,73,0,1,3.1);
      pane(x+4*d,y,64.23,d,0,1.91);
      pane(axis+d*12.25,y,55.616,0,1,11.9);
      pane(axis+d*12.25,y,55.616,0,-1,5.3);
      if(level===2||level===3)pane(axis+d*6.64,y,56.1,0,1,3);
    }
  }
  for(const level of [1,2,3])assert.equal(hallView(level),undefined);
  for(const level of [4,5]){
    const {plane,half,bays}=hallWindows[level],view=hallView(level);
    const stop=[view.x,view.z],stair=stairView(level);
    assert.ok(inHall(...stop,level));
    const route=[[stair.x,stair.z],[view.x,stair.z],stop,[view.x,plane-.56]];
    assert.equal(walkLevel(level,...route,...route.toReversed()),level);
    for(const side of [-1,1]){
      assert.equal(schoolPath(axis+side*(half-.3),plane-.53,level),false);
      assert.equal(schoolPath(axis+side*.7,plane-.31,level),false);
      assert.equal(schoolPath(axis+side*.7,plane+.08,level),false);
    }
    for(let i=0;i<bays;i++){
      const x=axis-half+(i+.5)*half*2/bays;
      const ray=new T.Raycaster(new T.Vector3(x,elevation(level)+1.65,55.72),new T.Vector3(0,0,1),0,12.5);
      const hits=ray.intersectObject(halls,true);
      assert.ok(hits.length&&hits.every(h=>h.object.material.defines?.ROOM_GLASS&&
        h.object.material.transparent&&!h.object.material.depthWrite&&Math.abs(h.point.z-plane)<.01));
      ray.ray.origin.y=elevation(level)+1.064;
      assert.ok(ray.intersectObject(halls,true).some(h=>!h.object.material.transparent));
    }
  }
});

test('all three staircases support continuous ascent, reversal and descent, with closed ends',()=>{
  for(const {x,z,id} of stairs){
    const route=[[x+1.11,z+.88],[x+1.11,z-run-.65],[x-1.11,z-run-.65],[x-1.11,z+.88]];
    for(const n of levels){
      const entry=stairView(n,id);
      assert.equal(schoolPath(entry.x,entry.z,n),true);
      assert.equal(schoolPath(x,z-1,n),false);
      assert.equal(schoolPath(x+1.11,z-1,n),n<5);
      assert.equal(schoolPath(x-1.11,z-1,n),n>1);
      if(n===5)continue;
      assert.equal(walkLevel(n,...route),n+1);
      assert.equal(walkLevel(n+1,...route.toReversed()),n);
      assert.equal(walkLevel(n,...route.slice(0,3),...route.toReversed().slice(2)),n);
    }
  }
});

test('each floor connects both ends to the central landing and all eight front and rear doors',()=>{
  for(const n of levels){
    assert.equal(schoolPath(frontDoor,57.6,n),n===2||n===5);
    for(const east of [false,true]){
      const end=east?stairs[2]:stairs[0];
      const road=[[axis,56.24]];
      for(const b of wings.filter(b=>b.east===east)){
        const z=b.dz+58.17;
        road.push([b.x,road.at(-1)[1]],[b.x,z]);
        for(const d of classDoors){
          assert.equal(walkLevel(n,[b.x,z],[b.dx+d,z],[b.dx+d,b.dz+61.3],
            [b.dx+9.43,b.dz+61.3],[b.dx+9.43,b.dz+61.45]),n);
        }
      }
      road.push([road.at(-1)[0],64.50],[end.x,64.50]);
      assert.equal(walkLevel(n,...road),n);
    }
  }
});

test('40 unique rooms and 1,440 distinct seated views restore to an open aisle on their own floor',()=>{
  assert.equal(new Set(classrooms.map(b=>b.code)).size,40);
  const all=new Set();
  for(const room of classrooms){
    const v=roomView(room.level,room.id);
    assert.equal(currentRoom(v.x,v.z).id,room.id);
    assert.equal(schoolPath(v.x,v.z,v.level),true);
    assert.equal(schoolFloor(v.x,v.z,v.level),elevation(room.level));
    for(const i of desks.keys()){
      const seat=seatedAt(i,room);
      const view={x:+seat.x.toFixed(4),y:seat.y,z:+seat.z.toFixed(4),level:v.level};
      all.add(JSON.stringify(view));
      const aisle=savedSeat(view);
      assert.equal(schoolPath(aisle.x,aisle.z,v.level),true);
      assert.equal(nearbySeat(aisle.x,aisle.z),i);
      assert.equal(schoolFloor(aisle.x,aisle.z,v.level),elevation(room.level));
    }
  }
  assert.equal(all.size,1440);
});

test('walk around either flank to the same ground door, through the lobby and back out',()=>{
  for(const side of [-1,1]){
    const approach=axis+side*12.08;
    // The outside bend around the planter is on the campus terrain
    // (covered by routes.mjs). From here the hall owns the whole trip.
    assert.equal(schoolPath(approach,78.63,2),false);
    const path=[[approach,76.8],[approach,70.41],[axis,70.41],[axis,56.18]];
    assert.equal(walkLevel(2,...path),1);
    assert.equal(walkLevel(1,...path.toReversed()),2);
    assert.equal(schoolPath(axis+side*13.15,78.8,2),false);
  }
  assert.equal(walkLevel(2,[axis-12.08,70.4],[axis+12.08,70.4]),2);
  // The two distant stair lobbies share the covered walk's Z range.
  for(const {x,id} of stairs){
    if(id!=='center')for(const n of levels)assert.equal(schoolFloor(x,70.41,n),elevation(n));
  }
  const door=entryView(false);
  assert.ok(inHall(door.x,door.z,door.level));
  assert.equal(schoolPath(door.x,door.z,1),true);
  assert.equal(schoolFloor(door.x,door.z,1),lower.ground);
  assert.equal(schoolPath(door.x,door.z,2),false);
  assert.equal(schoolFloor(axis,59,1),elevation(1));
  assert.equal(schoolPath(axis,lower.door,1),true);
  assert.equal(schoolPath(axis+1.51,lower.door,1),false);
  assert.equal(schoolPath(axis,lower.back,1),false);
  for(const door of plazaDoors){
    for(const level of [2,3,4])assert.equal(schoolPath(door,57.37,level),level===2);
    walk([door,65.35],[door,56.1],[door,65.35]);
  }
  assert.equal(schoolFloor(axis,57.37,5),elevation(5));
});

test('the exterior steps and sheltered walk can overlap without switching floors or teleporting',()=>{
  for(const side of [-1,1]){
    const x=axis+side*6;
    assert.equal(schoolFloor(x,70,1),lower.ground);
    assert.ok(schoolFloor(x,70,2)>3.5);
    assert.equal(nextLevel({level:1,x,z:70},x+.03,70),1);
    assert.equal(nextLevel({level:2,x,z:70},x+.03,70),2);
    assert.equal(schoolPath(x,74,1),false);
    assert.equal(schoolPath(x,74,2),true);
    assert.equal(walkLevel(2,[x,79.6],[x,65.72],[frontDoor,65.72],[frontDoor,56.55]),2);
  }
});
