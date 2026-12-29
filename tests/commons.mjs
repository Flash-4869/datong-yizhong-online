import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../web/three.js';
import {openClassroom} from '../web/classroom-openings.js';
import {addArchitecture} from '../web/architecture.js';
import {prepareFacades,facadeObstacle,floorHeight} from '../web/facades.js';
import {commonsPath,commonSeats,commonSeatAt,insideCommons,roomVisits,savedCommonSeat,
  library,canteen,lunchTables,serviceWindows} from '../web/commons-layout.js';
import {firstPersonPose} from '../web/ground.js';
import {basketCarts,benchStops,binStops} from '../web/street-layout.js';
import {routes} from '../web/routes.js';

test('walk both library flights and the dining steps without an invisible barrier or height discontinuity',()=>{
  for(const [start,end,z,top] of [[-104,-116.104,106.96,4.4],[-104,-116.104,113.46,4.4],
    [-99,-106.5,canteen.z,canteen.y]]){
    let last=0;
    for(let j=0;j<=300;j++){
      const x=start+(end-start)*j/300;
      assert.equal(facadeObstacle(x,z),false,'post at '+x+' '+z);
      const y=floorHeight(x,z);
      assert(y-last>=-.001&&y-last<.025,'step '+x);
      last=y;
    }
    assert.equal(last,top);
  }
  for(const s of [-1,1]){
    for(let j=0;j<=150;j++){
      const x=-116.104-5.552*j/150,z=library.z+1.05*s;
      assert.equal(commonsPath(x,z),true);
      assert.equal(floorHeight(x,z),4.4);
    }
  }
  assert.equal(commonsPath(-118.85,library.z),false);
  assert.equal(commonsPath(-119.03,library.z+2.7),false);
  for(const s of [-1,1]){
    assert.equal(commonsPath(-103.412,canteen.z+s*2.36),true);
    assert.equal(commonsPath(-103.412,canteen.z+s*.93),false);
    assert.equal(commonsPath(-103.412,canteen.z+s*3.72),false);
  }
  assert.equal(commonsPath(-93,canteen.z),undefined);
  assert.equal(commonsPath(5,66),undefined);
  assert.equal(floorHeight(-118.32,131),4.4);
  assert.equal(insideCommons(-118.32,131),'library');
});

test('every reading and dining seat has a connected aisle, and restores safely from a four-decimal share link',()=>{
  assert.equal(lunchTables.length,18);
  assert.equal(serviceWindows.length,4);
  assert.equal(commonSeats.length,87);
  for(const [room,startX,startZ,n] of [[library,-117.5,111.24,15],[canteen,-102.723,canteen.z,72]]){
    const {id}=room;
    const key=(x,z)=>Math.round(x*8)+'/'+Math.round(z*8);
    const reachable=new Set(),queue=[[startX,startZ]];
    for(let i=0;i<queue.length;i++){
      const [x,z]=queue[i],cell=key(x,z);
      if(reachable.has(cell)||commonsPath(x,z)!==true)continue;
      reachable.add(cell);
      queue.push([x+.125,z],[x-.125,z],[x,z+.125],[x,z-.125]);
    }
    const seats=commonSeats.filter(s=>s.id===id);
    assert.equal(seats.length,n);
    for(const v of roomVisits[id]){
      assert.equal(insideCommons(v.x,v.z),id);
      assert(reachable.has(key(v.x,v.z)),v.label);
      assert.equal(commonSeatAt(v.x,v.z),undefined);
    }
    for(const {eye,stand} of seats){
      assert.equal(insideCommons(eye.x,eye.z),id);
      assert.equal(commonsPath(eye.x,eye.z),false);
      assert.equal(commonsPath(stand.x,stand.z),true);
      assert(reachable.has(key(stand.x,stand.z)),'seat '+JSON.stringify(stand));
      assert.equal(commonSeatAt(stand.x,stand.z).eye,eye);
      assert.equal(floorHeight(eye.x,eye.z),room.y);
      assert.equal(floorHeight(stand.x,stand.z),room.y);
      const link=Object.fromEntries(Object.entries(eye).map(([k,v])=>[k,+v.toFixed(4)]));
      assert.deepEqual(savedCommonSeat(link,id),stand);
      assert.equal(savedCommonSeat({...link,x:eye.x+.07},id),undefined);
      assert.equal(savedCommonSeat({...link,y:1.65},id),undefined);
      assert.equal(savedCommonSeat(link,'teaching'),undefined);
      const p=firstPersonPose({x:-93,z:0},{...link,...stand},commonsPath);
      assert.equal(p.x,stand.x);assert.equal(p.z,stand.z);
    }
  }
});

test('the GLB and facade inserts leave the actual doors and the path behind the gold lettering open',async()=>{
  const data=readFileSync(new URL('../web/campus.glb',import.meta.url));
  const {scene}=await new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder)
    .parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
  const facades=prepareFacades(scene);
  openClassroom(scene);
  addArchitecture(scene,false,facades);
  scene.updateMatrixWorld(true);
  scene.traverse(obj=>{if(obj.isMesh)obj.material.side=T.DoubleSide});
  for(const [x,z,dx,dz,range,y] of [
    [-116.04,111.27,-1,0,5.68,6.02],[-116.04,109.13,-1,0,5.68,6.02],
    [-122.65,110.32,0,1,16.27,6.02],[-101.36,-13.098,-1,0,16.58,1.96]
  ]){
    const ray=new T.Raycaster(new T.Vector3(x,y,z),new T.Vector3(dx,0,dz),0,range);
    const hit=ray.intersectObject(scene,true)[0];
    assert(!hit,'blocked at '+JSON.stringify(hit?.point)+' by '+hit?.object.name);
  }
});

test('new outdoor equipment clears the west road and moving pupils',()=>{
  for(const [x,z] of [...basketCarts,...binStops.map(z=>[-90.117,z]),...benchStops.map(z=>[-97.458,z])]){
    assert.equal(facadeObstacle(x,z),true);
  }
  for(const route of routes)for(let j=0;j<180;j+=.5){
    const {x,z}=route(j);
    if(x>132&&z>25||x< -89&&x> -99)assert.equal(facadeObstacle(x,z),false,'route '+x+' '+z);
  }
});
