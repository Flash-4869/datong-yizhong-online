import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../web/three.js';
import {addClassroom} from '../web/classroom.js';
import {addCommons} from '../web/commons.js';
import {interiorStream} from '../web/interior-stream.js';
import {depthChecks} from '../web/ground-visibility.js';
import {interiorView,publicSight,approachDistance} from '../web/interior-visibility.js';
import {classrooms,entryView,hallView,roomView,stairView} from '../web/classroom-layout.js';
import {canteen,library,roomVisits} from '../web/commons-layout.js';
import {buildings} from '../web/indoor-plan.js';
import {walkingStarts} from '../web/entry-layout.js';
import {staircases} from '../web/buildings/staircases.js';
import {wingGroups,wingStops} from '../web/wing-plan.js';
import {fitWeather} from '../web/patina.js';
import {interiorState,roomSetting} from '../web/indoor-routine.js';

const at=({x,z,level})=>interiorView(x,z,level);
test('visibility honours both entries, upper glazing, 40 classrooms and public walks',()=>{
  for(const r of classrooms)assert.equal(at(roomView(r.level,r.id)).zone,'teaching');
  for(const view of [hallView(4),hallView(5),stairView()]){
    assert.ok(at(view).teaching);
    assert.ok(publicSight(at(view),'corridor','bridge'));
    assert.ok(publicSight(at(view),'library','main'));
    assert.ok(publicSight(at(view),'hall','main'));
  }
  assert.ok(!at(entryView(false)).teaching);
  assert.ok(!at(entryView(true)).teaching);
  const gate=interiorView(-16,164.5);
  assert.ok(!publicSight(gate,'boshi','main'));
  assert.ok(publicSight(gate,'corridor','bridge'));
  let entrances=0;
  for(const [zone,views] of Object.entries(roomVisits)){
    const target=[library,canteen,...buildings].find(r=>r.id===zone);
    for(const [i,view] of views.entries()){
      assert.equal(at(view).zone,zone);
      assert.ok(publicSight(at(view),zone,'main'));
      assert.equal(approachDistance(view.x,view.z,target,zone==='canteen'&&i===3?'upper':'main'),0);
    }
    for(const {view} of walkingStarts(zone)){
      assert.ok(publicSight(at(view),zone,'foyer'));
      entrances++;
    }
  }
  assert.equal(entrances,17);
});

