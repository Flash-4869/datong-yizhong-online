import {library as lib,archive,link} from './buildings/library.js?v=47';
import {bridgeDoors,portal} from './buildings/teaching.js?v=46';
import {diningCuts} from './dining-shell.js?v=46';
import {passageCuts} from './passage-plan.js?v=47';
import {wingCuts} from './wing-plan.js?v=47';
import {entryCuts} from './entry-layout.js?v=47';
import {windowCuts} from './window-bays.js?v=39';
import * as T from './three.js';
import {wings,stairs,run,turn,halfWidth,axis,lower,soffit,hallWindows,elevation} from './classroom-layout.js?v=46';

// The GLB is batched by material. Clip the original triangles against each
// opening after the AO bake. Keep the same holes for rendering, picking and
// shadows, including in the fallback without the baked texture.
const openings=[
  ...entryCuts,...passageCuts,...diningCuts,...wingCuts,
  // Follow the central staircase on both sides, preserving its rear wall
  // and landing. The pocket between these openings remains solid.
  ...bridgeDoors.map(u=>({box:[axis+u-portal.width/2-.038,axis+u+portal.width/2+.038,4.81,7.651,50.36,54.42]})),
  {box:[axis-9.856,axis+9.856,4.81,8.263,36.109,50.664]},
  {box:[axis-6.639,axis+6.639,4.81,8.263,18.643,36.413]},
  {box:[axis-4.083,axis+4.083,5.414,8.25,18.265,19.176]},
  // Upper reading wing and its short link behind the entrance. Keep the
  // brick ends and retain the floor slabs of neighbouring storeys.
  {box:[lib.x+archive.west-.175,lib.x+archive.east+.265,lib.y-.022,lib.y+lib.height+.014,lib.z+archive.north-.8755,lib.z+archive.south+.0465]},
  {box:[lib.x+archive.door.x-archive.door.w/2-.002,lib.x+archive.door.x+archive.door.w/2+.038,lib.y-.022,lib.y+2.96,lib.z+archive.south-.1305,lib.z+link.north+.044]},
  // The original two north bays begin above a stone sill at +5.3 m.
  {box:[-124.702,-121.791,5.302,7.435,88.184,89.172]},
  {box:[-134.097,-131.19,5.302,7.435,88.184,89.172]},
  // The stair is wholly inside the northern bay of the canteen.
  {box:[-125.37,-103.47,5.961,11.074,-41.513,-29.655]},
  {box:[-122.34,-105.97,.363,10.926,-30.48,-24.982]},
  // South projection of the recording suite, sports hall and apartment doors.
  {box:[-20.455,-5.844,.484,4.002,-62.616,-46.355]},
  {box:[73.269,75.518,.363,3.885,46.966,56.335]},
  {box:[74.94,117.341,.369,11.938,36.64,66.66]},
  {box:[-129.944,-125.555,.366,3.52,-73.103,-71.412]},
  {box:[-129.743,-125.353,.366,3.52,-128.715,-126.958]},
  // Rear centre windows are modelled with sills and transparent glass on both sides.
  {box:[-128.667,-126.833,1.073,3.194,-53.61,-53.062]},
  {box:[-128.452,-126.648,1.073,3.194,-145.631,-144.988]},
  // The library's narrow link stays east of the courtyard. The overlapping
  // cuts follow the round hall, stopping below the original upper glazing.
  {box:[-126.18,-118.68,4.371,8.278,102.857,125.746]},
  {box:[-127.456,-118.594,4.371,8.617,124.436,136.42]},
  {box:[-130.39,-115.693,4.371,8.617,126.031,135.9]},
  {box:[-127.612,-118.381,4.371,8.617,135.76,138.4]},
  // First floor of the canteen, including the reveal of the east entrance.
  {box:[-125.04,-103.281,.366,5.423,-25.305,-.891]},
  // Keep the treads, landing, planters and handrails. A seventh clipping
  // plane follows the sloped underside without cutting the walking surface.
  {box:[axis-lower.edge,axis+lower.edge,-.06,4.43,67.36,lower.back+.12],
    ceiling:soffit,materials:['concrete','darkstone']},
  {box:[axis-lower.half,axis+lower.half,-.06,4.06,67.02,67.42],
    materials:['concrete','darkstone']},
  // Replace the old leaf pulls and both opaque layers at the landing.
  {box:[axis-7.18,axis+7.18,4.815,7.617,57.28,58.02],materials:['window','window2','window3','silver','metal']},
  {box:[-27.48,1.18,.895,19.53,54.14,57.32],materials:['darkstone','schoolbrick','brick']},
];
const panes=['window','window2','window3','glass','shadow','#756f66','#756e5d','#494443','#71695b','#9e9584',
  '#7b7367','#81766b','#736d63'];
