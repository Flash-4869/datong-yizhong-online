import * as T from '../web/three.js';
import {standingBarriers} from '../model/standing-space.mjs';
import {fixtureData} from '../model/route-cache.mjs';
import {fixtureMap} from '../web/fixture-map.js';
import {routeGrid,routeSheet,stopsAlong,waypoints} from '../web/drawings/route-grid.js';
import {plates} from '../web/drawings/catalog.js';
import {Walker} from '../web/walk.js';
import {walkingRoute} from '../web/drawings/walk-route.js';
import {build} from '../web/drawings/atlas.js';

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {clearEdge} from '../model/reachability.mjs';
import {planOpenings,throughOpening} from '../model/plan-openings.mjs';
import {walkingMap,walkSegment,decodeWalk,walkDirections} from '../model/walk-map.mjs';
import {staircases,deckOf,floorOf} from '../web/buildings/staircases.js';
import {standSeats,standAisles,standRows,standBanks} from '../web/field-plan.js';
import {savedCommonSeat,commonSeatAt} from '../web/commons-layout.js';
import {wingAreas,floorLinks} from '../web/wing-plan.js';
const map=walkingMap();
const both=(a,b)=>walkSegment(map,a,b)&&walkSegment(map,b,a);
test('offline mask matches the number of black pixels in the canvas',()=>{
  const source=readFileSync(new URL('../web/walk.png',import.meta.url));
  const clear=decodeWalk(source);
  let free=0;
  for(let y=0;y<1600;y++)for(let x=0;x<1600;x++)if(clear(x,y))free++;
  assert.equal(free,2404952);
  assert.throws(()=>decodeWalk(source.subarray(0,64)));
  source[24]=8;
  assert.throws(()=>decodeWalk(source),/unsupported terrain/);
});

test('turn past the rail to change deck, including descending from the fifth floor',()=>{
  let count=0;
  for(const {center:x,dir,line,width,level,last,turn,foot,length} of staircases){
    for(let n=level;n<last;n++){
      const lane=(sign,d)=>({x:x+sign*width/4,z:line+dir*d,level:sign<0?n:n+1});
      const cross=d=>both(lane(-1,d),lane(1,d));
      assert(!cross(foot+.53));
      assert(!cross(turn-.05));
      assert(cross(length-.51));
      for(const sign of [-1,1])assert(both(lane(sign,.68),lane(sign,length-.51)));
      count++;
    }
    for(const [n,s] of [[last,-1],[level,1]]){
      assert.equal(map.walkable(x+s*width/4,line+dir*(foot+.43),n),false);
    }
  }
  assert.equal(count,42);
  // A bare ground pixel must never catch somebody on an upper deck.
  for(const level of [1,3,4,5,6])assert.equal(map.walkable(-15.875,148,level),false);
});

test('both exits from every outdoor seating row and all 270 saved seats work',()=>{
  for(const [i,bank] of standBanks.entries()){
    for(const {lane:x} of standRows)for(const side of [0,1]){
      assert(both({x,z:bank},{x,z:standAisles[i+side][0]}));
    }
  }
  assert.equal(standSeats.length,270);
  for(const {stand,eye} of standSeats){
    const seat=commonSeatAt(stand.x,stand.z);
    assert.deepEqual(seat.eye,eye);
    assert.deepEqual(savedCommonSeat(eye,'track'),stand);
    assert.equal(map.walkable(stand.x,stand.z),true);
  }
});

test('direct floor links, both booth porches and the open-air court use the normal movement rules',()=>{
  for(const {zone,stops} of floorLinks){
    for(const {view:{x,z,level},floor} of stops){
      assert.equal(deckOf(zone,floor),level);
      assert.equal(floorOf(zone,level),floor);
      assert(map.walkable(x,z,level));
    }
  }
  for(const {booth:{x,front,run,landing}} of wingAreas.filter(a=>a.booth)){
    assert(both({x,z:front-run-landing-.67},{x,z:front+.53}));
  }
  assert.equal(map.school.sheltered(-138.948,109.748,1),false);
  assert.equal(map.school.sheltered(-106.157,92.136,2),true);
});

test('a clear symbol must connect to a full approach, including the first study table',()=>{
  const all=planOpenings();
  assert.equal(all.length,1011);
  const east=all.find(d=>d.no==='A201'&&d.axis==='x'&&d.line===6.52);
  assert(east);
  assert(throughOpening(map,east));
  // A wall on the far side would be missed by just testing the centre.
  const stale={...map,advance:(p,x,z)=>x<east.line+.9&&map.advance(p,x,z)};
  assert(!throughOpening(stale,east));
  assert.equal(all.filter(d=>d.kind==='door').length,118);
});

test('two adjacent outdoor samples need a clear path between them',()=>{
  const a={x:-123.375,z:-77.375,level:2},b={...a,z:-77.25};
  for(const p of [a,b])assert(map.walkable(p.x,p.z,p.level));
  assert(!both(a,b));
  assert(!clearEdge(map,a,b,false));
  assert(!clearEdge(map,b,a,false));
});

