import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../web/three.js';
import {alignSurfaces} from '../web/surfaces.js';
import {addLandscape} from '../web/landscape.js';
import {motionResolution,partition} from '../web/regions.js';
import {finishCampus} from '../web/finishes.js';

const load=name=>readFileSync(new URL('../web/'+name,import.meta.url));
const faces=mesh=>(mesh.geometry.index||mesh.geometry.attributes.position).count/3;
const count=list=>list.reduce((n,m)=>n+faces(m),0);
function all(root){
  root.updateMatrixWorld(true);
  const meshes=[];
  root.traverse(o=>{if(o.isMesh)meshes.push(o)});
  return meshes;
}

test('each triangle survives region boundaries and retains its shared buffers',()=>{
  const root=new T.Group(),g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([-122,0,1,-129,2,0,16,0,0,195,0,0,180,1,2],3));
  g.setIndex(Array.from({length:2100},()=>[0,1,2,3,2,4]).flat());
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial());
  root.add(mesh);
  partition([mesh]);
  assert.equal(root.children.length,2);
  const indices=[];
  for(const child of root.children){
    const part=child.geometry;
    assert.equal(part.attributes.position,g.attributes.position);
    const set=part.index.array;
    for(let j=0;j<set.length;j+=3){
      const tri=[set[j],set[j+1],set[j+2]];
      indices.push(tri.join(','));
      for(const i of tri)assert.ok(part.boundingBox.containsPoint(new T.Vector3().fromBufferAttribute(g.attributes.position,i)));
    }
  }
  assert.deepEqual(indices.sort(),[...Array(2100).fill('0,1,2'),...Array(2100).fill('3,2,4')]);
});

test('campus bake covers the corrected geometry and region culling reduces courtyard submissions',async t=>{
  const {scene}=await new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder).parseAsync(load('campus.glb').buffer,'');
  alignSurfaces(scene);
  addLandscape(scene);
  const pre=all(scene);
  const vertices=[...new Set(pre.map(m=>m.geometry.attributes.position))].reduce((n,p)=>n+p.count,0);
  assert.equal(vertices,1211978);
  const png=load('tex/vertex-light.png');
  assert.equal(png.readUInt32BE(16),1024);
  assert.equal(png.readUInt32BE(20),Math.ceil(vertices/1024));
  const sync=finishCampus(scene,{vertices:new Uint8Array(vertices),granite:new T.Texture(),
    maps:{granite:new T.Texture()},light:new T.Texture(),reflection:new T.Texture()},false);
  assert.equal(typeof sync,'function');
  sync(21,0);sync(14,1);
  const post=all(scene);
  assert.equal(count(post),count(pre));
  for(const {geometry:g} of post){
    assert.equal(g.attributes.siteCavity.count,g.attributes.position.count);
    assert.equal(g.attributes.siteCavity.normalized,true);
  }
  const camera=new T.PerspectiveCamera(63,16/9,.16,1800);
  camera.position.set(-13.15,1.65,8);
  camera.rotation.set(.124,0,0,'YXZ');
  camera.updateMatrixWorld();
  const f=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const submitted=meshes=>count(meshes.filter(o=>f.intersectsObject(o)));
  const before=submitted(pre),after=submitted(post);
  t.diagnostic('Courtyard triangles '+before+' -> '+after+' / '+count(pre));
  assert.ok(after<before*.7);
});

test('moving resolution adapts over sustained motion only and recovers on stop',()=>{
  for(const [light,software,low,max,still] of [[false,false,1090000,2100000,2700000],[true,false,490000,1050000,1440000],[true,true,235000,360000,1120000]]){
    const budget=motionResolution(light,software);
    let time=1000;
    const start=budget(true,time);
    assert.equal(budget(true,time+=1000),start);
    for(let i=0;i<23;i++)assert.equal(budget(true,time+=60),start);
    for(let i=0;i<240;i++)budget(true,time+=60);
    assert.equal(budget(true,time+=60),low);
    assert.equal(budget(false,time),still);
    for(let i=0;i<260;i++)budget(true,time+=16);
    assert.equal(budget(true,time+=16),max);
  }
});
