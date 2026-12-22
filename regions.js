import * as T from './three.js';

// The Blender export batches by material. Give dense batches smaller bounds
// without copying the shared position, UV, baked lighting or normal arrays.
// Each triangle belongs to exactly one cell, including those across a seam.
export function partition(meshes){
  for(const mesh of meshes){
    const g=mesh.geometry;
    if(!g.index||g.index.count<12000||mesh.renderOrder||mesh.material.transparent)continue;
    const idx=g.index.array,p=g.attributes.position,groups=new Map();
    const cell=idx.length>140000?44:74;
    const point=new T.Vector3();
    for(let i=0;i<idx.length;i+=3){
      const a=idx[i],b=idx[i+1],c=idx[i+2];
      const x=(p.getX(a)+p.getX(b)+p.getX(c))/3;
      const z=(p.getZ(a)+p.getZ(b)+p.getZ(c))/3;
      const id=Math.floor((x+12)/cell)+64*Math.floor((z-13)/cell);
      let bin=groups.get(id);
      if(!bin)groups.set(id,bin={ids:[],bounds:new T.Box3()});
      bin.ids.push(a,b,c);
      bin.bounds.expandByPoint(point.fromBufferAttribute(p,a));
      bin.bounds.expandByPoint(point.fromBufferAttribute(p,b));
      bin.bounds.expandByPoint(point.fromBufferAttribute(p,c));
    }
    if(groups.size===1)continue;
    const parent=mesh.parent;
    for(const {ids,bounds} of groups.values()){
      const geo=new T.BufferGeometry();
      for(const [key,attr] of Object.entries(g.attributes))geo.setAttribute(key,attr);
      geo.setIndex(ids);
      geo.boundingBox=bounds;
      geo.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
      const part=mesh.clone(false);
      part.geometry=geo;
      parent.add(part);
    }
    parent.remove(mesh);
  }
}

// Hysteresis prevents alternating render targets while the camera moves.
// Re-evaluate after sustained movement, not just a slow model upload frame.
export function motionResolution(lightweight,software){
  const top=software?360000:lightweight?1050000:2100000;
  const floor=software?235000:lightweight?490000:1090000;
  let budget=software?floor:lightweight?820000:1720000;
  let previous=0,elapsed=0,frames=0;
  return (active,time)=>{
    if(!active){
      previous=frames=elapsed=0;
      return software?1120000:lightweight?1440000:2700000;
    }
    const dt=time-previous;
    if(previous&&dt>0&&dt<250){
      elapsed+=dt;
      if(++frames>=24){
        const average=elapsed/frames;
        if(average>43)budget=Math.max(floor,Math.round(budget*.78));
        else if(average<25)budget=Math.min(top,Math.round(budget*1.13));
        frames=elapsed=0;
      }
    }
    previous=time;
    return budget;
  };
}
