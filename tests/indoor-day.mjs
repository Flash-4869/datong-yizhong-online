import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../web/three.js';
import {classroomProfile,interiorState,roomSetting} from '../web/indoor-routine.js';
import {classrooms,desks,levels,baseBay,roomStart,furniture} from '../web/classroom-layout.js';
import {subjects} from '../web/classroom-art.js';
import {addClassroom} from '../web/classroom.js';
import {addCommons} from '../web/commons.js';
import {roomField} from '../web/indoor-light.js';
import {mirrorEye,classroomMirror} from '../web/window-light.js';
import {schoolDay,moments} from '../web/school-day.js';
import {replay} from '../web/updates.js';

const climate=(minute,options={})=>({
  hour:minute/60,season:{midnight:Date.UTC(2026,11,22,16),uniform:'winter'},
  sun:{elevation:minute<460||minute>1040?-15:24},sky:{clouds:.04},...options
});
const at=(zone,minute,options)=>roomSetting(zone,interiorState(climate(minute,options)));
const close=(a,b,t=1e-6)=>assert.ok(Math.abs(a-b)<t,a+' vs '+b);

test('the 40 room identities keep paired desks, original walking lanes and eight topics per floor',()=>{
  const all=classrooms.map(classroomProfile);
  for(const key of ['id','stamp','seats'])assert.equal(new Set(all.map(a=>String(a[key]))).size,40);
  assert.equal(subjects.length,8);
  for(const n of levels){
    const floor=classrooms.filter(r=>r.level===n);
    assert.equal(new Set(floor.map(r=>classroomProfile(r).subject)).size,8);
  }
  for(const room of classrooms){
    const a=classroomProfile(room);
    assert.deepEqual(classroomProfile({...room}),a);
    assert.deepEqual(a.seats.toSorted((x,y)=>x-y),desks.map((_,i)=>i));
    for(let i=0;i<36;i+=2){
      assert.equal(a.seats[i]%2,0);
      assert.equal(a.seats[i+1],a.seats[i]+1);
      const [l,r]=[desks[a.seats[i]],desks[a.seats[i+1]]];
      assert.equal(l.x,r.x);close(r.z-l.z,.65);
    }
  }
  assert.equal(classroomProfile({...baseBay,level:2}).subject,0);
});

test('pupils, props and lamps use the same minute including holidays, backward jumps and sample days',()=>{
  for(const options of [{},{season:{midnight:Date.UTC(2026,11,26,16)}},
    {season:{midnight:Date.UTC(2026,6,21,16)}},{exampleDay:true}]){
    for(let i=1440;i>=0;i--){
      const state=interiorState(climate(i,options));
      const {phase,meal}=schoolDay(climate(i,options));
      assert.equal(state.phase,phase);
      const {props}=roomSetting('teaching',state);
      for(const pair of [['writing','review','erasing','wiped'],['reading','shelved'],['study','packed'],
        ['meal','shutters'],['bedding','folded'],['practical','standby'],['idle','match']]){
        assert.equal(pair.filter(k=>props[k]).length,1,phase+' at '+i+' / '+pair);
      }
      assert.equal(props.meal,meal);
      if(phase==='free')assert.ok(!props.packed&&props.review);
      if(phase==='quiet')assert.ok(props.packed&&props.wiped&&!props.meal);
    }
  }
  for(const m of moments){
    const scene=interiorState(climate(1320,{moment:m.id}));
    assert.equal(scene.minute,m.minute);
    assert.equal(scene.phase,m.id);
  }
  assert.ok(at('canteen',709).props.shutters&&at('canteen',710).props.meal&&at('canteen',760).props.shutters);
  assert.ok(at('canteen',1080).props.meal&&at('canteen',1120).props.shutters);
  assert.ok(at('teaching',1180).ceiling>at('teaching',1350).ceiling);
  assert.ok(at('library',1180).task>.9&&at('library',1350).task===0);
  assert.ok(at('dorm-south',1350).props.bedding&&at('dorm-south',780).props.folded);
  assert.ok(at('teaching',500,{sky:{clouds:1}}).ceiling>at('teaching',500).ceiling);
  const day=interiorState(climate(500));
  const rain=interiorState(climate(500,{sky:{clouds:1,rain:.55}}));
  const snow=interiorState(climate(500,{sky:{clouds:.04,cover:{grass:1}}}));
  assert.ok(day.direct>rain.direct&&rain.wet>0&&snow.daylight>day.daylight);
  assert.ok(day.frost>0);
  const url=replay({place:'teaching',camera:[0,0,65,0,1.65,0],hour:22,season:'winter',weather:'clear',school:'sample'});
  assert.equal(new URLSearchParams(url).get('school'),'sample');
});

