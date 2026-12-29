import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../web/three.js';
import {alignSurfaces} from '../web/surfaces.js';
import {addLandscape} from '../web/landscape.js';
import {finishCampus} from '../web/finishes.js';
import {addArchitecture} from '../web/architecture.js';
import {prepareFacades,facadeObstacle,extraPlants,floorHeight,standAisles,standBanks} from '../web/facades.js';
import {landmarks} from '../web/landmarks.js';
import {readUpdates,validateUpdates} from '../scripts/updates.mjs';
const load=name=>readFileSync(new URL('../web/'+name,import.meta.url));

test('replacing west facades preserves the original AO stream, roofs and stairs',async()=>{
  const {scene}=await new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder).parseAsync(load('campus.glb').buffer,'');
  alignSurfaces(scene);
  addLandscape(scene);
  const meshes=[];
  scene.traverse(m=>{if(m.isMesh)meshes.push(m)});
  const before=meshes.map(m=>[m.geometry.attributes.position,m.geometry.index?.count,m.geometry.index?.array]);
  const glazing=prepareFacades(scene);
  const keys=meshes.map(m=>m.material.name);
  for(const [i,m] of meshes.entries()){
    assert.equal(m.geometry.attributes.position,before[i][0]);
    if(['schoolbrick','gold','road','paving','grass'].includes(keys[i])){
      assert.equal(m.geometry.index?.count,before[i][1]);
    }
    if(['stone','darkstone','lightstone'].includes(keys[i])&&before[i][1]!==m.geometry.index?.count){
      // Only the obsolete library entrance and the former straight lawn
      // kerb through the new west sidewalk may lose existing stonework.
      const prev=before[i][2],kept=m.geometry.index.array,pt=new T.Vector3();
      let cursor=0;
      for(let j=0;j<prev.length;j+=3){
        if(kept[cursor]===prev[j]&&kept[cursor+1]===prev[j+1]&&kept[cursor+2]===prev[j+2]){
          cursor+=3;continue;
        }
        for(let k=0;k<3;k++){
          pt.fromBufferAttribute(before[i][0],prev[j+k]).applyMatrix4(m.matrixWorld);
          const entrance=pt.x> -133&&pt.x< -112.8&&pt.z>101.77&&pt.z<140.61;
          const oldKerb=keys[i]==='stone'&&Math.abs(pt.x+96.5)<.101&&
            pt.z>=25.89&&pt.z<=81.11&&pt.y>=0&&pt.y<.16;
          assert.ok(entrance||oldKerb,pt.toArray().join(','));
        }
      }
      assert.equal(cursor,kept.length);
    }
    if(['#467e95','#3f7293'].includes(keys[i]))assert.equal(before[i][1]-m.geometry.index.count,270*36);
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
  for(const name of ['食堂','宿舍南楼','宿舍北楼','演运中心','图书馆圆厅','博士楼','庭院门厅','教学连廊']){
    const g=find(name);
    const windows=g.children.find(m=>name==='食堂'?m.material.userData.linkPane:m.material===glazing.window);
    assert.ok(windows);
    const {position,siteCavity}=windows.geometry.attributes;
    assert.equal(position.count,siteCavity.count);
    assert.ok([...position.array].every(Number.isFinite));
    const bounds=new T.Box3().setFromObject(g);
    assert.ok(bounds.max.y>10&&bounds.min.y>=-.1);
    if(name==='食堂'){
      assert.ok(windows.material.transparent&&!windows.material.depthWrite&&windows.material.opacity<.5);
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
  for(const name of ['图书馆','博士楼']){
    const chars=[...name].map(c=>scene.getObjectByName(name+' · '+c));
    assert.ok(chars[0].position.y>chars[1].position.y&&chars[1].position.y>chars[2].position.y);
    assert.ok(chars.every(c=>c.geometry.attributes.position.count>100&&c.geometry.attributes.position.array.every(Number.isFinite)));
  }
  const seats=find('操场看台').getObjectByName('田径场 · 座椅');
  assert.equal(seats.count,270);
  assert.ok(seats.instanceMatrix.array.every(Number.isFinite));
  const panes=find('教学连廊').children.filter(m=>m.name.endsWith(' · 玻璃'));
  assert.equal(panes.length,2);
  for(const sign of [-1,1])for(const side of [-1,1]){
    let count=0;
    const clear=[0,0,0,0,0];
    for(const m of panes){
      const pos=m.geometry.attributes.position;
      for(let i=0;i<pos.count;i++){
        if(pos.getZ(i)*sign<=30||(pos.getX(i)+13.15)*side<=9)continue;
        count++;
        if(m.material!==glazing.window){
          assert.ok(m.material.transparent&&m.material.opacity<.5);
          const y=pos.getY(i),level=Math.floor((y-.57)/3.9);
          assert.ok(level>=0&&level<5);
          assert.ok(y>1.2+3.9*level&&y<4.45+3.9*level);
          clear[level]++;
        }
      }
    }
    assert.equal(count,5*4*4);
    // North: the new ground gallery. South: the existing 2F and 5F bridge.
    assert.deepEqual(clear,sign===1?[0,16,0,0,16]:[16,0,0,0,0]);
  }
});

test('the two library flights and four stand aisles are clear, with a continuous rise and solid sides',()=>{
  for(const [z,start,end,height] of [
    ...standAisles.map(([z])=>[z,72.6,68.1,1.797]),
    [106.95,-105.28,-118.15,4.4],[113.45,-105.28,-118.15,4.4]
  ]){
    let last=0;
    for(let i=0;i<=200;i++){
      const x=start+(end-start)*i/200;
      assert.equal(facadeObstacle(x,z),false);
      const y=floorHeight(x,z);
      assert.ok(y>=last&&y-last<.04);
      last=y;
    }
    assert.equal(last,height);
    assert.ok(facadeObstacle(end-.3,z));
  }
  for(const z of standBanks)assert.ok(facadeObstacle(70,z));
  assert.ok(facadeObstacle(-110,110.2));
  assert.equal(facadeObstacle(-13.15,-46.3),false);
  for(const t of [-1,1])assert.ok(facadeObstacle(-13.15+t*1.26,-46.3));
  assert.equal(floorHeight(74,-70.6),0);
  assert.equal(floorHeight(-100,111),0);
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