openings.push(...windowCuts({axis,elevation,stairs,wings,panes,hallWindows}));
for(const level of [4,5]){
  const {half,plane,sill}=hallWindows[level],y=elevation(level);
  // Replace only the opaque inserts. The upper ribbon keeps its original
  // dark grid and tilting lights. Its brick backing also returns into the hall.
  const materials=['window','window2','window3'];
  if(level===5){
    openings.push({box:[axis-half,axis+half,y-.01,y+3.08,57.3,plane],materials:['schoolbrick']});
  }else{
    // Rebuild the recessed silver crossbar above standing eye height.
    materials.push('silver');
  }
  openings.push({box:[axis-half,axis+half,y+sill-.02,y+3.08,plane-.14,plane+.12],materials});
}
for(const bay of wings){
  const {dx,dz,east,number}=bay;
  openings.push({box:[dx+1.9,dx+9.5,1.26,19.26,dz+68.45,dz+69.24],materials:['brick',...panes]});
  // Overlap between successive stepped bays. The fourth joint opens into
  // the larger stair lobby, where the old end wall had an extra window.
  const edge=east?bay.right:bay.left;
  const north=number===4?59.96:56.08+dz;
  openings.push({box:[edge-.53,edge+.53,.88,19.58,north,60.59+dz]});
}
for(const {x,z,id} of stairs){
  if(id==='center'){
    openings.push({box:[x-halfWidth-.05,x+halfWidth+.05,.895,19.54,z-run-turn-.035,z+.08],
      materials:['stone','concrete','darkstone','schoolbrick']});
  }else{
    // The end tower has glazing modelled over a solid brick backing.
    const dir=id==='east'?1:-1,u=x+dir*2.46;
    // The baked shadow planes of the side windows used to extend through
    // the new inside wall above the bench. Trim only the interior overhang.
    const edge=x+dir*5.22;
    openings.push({box:[edge-.055,edge+.055,.895,19.54,67.1,73.15],materials:['shadow']});
    for(let i=0;i<5;i++){
      openings.push({box:[u-1.11,u+1.11,1.46+i*3.9,3.48+i*3.9,75.21,75.59],
        materials:['schoolbrick',...panes]});
    }
  }
}

function subtract(triangle,{box,ceiling},keep){
  // A full facade can intersect dozens of windows. Do not subdivide an
  // earlier fragment again just because the original triangle hit this bay.
  const [a,b,c]=triangle;
  for(let j=0;j<3;j++){
    if(Math.max(a[j],b[j],c[j])<box[2*j]||Math.min(a[j],b[j],c[j])>box[2*j+1]){
      keep.push(a,b,c);
      return;
    }
  }
  let inside=triangle;
  for(let i=0;i<(ceiling?7:6)&&inside.length>=3;i++){
    const distance=p=>i===6?ceiling(p[2])-p[1]:(p[i>>1]-box[i])*(i%2?-1:1);
    const out=[],next=[];
    let a=inside.at(-1),da=distance(a);
    for(const b of inside){
      const db=distance(b);
      if((da<0)!==(db<0)){
        const t=da/(da-db);
        const mid=a.map((v,j)=>v+(b[j]-v)*t);
        out.push(mid);next.push(mid);
      }
      (db<0?out:next).push(b);
      a=b;da=db;
    }
    for(let k=2;k<out.length;k++)keep.push(out[0],out[k-1],out[k]);
    inside=next;
  }
}

