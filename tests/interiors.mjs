import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../web/three.js';
import {foyers,lanes,leafWidth,entryLevel,librarySide,backSchool,innerDoor} from '../web/entry-layout.js';
import {passages} from '../web/passage-plan.js';
import {wingAreas} from '../web/wing-plan.js';
import {buildHalls} from '../web/school-halls.js';
import {fitGrounds} from '../web/grounds.js';
import {diningFloor,diningStep,diningShell,southFront,westGate} from '../web/dining-plan.js';
import {diningFaces} from '../web/dining-shell.js';
import {addCommons} from '../web/commons.js';
import {addArchitecture} from '../web/architecture.js';
import {openClassroom} from '../web/classroom-openings.js';
import {schoolFloor,schoolPath,elevation,plazaDoors} from '../web/classroom-layout.js';
import {prepareFacades,facadeObstacle,floorHeight} from '../web/facades.js';
import {buildings,campusPoint,bridgeDoors,bridge,mealRise,arena,studio} from '../web/indoor-plan.js';
import {commonsPath,commonsHeight,mealDoors,commonSeatAt,savedCommonSeat,insideCommons,commonSeats,extensionSeats,
  roomVisits,library,canteen,nextVisit} from '../web/commons-layout.js';
import {firstPersonPose} from '../web/ground.js';
import {roomField} from '../web/indoor-light.js';