test('every sheet has a walking example, using the encoded release data and actual floor changes',()=>{
  const data=JSON.parse(readFileSync(new URL('../web/drawings/paths.json',import.meta.url)));
  const g=routeGrid(data);
  const sheets=new Map(plates.map(p=>{
    const [x,z,r,b]=build(p).bounds;
    const bounds=data.info.bounds[p.no];
    assert(bounds[0]<=x&&bounds[1]<=z&&bounds[2]>=r&&bounds[3]>=b,p.no);
    return [p,routeSheet(g,p,bounds)];
  }));
  const used=new Set();
  for(const {no,line,axis,at} of planOpenings()){
    const sheet=sheets.get(plates.find(p=>p.no===no));
    assert((axis==='x'?sheet.sample(line,at):sheet.sample(at,line))>=0,'unselectable '+no+' '+line+'/'+at);
  }
  for(const [pl,sheet] of sheets){
    const i=sheet.example(),path=g.path(i),stops=stopsAlong(sheets,path,pl);
    assert(sheet.includes(i),pl.no);
    const [endX,endZ,l]=g.point(i),[prevX,prevZ]=g.point(path.at(-2));
    for(let n=1;n<=1.5*g.metre;n++){
      assert(map.walkable(endX+(endX-prevX)*n,endZ+(endZ-prevZ)*n,l),pl.no+' ends facing a wall');
    }
    walkDirections(map,g,path,pl.no);
    walkDirections(map,g,path,pl.no,true);
    assert.equal(path[0],g.start);
    assert.equal(path.at(-1),i);
    if(!sheet.site)assert.equal(stops.at(-1),pl);
    assert(waypoints(g,sheet,path).length);
    for(const stop of stops)assert(waypoints(g,sheets.get(stop),path).length);
    assert.equal(sheet.sample(-1000,-1000),-1);
    assert.equal(sheet.sample(...g.point(i)),i);
    if(pl.no==='A105')assert.deepEqual(stops.map(p=>p.no),['D101','A102','A103','A104','A105']);
    if(pl.no==='A205')assert(stops.some(p=>p.no==='A501'));
    if(pl.no==='B104')assert.deepEqual(stops.map(p=>p.no),['D101','B102','B103','B104']);
    if(pl.no==='A405')assert.deepEqual(stops.map(p=>p.no),['D101','A401','A402','A403','A404','A405']);
    for(let j=1;j<path.length;j++){
      if(used.has(path[j]))continue;
      const pose=k=>{
        const [x,z,level]=g.point(path[k]);
        return {x,z,level};
      };
      assert(both(pose(j-1),pose(j)),pl.no+' / '+path[j]);
      used.add(path[j]);
    }
  }
  assert.throws(()=>g.path(0));
  assert.throws(()=>routeGrid({...data,rows:[]}));
  assert.throws(()=>routeGrid({...data,info:{...data.info,version:2}}));
  assert(used.size>10000);
});

test('guidance cannot push through an obstruction or switch floors without the walker',()=>{
  const g={width:10,depth:10,metre:8,point:i=>[0,-(i%10)/8,i>100?3:2]};
  for(const path of [[0,1],[0,101]]){
    const body=new Walker(),pose={x:0,z:0,level:2,yaw:0};
    const grantMotion=path[1]>100;
    const trip=walkingRoute(g,path);
    for(let n=0;n<220&&!trip.blocked;n++)trip.advance(1/60,body,pose,()=>grantMotion,false);
    assert(trip.blocked&&!trip.done);
    assert.equal(pose.level,2);
    if(!grantMotion)assert.equal(pose.z,0);
  }
  assert(walkingRoute(g,[0]).done);
});

test('guidance resolves a plan selection and rejects a stale floor, a wall or a bad URL',async t=>{
  const {readWalk}=await import('../web/drawings/follow.js');
  const bytes=readFileSync(new URL('../web/drawings/paths.json',import.meta.url));
  const load=t.mock.method(globalThis,'fetch',async url=>{
    assert.equal(url.pathname,new URL('../web/drawings/paths.json',import.meta.url).pathname);
    return new Response(bytes);
  });
  const read=(sheet,follow)=>readWalk(new URLSearchParams({sheet,follow}));
  await assert.rejects(read('unknown','example'));
  await assert.rejects(read('B104','-1'));
  assert.equal(load.mock.callCount(),0);
  const example=await read('B104','example'),i=example.path.at(-1);
  const {path,start}=await read('B104',i);
  assert.deepEqual(path,example.path);
  assert.deepEqual([start.x,start.z,start.level],example.grid.point(path[0]));
  await assert.rejects(read('B103',i));
  await assert.rejects(read('B104',1));
  const origin=await read('G001',path[0]);
  assert.equal(origin.path.length,1);
  load.mock.mockImplementation(async()=>new Response('',{status:404}));
  await assert.rejects(read('A501','example'));
});

