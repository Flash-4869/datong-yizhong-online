import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../web/three.js';
import {mirrorState,reflectedCamera,cameraPass} from '../web/optics.js';
import {lawn,crownTips} from '../web/understory.js';
import {seasonAt} from '../web/seasons.js';
import {snowExample} from '../web/snow.js';
import {readUpdates,validateUpdates} from '../scripts/updates.mjs';
import {replay} from '../web/updates.js';
import {landmarks} from '../web/landmarks.js';
import {facadeObstacle} from '../web/facades.js';

const row=readUpdates().find(entry=>entry.lighting?.views.some(v=>v.image==='light-melt'));
const {views}=row.lighting;
const fixture=()=>new T.PerspectiveCamera(61,1.6,.16,1800);

test('virtual eye agrees with the real one at water level and clips the underside of the road',()=>{
  const eye=fixture(),image=fixture(),matrix=new T.Matrix4();
  for(const [x,z,yaw,pitch] of [[-93,74,0,.04],[-25.5,96,.304,.24],[14.5,42.92,-1.613,-.26]]){
    eye.position.set(x,1.65,z);
    eye.rotation.set(pitch,-yaw,.017,'YXZ');eye.updateMatrixWorld();
    assert(reflectedCamera(eye,image,matrix));
    assert(Math.abs(image.position.y+1.56)<1e-7);
    const world=new T.Vector3(x+Math.sin(yaw)*8,.045,z-Math.cos(yaw)*8);
    const a=world.clone().project(eye),b=world.clone().applyMatrix4(matrix);
    // Both the view direction and the up vector are reflected in Y. Rebuilding
    // a right-handed camera reverses the horizontal axis in the mirror texture.
    assert(Math.abs(a.x+b.x)<1e-6);
    assert(Math.abs(a.y-b.y)<1e-6);
    assert(Math.abs(world.clone().setY(.105).project(image).z+1)<1e-6);
    assert(world.clone().setY(.02).project(image).z< -1);
    assert(world.clone().setY(1).project(image).z> -1);
  }
  eye.rotation.set(Math.PI/2-.001,0,0);
  assert.equal(reflectedCamera(eye,image,matrix),false);
});

test('reflections sample only a finished mirror pass, including melt after precipitation stops',()=>{
  const eye=fixture(),scene=new T.Scene(),water=mirrorState();
  eye.position.set(-93,1.65,74);
  for(const lightweight of [true,false]){
    let mirror=0,target;
    const renderer={extensions:{has:()=>!lightweight},setRenderTarget(t){target=t},render(s,cam){
      if(s!==scene)return;
      if(cam!==eye){
        assert.equal(water.waterView.value,null);
        assert.equal(water.waterReady.value,0);
        mirror++;
      }else assert.notEqual(water.waterView.value,target.texture);
    }};
    const draw=cameraPass(renderer,lightweight,water);
    for(const [i,sky] of [{},{rain:.62},{cover:snowExample(9).cover},{cover:snowExample(0).cover},{}].entries()){
      const wet=i===1||i===2;
      draw(scene,eye,{sky:{clouds:.1,...sky},sun:{east:0,up:.71,south:.7,elevation:45}},1,950-i,620);
      assert.equal(target,null);
      assert.equal(water.waterReady.value,Number(wet));
      assert.equal(water.waterRain.value,sky.rain||0);
      assert.equal(!!water.waterView.value,wet);
    }
    assert.equal(mirror,2);
  }
});

test('grass grows on the original triangles and drops below snow. Deciduous sprays return in spring',()=>{
  const scene=new T.Scene(),model=new T.Group(),branches=new T.Group();
  const g=new T.PlaneGeometry(8,8).rotateX(-Math.PI/2);
  model.add(new T.Mesh(g,new T.MeshStandardMaterial({name:'grass'})));
  const limbs=new T.InstancedMesh(g,new T.MeshBasicMaterial(),180);
  for(let i=0;i<limbs.count;i++)limbs.setMatrixAt(i,new T.Matrix4().makeScale(.01,.31,.01).setPosition(-1,4,i*.02));
  branches.add(limbs);
  const grass=lawn(scene,model,false),tips=crownTips(scene,branches,false);
  const camera=new T.Vector3(0,1.65,0);
  for(const season of ['summer','winter','spring']){
    const state=seasonAt(Date.UTC(2026,11,23),season);
    const winter=season==='winter',sky=winter?snowExample(0):{};
    grass(camera,0,sky,state);tips(camera,0,sky,state);
    const visible=prefix=>scene.children.some(o=>o.visible&&o.name.startsWith(prefix));
    assert.equal(visible('草坪'),!winter);
    assert.equal(visible('树冠'),!winter);
  }
});

