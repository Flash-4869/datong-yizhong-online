import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../web/three.js';
import {openClassroom} from '../web/classroom-openings.js';
import {desks,frontDoor,roomStart,schoolPath,schoolFloor,landing,seatedAt,nearbySeat,savedSeat} from '../web/classroom-layout.js';

function walk(...points){
  let y=schoolFloor(...points[0]);
  for(let n=1;n<points.length;n++){
    const [x,z]=points[n-1],[u,v]=points[n];
    const count=Math.ceil(Math.hypot(u-x,v-z)/.034);
    for(let i=0;i<=count;i++){
      const p=[x+(u-x)*i/count,z+(v-z)*i/count];
      assert.equal(schoolPath(...p),true,'blocked '+p);
      const h=schoolFloor(...p);
      assert.ok(Math.abs(h-y)<.14,'floor jump '+p);
      y=h;
    }
  }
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
  for(const x of [-9,frontDoor,-8.39])assert.equal(hit(x,6.4,60,0,-1,5),false);
  for(const z of [54.67,55.5,56.89])assert.equal(hit(-9,6.42,z,1,0,18.9),false);
  for(const x of [2.55,3.51,4.44,6.88,7.64,8.95])assert.equal(hit(x,6.29,67,0,1,3),false);
  assert.ok(hit(5.69,6.29,67,0,1,3));
  assert.ok(hit(3.46,5,67,0,1,3));
  assert.ok(hit(3.46,8,67,0,1,3));
  assert.ok(hit(-10.4,6.4,60,0,-1,5));
});
