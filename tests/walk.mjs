import {test} from 'node:test';
import assert from 'node:assert/strict';
import {armPose,eyeHeight,Walker} from '../web/walk.js';

const clear=()=>true;
const spawn=()=>({x:0,y:eyeHeight,z:0,yaw:0});
function travel(fps,side,fast){
  const w=new Walker(),p=spawn();
  for(let i=0;i<fps*2;i++)w.advance(1/fps,p,side,1,fast,clear);
  return Math.hypot(p.x,p.z);
}

test('walking accelerates, coasts to a stop, and keeps diagonal and low-fps speeds consistent',()=>{
  const w=new Walker(),p=spawn();
  w.advance(1/60,p,0,1,false,clear);
  assert.ok(w.speed>0&&w.speed<1);
  for(let i=0;i<60;i++)w.advance(1/60,p,0,1,false,clear);
  const start=p.z;
  w.advance(.05,p,0,0,false,clear);
  assert.ok(p.z<start&&w.active);
  for(let i=0;i<90;i++)w.advance(1/60,p,0,0,false,clear);
  assert.ok(!w.active&&p.z>start-.18);
  const normal=travel(60,0,false);
  assert.ok(travel(60,0,true)>normal*1.8);
  assert.ok(Math.abs(normal-travel(30,1,false))<.01);
  assert.ok(Math.abs(normal-travel(144,0,false))<.01);
});

test('jumps have a single apex, preserve momentum and settle back at eye height',()=>{
  for(const fps of [10,30,60,120]){
    const w=new Walker(),p=spawn();
    assert.equal(w.jump(),true);
    assert.equal(w.jump(),false);
    let peak=0,landing=false;
    for(let i=0;i<fps*1.3;i++){
      w.advance(1/fps,p,0,1,true,clear);
      if(w.height>0)assert.equal(w.jump(),false);
      peak=Math.max(peak,w.height);
      if(peak>0&&w.height===0&&w.bend>0)landing=true;
      assert.ok(p.y>=eyeHeight);
    }
    assert.ok(p.z<-2&&peak>.51&&peak<.55&&landing);
    assert.equal(p.y,eyeHeight);
    assert.equal(w.jump(),true);
  }
});

test('wall contact stops the stride, including during a jump, and permits sliding',()=>{
  const w=new Walker(),p=spawn();
  const wall=(x,z)=>z>=-.38;
  w.jump();
  for(let i=0;i<20;i++)w.advance(.1,p,0,1,true,wall);
  const phase=w.phase;
  w.advance(.1,p,0,1,true,wall);
  assert.equal(w.phase,phase);assert.equal(w.speed,0);
  for(let i=0;i<10;i++)w.advance(.1,p,1,1,true,wall);
  assert.ok(p.x>1&&p.z>=-.38&&p.z<-.34);
});

test('reset clears input lag and airborne state, reduced motion removes camera sway',()=>{
  const w=new Walker(),p=spawn();
  w.advance(.15,p,1,1,true,clear);w.look(.06,.1);
  const still=w.sample(530,true);
  for(const key of ['up','lean','roll','sway','nod','fov'])assert.equal(still[key],0);
  assert.ok(still.amount>0);
  w.jump();w.advance(.15,p,0,1,true,clear);
  w.reset();assert.equal(w.active,false);
  assert.equal(w.height,0);assert.equal(w.phase,0);
});

test('arms hang at rest and swing opposite each step, with more reach at speed',()=>{
  const w=new Walker(),p=spawn();
  const arms=()=>[-1,1].map(s=>armPose(s,w.sample(0)));
  const rest=arms();
  assert.deepEqual(rest[0],rest[1]);
  assert.ok(Math.abs(rest[0].shoulder)<.15&&Math.abs(rest[0].wrist)<.15);
  assert.equal(rest[0].reach,0);
  w.advance(1,p,0,1,false,clear);
  w.phase=0; // Right foot forward.
  const [left,right]=arms();
  assert.ok(left.shoulder>0&&right.shoulder<0);
  assert.ok(left.reach>.99&&right.reach===0);
  w.phase=.5;
  const [back,front]=arms();
  assert.equal(back.shoulder,right.shoulder);
  assert.equal(front.shoulder,left.shoulder);
  w.advance(1,p,0,1,true,clear);
  w.phase=.5;
  const fast=arms()[1];
  assert.ok(fast.shoulder>front.shoulder&&fast.forearm>front.forearm);
  assert.ok(fast.open<front.open);
  w.advance(1,p,0,1,true,()=>false);
  assert.deepEqual(arms(),rest);
});

test('jump from rest draws both arms back, lifts and opens the hands, then settles',()=>{
  const w=new Walker(),p=spawn();
  const hands=()=>[-1,1].map(s=>armPose(s,w.sample(0)));
  const idle=hands();
  w.jump();
  w.advance(.04,p,0,0,false,clear);
  assert.ok(hands().every(h=>h.shoulder<idle[0].shoulder));
  w.advance(.34,p,0,0,false,clear);
  assert.ok(hands().every(h=>h.shoulder>.8&&h.open>idle[0].open&&h.reach>.95));
  w.advance(1,p,0,0,false,clear);
  assert.deepEqual(hands(),idle);
});