function idleBrowser(t,fallback=false){
  const queue=new Map(),stub=new Proxy({},{get:(_,k)=>k==='measureText'?()=>({width:100}):()=>stub});
  let ticket=0;
  const enqueue=cb=>{queue.set(++ticket,cb);return ticket},cancel=key=>queue.delete(key);
  const polyfills={window:{},document:{createElement:()=>({getContext:()=>stub})},
    requestIdleCallback:fallback?undefined:enqueue,cancelIdleCallback:fallback?undefined:cancel};
  if(fallback){
    t.mock.method(globalThis,'setTimeout',enqueue);
    t.mock.method(globalThis,'clearTimeout',cancel);
  }
  for(const [name,value] of Object.entries(polyfills)){
    const old=Object.getOwnPropertyDescriptor(globalThis,name);
    Object.defineProperty(globalThis,name,{configurable:true,value});
    t.after(()=>{if(old)Object.defineProperty(globalThis,name,old);else delete globalThis[name]});
  }
  return {queue,drain(){
    while(queue.size){
      const [id,work]=queue.entries().next().value;
      queue.delete(id);
      assert.ok(id<3000,'queue must settle');
      work(fallback?undefined:{timeRemaining:()=>4});
    }
  }};
}
test('the timer fallback prioritises nearby rooms and cancels work when leaving',t=>{
  const {queue,drain}=idleBrowser(t,true),stream=interiorStream(),built=[];
  const room=name=>stream.register(new T.Group(),()=>built.push(name));
  const far=room('far'),near=room('near'),behind=room('behind');
  far(false,24);behind(false,8);near(false,3);
  stream.schedule();stream.schedule();
  assert.equal(queue.size,1);
  stream.pause(true);
  assert.equal(queue.size,0);
  stream.pause(false);
  behind(false);
  stream.schedule();drain();
  assert.deepEqual(built,['near','far']);
  behind(true);near(true);near(false);near(true);
  stream.schedule();
  assert.equal(queue.size,0);
  assert.deepEqual(built,['near','far','behind']);
});
function painted(group){
  group.traverse(o=>{
    if(!o.material?.map?.isCanvasTexture)return;
    assert.ok(o.material.visible&&o.material.map.image?.width>0,group.name);
  });
}
test('approach, stairs, direct links and revisits share furniture, weather and light',t=>{
  const {queue,drain}=idleBrowser(t),root=new T.Group(),warmed=new Set();
  const stream=interiorStream({initTexture(map){
    assert.ok(map.image?.width>0);
    assert.ok(!warmed.has(map));
    warmed.add(map);
  }});
  const school=addCommons(root,addClassroom(root,stream),stream);
  const weather=fitWeather(root,new T.Texture(),stream);
  const rooms=root.children[0].children.filter(g=>g.userData.classroom);
  assert.equal(rooms.length,40);
  assert.equal(stream.tracks.length,rooms.length+root.children.filter(g=>g.name!=='楼层外窗 · 远景').length-1);
  const focus=({x,z,level})=>school.focus(x,z,level);
  const detailed=()=>rooms.filter(r=>r.children[0].children.length);
  const dining=root.children.filter(g=>/^学生食堂 · [12]F /.test(g.name));
  const wings=wingGroups.map(w=>root.children.find(g=>g.name===w.name));
  assert.equal(wings.length,70);
  const distant=root.children.find(g=>g.name==='楼层外窗 · 远景');
  assert.ok(distant.children.length>30);
  assert.ok(distant.children.every(group=>group.children.every(o=>o.isInstancedMesh)));
  assert.equal(dining.length,5);
  function update(minute){
    const state={hour:minute/60,season:{midnight:Date.UTC(2026,11,22,16),uniform:'winter'},
      sun:{elevation:minute<1040?24:-15},sky:{clouds:.04}};
    weather(state.sky,1);
    school.update(state.hour,1,state.sky,state);
    return roomSetting('teaching',interiorState(state)).props;
  }
  const night=update(1350);
  school.focus(-16,164.5);
  assert.equal(detailed().length,0);
  assert.ok(dining.every(g=>!g.children.length&&!g.visible));
  assert.ok(wings.every(g=>!g.children.length&&!g.visible));
  assert.ok(rooms.every(r=>r.visible&&!r.children[0].visible&&r.children[1].visible));
  assert.ok(root.children.slice(1).some(g=>!g.children.length));
  assert.equal(queue.size,1);
  stream.pause(true);
  assert.equal(queue.size,0);
  stream.pause(false);
  school.focus(5.7,86,2);
  drain();
  assert.ok(detailed().length>0&&detailed().length<40);
  assert.ok(detailed().every(r=>r.name.startsWith('教室 2')&&!r.children[0].visible));
  assert.ok(warmed.size);
  focus(stairView(2));drain();
  for(const level of [1,2,3])assert.ok(detailed().some(r=>r.name.startsWith('教室 '+level)));
  assert.equal(rooms.filter(r=>r.visible).length,8);
  const direct=roomView(5,'W4');
  assert.ok(focus(direct));
  const room=rooms.find(g=>g.name==='教室 5W4'),near=room.children[0];
  assert.ok(near.visible&&!room.children[1].visible);
  painted(near);
  const children=near.children.slice();
  function checkProps(props){
    const staged=children.filter(o=>o.userData.staging&&o.userData.staging!=='chairs');
    assert.ok(staged.length);
    for(const o of staged)assert.equal(o.visible,props[o.userData.staging]);
  }
  checkProps(night);
  checkProps(update(500));
  school.shadowDrawn();
  assert.ok(!focus(direct));
  // Returning to a room still present in the shadow map does not redraw it.
  assert.ok(!focus(stairView(5)));
  assert.ok(!focus(direct));
  assert.deepEqual(near.children,children);
  const lib=root.children.find(g=>g.name.startsWith('图书馆 · 二层'));
  focus(roomVisits.library[1]);
  assert.ok(lib.visible&&lib.children.length>0);
  painted(lib);
  assert.ok(lib.children.some(m=>m.material.defines?.LIBRARY_GLASS));
  // An exterior eye can see through both rows of windows. Inside, avoid
  // drawing the sectors on the other floor except at the staircase.
  focus(walkingStarts('canteen')[1].view);drain();
  assert.ok(dining.every(g=>g.visible&&g.children.length));
  const built=dining.map(g=>g.children.slice());
  for(const level of [1,2]){
    school.focus(-130,4.1,level);
    for(const group of dining)assert.equal(group.visible,group.name.includes(level+'F '));
  }
  focus(roomVisits.canteen[2]);
  assert.ok(dining.every(g=>g.visible));
  for(const [i,group] of dining.entries())assert.deepEqual(group.children,built[i]);
  // Direct arrivals must see the local room before idle time is available.
  // Checking all groups at their doors covers wings without a guide button.
  for(const [i,sector] of wingGroups.entries()){
    const {line,axis,at,level}=sector.rooms[0].doors[0];
    school.focus(axis==='x'?line:at,axis==='x'?at:line,level);
    const group=wings[i];
    assert.ok(group.visible&&group.children.length,sector.name);
    painted(group);
  }
  // Interior decks hide the opposite floor only away from flights.
  const decks=zone=>[...new Set(wingGroups.filter((w,i)=>
    w.zone===zone&&!w.stair&&wings[i].visible).map(g=>g.level))].sort();
  for(const zone of ['library','corridor']){
    for(const level of [1,2]){
      const {view}=wingStops[zone].find(s=>s.view.level===level);
      focus(view);
      assert.deepEqual(decks(zone),[level]);
    }
  }
  for(const [zone,x,z,level] of [['library',-149,132.54,1],['library',-142.64,132.12,2],
    ['library',-112.82,97.485,1],['corridor',.51,28,1],
    ['library',-102.165,107.81,2],['corridor',-13.15,15,2]]){
    school.focus(x,z,level);
    assert.deepEqual(decks(zone),[1,2],zone+' '+[x,z]);
  }
  // The whole turn must show the same storeys on both sides of the
  // centre rail. All the other high windows keep their distant shell.
  for(const t of staircases){
    for(let n=t.level;n<t.last;n++){
      for(const side of [-1,1]){
        school.focus(t.center+side*.6,t.line+t.dir*(t.turn+.58),side<0?n:n+1);
        assert.deepEqual(decks(t.zone),[n,n+1],t.name+' at '+n);
        for(const shell of distant.children){
          const detail=wings.find(g=>shell.name===g.name+' · 外窗远景');
          assert.equal(shell.visible,!detail.visible);
        }
      }
    }
  }
  const snapshots=wings.map(g=>g.children.slice());
  school.focus(-16,164.5);
  assert.ok(wings.every(g=>!g.visible));
  for(const [zone,stops] of Object.entries(wingStops))for(const {view} of stops){
    focus(view);
    assert.equal(at(view).zone,zone);
    assert.ok(wingGroups.some((w,i)=>w.zone===zone&&wings[i].visible));
  }
  drain();
  for(const [i,g] of wings.entries())assert.deepEqual(g.children,snapshots[i]);
  for(const {id,level,code} of classrooms){
    focus(roomView(level,id));
    const group=rooms.find(g=>g.name==='教室 '+code);
    const [detail,far]=group.children;
    assert.ok(group.visible&&detail.visible&&!far.visible);
    assert.equal(detail.children.filter(m=>m.userData.classCard===code).length,1);
    painted(detail);
  }
  assert.equal(detailed().length,40);
  assert.deepEqual(near.children,children);
  stream.pause(true);
});