function verifyPairs(row,count,width=1920,height=1200){
  const {views}=row.lighting;
  assert.equal(views.length,count);
  assert.equal(new Set(views.map(v=>v.image)).size,count);
  validateUpdates([row]);
  for(const view of views){
    const {place,camera,image}=view;
    const args=new URLSearchParams(replay(view));
    assert.equal(args.get('mode'),'real');
    assert.equal(args.get('start'),place);
    assert(landmarks.some(p=>p.id===place));
    assert.deepEqual(args.get('v').split(',').map(Number),camera);
    assert(!facadeObstacle(camera[3],camera[5]));
    assert.equal(camera[4],1.65);
    for(const k of ['season','weather','hour','snowHour','floor'])assert.equal(args.get(k),view[k]===undefined?null:String(view[k]));
    const [a,b]=['before','after'].map(s=>readFileSync(new URL('../web/updates/'+image+'-'+s+'.jpg',import.meta.url)));
    assert(!a.equals(b));
    for(const jpg of [a,b]){
      const i=jpg.indexOf(Buffer.from([0xff,0xc0]));
      assert(i>0);
      assert.equal(jpg.readUInt16BE(i+5),height);assert.equal(jpg.readUInt16BE(i+7),width);
    }
  }
}

test('seven dining and west gate comparisons replay on the correct floor',()=>{
  const entry=readUpdates().find(row=>row.lighting?.views.some(v=>v.image==='meal-south'));
  verifyPairs(entry,7,1600,1000);
});

test('twelve detail pairs preserve each walkable viewpoint and its local clock',()=>{
  const detail=readUpdates().find(entry=>entry.lighting?.views.some(v=>v.image==='detail-room'));
  verifyPairs(detail,12);
  for(const id of ['library','canteen']){
    for(const n of [0,1]){
      const jpg=readFileSync(new URL('../web/thumb/'+id+'-inside-'+n+'.jpg',import.meta.url));
      const i=jpg.indexOf(Buffer.from([0xff,0xc0]));
      assert(i>0);
      assert.equal(jpg.readUInt16BE(i+5),400);
      assert.equal(jpg.readUInt16BE(i+7),640);
    }
  }
});

test('eight independent image pairs carry a valid fixed weather and walkable camera into the replay',()=>{
  verifyPairs(row,8);
  const [fresh,melt]=['light-snow','light-melt'].map(id=>views.find(v=>v.image===id));
  assert.deepEqual(fresh.camera,melt.camera);
  assert.equal(fresh.hour,melt.hour);
  assert(fresh.snowHour<melt.snowHour);
  for(const props of [{hour:NaN},{weather:'auto'},{season:'default'},{snowHour:25},{photo:'x'}]){
    const bad=structuredClone(row);
    Object.assign(bad.lighting.views[0],props);
    assert.throws(()=>validateUpdates([bad]));
  }
});

test('campus day keeps the selected moment and camera in every comparison link',()=>{
  const row=readUpdates().find(entry=>entry.lighting?.views.some(v=>v.image==='day-lesson'));
  verifyPairs(row,12);
  const keys=new Set();
  for(const v of row.lighting.views){
    const q=new URLSearchParams(replay(v));
    assert.equal(q.get('moment'),v.moment);
    assert.equal(q.get('angle'),v.angle??null);
    keys.add(v.moment+'/'+(v.angle||'first'));
    if(!v.angle){
      const photo=readFileSync(new URL('../web/thumb/'+v.image+'.jpg',import.meta.url));
      assert.equal(photo.readUInt16BE(0),0xffd8);
    }
  }
  assert.equal(keys.size,12);
  for(const props of [{angle:'third'},{moment:'bad'},{hour:2}]){
    const bad=structuredClone(row);
    Object.assign(bad.lighting.views[0],props);
    assert.throws(()=>validateUpdates([bad]),/校园一日/);
  }
});

test('eleven indoor comparisons use full-size distinct frames at the same viewpoint',()=>{
  const entry=readUpdates().find(row=>row.lighting?.views.some(v=>v.image==='rooms-meals'));
  verifyPairs(entry,11);
});

test('indoor time comparisons keep their school-day context and the same back-door camera',()=>{
  const row=readUpdates().find(r=>r.lighting?.views.some(v=>v.image==='study-review'));
  verifyPairs(row,16);
  const byImage=new Map(row.lighting.views.map(v=>[v.image,v]));
  const door=byImage.get('study-lesson');
  for(const image of ['study-lesson','study-break','study-review','study-quiet']){
    const other=byImage.get(image);
    for(const field of ['season','weather','camera'])assert.deepEqual(other[field],door[field]);
  }
  for(const view of row.lighting.views){
    const p=new URLSearchParams(replay(view));
    if(view.moment){
      assert.equal(p.get('moment'),view.moment);
      assert(!p.has('school'));
    }else assert.equal(p.get('school'),'sample');
  }
  for(const key of ['actual','sample']){
    const changed=structuredClone(row);
    changed.lighting.views[0].school=key;
    assert.throws(()=>validateUpdates([changed]),/作息回放/);
  }
});
