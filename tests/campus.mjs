import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {landmarks,westBuildingAt,campusPlan,canonicalPlace,inShelter,roofs,teachingBays} from '../web/landmarks.js';
import {axis,paths,beds,gardenArc,plazaArc,planting,removePlant,contains,gardenObstacle} from '../web/layout.js';
import {routes} from '../web/routes.js';
import {onCourt,occupied} from '../web/facilities.js';
import {planEvidence} from '../web/evidence.js';

test('each directory location has a simplified and a detailed preview',()=>{
  for(const {id} of landmarks){
    for(const folder of ['simple','simple/spring','simple/autumn','simple/winter','thumb']){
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
      assert.equal(gardenObstacle(x,z),false);
      assert.ok(Number.isFinite(yaw)&&speed>=0&&speed<=3.5);
      assert.ok(Math.hypot(x-p.x,z-p.z)<=.18);
      // Account for the 2π wrap when a runner completes a lap.
      assert.ok(Math.cos(yaw-p.yaw)>.97);
      p=next;
    }
  }
});

test('the two wings step towards the plaza, leaving the central approach clear',()=>{
  for(const side of [-1,1]){
    const wing=teachingBays.filter(([x])=>side*(x-axis)>0);
    assert.equal(wing.length,4);
    for(const [i,[x,z,w,d]] of wing.entries()){
      if(i){
        assert.ok(z>wing[i-1][1]);
        assert.ok(Math.abs(side*(x-wing[i-1][0])-w)<.01);
      }
      assert.ok(z+d/2<plazaArc(x)-2.55);
    }
  }
  for(const path of paths){
    for(let x=path.left;x<=path.right;x+=.5){
      for(const [cx,cz,w,d] of roofs){
        if(Math.abs(cx-x)<w/2)assert.ok(path.north(x)>=cz+d/2||path.south(x)<=cz-d/2);
      }
    }
  }
});

test('courtyard and gate routes keep clear of beds, benches and imported vegetation',()=>{
  const original=JSON.parse(readFileSync(new URL('../web/surround.json',import.meta.url)))[0];
  const kept=original.filter(([,x,,z])=>!removePlant(x,z));
  for(const [,x,,z] of planting)assert.ok(beds.some(b=>contains(b,x,z)));
  for(const [,x,,z] of [...kept,...planting])assert.ok(!paths.some(p=>contains(p,x,z)));
  for(let z=-43;z<12;z+=.25)assert.ok(!occupied(axis,z));
  for(const side of [-1,1]){
    for(let d=10;d<=61;d+=.25){
      const x=axis+side*d,z=gardenArc(x);
      assert.ok(occupied(x,z-3)&&occupied(x,z+3));
      assert.ok(!occupied(x,z)&&!occupied(x,plazaArc(x)+2));
    }
  }
  for(let x=-16;x<=60;x+=.25)assert.ok(!occupied(x,134));
  for(let z=52;z<=134;z+=.25)assert.ok(!occupied(60,z));
  for(let x=60;x<=72;x+=.25)assert.ok(!occupied(x,52));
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

test('new stops have clear ground poses, panorama files and matching photo categories',()=>{
  const tour=JSON.parse(readFileSync(new URL('../web/tour.json',import.meta.url)));
  assert.equal(tour.length,9);
  const plans=planEvidence([]);
  const extras=landmarks.slice(tour.length);
  assert.deepEqual(extras.map(s=>s.id),['library','canteen','dorm-south','dorm-north','bike','hall','boshi','tennis']);
  for(const {id,name,orbit,ground} of extras){
    assert.equal(plans.find(row=>row.place===id)?.label,name);
    assert.equal(orbit.length,6);
    assert.equal(ground.length,5);
    assert.equal(occupied(ground[0],ground[2]),false,id);
    for(const prefix of ['','pano-']){
      const f=new URL('../web/'+prefix+id+'.jpg',import.meta.url);
      assert.ok(statSync(f).size>4096,id);
    }
  }
  assert.equal(plans.find(s=>s.place==='canteen').priority,'待征集');
  assert.deepEqual(plans.map(s=>s.place),landmarks.map(s=>s.id));
});

test('west campus runs north from the library to the canteen and the two dormitories',()=>{
  const west=landmarks.slice(9,13);
  const drawing=campusPlan('',true);
  for(const [i,site] of west.entries()){
    assert.equal(site.zone,'设施');
    assert.ok(site.x<-95);
    if(i)assert.ok(west[i-1].z>site.z);
    assert.equal(westBuildingAt(site.x,site.z),site.id);
    assert.ok(drawing.includes(site.name));
  }
  assert.equal(westBuildingAt(-100.5,-13.1),'canteen');
  assert.equal(westBuildingAt(-127,-75),'dorm-south');
  assert.equal(westBuildingAt(-127,-125),'dorm-north');
  assert.equal(westBuildingAt(-129,-102),undefined);
  assert.ok(occupied(-129,-102));
  assert.ok(west[2].ground[2]<west[2].z&&west[3].ground[2]>west[3].z);
});

test('north white roof is the single bike shelter, including the original pavilion link',()=>{
  const bike=landmarks.find(s=>s.id===canonicalPlace('pavilion'));
  assert.equal(bike.id,'bike');
  assert.ok(inShelter(bike.x,bike.z));
  assert.ok(inShelter(-38,-155)&&inShelter(22,-139));
  assert.ok(!inShelter(-61,-148));
  assert.equal(campusPlan('',true).match(/自行车棚/g)?.length,1);
  assert.equal(landmarks.filter(s=>s.name==='自行车棚').length,1);
});

test('only racks and pillars block walking inside the white roof, leaving aisles clear',()=>{
  assert.ok(!occupied(-61,-150.3));
  assert.ok(occupied(-38.19,-155.27));
  assert.ok(!occupied(-35,-155.27));
  assert.ok(!occupied(-38.19,-147.44));
  assert.ok(occupied(-34.88,-147.44));
  assert.ok(!occupied(-38.19,-149.5));
  assert.ok(onCourt(55.3,-149));
  assert.ok(!onCourt(55.3,-116));
  assert.ok(!occupied(55.3,-149));
  assert.ok(occupied(54.1,-141));
});