const round4=v=>+v.toFixed(4);
const free=(x,z,n=diningFloor(x,z)??2)=>commonsPath(x,z,n)??schoolPath(x,z,n);
const height=(x,z,n=2)=>schoolFloor(x,z,n)??floorHeight(x,z);
function flood({x,z},id){
  // 12.5 cm cells. Stay on actual walkable surfaces, rejecting vertical
  // discontinuities even if a destination is reachable by a share link.
  const allowed=(i,j)=>insideCommons(x+i/8,z+j/8)===id&&commonsPath(x+i/8,z+j/8)===true;
  const visited=new Set(),q=[[0,0]];
  const key=(i,j)=>i+10000*j;
  for(let n=0;n<q.length;n++){
    const [i,j]=q[n];
    if(visited.has(key(i,j))||!allowed(i,j))continue;
    visited.add(key(i,j));
    const h=height(x+i/8,z+j/8);
    for(const [a,b] of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]]){
      if(visited.has(key(a,b))||!allowed(a,b))continue;
      assert.ok(Math.abs(height(x+a/8,z+b/8)-h)<.105,id+' cliff '+[x+i/8,z+j/8,h]);
      q.push([a,b]);
    }
  }
  return point=>visited.has(key(Math.round((point.x-x)*8),Math.round((point.z-z)*8)));
}
test('the seven interior guides, all 152 new seats and the existing 87 seats connect to their entrance',()=>{
  const counts={boshi:30,corridor:12,hall:64,'dorm-south':0,'dorm-north':8,library:6,canteen:32};
  assert.deepEqual(Object.keys(roomVisits).sort(),Object.keys(counts).sort());
  assert.equal(extensionSeats.length,152);assert.equal(commonSeats.length,87);
  const start=new Map([[canteen.id,{x:canteen.x-.081,z:canteen.z}],
    [library.id,{x:library.x-.067,z:library.z-1.092}]]);
  for(const r of buildings)start.set(r.id,campusPoint(r,.077,r===bridge?bridgeDoors[0]:0));
  for(const [id,visits] of Object.entries(roomVisits)){
    const reachable=flood(start.get(id),id);
    for(const [i,v] of visits.entries()){
      assert.equal(insideCommons(v.x,v.z),id);
      assert.equal(free(v.x,v.z),true,v.label);
      assert.ok(reachable(v),id+' '+v.label);
      assert.equal(nextVisit(id,v.x,v.z),(i+1)%visits.length);
      assert.equal(commonSeatAt(v.x,v.z),undefined,v.label);
      const initial=firstPersonPose({x:0,z:0},{...v,y:1.65},free);
      assert.equal(initial.x,v.x);
    }
    const seats=extensionSeats.filter(s=>s.id===id);
    assert.equal(seats.length,counts[id]);
    for(const {eye,stand} of commonSeats.filter(s=>s.id===id).concat(seats)){
      assert.ok(reachable(stand),id+' '+JSON.stringify(stand));
      assert.equal(commonsPath(stand.x,stand.z),true);
      assert.equal(commonsPath(eye.x,eye.z),false);
      assert.equal(floorHeight(stand.x,stand.z),floorHeight(eye.x,eye.z));
      assert.equal(commonSeatAt(stand.x,stand.z).eye,eye);
      const link=Object.fromEntries(Object.entries(eye).map(([k,v])=>[k,round4(v)]));
      assert.deepEqual(savedCommonSeat(link,id),stand);
      assert.equal(savedCommonSeat(link,'teaching'),undefined);
      assert.equal(savedCommonSeat({...link,y:1.65},id),undefined);
    }
  }
});
function walk(points,n=2){
  let last,pose={...points[0],level:diningFloor(points[0].x,points[0].z)??n};
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],steps=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)*48);
    for(let j=0;j<=steps;j++){
      const x=a.x+(b.x-a.x)*j/steps,z=a.z+(b.z-a.z)*j/steps;
      const level=diningStep(pose,x,z)??n;
      assert.equal(free(x,z,level),true,'blocked at '+[x,z,level]);
      const y=commonsHeight(x,z,level)??height(x,z,level);
      pose={x,z,level};
      if(last!==undefined)assert.ok(Math.abs(y-last)<.018,'jump at '+[x,y,z,n]);
      last=y;
    }
  }
  return last;
}
test('both bridge doors meet the second-floor landing only, without opening the stair shaft',()=>{
  for(const v of bridgeDoors){
    const path=[[-1.58,v],[6.1,v],[15.632,v],[16.72,0],[33.91,0]].map(([d,v])=>campusPoint(bridge,d,v));
    assert.equal(walk(path),elevation(2));
    assert.equal(walk(path.toReversed()),elevation(2));
    for(const n of [1,3,4,5])assert.notEqual(free(path[0].x,54.297,n),true);
  }
  assert.equal(commonsPath(bridge.x,53.46),undefined);
  assert.equal(schoolPath(bridge.x,53.46,2),false);
});
test('arrive through each porch, climb the canteen stair with a half landing and approach the stage',()=>{
  for(const r of buildings){
    if(r===bridge)continue;
    const path=[-4.05,-1,0,2.405].map(d=>campusPoint(r,d,0));
    assert.equal(walk(path),r.y);
    assert.equal(walk(path.toReversed()),0);
    for(const s of [-1,1]){
      const p=campusPoint(r,.271,s*leafWidth(r));
      assert.ok(facadeObstacle(p.x,p.z));
    }
  }
  const meal=(d,v)=>({x:canteen.x-d,z:canteen.z+v});
  const route=[[.067,0],[4.091,0],[4.091,-14.19],[17.457,-14.19],[17.457,-22.59]].map(a=>meal(...a));
  assert.equal(walk(route),canteen.y+mealRise);
  assert.equal(walk(route.toReversed()),canteen.y);
  for(const d of [9.71,10.41,11.135]){
    const p=meal(d,-14);
    assert.equal(floorHeight(p.x,p.z),canteen.y+mealRise/2);
  }
  for(const z of [-12.305,-16.612]){
    const p=meal(10,z);
    assert.equal(commonsPath(p.x,p.z),false);
  }
  const stage=[2.109,38.419,40.219].map(d=>campusPoint(arena,d,0));
  assert.equal(walk(stage),arena.y+.84);
  assert.equal(walk(stage.toReversed()),arena.y);
  assert.equal(commonsPath(studio.x-2.49,studio.z-10),false);
});

