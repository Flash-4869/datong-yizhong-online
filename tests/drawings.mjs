import {floorOf} from '../web/buildings/staircases.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {build,render} from '../web/drawings/atlas.js';
import {sections,buildings,plates,pick,readAddress,address,locate} from '../web/drawings/catalog.js';
import {project} from '../web/drawings/sheet.js';
import {Drawing} from '../web/drawings/pen.js';
import {levels,desks,classrooms,roomView,stairView,schoolPath} from '../web/classroom-layout.js';
import {insideCommons,commonsPath} from '../web/commons-layout.js';
import {landmarks,footprint,teachingBays} from '../web/landmarks.js';
import {walkingStarts} from '../web/entry-layout.js';
import {wingStops,wingAreas} from '../web/wing-plan.js';
import {diningShell,southFront,westGate,westPass,onWestRoad} from '../web/dining-plan.js';
import {facadeObstacle,floorHeight} from '../web/facades.js';

test('site index covers every building and all projected roofs, with stable floor links',()=>{
  const {markup}=render(pick('site'));
  assert.deepEqual(sections.map(s=>s[1]),['G','A','B','C','D']);
  assert.equal(buildings.length,18);
  assert.equal(plates.length,49);
  assert.equal(new Set(plates.map(p=>p.no)).size,plates.length);
  assert.equal(new Set(plates.map(address)).size,plates.length);
  for(const plate of plates){
    assert.equal(readAddress(address(plate)),plate);
    if(plate.id==='site')continue;
    assert.ok(markup.includes('data-open="'+plate.id+'"'),plate.name);
    assert.ok(markup.includes(plate.name));
    assert.ok(markup.includes(plate.no)||plate.tabs.length>2);
  }
  assert.equal(readAddress('?drawings'),plates[0]);
  assert.equal(readAddress('?drawings=unknown&floor=4'),plates[0]);
  assert.equal(readAddress('?drawings=canteen&floor=3'),pick('canteen',1));
  assert.equal(pick('teaching').tabs.length,levels.length);
  assert.ok(!markup.includes('data-open="undefined"'));
  const targets=[...markup.matchAll(/data-open="([\w-]+)" data-index="(\d+)"/g)];
  assert.ok(targets.length>=footprint.length+teachingBays.length+buildings.length-1);
  for(const [,id,i] of targets)assert.ok(plates.some(p=>p.id===id&&p.index===+i),id);
});

