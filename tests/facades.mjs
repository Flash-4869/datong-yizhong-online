import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../web/three.js';
import {alignSurfaces} from '../web/surfaces.js';
import {addLandscape} from '../web/landscape.js';
import {finishCampus} from '../web/finishes.js';
import {addArchitecture} from '../web/architecture.js';
import {prepareFacades,facadeObstacle,extraPlants} from '../web/facades.js';
import {landmarks} from '../web/landmarks.js';
import {readUpdates,validateUpdates} from '../scripts/updates.mjs';
const load=name=>readFileSync(new URL('../web/'+name,import.meta.url));

test('replacing west facades preserves the original AO stream, roofs and stairs',async()=>{
  const {scene}=await new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder).parseAsync(load('campus.glb').buffer,'');
  alignSurfaces(scene);
  addLandscape(scene);
  const meshes=[];
  scene.traverse(m=>{if(m.isMesh)meshes.push(m)});
  const before=meshes.map(m=>[m.geometry.attributes.position,m.geometry.index?.count]);
  const glazing=prepareFacades(scene);
  const keys=meshes.map(m=>m.material.name);
  for(const [i,m] of meshes.entries()){
    assert.equal(m.geometry.attributes.position,before[i][0]);
    if(['schoolbrick','stone','darkstone','gold','road','paving','grass'].includes(keys[i])){
      assert.equal(m.geometry.index?.count,before[i][1]);
    }
  }
  assert.equal(glazing.window.name,'window');
  assert.equal(glazing.road.name,'road');
  const old=meshes[keys.indexOf('window')];
  assert.ok(old.geometry.index.count<before[keys.indexOf('window')][1]);
  const sync=finishCampus(scene,{vertices:new Uint8Array(1211978),granite:new T.Texture(),
    maps:{granite:new T.Texture()},light:new T.Texture(),reflection:new T.Texture()});
  assert.equal(typeof sync,'function');
  const light=addArchitecture(scene,false,glazing);
  light(1);
  const find=name=>scene.getObjectByName(name+' · 近景构件');
  for(const name of ['食堂','宿舍南楼','宿舍北楼','演运中心']){
    const g=find(name);
    const windows=g.children.find(m=>m.material===glazing.window);
    assert.ok(windows);
    const {position,siteCavity}=windows.geometry.attributes;
    assert.equal(position.count,siteCavity.count);
    assert.ok([...position.array].every(Number.isFinite));
    const bounds=new T.Box3().setFromObject(g);
    assert.ok(bounds.max.y>10&&bounds.min.y>=-.1);
    if(name==='食堂'){
      // The ordinary side windows belong to two high storeys, not three classrooms.
      const heights=new Set();
      for(let i=0;i<position.count;i++)if(position.getX(i)<-155.9)heights.add(position.getY(i).toFixed(2));
      assert.deepEqual([...heights].sort(),['1.00','10.98','4.65','6.67']);
    }
    for(const part of g.children.filter(m=>m.isInstancedMesh)){
      assert.ok(part.count>0);
      assert.ok(part.instanceMatrix.array.every(Number.isFinite));
      if(part.name.endsWith('lamp'))assert.ok(part.material.emissiveIntensity>0);
    }
  }
  assert.equal(find('西侧校道').children.find(m=>m.material===glazing.road).geometry.attributes.siteCavity.count,58);
});

test('visitors can walk down the west road and approach the doors without entering the new posts',()=>{
  for(let z=-80;z<86;z+=.25)assert.equal(facadeObstacle(-93,z),false);
  for(const [x,z] of [[-100.93,-8.89],[-100.93,-17.31],[-131.64,-74.73],[-123.67,-125.35],[69.32,44.02],[69.32,59.28],[-90.48,57],[-97.54,31.9]]){
    assert.equal(facadeObstacle(x,z),true,[x,z].join(','));
  }
  for(const [x,z] of [[-101,-13.1],[69.32,51.65],[-127.75,-74.8],[-127.55,-125.4]]){
    assert.equal(facadeObstacle(x,z),false);
  }
  for(const [kind,x,,z] of extraPlants){
    if(kind==='broad'||kind==='tree')assert.equal(facadeObstacle(x,z),true);
  }
});

test('public source comparisons have valid first-person viewpoints and stay separate from private contributions',()=>{
  const entries=readUpdates(),row=entries.find(r=>r.fieldwork);
  validateUpdates(entries);
  assert.equal(row.community,undefined);
  assert.equal(row.fieldwork.views.length,5);
  for(const {place,image,camera:[yaw,pitch,fov,x,y,z]} of row.fieldwork.views){
    assert.ok(landmarks.some(p=>p.id===place));
    assert.ok(y===1.65&&Math.abs(yaw)<6.3&&Math.abs(pitch)<1.57&&fov>=16&&fov<=110);
    assert.equal(facadeObstacle(x,z),false);
    const a=load('updates/'+image+'-after.jpg'),b=load('updates/'+image+'-before.jpg');
    assert.equal(a.readUInt16BE(0),0xffd8);assert.equal(b.readUInt16BE(0),0xffd8);
    assert.equal(a.equals(b),false);
  }
  assert.throws(()=>validateUpdates([{...row,community:entries.find(r=>r.community).community}]));
  const bad=structuredClone(row);
  bad.fieldwork.views[0].camera=[NaN];
  assert.throws(()=>validateUpdates([bad]),/机位/);
});
