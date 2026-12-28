import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../web/three.js';
import {exteriorBuilders} from '../web/exterior.js';
import {stonework,stoneMaterial} from '../web/stonework.js';
import {avenueTrees} from '../web/street-layout.js';
import {avenue} from '../web/avenue.js';
import {linkFaces} from '../web/precincts.js';
import {teachingBays} from '../web/landmarks.js';
import {coatGlass} from '../web/exterior-glass.js';

const groups=new Map();
for(const [label,build] of exteriorBuilders){
  const group=new T.Group(),stone=stonework(group,stoneMaterial()),boxes=[];
  const slab=(...args)=>{
    assert.ok(args.slice(1,7).every(Number.isFinite),label);
    assert.ok(args.slice(4,7).every(n=>n>0),label);
    stone.slab(...args);
  };
  build({slab,box:(...args)=>boxes.push(args),tube(){}});
  stone.finish();
  groups.set(label.split(' ')[0],{mesh:group.children[0],boxes});
}

test('all five stonework batches have oriented faces, shading and a finite extent',()=>{
  assert.equal(groups.size,5);
  for(const {mesh} of groups.values()){
    const g=mesh.geometry,{position,color,normal,siteCavity}=g.attributes;
    assert.ok(mesh.castShadow&&mesh.receiveShadow);
    assert.equal(g.index.count/60,position.count/40);
    for(const attr of [position,color,normal,siteCavity]){
      assert.equal(attr.count,position.count);
      assert.ok(attr.array.every(Number.isFinite));
    }
    for(let i=0;i<normal.count;i+=40){
      assert.ok(normal.getY(i)>.98);
      assert.ok(normal.getY(i+4)<-.98);
    }
  }
});

function top(mesh,x,z){
  const ray=new T.Raycaster(new T.Vector3(x,1.548,z),new T.Vector3(0,-1,0),0,2);
  return ray.intersectObject(mesh)[0]?.point.y;
}
test('road gutters run along the kerb, leave the asphalt clear and have lowered crossings',()=>{
  const {mesh}=groups.get('西侧校道');
  for(const [x,dir] of [[avenue.west,-1],[avenue.east,1]]){
    assert.ok(top(mesh,x+dir*.088,43)<.062);
    assert.ok(top(mesh,x+dir*.088,36)>.11);
    for(const offset of [-.38,0,.38]){
      const z=35.9+offset;
      assert.equal(top(mesh,x-.485*dir,z),undefined);
      assert.ok(top(mesh,x-.18*dir,z)>.036);
    }
  }
  for(const z of avenueTrees){
    assert.equal(top(mesh,-97.54,z),undefined);
    // The grout line runs across the centre of the pit. Probe the two
    // adjacent courses as well as the opening itself.
    for(const dz of [-.08,.08])assert.ok(top(mesh,-99.206,z+dz)>.09);
  }
});

test('eight pipe outlets and all four link faces drain outside the facade',()=>{
  const {boxes}=groups.get('博学楼');
  for(const [x,mid] of teachingBays){
    const pipe=x+Math.sign(x+13.15)*4.305;
    assert.ok(boxes.some(([,u,y,v,w])=>Math.abs(u-pipe)<.001&&Math.abs(v-mid-8.875)<.001&&y<.12&&w===.524));
  }
  const {mesh}=groups.get('教学连廊');
  for(const [z,span] of linkFaces)for(const side of [-1,1]){
    const base=-13.15+side*9.77,mid=z+span/8;
    assert.ok(top(mesh,base+.39*side,mid)>top(mesh,base+.847*side,mid));
    assert.equal(top(mesh,base-.3*side,mid),undefined);
  }
});

test('the exterior probe leaves other room glass alone and can only attach once',()=>{
  const m=new T.MeshStandardMaterial({transparent:true});
  m.defines.ROOM_GLASS=1;
  const pane=new T.Mesh(new T.BoxGeometry(),m);
  const base=m.onBeforeCompile,probe=new T.Texture();
  pane.userData.zone='canteen';
  coatGlass(pane,probe,{});
  assert.equal(m.onBeforeCompile,base);
  pane.userData.zone='library';
  coatGlass(pane,null,{});
  assert.equal(m.onBeforeCompile,base);
  coatGlass(pane,probe,{});
  const hook=m.onBeforeCompile;
  assert.notEqual(hook,base);
  coatGlass(pane,probe,{});
  assert.equal(m.onBeforeCompile,hook);
  assert.ok(m.defines.LIBRARY_GLASS);
});
