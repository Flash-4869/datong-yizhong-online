import * as T from './three.js';
import {layout,palette,panelParts} from './panel.js';
import {API_BASE} from './config.js';

// Numeric feedback only. The worker cannot publish a URL, arbitrary glTF,
// shader, texture, or unbounded geometry through a release.
export function makeComponent(value){
  if(!layout(value))return null;
  const parts=panelParts(value),group=new T.Group();
  group.name='主教学楼 · 横窗复核';
  for(const [key,color] of Object.entries(palette)){
    const boxes=[];
    for(const [name,x,y,z,w,d,h] of parts){
      if(name===key)boxes.push(new T.BoxGeometry(w,h,d).translate(x,z,-y));
    }
    if(!boxes.length)continue;
    const glass=['pane','blue','slate','shade'].includes(key);
    const material=new T.MeshStandardMaterial({color,metalness:glass ? .19 : .37,roughness:glass ? .21 : .39,
      transparent:glass,opacity:glass?(key==='shade'?.47:.12):1,depthWrite:!glass});
    const mesh=new T.Mesh(T.mergeGeometries(boxes),material);
    mesh.name='Bridge.'+key;
    // Keep the old calibration geometry for measurement, but a published
    // adjustment must never put its opaque backing across the occupied hall.
    if(key==='back')mesh.visible=false;
    group.add(mesh);
    for(const box of boxes)box.dispose();
  }
  return group;
}

export async function component(search){
  const p=new URLSearchParams(search);
  const candidate=p.get('panel');
  if(candidate==='base')return null;
  if(candidate==='study'){
    // The checked-in reference component is exported by Blender and inspected
    // alongside the two reference renders. It is only loaded on explicit preview.
    return (await new T.GLTFLoader().loadAsync('./studio/panel.glb?v=14')).scene;
  }
  const preview=candidate==='job';
  if(preview&&API_BASE)throw Error('内部预览请在审核站点打开');
  if(API_BASE==='local')return null;
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),preview?8000:3200);
  try{
    const res=await fetch(API_BASE+'/api/studio/'+(preview?'queue':'active'),{
      credentials:'same-origin',cache:'no-store',redirect:'error',signal:controller.signal});
    if(!res.ok)throw Error('无法确认修订版本');
    const data=await res.json();
    const m=makeComponent(preview?data.jobs.find(t=>t.id===p.get('job'))?.report:data.panel);
    if(preview&&!m)throw Error('任务尚未就绪或已撤回');
    return m;
  }finally{clearTimeout(timeout)}
}
