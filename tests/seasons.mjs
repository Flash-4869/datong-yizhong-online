import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../web/three.js';
import {seasonAt} from '../web/seasons.js';
import {sunPath,weatherAt} from '../web/climate.js';
import {grove} from '../web/grove.js';
import {students} from '../web/students.js';
import {routes} from '../web/routes.js';

const local=date=>Date.parse(date+'T00:00:00+08:00');
const december=local('2026-12-23');

test('Datong seasons and uniforms follow local midnight independently of the forecast',()=>{
  for(const date of ['2026-12-23','2027-01-01','2028-02-29']){
    const w=seasonAt(local(date));
    assert.equal(w.id,'winter');
    assert.equal(w.uniform,'winter');
    assert.equal(w.leaves,0);
    assert.equal(w.dry,1);
    assert.equal(w.litter,0);
    assert.equal(w.midnight,local(date));
  }
  for(const [date,before,after] of [
    ['2026-03-25','winter','tracksuit'],['2026-06-01','tracksuit','summer'],
    ['2026-09-01','summer','tracksuit'],['2026-11-01','tracksuit','winter']
  ]){
    assert.equal(seasonAt(local(date)-1).uniform,before);
    assert.equal(seasonAt(local(date)).uniform,after);
  }
  assert.deepEqual(seasonAt(december,'constructor'),seasonAt(december));
  assert.deepEqual(seasonAt(december,'auto'),seasonAt(december));
});

test('growth, leaf fall and grass senescence progress continuously through the year',()=>{
  let last;
  for(let day=local('2028-01-01');day<=local('2029-01-01');day+=86400000){
    const current=seasonAt(day);
    for(const field of ['leaves','dry','litter']){
      const x=current[field];
      assert.ok(x>=0&&x<=1);
      if(last)assert.ok(Math.abs(x-last[field])<.06);
    }
    last=current;
  }
  const [spring,summer,autumn,winter]=['spring','summer','autumn','winter'].map(id=>seasonAt(december,id));
  assert.ok(spring.leaves>0&&spring.leaves<summer.leaves&&spring.spring>.95);
  assert.equal(summer.leaves,1);
  assert.equal(summer.dry,0);
  assert.ok(autumn.leaves<1&&autumn.autumn>.9&&autumn.litter>.5&&autumn.dry>0);
  assert.equal(winter.leaves,0);
  assert.ok(sunPath(summer.midnight,12).sunset-sunPath(winter.midnight,12).sunset>2);
});

test('winter keeps branches and evergreens, drops deciduous shadow casters and allows regrowth',async()=>{
  const scene=new T.Scene(),camera=new T.Vector3(0,1.65,0);
  const trees=['tree','broad','poplar','autumn','red','pine','shrub'].map((kind,i)=>[kind,5*i,.11,-38,4,7]);
  const garden=await grove(scene,trees,async()=>new T.Texture(),true);
  const crowns=kind=>scene.children.filter(o=>o.name==='树冠 · '+kind&&o.visible);
  const bare=scene.getObjectByName('落叶木 · 枝干');
  assert.ok(bare.children.length);
  for(const o of bare.children){
    assert.ok(o.castShadow&&o.count>0);
    assert.ok(o.instanceMatrix.array.every(Number.isFinite));
  }
  for(const season of ['summer','winter','summer']){
    const w=season==='winter';
    garden(camera,0,weatherAt(null,december,w?'snow':'clear'),seasonAt(december,season));
    for(const kind of ['tree','broad','poplar','autumn','red']){
      assert.equal(crowns(kind).length===0,w);
      assert.equal(crowns(kind).some(o=>o.castShadow),!w);
    }
    for(const kind of ['pine','shrub'])assert.ok(crowns(kind).length);
  }
});

test('one deep blue coat per student, including all runners, without changing routes',()=>{
  const prev=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>({
    createRadialGradient:()=>({addColorStop(){}}),fillRect(){}
  })})};
  try{
    const batch=uniform=>{
      const life=students(null,uniform);
      life.update(62.5,false);
      return life.group.children;
    };
    const winter=batch('winter'),summer=batch('summer');
    const coat=winter.find(m=>m.geometry.type==='LatheGeometry'&&m.count===routes.length);
    assert.ok(coat);
    const color=new T.Color();
    for(let i=0;i<coat.count;i++){
      coat.getColorAt(i,color);
      assert.equal(color.getHex(),0x183561);
    }
    assert.ok(!summer.some(m=>m.geometry.type==='LatheGeometry'));
    const feet=meshes=>meshes.find(o=>o.material.transparent).instanceMatrix.array;
    assert.deepEqual(feet(winter),feet(summer));
  }finally{
    if(prev===undefined)delete globalThis.document;
    else globalThis.document=prev;
  }
});
