import * as T from '../../web/three.js';

export function rayIndex(scene){
  // Material batches in the GLB span the entire campus. Partition large
  // static meshes without discarding or clipping triangles. Index each
  // partition by its full bounds, even if a triangle crosses a cell edge.
  const grid=new Map(),wide=[],temp=new T.Matrix4();
  function buckets(box,callback){
    for(let i=Math.floor(box.min.x/6);i<=Math.floor(box.max.x/6);i++){
      for(let j=Math.floor(box.min.z/6);j<=Math.floor(box.max.z/6);j++)callback(i*1024+j);
    }
  }
  function add(object,local,instance){
    const entry={object,instance,bounds:local.clone().applyMatrix4(object.matrixWorld).expandByScalar(.001)};
    const {min,max}=entry.bounds;
    if((max.x-min.x)*(max.z-min.z)>2400){wide.push(entry);return}
    buckets(entry.bounds,key=>{
      if(!grid.has(key))grid.set(key,[]);
      grid.get(key).push(entry);
    });
  }
  function index(object){
    if(!object.isMesh)return;
    const g=object.geometry,attr=g.attributes.position,n=g.index?.count??attr.count;
    // A batch can contain thousands of unrelated chairs. Keep every
    // instance with its transform, including the glass and thin trim.
    if(object.isInstancedMesh){
      if(!g.boundingBox)g.computeBoundingBox();
      const local=new T.Box3();
      for(let i=0;i<object.count;i++){
        object.getMatrixAt(i,temp);
        add(object,local.copy(g.boundingBox).applyMatrix4(temp),i);
      }
      return;
    }
    if(object.isSkinnedMesh||n<1600||Array.isArray(object.material)){
      if(!g.boundingBox)g.computeBoundingBox();
      add(object,g.boundingBox);
      return;
    }
    const cells=new Map(),v=new T.Vector3();
    for(let i=g.drawRange.start;i+2<Math.min(n,g.drawRange.start+g.drawRange.count);i+=3){
      v.fromBufferAttribute(attr,g.index?g.index.getX(i):i).applyMatrix4(object.matrixWorld);
      const key=Math.floor(v.x/5)*1024*1024+Math.floor(v.z/5)*1024+Math.floor(v.y/3);
      if(!cells.has(key))cells.set(key,{bounds:new T.Box3(),ids:[]});
      const {bounds,ids}=cells.get(key);
      for(let k=i;k<i+3;k++){
        const id=g.index?g.index.getX(k):k;
        ids.push(id);
        bounds.expandByPoint(v.fromBufferAttribute(attr,id));
      }
    }
    for(const {bounds,ids} of cells.values()){
      const geometry=new T.BufferGeometry().setAttribute('position',attr).setIndex(ids);
      geometry.boundingBox=bounds;
      geometry.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
      const part=new T.Mesh(geometry,object.material);
      part.matrixWorld.copy(object.matrixWorld);
      add(part,bounds);
    }
  }
  scene.traverse(index);
  const proxy=new T.Mesh();
  return ray=>{
    const line=new T.Box3().setFromPoints([ray.ray.origin,ray.ray.at(ray.far,new T.Vector3())]);
    const seen=new Set(),hits=[];
    function check(rows){
      for(const row of rows){
        if(!row.bounds.intersectsBox(line)||seen.has(row)||!ray.ray.intersectsBox(row.bounds))continue;
        seen.add(row);
        const {object,instance}=row;
        if(instance===undefined){object.raycast(ray,hits);continue}
        object.getMatrixAt(instance,temp);
        proxy.matrixWorld.multiplyMatrices(object.matrixWorld,temp);
        proxy.geometry=object.geometry;
        proxy.material=object.material;
        const n=hits.length;
        proxy.raycast(ray,hits);
        for(let k=n;k<hits.length;k++){
          hits[k].object=object;
          hits[k].instanceId=instance;
        }
      }
    }
    check(wide);
    buckets(line,key=>{if(grid.has(key))check(grid.get(key))});
    return hits.sort((a,b)=>a.distance-b.distance);
  };
}
