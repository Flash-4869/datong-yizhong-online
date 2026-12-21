import {test} from 'node:test';
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {landmarks} from '../web/landmarks.js';
import {routes} from '../web/routes.js';

test('each directory location has a simplified and a detailed preview',()=>{
  for(const {id} of landmarks){
    for(const folder of ['simple','thumb']){
      const asset=new URL('../web/'+folder+'/'+id+'.jpg',import.meta.url);
      assert.ok(statSync(asset).size>0);
    }
  }
});

test('walkers stay on campus and reverse without teleporting',()=>{
  for(const route of routes){
    let p=route(0);
    for(let step=1;step<=4000;step++){
      const next=route(step/20);
      const {x,y,z,yaw,speed}=next;
      assert.ok(Math.abs(x)<170&&Math.abs(z)<160&&y>=0&&y<.1);
      assert.ok(Number.isFinite(yaw)&&speed>=0&&speed<=3.5);
      assert.ok(Math.hypot(x-p.x,z-p.z)<=.18);
      // Account for the 2π wrap when a runner completes a lap.
      assert.ok(Math.cos(yaw-p.yaw)>.97);
      p=next;
    }
  }
});

test('runners follow the marked oval across both straights and bends',()=>{
  const runners=routes.filter(route=>route(0).speed>2);
  assert.ok(runners.length>=2);
  for(const route of runners){
    const first=route(0);
    const radius=p=>Math.hypot(p.x-120.8,Math.max(0,Math.abs(p.z+70.6)-42));
    const r=radius(first);
    assert.ok(r>36&&r<46.5);
    const duration=(168+2*Math.PI*r)/first.speed;
    for(let i=1;i<=100;i++)assert.ok(Math.abs(radius(route(i*duration/100))-r)<1e-6);
    const last=route(duration);
    assert.ok(Math.hypot(first.x-last.x,first.z-last.z)<1e-6);
  }
});