test('mirrored viewpoints stay registered at the glass and cannot leak a render target or cast',()=>{
  const eye=new T.PerspectiveCamera(65,1.6,.05,600);
  const plane=68.871;
  const reflected=eye.clone(),project=new T.Matrix4();
  for(const yaw of [Math.PI,2.63,3.6]){
    eye.position.set(4,1.61,64.6);eye.rotation.set(-.078,yaw,.035,'YXZ');eye.updateMatrixWorld();
    assert.ok(mirrorEye(eye,plane,reflected,project));
    close(eye.position.z+reflected.position.z,2*plane);
    const point=new T.Vector3(5.4,1.25,plane);
    const a=point.clone().project(eye),b=point.clone().applyMatrix4(project);
    close(a.x,-b.x);close(a.y,b.y);
    assert.ok(point.clone().setZ(plane-.21).applyMatrix4(project).z>-1);
    assert.ok(point.clone().setZ(plane+.21).applyMatrix4(project).z< -1);
  }
  const mirror=classroomMirror(),room={group:new T.Group()},cast=new T.Group();
  const initial={};let active=initial,calls=0;
  const renderer={shadowMap:{needsUpdate:true},getRenderTarget:()=>active,setRenderTarget:t=>active=t,
    render(scene){calls++;assert.ok(scene.children.includes(room.group));assert.equal(mirror.map.value,null)}};
  mirror.capture(renderer,eye,room,cast,0,1080,720);
  assert.equal(calls,1);assert.equal(active,initial);assert.ok(mirror.map.value?.isTexture);
  assert.ok(renderer.shadowMap.needsUpdate);
  mirror.capture(renderer,eye,null,cast,0,1080,720);
  assert.equal(mirror.map.value,null);assert.equal(calls,1);
  eye.rotation.set(0,0,0);mirror.capture(renderer,eye,room,cast,0,1080,720);
  assert.equal(calls,1);
  eye.rotation.set(0,Math.PI,0);
  let temp;
  renderer.render=scene=>{temp=scene;throw Error('cancel')};
  assert.throws(()=>mirror.capture(renderer,eye,room,cast,0,900,650),/cancel/);
  assert.equal(temp.children.length,1);assert.equal(active,initial);assert.ok(renderer.shadowMap.needsUpdate);
});

test('the assembled school stages every near room and keeps world seats fixed across visits',()=>{
  // Exercise the real production builders without adding a native canvas or
  // GPU dependency to the test suite. Textures are checked in image reviews.
  const doc=globalThis.document;
  const stub=new Proxy({},{get:(_,k)=>k==='measureText'?()=>({width:100}):()=>stub});
  globalThis.document={createElement:()=>({getContext:()=>stub})};
  try{
    const root=new T.Group(),school=addCommons(root,addClassroom(root));
    const rooms=root.children[0].children.filter(r=>r.userData.classroom);
    assert.equal(rooms.length,40);
    const staged=[];
    root.traverse(o=>{if(o.userData.staging)staged.push(o)});
    const sample=rooms.find(r=>r.name==='教室 2E1');
    const field=roomField(sample,sample.children[0])().fixtureField.value.image.data;
    for(const channel of [0,1,2])assert.ok(field.some((v,i)=>i%4===channel&&v>50));
    const expected=new Set(['chairs',...Object.keys(at('teaching',500).props)]);
    assert.deepEqual(new Set(staged.map(o=>o.userData.staging)),expected);
    for(const minute of [500,605,726,930,1008,1180,1350,500]){
      const data=climate(minute);school.update(data.hour,1,data.sky,data);
      const {props}=at('teaching',minute);
      for(const obj of staged){
        const key=obj.userData.staging;
        if(key==='chairs')close(obj.position.x,props.packed?-.112:0);
        else assert.equal(obj.visible,props[key],key+' at '+minute);
      }
    }
    for(const group of rooms){
      const room=classrooms.find(r=>group.name==='教室 '+r.code);
      const x=room.dx+roomStart.x,z=room.dz+roomStart.z;
      school.focus(x,z,room.level);
      const [near,far]=group.children;
      assert.ok(near.visible&&!far.visible);
      assert.equal(near.children.filter(o=>o.userData.classCard===room.code).length,1);
      const tops=new Set(),chairs=new Set(),size=furniture;
      assert.equal(group.userData.classroom.furniture,size.model);
      const fans=near.children.filter(o=>o.geometry?.type==='LatheGeometry');
      assert.equal(fans.reduce((n,o)=>n+o.count,0),4,room.code);
      const blades=near.children.filter(o=>o.geometry?.type==='ExtrudeGeometry'&&!o.userData.slots&&
        o.material.userData.finish==='metal');
      assert.equal(blades.reduce((n,o)=>n+o.count,0),12,room.code);
      assert.equal(group.userData.classroom.subject,classroomProfile(room).subject);
      assert.deepEqual(group.userData.classroom.seats,classroomProfile(room).seats);
      for(const o of near.children){
        if(!o.userData.slots||o.material.userData.finish!=='wood')continue;
        o.userData.slots.forEach((slot,i)=>{
          const a=o.instanceMatrix.array,ix=i*16;
          if(o.userData.staging==='chairs'&&a[ix+13]<.5){
            if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
            const bounds=o.geometry.boundingBox;
            close(a[ix+13]+bounds.max.y,size.seat);
            close(bounds.max.z-bounds.min.z,size.width);
            close(bounds.max.x-bounds.min.x,size.length);
            close(a[ix+14],desks[slot].z,1e-5);
            chairs.add(slot);
          }
          // Both the bare slab and the thinner slab under a fabric cover
          // have the same finished height. Include the bevel in all bounds.
          if(slot<0||a[ix+13]<.74||a[ix+13]>.745)return;
          if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
          const bounds=o.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().fromArray(a,ix));
          close(bounds.max.x-bounds.min.x,size.depth,1e-5);
          close(bounds.max.z-bounds.min.z,size.top,1e-5);
          close(bounds.max.y+(a[ix+13]<.743?.006:0),size.height);
          close(a[ix+12],desks[slot].x,1e-5);
          close(a[ix+14],desks[slot].z,1e-5);
          tops.add(slot);
        });
      }
      assert.equal(tops.size,36,room.code);
      assert.deepEqual(chairs,tops,room.code);
    }
  }finally{
    if(doc===undefined)delete globalThis.document;else globalThis.document=doc;
  }
});