// A material batch spans most of the campus. Index its local openings by
// 8 m squares so a window in one wing adds no per-triangle cost in another.
// Keep the original clipping order even for the larger wall triangles.
function cutGrid(cuts){
  const cells=new Map();
  for(const cut of cuts){
    const {min,max}=cut.bounds;
    for(let i=Math.floor(min.x/8);i<=Math.floor(max.x/8);i++){
      for(let j=Math.floor(min.z/8);j<=Math.floor(max.z/8);j++){
        const key=i*1024+j;
        if(!cells.has(key))cells.set(key,[]);
        cells.get(key).push(cut);
      }
    }
  }
  return ({min,max})=>{
    const i=Math.floor(min.x/8),j=Math.floor(min.z/8);
    if(i!==Math.floor(max.x/8)||j!==Math.floor(max.z/8))return cuts;
    return cells.get(i*1024+j);
  };
}

function clip(mesh){
  const g=mesh.geometry,index=g.index.array,attrs=Object.entries(g.attributes);
  const point=new T.Vector3(),position=g.attributes.position;
  if(!g.boundingBox)g.computeBoundingBox();
  const extentMesh=g.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
  const all=openings.filter(o=>(!o.materials||o.materials.includes(mesh.material.name))&&extentMesh.intersectsBox(o.bounds));
  if(!all.length)return;
  const candidates=all.length>16?cutGrid(all):()=>all;
  const p=[new T.Vector3(),new T.Vector3(),new T.Vector3()],extent=new T.Box3();
  const fragments=[],skip=[];
  for(let i=0;i<index.length;i+=3){
    extent.makeEmpty();
    for(let k=0;k<3;k++){
      point.fromBufferAttribute(position,index[i+k]).applyMatrix4(mesh.matrixWorld);
      extent.expandByPoint(p[k].copy(point));
    }
    const cuts=candidates(extent);
    if(!cuts?.some(c=>c.bounds.intersectsBox(extent)))continue;
    skip.push(i);
    if(cuts.some(c=>c.bounds.containsBox(extent)&&(!c.ceiling||p.every(v=>v.y<=c.ceiling(v.z)))))continue;
    const tri=p.map((world,k)=>{
      const v=world.toArray();
      for(const [,attr] of attrs)for(let j=0;j<attr.itemSize;j++)v.push(attr.getComponent(index[i+k],j));
      return v;
    });
    let parts=tri;
    for(const cut of cuts){
      if(!cut.bounds.intersectsBox(extent))continue;
      const next=[];
      for(let k=0;k<parts.length;k+=3)subtract(parts.slice(k,k+3),cut,next);
      parts=next;
    }
    for(const vertex of parts)fragments.push(vertex);
  }
  if(!skip.length)return;
  const remaining=[];
  let start=0;
  for(const i of skip){
    for(;start<i;start++)remaining.push(index[start]);
    start+=3;
  }
  for(;start<index.length;start++)remaining.push(index[start]);
  g.setIndex(remaining);
  if(!fragments.length)return;
  const patch=new T.BufferGeometry();
  let offset=3;
  for(const [name,attr] of attrs){
    const a=new T.Float32BufferAttribute(new Float32Array(fragments.length*attr.itemSize),attr.itemSize);
    fragments.forEach((v,i)=>{
      for(let j=0;j<attr.itemSize;j++)a.setComponent(i,j,v[offset+j]);
    });
    patch.setAttribute(name,a);
    offset+=attr.itemSize;
  }
  const part=new T.Mesh(patch,mesh.material);
  part.castShadow=mesh.castShadow;part.receiveShadow=mesh.receiveShadow;
  mesh.add(part);
}

for(const opening of openings){
  const [x0,x1,y0,y1,z0,z1]=opening.box;
  opening.bounds=new T.Box3(new T.Vector3(x0,y0,z0),new T.Vector3(x1,y1,z1));
}
export function openClassroom(root){
  root.updateMatrixWorld(true);
  const walls=[];
  root.traverse(o=>{if(o.isMesh&&o.geometry.index)walls.push(o)});
  for(const wall of walls)clip(wall);
}
