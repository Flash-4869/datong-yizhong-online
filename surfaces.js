import {inShelter} from './landmarks.js?v=11';
import {inYard,replaceBed} from './layout.js?v=11';
import { AlwaysDepth, BufferGeometry, DoubleSide, Vector3 } from './three.js';

// Materials are shared across campus. Split off only complete triangles
// inside each correction area without touching other buildings.
export function separate(mesh,contains){
  const {geometry}=mesh;
  const pos=geometry.attributes.position,point=new Vector3();
  const inside=Array.from({length:pos.count},(_,i)=>{
    point.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
    return contains(point);
  });
  if(!inside.some(Boolean))return;
  const idx=geometry.index.array,keep=[],selected=[];
  for(let i=0;i<idx.length;i+=3){
    const a=idx[i],b=idx[i+1],c=idx[i+2];
    (inside[a]&&inside[b]&&inside[c]?selected:keep).push(a,b,c);
  }
  geometry.setIndex(keep);
  return selected;
}

function patch(mesh,indices){
  const overlay=mesh.clone(false);
  overlay.geometry=new BufferGeometry();
  for(const [key,attr] of Object.entries(mesh.geometry.attributes))overlay.geometry.setAttribute(key,attr);
  overlay.geometry.setIndex(indices);
  overlay.material=mesh.material.clone();
  mesh.parent.add(overlay);
  return overlay;
}

// These stacked planes are only 1–8 mm apart. Thin triangles along bends can
// interpolate depth inaccurately even with a high near clip. Draw the paint in
// physical layer order before the rest of the scene, retaining depth writes so
// buildings, trees and goalposts can still occlude it.
export function alignSurfaces(gltfScene) {
  gltfScene.updateMatrixWorld(true);
  const order = new Map([
    ['court', -9], ['courtred', -8], ['track', -7],
    ['turf', -6], ['turf2', -6], ['sand', -5], ['#dfcb49', -4],
  ]);
  const meshes = [];
  gltfScene.traverse(mesh => { if (mesh.isMesh) meshes.push(mesh); });
  function layer(mesh, priority) {
    mesh.renderOrder = priority;
    mesh.material.depthFunc = AlwaysDepth;
  }
  const tableMaterials=new Set(['frame','metal','#e9e8dc','steelblue']);
  const oldGarden=new Set(['frame','wood','darkstone','#967448','#b68838','#7f6943','#8d6f4d']);
  for (const mesh of meshes) {
    const name = mesh.material.name;
    if(oldGarden.has(name))separate(mesh,({x,y,z})=>y<1&&inYard(x,z));
    // Remove the imported planter crossing the tennis court and the former
    // table meshes below the white roof. Its silver posts stay in place.
    if(name==='stone'||name==='grass')separate(mesh,({x,y,z})=>y<.25&&
      (replaceBed(x,z)||(x>53.7&&x<57.3&&z>-151.3&&z<-125.7)));
    if(tableMaterials.has(name))separate(mesh,({x,y,z})=>y>=0&&y<1.05&&inShelter(x,z));
    if(name==='ivory'){
      // The thin canopy must also be visible from underneath at eye level.
      const roof=separate(mesh,({x,y,z})=>y>4.8&&y<6.5&&inShelter(x,z));
      if(roof?.length)patch(mesh,roof).material.side=DoubleSide;
    }
    const lines = name === '#e9e8dc' || name === '#f1f2e6';
    if (name !== 'court' && name !== 'courtred' && !lines) {
      if (order.has(name)) layer(mesh, order.get(name));
      continue;
    }
    // The export merged each material across the campus. Separate the green
    // insets from the surrounds, and field lines from roads and vertical nets.
    const geometry = mesh.geometry;
    const pos = geometry.attributes.position;
    const indices = geometry.index.array;
    const paint = [], rest = [];
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i], b = indices[i + 1], c = indices[i + 2];
      const y = pos.getY(a);
      const flat = y === pos.getY(b) && y === pos.getY(c);
      const selected = lines
        ? flat && y > .0425 && y < .055
        : name === 'courtred'
          ? y > .042 || (y < 0 && y > -.042)
          : y < 0 || y > .041;
      (selected ? paint : rest).push(a, b, c);
    }
    if (!paint.length) continue;
    const overlay = patch(mesh,paint);
    geometry.setIndex(rest);
    if (!lines) layer(mesh, order.get(name));
    layer(overlay, lines ? -1 : name === 'courtred' ? -6 : -7);
  }
}
