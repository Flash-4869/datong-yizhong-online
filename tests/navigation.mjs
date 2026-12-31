import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {walkingMap,walkSegment,walkDirections} from '../model/walk-map.mjs';
import {routeGrid,routeSheet} from '../web/drawings/route-grid.js';
import {plates} from '../web/drawings/catalog.js';
import {walkingRoute} from '../web/drawings/walk-route.js';
import {Walker} from '../web/walk.js';
import {crossings,planner} from '../web/navigation/planner.js';
import {originCell,routeService,reached} from '../web/navigation/search.js';
import {plateAt,location,routeCues,targetName} from '../web/navigation/location.js';
import {roomVisits,allSeats} from '../web/commons-layout.js';
import {classrooms,desks,seatedAt,savedSeat,roomView} from '../web/classroom-layout.js';
import {wingStops} from '../web/wing-plan.js';
import {walkingStarts} from '../web/entry-layout.js';
import {diningFloor} from '../web/dining-plan.js';
import {landmarks} from '../web/landmarks.js';

const data=JSON.parse(readFileSync(new URL('../web/drawings/paths.json',import.meta.url)));
const g=routeGrid(data),world=walkingMap();
const controls={free:world.walkable,advance:world.advance,ground:world.height};
const sample=no=>routeSheet(g,plates.find(p=>p.no===no),data.info.bounds[no]).example();
const point=i=>{
  const [x,z,level]=g.point(i);
  return {x,z,level};
};
const plane=g.width*g.depth;

test('cuts through free neighbours and every deck link agree with the physical walker',()=>{
  const edge=crossings({width:4,depth:4,value:()=>1},{east:[],south:[],stairs:[]});
  assert.equal(edge.next(3,1),undefined);
  assert.equal(edge.next(4,0),undefined);
  assert.equal(edge.next(14,3),undefined);
  assert.equal(edge.next(18,2),undefined);
  const {next}=crossings(g,data.links);
  for(const [cuts,k,step] of [[data.links.east,1,1],[data.links.south,3,g.width]]){
    assert(cuts.length);
    for(const i of cuts){
      assert(g.value(i)&&g.value(i+step));
      assert.notEqual(next(i,k),i+step);
      assert.notEqual(next(i+step,k-1),i);
    }
  }
  for(const [a,b] of data.links.stairs){
    const k=(b-a+plane)%plane===1?1:3;
    assert.equal(next(a,k),b);
    assert.equal(next(b,k-1),a);
    assert(walkSegment(world,point(a),point(b))&&walkSegment(world,point(b),point(a)));
  }
  assert.equal(next(g.index(-123.375,-77.375,2),3),undefined);
});

test('two-point walks stay on the selected floor, use indoor stairs and follow the west road directly',()=>{
  const plan=planner(g,data.links);
  const library=plan(sample('B101'),sample('B104'));
  const changes=routeCues(g,library).filter(c=>c.level).map(c=>c.text);
  assert.deepEqual(changes,['上楼至二层','上楼至三层','上楼至四层']);
  assert(library.every(i=>g.indoor(g.value(i))));
  assert(library.length/g.metre<145);
  const food=plan(sample('B201'),sample('D102'));
  assert(food.length/g.metre<80);
  assert.deepEqual(routeCues(g,food).filter(c=>c.level).map(c=>c.text),['走出学生食堂']);
  assert(food.every(i=>g.point(i)[0]<=-127));
  const same=sample('A105');
  assert.deepEqual(plan(same,same),[same]);
  assert.throws(()=>plan(0,same));
  assert.throws(()=>plan(same,0));
  for(const [a,b] of [['B201','D102'],['B101','B104'],['B103','B104'],['A105','A101'],
    ['A102','A202'],['B405','B104'],['D101','A405'],['C201','C302'],['B201','B202']]){
    const from=sample(a),to=sample(b);
    const path=plan(from,to);
    assert.equal(path[0],from);
    assert.equal(path.at(-1),to);
    for(let n=1;n<path.length;n++){
      const u=point(path[n-1]),v=point(path[n]);
      assert.equal(Math.hypot(u.x-v.x,u.z-v.z),1/g.metre);
      assert(walkSegment(world,u,v)&&walkSegment(world,v,u));
    }
    for(const fast of [true,false])walkDirections(world,{...g,start:from},path,a+' → '+b,fast);
  }
});

