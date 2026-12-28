import test from 'node:test';
import assert from 'node:assert/strict';
import {classrooms,desks,specimen,standard,fittings,seatedAt,savedSeat,seatedHeight} from '../web/classroom-layout.js';
import {chair,fanSet} from '../web/school-fittings.js';

test('only the specimen classroom changes seat height, including pre-existing links',()=>{
  assert.deepEqual(classrooms.filter(r=>fittings(r).model).map(r=>r.code),['2E1']);
  assert.deepEqual([specimen.top,specimen.depth,specimen.height],[.65,.45,.76]);
  assert.deepEqual([standard.top,standard.depth,standard.height],[.60,.45,.76]);
  assert.equal(seatedHeight(1.65),false);
  for(const room of classrooms)for(const i of desks.keys()){
    const seat={...seatedAt(i,room),level:room.level};
    assert.equal(seat.y,room.code==='2E1'?1.17:1.19);
    assert.ok(seatedHeight(seat.y));
    const aisle=savedSeat({...seat,y:1.19});
    assert.deepEqual(aisle,savedSeat(seat));
    assert.equal(aisle.y,seat.y);
    if(room.code!=='2E1')assert.equal(savedSeat({...seat,y:1.17}),undefined);
  }
});

function bounds(geometry){
  geometry.computeBoundingBox();
  const {max,min}=geometry.boundingBox;
  return max.clone().sub(min).toArray().map(n=>Math.round(n*1000));
}
test('HXYKZY-021 panels, seat plane and hollow sections retain finished millimetres',()=>{
  const wood=[],steel=[];
  const kit={box(){},metal(){},rod(){},joinery:(g,c,x,y)=>wood.push({g,y}),casting:g=>steel.push(g)};
  chair(kit,specimen,0,0,0);
  assert.deepEqual(wood.map(p=>bounds(p.g)),[[375,19,425],[18,345,415]]);
  assert.equal(Math.round((wood[0].y+wood[0].g.boundingBox.max.y)*1000),420);
  assert.equal(steel.length,6);
  assert.deepEqual(bounds(steel[0]),[40,1000,20]);
  const p=steel[0].attributes.position;
  const sizes=axis=>new Set(Array.from({length:p.count},(_,i)=>Math.round(Math.abs(p[axis](i))*10000)));
  assert.deepEqual(sizes('getX'),new Set([200,188]));
  assert.deepEqual(sizes('getZ'),new Set([100,88]));
});
test('each ceiling fan has one spun housing and three blades, clear of the projector',()=>{
  const axes=new Map();
  fanSet({metal(){},rod(){},casting(g,c,x,y,z){
    const axis=[x,y,z].join(',');
    assert.ok(Math.hypot(x-4.337,z-64.5)>1);
    if(!axes.has(axis))axes.set(axis,[]);
    axes.get(axis).push(g.type);
  }});
  assert.equal(axes.size,4);
  for(const types of axes.values())assert.deepEqual(types,['LatheGeometry',...Array(3).fill('ExtrudeGeometry')]);
});
