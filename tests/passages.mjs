import test from 'node:test';
import assert from 'node:assert/strict';
import {entryLevel,foyers,walkingStarts,legacyGroundEntry,lowerEntry} from '../web/entry-layout.js';
import {commonsHeight,commonsPath,insideCommons} from '../web/commons-layout.js';
import {nextLevel,schoolFloor,schoolPath,inHall} from '../web/classroom-layout.js';
import {passageLevel,passageAt,passages} from '../web/passage-plan.js';

// Fixed landmarks independent of the rectangles that generate meshes and
// collisions. Walk through them in order, including the way back outside.
const reading=[[-112.86,93.48],[-112.86,99.93],[-121.56,99.93],[-121.56,110.68],
  [-122.86,110.68],[-122.86,125.9],[-121.12,125.9],[-121.12,127.8]];
const court=[[91.55,86.71],[91.55,75.2],[83.25,75.2],[83.25,68.41],[81.744,68.41],[81.744,51.65],[92,51.65]];
const mirror=x=>-26.3-x;
function rear(east){
  const x=east?u=>u:mirror;
  return [[x(.51),33.15],[x(.51),24.99],[-13.15,24.99],[-13.15,39.35],[x(-8.636),39.35],[x(-8.636),55.03]];
}
function lecture(east){
  const x=east?-10.8:-17.99;
  return [[east?-3.72:-22.58,-48.84],[x,-48.84],[x,-51.616]];
}
function gallery(east){
  const x=east?u=>u:mirror;
  return [[-13.15,-82.9],[-13.15,-66.4],[x(-4.48),-66.4],[x(-4.48),-57.93],[x(-3.72),-57.93],...lecture(east)];
}
const routes={
  library:{
    side:[[-122.363,117.455],[-122.363,93.48],...reading],
    east:[[-108,95],[-108,93.48],...reading]
  },
  corridor:{
    north:[[-13.15,33.15],...rear(true)],
    east:[[4.31,26.125],[4.31,33.15],...rear(true)],
    west:[[-30.61,26.125],[-30.61,33.15],...rear(false)]
  },
  boshi:{
    north:gallery(true),
    'north-east':[[-2.211,-89.926],[-2.211,-82.9],...gallery(true)],
    'north-west':[[-24.089,-89.926],[-24.089,-82.9],...gallery(false)],
    east:[[-3.72,-54.035],...lecture(true)],
    west:[[-22.58,-54.035],...lecture(false)]
  },
  hall:{south:[[110.5,86.71],...court],east:[[110.5,116.9],[110.5,86.71],...court],west:court}
};

function walk(zone,id,view){
  const points=[[view.x,view.z],...routes[zone][id]];
  const door=foyers.find(r=>!r.link&&r.zone===zone&&Math.abs(view.x-r.x)<.001+Math.abs(r.c)*10&&
    Math.abs(view.z-r.z)<.001+Math.abs(r.s)*16);
  const approach=Math.hypot(door.x-view.x,door.z-view.z)-door.steps;
  let pose={x:view.x,z:view.z,level:2},height=0;
  const changes=[];
  for(const reverse of [false,true]){
    for(const [endX,endZ] of points.slice(1)){
      const start=pose;
      const count=Math.ceil(Math.hypot(endX-start.x,endZ-start.z)/.045);
      for(let k=1;k<=count;k++){
        const x=start.x+(endX-start.x)*k/count,z=start.z+(endZ-start.z)*k/count;
        const level=passageLevel(pose,x,z)??entryLevel(pose,x,z)??nextLevel(pose,x,z);
        const free=commonsPath(x,z,level)??schoolPath(x,z,level);
        const floor=schoolFloor(x,z,level)??commonsHeight(x,z,level);
        const where=zone+' '+id+' at '+[x,z,level];
        // Only the outdoor approach may fall through to the campus mask.
        if(floor!==undefined||level===1||Math.hypot(x-view.x,z-view.z)>approach+.001)
          assert.equal(free,true,where);
        assert.ok(Math.abs((floor??0)-height)<.055,'height jump '+where);
        if(level===1)assert.ok(lowerEntry(x,z)||passageAt(x,z,1)?.path,'share '+where);
        if(level!==pose.level)changes.push(level);
        pose={x,z,level};
        height=floor??0;
      }
    }
    assert.equal(pose.level,2);
    if(!reverse){
      if(zone==='corridor')assert.ok(inHall(pose.x,pose.z,2));
      else assert.equal(insideCommons(pose.x,pose.z,2),zone);
    }
    points.reverse();
  }
  assert.deepEqual(changes,['library','corridor'].includes(zone)?[1,2,1,2]:[]);
}

test('all thirteen guided entrances reach the existing interiors and lead back outside',()=>{
  let n=0;
  for(const [zone,wanted] of Object.entries(routes)){
    const starts=walkingStarts(zone);
    assert.deepEqual(starts.map(s=>s.id).sort(),Object.keys(wanted).sort());
    for(const {id,view} of starts){
      walk(zone,id,view);
      n++;
    }
  }
  assert.equal(n,13);
  assert.equal(n,foyers.filter(r=>!r.link).length);
  assert.deepEqual(walkingStarts('canteen').map(s=>s.id),['east','south','west','outside']);
});

test('old ground links, overlapping decks, partitions, and landings stay distinct',()=>{
  for(const [x,z] of [[-99.506,95.61],[46.01,26.125],[-72.22,26.125]])assert.ok(legacyGroundEntry(x,z));
  for(const [x,z,a,b] of [[-122.39,110.24,.499,4.4],[-13.15,33.15,.508,4.819]]){
    assert.ok(!legacyGroundEntry(x,z));
    assert.equal(commonsHeight(x,z,1),a);
    assert.equal(commonsHeight(x,z,2),b);
  }
  for(const x of [2.11,2.32,mirror(2.11),mirror(2.32)])assert.equal(commonsPath(x,26,1),false);
  for(const {displays,turns} of passages){
    for(const {x,z} of displays)assert.equal(commonsPath(x,z,2),false);
    for(const {top,dir,z0,z1} of turns){
      const z=(z0+z1)/2,a=top-dir*.015,b=top+dir*.015;
      assert.equal(passageLevel({x:a,z},b,z),2);
      assert.equal(passageLevel({x:b,z},a,z),1);
      assert.equal(passageLevel({x:a,z:z1+.8},b,z1+.8),undefined);
      assert.ok(Math.abs(commonsHeight(a,z,1)-commonsHeight(b,z,2))<.02);
    }
  }
});