test('an exact visitor position must physically reach its first sample, including small off-axis deltas',()=>{
  let checked=0;
  function approach(camera){
    const level=camera.level??diningFloor(camera.x,camera.z)??2;
    const p={yaw:camera.yaw??.47,pitch:0,x:camera.x,z:camera.z,level};
    const saved={...p},i=originCell(g,p,controls);
    assert.deepEqual(p,saved);
    assert(i>=0,'no approach '+JSON.stringify(p));
    const target=point(i);
    assert.equal(target.level,level);
    const body=new Walker(),route=walkingRoute(g,[i],p);
    body.pace=checked%3;
    for(let n=0;n<150&&!route.done&&!route.blocked;n++){
      route.advance(.05,body,p,(x,z)=>world.advance(p,x,z),checked%2===0);
    }
    assert(route.done&&p.x===target.x&&p.z===target.z&&(p.level??2)===level,
      JSON.stringify({saved,p,target}));
    checked++;
  }
  for(const views of Object.values(wingStops))for(const stop of views)approach(stop.view);
  for(const [zone,views] of Object.entries(roomVisits)){
    for(const p of views)approach(p);
    for(const p of walkingStarts(zone))approach(p.view);
  }
  for(const place of landmarks)if(place.ground)approach({x:place.ground[0],z:place.ground[2]});
  for(const b of classrooms){
    approach(roomView(b.level,b.id));
    for(let i=0;i<desks.length;i++)approach({...savedSeat({...seatedAt(i,b),level:b.level}),level:b.level});
  }
  for(const seat of allSeats)approach(seat.stand);
  assert(checked>5800);
  assert.equal(originCell(g,{x:0,z:0,level:5},controls),-1);
  const p={x:-138.948,z:109.748,level:1};
  assert.equal(originCell(g,p,{...controls,advance:()=>false}),-1);
});

test('manual arrivals allow braking room on a clear stretch of the same floor',()=>{
  const end=sample('B201'),p=point(end);
  const step={...p,z:p.z+.26};
  assert(reached(g,step,end,controls));
  assert(!reached(g,{...step,level:2},end,controls));
  assert(!reached(g,{...step,z:p.z+.51},end,controls));
  assert(!reached(g,step,end,{...controls,advance:()=>false}));
  const a={...p,z:p.z-.48},b={...p,z:p.z+.51};
  assert(reached(g,b,end,controls,a));
  assert(!reached(g,b,end,{...controls,advance:()=>false},a));
  assert(!reached(g,b,end,controls,{...a,level:2}));
  assert(!reached(g,b,end,controls,{...a,z:p.z-3}));
});

test('map floor follows the building rather than the raw deck',()=>{
  for(const p of plates){
    if(['G001','A601','C301','C401','C501','A202'].includes(p.no))continue;
    assert.equal(plateAt(point(sample(p.no))).no,p.no,p.no);
  }
  assert.equal(location(point(sample('B405'))),'公寓北楼 · 五层');
  assert.equal(location(point(sample('A301'))),'博士楼（1） · 一层');
  assert.equal(location(point(g.start)),'向阳街南门');
  assert.equal(location(point(sample('D102'))),'校园西门');
  assert.equal(targetName(g,plates[0],sample('B101')),'图书馆 · 一层');
  assert.equal(targetName(g,plates[0],sample('D102')),'校园西门');
});

test('fallback without a browser worker honours the newest request and disposal',async()=>{
  const router=routeService({grid:g,data});
  const a=sample('B101'),b=sample('B104'),c=sample('D102');
  const first=router.plan(a,b),replaced=router.plan(a,c),last=router.plan(c,b);
  await assert.rejects(replaced,{name:'AbortError'});
  assert.equal((await first).at(-1),b);
  assert.equal((await last)[0],c);
  router.dispose();
  await assert.rejects(router.plan(a,b),{name:'AbortError'});
});