test('route to the lower hall skirts both planters and the upstairs canteen turns past the solid wall',()=>{
  const grid=routeGrid(JSON.parse(readFileSync(new URL('../web/drawings/paths.json',import.meta.url))));
  for(const sign of [-1,1]){
    const point=(offset,z,level=2)=>({x:-13.15+sign*offset,z,level});
    const path=[point(12.08,79.81),point(14.125,79.81),point(14.125,76.8),
      point(12.08,76.8),point(12.08,70.41),point(0,70.41,1),point(0,56.18,1)];
    assert(!both(path[0],path[3]));
    for(let j=1;j<path.length;j++)assert(both(path[j-1],path[j]));
  }
  for(const x of [-25.03,-1.27]){
    const z=78.63;
    for(const dz of [-.92,0,.92]){
      assert.equal(map.walkable(x,z+dz,2),false);
      assert.equal(grid.value(grid.index(x,z+dz,2)),0);
    }
    assert(map.walkable(x,z-1.35,2));
    assert(map.walkable(x,z+1.35,2));
  }
  const near={x:-123.25,z:-26.375,level:2},far={...near,z:-24.125};
  assert(!both(near,far));
  const x=-126.375;
  assert(both(near,{...near,x}));
  assert(both({...near,x},{...far,x}));
  assert(both({...far,x},far));
  assert.equal(map.walkable(-123.25,-25.25,2),false);
  assert.equal(grid.value(grid.index(-123.25,-25.25,2)),0);
});

test('static details use their own deck, instance transform and exact floor rather than blocking every floor',()=>{
  const plane=81,flags=new Uint8Array(3*plane).fill(2);
  const height=new Float32Array(3*plane);
  height.fill(4,plane,2*plane);
  height.fill(8,2*plane);
  const samples={plane,height,flags,width:9,depth:9,metre:8,x0:-.5,z0:-.5};
  const scene=new T.Group();
  scene.position.x=.125;
  const posts=new T.InstancedMesh(new T.BoxGeometry(.049,.7,.04),new T.MeshBasicMaterial(),3);
  // A handle on 2F, another post on 3F and an object below the shin cutoff.
  posts.setMatrixAt(0,new T.Matrix4().makeTranslation(-.125,5,.125));
  posts.setMatrixAt(1,new T.Matrix4().makeTranslation(.125,9,-.25));
  posts.setMatrixAt(2,new T.Matrix4().makeTranslation(-.125,0,0));
  scene.add(posts);
  scene.updateMatrixWorld(true);
  function bake(){
    return fixtureMap(fixtureData(standingBarriers(scene,samples),samples));
  }
  const first=bake();
  assert(first(0,.125,2));
  assert(!first(0,.125,1));
  assert(!first(0,.125,3));
  assert(!first(0,0,1));
  assert(first(.25,-.25,3));
  assert(!first(.25,-.25,2));
  posts.setMatrixAt(0,new T.Matrix4().makeTranslation(-.25,5,.125));
  const next=bake();
  assert(!next(0,.125,2));
  assert(next(-.125,.125,2));
  const runs=fixtureMap(fixtureData([0,1,2,4,7,8],samples));
  for(let i=0;i<9;i++)assert.equal(runs(i/8-.5,-.5,1),![3,5,6].includes(i));
});

test('a walkable location needs its own floor or tread, including zero-height interiors',()=>{
  const flags=new Uint8Array([1,2,0,0,2,1]),height=new Float32Array([0,0,0,0,4,.37]);
  const samples={plane:3,height,flags,width:3,depth:1,metre:8,x0:0,z0:0};
  const scene=new T.Group();
  const slabs=new T.InstancedMesh(new T.PlaneGeometry(.11,.11),new T.MeshBasicMaterial(),3);
  const place=(j,x,y)=>slabs.setMatrixAt(j,new T.Matrix4().makeRotationX(-Math.PI/2).setPosition(x,y,0));
  place(0,.125,0);place(1,.125,3.83);place(2,.25,.37);
  scene.add(slabs);scene.updateMatrixWorld(true);
  const check=()=>standingBarriers(scene,samples,{checkFloor:true});
  assert.deepEqual(check(),[]);
  place(1,.19,4);
  assert.throws(check,/缺少楼板或踏步.*"level":2/);
  place(1,.125,4);place(2,.25,.11);
  assert.throws(check,/缺少楼板或踏步.*"x":0.25/);
  place(2,.25,.37);place(0,0,0);
  const wall=new T.Mesh(new T.PlaneGeometry(.11,.1));
  wall.position.x=.125;
  scene.add(wall);scene.updateMatrixWorld(true);
  assert.throws(check,/缺少楼板或踏步.*"level":1/);
});

test('support absorbs only floating-point seams and keeps a real gap open',()=>{
  const scene=new T.Group();
  const a=new T.Mesh(new T.PlaneGeometry(2,1)),b=a.clone();
  scene.add(a,b);
  a.rotation.x=b.rotation.x=-Math.PI/2;
  const samples={plane:1,width:1,depth:1,metre:8,x0:0,z0:0,flags:[2],height:[0]};
  const check=gap=>{
    a.position.z=.5+gap;
    b.position.z=-a.position.z;
    scene.updateMatrixWorld(true);
    standingBarriers(scene,samples,{checkFloor:true});
  };
  check(.00000048);
  assert.throws(()=>check(.001),/缺少楼板或踏步/);
});