test('ground entrances work in both directions and stay separate from overlapping floors',()=>{
  assert.equal(foyers.length,15);
  for(const r of foyers){
    const level=['corridor','library'].includes(r.zone)?1:2;
    for(const v of lanes(r)){
      const point=d=>campusPoint(r,d,v);
      const start=-r.steps-.015,last=r.link?4.97:r.depth-1.57;
      let pose={...point(start),level:2},height=0;
      const steps=Math.ceil((last-start)*32);
      for(let k=1;k<=steps*2;k++){
        const d=start+(last-start)*(1-Math.abs(k-steps)/steps);
        const {x,z}=point(d),n=entryLevel(pose,x,z)??pose.level;
        if(d>=-r.steps){
          assert.equal(n,level,r.label);
          assert.equal(free(x,z,n),true,r.label+' blocked at '+[x,z,v]);
          const h=schoolFloor(x,z,n)??commonsHeight(x,z,n);
          assert.ok(Math.abs(h-height)<.025,r.label+' height at '+[x,z,n]);
          if(d>=0)assert.equal(h,r.y);
          height=h;
        }
        pose={x,z,level:n};
      }
      assert.equal(pose.level,2,r.label);
      for(const side of [-1,1]){
        const post=campusPoint(r,.036,v+side*leafWidth(r));
        assert.equal(free(post.x,post.z,level),false,r.label+' post');
      }
      if(!r.link){
        const end=point(r.depth-.16);
        assert.equal(free(end.x,end.z,level),innerDoor(r,r.depth-.16,v),r.label+' rear wall');
        const side=campusPoint(r,r.depth-.16,r.offset+r.width*.398);
        assert.equal(free(side.x,side.z,level),false,r.label+' fixed end');
      }
    }
  }
  for(const [r,d,above] of [[librarySide,4.31,library.y],[backSchool,1.65,bridge.y]]){
    const {x,z}=campusPoint(r,d,0);
    assert.equal(commonsHeight(x,z,1),r.y);
    assert.equal(commonsHeight(x,z,2),above);
  }
});

function rayIndex(scene){
  // Material batches in the GLB span the entire campus. Partition large
  // static meshes without discarding or clipping triangles. Index each
  // partition by its full bounds, even if a triangle crosses a cell edge.
  const meshes=[];
  function add(object,local){
    meshes.push({object,bounds:local.clone().applyMatrix4(object.matrixWorld).expandByScalar(.001)});
  }
  function index(object){
    if(!object.isMesh)return;
    const g=object.geometry,attr=g.attributes.position,n=g.index?.count??attr.count;
    if(object.isInstancedMesh||object.isSkinnedMesh||n<6000||Array.isArray(object.material)){
      const source=object.isInstancedMesh?object:g;
      if(!source.boundingBox)source.computeBoundingBox();
      add(object,source.boundingBox);
      return;
    }
    const cells=new Map(),v=new T.Vector3();
    for(let i=g.drawRange.start;i+2<Math.min(n,g.drawRange.start+g.drawRange.count);i+=3){
      v.fromBufferAttribute(attr,g.index?g.index.getX(i):i).applyMatrix4(object.matrixWorld);
      const key=Math.floor(v.x/16)*1024+Math.floor(v.z/16);
      if(!cells.has(key))cells.set(key,{bounds:new T.Box3(),ids:[]});
      const {bounds,ids}=cells.get(key);
      for(let k=i;k<i+3;k++){
        const id=g.index?g.index.getX(k):k;
        ids.push(id);
        bounds.expandByPoint(v.fromBufferAttribute(attr,id));
      }
    }
    for(const {bounds,ids} of cells.values()){
      const geometry=new T.BufferGeometry().setAttribute('position',attr).setIndex(ids);
      geometry.boundingBox=bounds;
      geometry.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
      const part=new T.Mesh(geometry,object.material);
      part.matrixWorld.copy(object.matrixWorld);
      add(part,bounds);
    }
  }
  scene.traverse(index);
  return ray=>{
    const line=new T.Box3().setFromPoints([ray.ray.origin,ray.ray.at(ray.far,new T.Vector3())]);
    return ray.intersectObjects(meshes.filter(m=>m.bounds.intersectsBox(line)).map(m=>m.object),false);
  };
}

