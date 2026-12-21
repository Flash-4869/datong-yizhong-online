import { AlwaysDepth, BufferGeometry, Vector3 } from './three.js';

// The imported north-south planting strip and its stone curb continue
// straight through the east tennis court. Trim only the isolated planter.
function clearPlanter(mesh){
  const {geometry}=mesh;
  const pos=geometry.attributes.position,point=new Vector3();
  const inside=Array.from({length:pos.count},(_,i)=>{
    point.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
    return point.x>53.7&&point.x<57.3&&point.z>-151.3&&point.z<-125.7&&point.y<.25;
  });
  if(!inside.some(Boolean))return;
  const idx=geometry.index.array,keep=[];
  for(let i=0;i<idx.length;i+=3){
    const a=idx[i],b=idx[i+1],c=idx[i+2];
    if(!inside[a]||!inside[b]||!inside[c])keep.push(a,b,c);
  }
  geometry.setIndex(keep);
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
  for (const mesh of meshes) {
    const name = mesh.material.name;
    if(name==='stone'||name==='grass')clearPlanter(mesh);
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
    const overlay = mesh.clone(false);
    overlay.geometry = new BufferGeometry();
    for (const [key, attr] of Object.entries(geometry.attributes)) {
      overlay.geometry.setAttribute(key, attr);
    }
    overlay.geometry.setIndex(paint);
    overlay.material = mesh.material.clone();
    geometry.setIndex(rest);
    mesh.parent.add(overlay);
    if (!lines) layer(mesh, order.get(name));
    layer(overlay, lines ? -1 : name === 'courtred' ? -6 : -7);
  }
}