test('depth queries never wait, and they restore the scene before shadow and reflection draws',()=>{
  assert.equal(depthChecks({},[]),null);
  let ready=false,hit=false,active=false,reads=0,restoreContext;
  const gl={ANY_SAMPLES_PASSED_CONSERVATIVE:1,QUERY_RESULT_AVAILABLE:2,QUERY_RESULT:3,
    createQuery:()=>({}),beginQuery(){assert.ok(!active);active=true},endQuery(){active=false},
    getQueryParameter(q,property){
      if(property===2)return ready;
      assert.ok(ready);reads++;return hit;
    }};
  const renderer={getContext:()=>gl,shadowMap:{needsUpdate:false},autoClear:true,
    domElement:{addEventListener(event,fn){assert.equal(event,'webglcontextrestored');restoreContext=fn}},
    render(scene,cam){
      assert.equal(this.autoClear,false);
      for(const m of scene.children)if(m.visible){
        assert.equal(m.material.colorWrite,false);
        assert.equal(m.material.depthWrite,false);
        m.onBeforeRender(this,scene,cam);
        m.onAfterRender();
      }
    }};
  const group=new T.Group(),cam=new T.PerspectiveCamera(70,1,.16,900);
  group.add(new T.Mesh(new T.BoxGeometry()));
  group.position.z=-10;
  cam.position.y=1.65;
  const depth=depthChecks(renderer,[{group}]);
  function frame(ground,room){
    cam.updateMatrixWorld();
    assert.equal(depth.start(cam,true),ground);
    const test=depth.mask(cam);
    assert.equal(group.visible,room);
    depth.restore();
    assert.ok(group.visible);
    if(test)depth.test(cam);
    assert.ok(renderer.autoClear&&!active);
  }
  frame(true,true);
  frame(true,true);
  assert.equal(reads,0);
  ready=true;
  frame(false,false);
  renderer.shadowMap.needsUpdate=true;
  frame(false,true);
  renderer.shadowMap.needsUpdate=false;
  cam.position.x=1;
  frame(true,true);
  hit=true;
  frame(true,true);
  hit=false;
  cam.fov=60;cam.updateProjectionMatrix();
  frame(true,true);
  cam.rotation.y=.25;
  frame(true,true);
  frame(false,false);
  restoreContext();
  frame(true,true);
  assert.ok(depth.start(cam,false));
  renderer.render=()=>{throw Error('lost')};
  assert.throws(()=>depth.test(cam),/lost/);
  assert.ok(renderer.autoClear);
});
