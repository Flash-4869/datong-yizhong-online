import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../web/three.js';
import {buildEntrance,opening,removeOriginal,walkable} from '../web/gate.js';
import {Walker} from '../web/walk.js';

async function model(file){
  const b=readFileSync(new URL('../web/'+file,import.meta.url));
  const loader=new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder);
  const {scene}=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'');
  scene.updateMatrixWorld(true);
  return scene;
}

test('gate replacement retains the vertex bake, windows, flag and adjacent campus',async()=>{
  const base=await model('campus.glb'),before=new Map();
  base.traverse(o=>{if(o.isMesh)before.set(o,[o.geometry.attributes.position,o.geometry.index.count])});
  removeOriginal(base);
  const changes={};
  for(const [o,[positions,count]] of before){
    assert.strictEqual(o.geometry.attributes.position,positions);
    const delta=(count-o.geometry.index.count)/3;
    if(delta)changes[o.material.name]=delta;
  }
  assert.deepEqual(changes,{silver:928,frame:18004,metal:3628,stone:96,gold:6634,
    lightstone:96,awning:298,awning2:86,bronze:12,'#134371':12});
});

test('plaque contains geometry only and fits its original bearings',async()=>{
  const plaque=await model('gate-plaque.glb');
  const gate=buildEntrance(plaque,new T.Texture(),new T.Texture());
  gate.group.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(plaque);
  assert.ok(Math.abs(bounds.getCenter(new T.Vector3()).x+15.85)<.001);
  assert.ok(Math.abs(bounds.max.y-10.384)<.002);
  assert.ok(Math.abs(bounds.min.y-8.486)<.002);
  assert.ok(Math.abs(bounds.max.z-144.56)<.002);
  const glyphs=[];
  plaque.traverse(o=>{
    if(!o.isMesh)return;
    assert.equal(o.material.map,null);
    if(o.material.name.includes('校名'))glyphs.push(o.name.at(-1));
  });
  assert.equal(glyphs.join(''),'大同一中');
  const glass=gate.group.children.find(m=>m.name.endsWith('pane-glass'));
  assert.equal(glass.count,(9+2*10)*4);
  gate.lighting(0,1,{clouds:0});
  const clear=glass.material.opacity;
  gate.lighting(1,0,{clouds:1,cover:{canopy:1}});
  assert.ok(glass.material.opacity>clear&&glass.material.opacity<=1);
  gate.group.traverse(m=>{
    if(m.isInstancedMesh)assert.ok(m.instanceMatrix.array.every(Number.isFinite));
  });
  const leaves=gate.group.children.filter(g=>g.name.endsWith('活动门扇'));
  assert.equal(leaves.length,2);
  gate.approach(-15.85,143.4);
  assert.ok(leaves[0].position.x < -6.5&&leaves[1].position.x > 6.5);
  gate.approach(-15.85,164.5);
  assert.ok(leaves.every(g=>g.position.x===0));
});

test('sliding doors clear the walking route on both approaches, but piers and grilles block it',()=>{
  const center=-15.85;
  assert.equal(walkable(0,122),undefined);
  for(const side of [-1,1]){
    assert.equal(walkable(center+side*7.28,142.35),false);
    assert.equal(walkable(center+side*7.28,137.8),false);
    assert.equal(walkable(center+side*11,142.35),false);
    let last=0;
    for(let i=110;i>=0;i--){
      const z=143.42+side*i/10;
      const extent=opening(center,z);
      assert.ok(extent>=last&&extent<=1);
      last=extent;
      if(i<10)assert.equal(extent,1);
    }
    const pose={x:center,y:1.65,z:143.42+side*11,yaw:side===1?0:Math.PI};
    const walker=new Walker();
    for(let i=0;i<120;i++)walker.advance(.05,pose,0,1,true,(x,z)=>walkable(x,z)??true);
    assert.ok((pose.z-143.42)*side < -10);
  }
});