test('the original GLB and new facade details do not seal doors, stairs or interior passages',async t=>{
  const data=readFileSync(new URL('../web/campus.glb',import.meta.url));
  const {scene}=await new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder)
    .parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
  const facades=prepareFacades(scene);
  openClassroom(scene);addArchitecture(scene,false,facades);
  scene.updateMatrixWorld(true);
  scene.traverse(o=>{if(o.isMesh)o.material.side=T.DoubleSide});
  let hits=rayIndex(scene);
  function through(p,q,y,endY=y){
    const origin=new T.Vector3(p.x,y,p.z),delta=new T.Vector3(q.x,endY,q.z).sub(origin);
    const far=delta.length();
    const hit=hits(new T.Raycaster(origin,delta.normalize(),0,far))[0];
    assert.ok(!hit,'blocked at '+JSON.stringify(hit?.point)+' by '+hit?.object.material.name);
  }
  for(const r of buildings)for(const dy of [.451,1.644,2.086]){
    if(r===bridge){
      for(const v of bridgeDoors)through(campusPoint(r,-1.03,v),campusPoint(r,17,v),r.y+dy);
      through(campusPoint(r,17,0),campusPoint(r,35,0),r.y+dy);
    }else through(campusPoint(r,-3.95,0),campusPoint(r,r.length-.491,0),r.y+dy);
  }
  through({x:library.x-2.751,z:library.z-2},{x:library.x-2.751,z:library.z-19.8},library.y+1.65);
  through({x:canteen.x-17.34,z:canteen.z-14},{x:canteen.x-17.34,z:canteen.z-26.3},canteen.y+mealRise+1.65);

  // Cast through the combined facade, old GLB and interior kit. Opaque
  // backings on either side of a good pane must fail this check.
  const stub=new Proxy({},{get:(_,k)=>k==='createImageData'?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):k==='measureText'?()=>({width:100}):()=>stub});
  globalThis.document={createElement:()=>({getContext:()=>stub})};
  t.after(()=>{delete globalThis.document});
  const halls=new T.Group();
  scene.add(halls);
  buildHalls(halls,[new T.Texture(),new T.Texture(),new T.Texture()]);
  addCommons(scene,{});
  fitGrounds(scene);
  scene.updateMatrixWorld(true);
  hits=rayIndex(scene);
  for(const dy of [.31,1.65,2.22]){
    // Cast along the full-width passages, after adding all furnishings.
    for(const dx of [-1.97,0,1.97]){
      const x=diningShell.x+dx;
      through({x,z:southFront+3},{x,z:canteen.z-27},canteen.y+dy);
    }
    for(const dz of [-2.64,0,2.64]){
      const z=westGate.z+dz;
      through({x:westGate.x+8,z},{x:westGate.x-7,z},dy);
    }
    through({x:-115,z:-2.33},{x:-115,z:1.61},canteen.y+dy);
    through({x:-119.414,z:-27.527},{x:-153,z:-27.527},canteen.y+mealRise+dy);
    through({x:-130,z:westGate.z},{x:-182,z:westGate.z},dy);
  }
  // Include the installed frames, signs and handrails, not only the shell.
  for(const r of foyers.concat(buildings.filter(r=>r!==bridge))){
    for(const v of lanes(r)){
      const outside=campusPoint(r,-(r.steps??3.86),v);
      const inside=campusPoint(r,r.link?5.32:r.depth?r.depth-1.65:2.21,v);
      for(const dy of [.195,1.65,2.08])through(outside,inside,r.y+dy);
    }
  }
  for(const {doors,cells} of passages){
    for(const {axis,line,at,y} of doors){
      const point=d=>axis==='x'?{x:line+d,z:at}:{x:at,z:line+d};
      for(const dy of [.32,1.65,2.08])through(point(-.72),point(.72),y+dy);
    }
    for(const {flight:f,x0,x1,z0,z1,y} of cells){
      if(!f)continue;
      const point=d=>f.axis==='x'?{x:d,z:(z0+z1)/2}:{x:(x0+x1)/2,z:d};
      for(const dy of [.32,1.65,2.08])through(point(f.from),point(f.to),y+dy,f.top+dy);
    }
  }
  for(const z of mealDoors)through({x:-100,z:canteen.z+z},{x:-106,z:canteen.z+z},2.021);
  for(const x of plazaDoors)through({x,z:62},{x,z:56.2},elevation(2)+1.65);
  function transparent(x,y,z,dx,dz,limit){
    const ray=new T.Raycaster(new T.Vector3(x,y,z),new T.Vector3(dx,0,dz),0,limit);
    const surfaces=hits(ray);
    return surfaces.length&&surfaces.every(({object:{material:m}})=>m.transparent&&m.opacity<.5&&!m.depthWrite);
  }
  function pane(x,y,z,dx,dz,limit){
    assert.ok(transparent(x,y,z,dx,dz,limit),'blocked or missing pane at '+[x,y,z]);
  }
  for(const room of wingAreas){
    const {y,flight}=room;
    for(const {host,axis,line,at} of room.doors){
      if(host==='twin')continue;
      for(const u of [at-.405,at,at+.405]){
        const point=d=>axis==='x'?{x:line+d,z:u}:{x:u,z:line+d};
        for(const dy of [.324,1.611,2.09])through(point(-.841),point(.841),y+dy);
      }
    }
    if(flight){
      const z=(room.z0+room.z1)/2;
      for(const dy of [.32,1.65,2.08])through({x:flight.from,z},{x:flight.to,z},y+dy,flight.top+dy);
    }
    for(const {side,u,width,face} of room.bays){
      const dx=side[0]==='x',sign=side[1]==='0'?-1:1;
      const pos=room[side]-.431*sign,length=Math.abs(face+.19*sign-pos);
      // A mullion can cross one of these four lines, a backing wall cannot.
      const clear=[-.296,-.076,.077,.318].filter(t=>{
        const at=u+width*t;
        return transparent(dx?pos:at,y+1.636,dx?at:pos,dx?sign:0,dx?0:sign,length);
      });
      assert.ok(clear.length>=3,'blocked window at '+[room.name,side,u,face,y]);
    }
  }
  for(const face of diningFaces){
    const c=Math.cos(face.angle),s=Math.sin(face.angle);
    for(const {center,width,lo,kind} of face.bays){
      const u=center+width*(kind==='curtain'?.0625:.125);
      pane(face.x+c*u-.48*s,lo+1.45,face.z-s*u-.48*c,s,c,1.3);
    }
  }
  for(const s of [-1,1])pane(-13.15+s*8.25,2.19,-74.44,s,0,2.42);
  for(const x of [-135.11,-131.65,-126.68])pane(x,6.17,100.1,0,1,2.36);
  for(const z of [104.42,110.36,116.23])pane(-124.78,6.235,z,-1,0,2);
  for(const y of [2.66,6.98])pane(-108.81,y,-27.12,1,0,6);
  for(const [x,z,d] of [[-127.75,-69.4,-1],[-127.55,-130.97,1]]){
    for(const side of [-1,1]){
      pane(x+side*6.21,2.04,z,0,d,4);
      pane(x+side*2.93,2.04,d===1?-144.6:-54.4,0,-d,1.6);
    }
  }
  for(const z of [38.09,39.57,41.05])for(const y of [3.41,4.97,6.53])pane(80.1,y,z,-1,0,8);
  for(const z of [63.27,48.41])for(const y of [5.65,9.82])pane(80.1,y,z,-1,0,9);
  for(const d of [-1,1])for(const y of [6.459,18.195])pane(-13.15+d*8.408,y,41.063,d,0,1.82);
});

