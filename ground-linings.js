// The legacy terrain mask predates the interior wall linings. A gap between
// that mask and a new wall must not turn into grass on the default deck.
// The movement engine asks the actual room, foyer and stair FIRST. This
// fallback never changes a mapped walkable or blocked surface.
import {wingAreas} from './wing-plan.js?v=47';
import {staircases} from './buildings/staircases.js?v=47';
import {passages} from './passage-plan.js?v=47';
import {foyers} from './entry-layout.js?v=47';

const cells=new Map();
const bin=n=>Math.floor(n/8);
function surround({x0,x1,z0,z1},pad=.52){
  // Includes the walking radius (0.355 m), plaster and skirting.
  const wall=[x0-pad,x1+pad,z0-pad,z1+pad];
  for(let i=bin(wall[0]);i<=bin(wall[1]);i++){
    for(let j=bin(wall[2]);j<=bin(wall[3]);j++){
      const key=i*1000+j;
      if(!cells.has(key))cells.set(key,[]);
      cells.get(key).push(wall);
    }
  }
}
for(const r of wingAreas)if(r.level<=2)surround(r);
for(const p of passages)for(const c of p.cells)surround(c);
for(const t of staircases)surround(t.bounds);
for(const r of foyers){
  // Keep the approach to the first step open, also for entries that
  // change deck. The science forecourt is recessed between two walls.
  const start=r.zone==='boshi'&&!r.end?-r.steps:0;
  const d=(start+r.depth+.61)/2,depth=r.depth+.61-start;
  const x=r.x-r.c*d+r.s*r.offset,z=r.z+r.s*d+r.c*r.offset;
  const w=(r.c?depth:r.width+1.22)/2,h=(r.c?r.width+1.22:depth)/2;
  surround({x0:x-w,x1:x+w,z0:z-h,z1:z+h},0);
}
// Solid stone plinth of the sculpture just beyond the south entrance.
surround({x0:-18.012,x1:-11.172,z0:127.516,z1:131.219},0);

export function insideLining(x,z){
  const walls=cells.get(bin(x)*1000+bin(z));
  if(!walls)return false;
  for(const [a,b,c,d] of walls)if(x>=a&&x<=b&&z>=c&&z<=d)return true;
  return false;
}