test('self-contained A3 sheets have unique local SVG references and dimension chains at their stated scale',()=>{
  const ids=new Set();
  for(const pl of plates){
    const p=build(pl),{markup,ratio,area,details}=render(pl);
    assert.match(markup,/width="420mm" height="297mm" viewBox="0 0 1680 1188"/);
    assert.doesNotMatch(markup,/NaN|undefined|Infinity|@-|<script|<image|<foreignObject|href="[^#]/);
    assert.ok(markup.includes(pl.caption)&&markup.includes('模型示意 · 不作施工依据'));
    assert.ok(markup.includes('1:'+ratio+'<'));
    const refs=new Set();
    for(const [,id] of markup.matchAll(/ id="([^"]+)"/g)){
      assert.ok(id.startsWith(pl.no+'-')&&!ids.has(id),id);
      refs.add(id);ids.add(id);
    }
    for(const [,ref] of markup.matchAll(/(?:href="#|url\(#)([\w-]+)/g))assert.ok(refs.has(ref),ref);
    const v=project(p);
    const [x,y,r,b]=v.bounds;
    assert.ok(x>=90&&y>=160&&r<=1600&&b<961,pl.no);
    assert.ok(area[0]<x&&area[1]<y&&area[2]>r&&area[3]>b,pl.no);
    if(p.site)continue;
    assert.ok(y-86>130&&b+60<(v.wide?672:981),pl.no);
    assert.ok(x-86>32&&r+60<(v.wide?1648:1113),pl.no);
    assert.equal(details.length,v.wide?2:p.details.length);
    assert.ok(details.length>=1);
    assert.ok(p.details.every(([,x,z,s])=>Number.isFinite(x+z)&&s>0&&s<ratio));
    assert.match(markup,/data-open="site"/);
    for(const [values,pixels] of [[v.u,v.w],[v.v,v.h]]){
      const total=Math.round((values.at(-1)-values[0])*1000);
      assert.ok(markup.includes('>'+total+'</text>'),pl.no+' '+total);
      assert.ok(Math.abs(pixels*ratio/4-total)<=1,pl.no);
      for(let i=1;i<values.length;i++){
        assert.ok((values[i]-values[i-1])*v.s>31,'overlapping axes '+pl.no);
      }
    }
  }
});

test('plans reuse the school rooms, public seating and confirmed entrances',()=>{
  let count=0;
  for(const n of levels){
    const p=build(pick('teaching',n));
    const rooms=p.labels.filter(x=>x.name.endsWith('教室'));
    const expected=classrooms.filter(b=>b.level===n);
    assert.deepEqual(rooms.map(r=>r.x),expected.map(r=>r.x));
    assert.equal(p.layers.seat.length,expected.length*desks.length);
    assert.equal(p.labels.some(x=>x.name==='玻璃窗'),n>=4);
    assert.equal(p.labels.some(x=>x.name==='外侧显示屏'),n===3);
    count+=rooms.length;
  }
  assert.equal(count,40);
  assert.equal(build(pick('classroom')).layers.seat.length,desks.length);
  assert.equal(build(pick('track',2)).layers.seat.length,270);
  assert.equal(build(pick('hall')).layers.seat.length,192);
  assert.equal(build(pick('canteen')).entry.find(e=>e.axis==='z').x,diningShell.x);
  assert.equal(build(pick('canteen')).entry.find(e=>e.axis==='z').z,southFront);
  const gate=build(pick('gate',2)).entry.find(e=>e.axis==='x');
  assert.deepEqual([gate.x,gate.z],[westGate.x,westGate.z]);
  const testWall=new Drawing();
  testWall.glazedDoors('z',8,0,10,[-2,2],2);
  assert.equal(testWall.layers.arch.length,4);
  assert.equal(testWall.layers.glass.length,9);
  assert.ok(testWall.layers.glass.every(s=>/M(?:-5|-1|3) [\d.]+L(?:-3|1|5) /.test(s)));
});

test('wing doors match the floor cells, with no glazing across a doorway or stair opening',()=>{
  class Survey extends Drawing{
    cuts=[];
    opening(axis,line,at,width,kind='door',...rest){
      this.cuts.push({axis,line,at,width,kind});
      super.opening(axis,line,at,width,kind,...rest);
    }
  }
  const data=new Map();
  for(const pl of plates){
    const {cuts}=build(pl,new Survey());
    const glass=cuts.filter(d=>d.kind==='glass'),gaps=cuts.filter(d=>d.kind!=='glass');
    for(const c of gaps){
      const blocked=glass.some(d=>d.axis===c.axis&&Math.abs(c.line-d.line)<.09&&
        Math.abs(c.at-d.at)<(c.width+d.width)/2-.08);
      assert.ok(!blocked,pl.no+' '+c.line+' '+c.at);
    }
    data.set(pl.no,gaps);
  }
  for(const r of wingAreas){
    for(const d of r.doors){
      const id=r.zone==='hall'&&r.z0>71?'annex':r.zone==='boshi'&&r.z1< -79?'boshi-north':r.zone;
      const sheet=pick(id,['hall','gate'].includes(id)?1:floorOf(r.zone,d.level));
      const passage=data.get(sheet.no).some(c=>c.axis===d.axis&&Math.abs(c.line-d.line)<.01&&
        Math.abs(c.at-d.at)<.01&&Math.abs(c.width-d.width)<.01);
      assert.ok(passage,sheet.no+' '+r.name);
    }
  }
});

test('walk links use reachable room poses and the correct internal floor convention',()=>{
  for(const pl of plates){
    const args=new URLSearchParams(locate(pl)),id=args.get('start');
    if(pl.id==='site'){
      assert.equal(args.get('mode'),'simple');
      assert.equal(id,'overview');continue;
    }
    assert.equal(args.get('mode'),'real');
    assert.ok(id==='classroom'||landmarks.some(b=>b.id===id),id);
    if(id==='classroom'){
      const n=+args.get('floor');
      assert.equal(n,pl.id==='teaching'?pl.index:2);
      const pose=args.has('stairs')?stairView(n,args.get('stairs')):roomView(n,args.get('room'));
      assert.equal(schoolPath(pose.x,pose.z,n),true,pl.no);
      continue;
    }
    let pose;
    if(args.has('via')){
      const stop=walkingStarts(id).concat(wingStops[id]??[]).find(s=>s.id===args.get('via'));
      assert.ok(stop,pl.no);
      pose=stop.view;
    }else if(args.has('v')){
      const [yaw,pitch,fov,x,y,z]=args.get('v').split(',').map(Number);
      assert.ok(Number.isFinite(yaw+pitch+fov+x+y+z));
      pose={x,z,level:Number(args.get('floor')||2)};
    }else{
      assert.ok(['gate','track','court','tennis','bike'].includes(id),pl.no);
      continue;
    }
    const {x,z,level=2}=pose;
    if(pl.id==='gate')assert.ok(x<westGate.x&&onWestRoad(x,z)&&westPass(westGate.x,z));
    else if(pl.id==='track')assert.ok(!facadeObstacle(x,z)&&floorHeight(x,z)>0);
    else{
      assert.equal(insideCommons(x,z,level),id,pl.no);
      assert.ok(commonsPath(x,z,level),pl.no);
      if(['library','corridor','canteen','boshi','dorm-south','dorm-north'].includes(id)&&pl.id!=='bridge')
        assert.equal(floorOf(id,level),pl.index,pl.no);
    }
  }
});