test('light probes use bounded local coordinates and exclude glass and unlit overlays',()=>{
  const g=new T.Group();
  const m=new T.InstancedMesh(new T.BoxGeometry(1.1,.077,1.7),new T.MeshStandardMaterial(),1);
  m.setMatrixAt(0,new T.Matrix4().makeTranslation(0,.72,0));g.add(m);
  const glass=new T.InstancedMesh(m.geometry,new T.MeshStandardMaterial({transparent:true}),1);
  glass.setMatrixAt(0,new T.Matrix4().makeTranslation(9,.63,0));g.add(glass);
  const field=roomField(g),u=field(),tex=u.shadeGrid.value;
  assert.equal(field(),u);
  assert.ok(tex.isData3DTexture);
  assert.ok(tex.image.data.some(x=>x>0));
  assert.ok(tex.image.width<45&&tex.image.height<=256&&tex.image.depth<=256);
});

test('all interior stops have matching local previews and the dining plan avoids columns and plants',()=>{
  const photos=new Set();
  for(const [id,views] of Object.entries(roomVisits)){
    for(let n=0;n<views.length;n++){
      const frame=readFileSync(new URL('../web/thumb/'+id+'-inside-'+n+'.jpg',import.meta.url));
      const j=frame.indexOf(Buffer.from([0xff,0xc0]));
      assert(j>0);
      assert.equal(frame.readUInt16BE(j+5),400);
      assert.equal(frame.readUInt16BE(j+7),640);
      photos.add(frame.toString('base64'));
    }
  }
  assert.equal(photos.size,24);
  for(const [d,v] of [[4.181,-17.3],[14.711,-27.5],[1.788,-27.49],[2.042,11.244],[17.811,-11.409]])
    assert.equal(commonsPath(canteen.x-d,canteen.z+v),false);
});
