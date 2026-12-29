// Local metres, as in indoor-plan. d=0 is the door, +d points inwards.
// The old shell fixes the thresholds. The enclosed, single-storey rooms
// behind them are illustrations, not claims about the school's floor plan.
function foyer(zone,label,x,z,c,s,y,span,top,pairs,depth,width,height,steps,landing,offset=0){
  return {zone,label,x,z,c,s,y,span,top,pairs,depth,width,height,steps,landing,offset};
}
export const librarySide=foyer('library','图书馆侧门',-118.813,117.455,1,0,.516,2.32,3.085,1,6.52,4.76,3.44,1.28,.09,-.94);
const eastLibrary=foyer('library','图书馆东门',-97.56,95,1,0,.499,7.484,2.77,4,8.56,10.32,3.36,1.72,.24);
function court(zone,name,z){
  return foyer(zone,name,-13.15,z,0,1,.508,11.645,3.163,6,5.72,12.51,3.54,12.78,11.58);
}
export const backSchool=court('corridor','博学楼后楼',30.11);
function annex(name,x,z,c,s,depth){
  return foyer('hall',name,x,z,c,s,.373,7.38,3.299,4,depth,9.84,3.51,3.39,2.34);
}
// Hidden under the rear brick faces of four pairs of canopies, the old
// shell still has matching thresholds, stone treads, frames and pulls.
// The front pair connects to the existing first-floor stair lobbies.
export const endDoors=[66.827,26.125,-54.035,-89.926].flatMap((z,i)=>[1,-1].map(c=>{
  const x=(i===3?46.83:49.79)*c-(c<0?26.3:0);
  const label=['博学楼','博学楼后楼','博士楼','博士楼北楼'][i]+(c>0?'东门':'西门');
  return {...foyer(i<2?'corridor':'boshi',label,x,z,c,0,.919,3.216,2.405,2,i?6.14:1.46,5.33,3.24,2.72,.76),
    end:true,link:i===0,path:(c>0?55.5:79.8)-x*c};
}));
export const foyers=[...endDoors,librarySide,eastLibrary,backSchool,court('boshi','博士楼北门',-85.94),
  annex('东南区西侧门厅',80.17,86.71,-1,0,7.34),annex('东南区东侧门厅',100.67,116.9,-1,0,7.34),
  annex('东南区南门厅',110.5,140.43,0,-1,6.52)];

// Clear the original door hardware and backing, then only the space inside.
// Stop under the next slab and leave the outer pillars, steps and lintel intact.
function volume(r,d0,d1,v0,v1,height){
  const a=[r.x-r.c*d0+r.s*v0,r.x-r.c*d1+r.s*v1];
  const b=[r.z+r.s*d0+r.c*v0,r.z+r.s*d1+r.c*v1];
  return {box:[Math.min(...a),Math.max(...a),r.y-.016,r.y+height,Math.min(...b),Math.max(...b)]};
}
export const entryCuts=foyers.flatMap(r=>{
  const cuts=[volume(r,-.247,r.link?.88:.41,-r.span/2-.014,r.span/2+.014,r.top+.018)];
  if(!r.link)cuts.push(volume(r,.154,r.depth+.054,r.offset-r.width/2-.012,r.offset+r.width/2+.012,r.height+.051));
  if(r.end){
    const outer=volume(r,-2.56,-.076,-2.012,2.012,2.24);
    outer.box[2]=-.014;
    outer.materials=['stone','lightstone','concrete','schoolbrick','silver','darkstone','blackstone','frame'];
    const verge=volume(r,-r.path-1.66,-r.path+1.66,-.96,.96,0);
    verge.box[2]=-.024;
    verge.box[3]=.167;
    verge.materials=['stone','grass'];
    cuts.push(outer,verge);
  }
  return cuts;
});

// Only prune low planting over the approaches in the detailed scene.
export function onApproach(x,z){
  return endDoors.some(r=>
    Math.abs(z-r.z)<1.76&&Math.abs((x-r.x)*r.c-r.path)<1.84);
}
export function clearApproach([kind,x,,z]){
  return (kind==='shrub'||kind==='grass')&&onApproach(x,z);
}

// Each opening has two folded leaves. Fixed sidelights have a midrail,
// no pull handles and no lane. Use the same lane centres for the meshes.
export function lanes(r){
  if(r.pairs){
    // Leave a single fixed light on either end of the wide banks.
    // Keep the centre line clear all the way from the steps.
    const count=r.pairs===1?1:r.pairs-1;
    return Array.from({length:count},(_,i)=>(2*i+1-count)*leafWidth(r));
  }
  return r.span<5?[0]:[-r.span/5,0,r.span/5];
}
export const leafWidth=r=>r.span/(r.pairs?r.pairs*2:r.span<5?4:10);
export function throughDoor(r,v){
  return lanes(r).some(u=>Math.abs(v-u)<leafWidth(r)-.316);
}

const stacked=[librarySide,backSchool,...endDoors.filter(r=>r.link)];
const depth=(r,x,z)=>(z-r.z)*r.s-(x-r.x)*r.c;
const across=(r,x,z)=>(x-r.x)*r.s+(z-r.z)*r.c;
const approach=r=>r===librarySide?.616:r.span/2-.28;

// Enter the lower storey only across the foot of the steps. The reading
// gallery and bridge above have independent side and rear wall collisions.
export function entryLevel(pose,x,z){
  for(const r of stacked){
    const before=depth(r,pose.x,pose.z),after=depth(r,x,z);
    if(before< -r.steps&&after>=-r.steps&&Math.abs(across(r,x,z))<approach(r))return 1;
    if(pose.level===1&&before>=-r.steps&&after< -r.steps&&Math.abs(across(r,pose.x,pose.z))<approach(r))return 2;
  }
}
export function foyerAt(x,z,level=2){
  for(const r of foyers){
    if(stacked.includes(r)&&level!==1)continue;
    const d=depth(r,x,z);
    if(d< -r.steps||d>r.depth+(r.link?0:.35))continue;
    const v=across(r,x,z);
    if(Math.abs(v-r.offset)>r.width/2+.33)continue;
    return {r,d,v};
  }
}
export function lowerEntry(x,z){
  const entry=foyerAt(x,z,1);
  return !!entry&&stacked.includes(entry.r)&&entryPath(entry);
}
export function entryPath({r,d,v}){
  if(d<-.36)return Math.abs(v)<approach(r);
  if(r.link||d<1.41)return throughDoor(r,v);
  if(d>r.depth-.49)return false;
  const a=Math.abs(v-r.offset);
  if(a>r.width/2-.42)return false;
  // The bench and plants only occupy the edges of the foyer.
  if(d>r.depth-1.39&&a>r.width/2-1.4)return false;
  return d<1.78||d>r.depth-1.52||a<r.width/2-.965;
}
export function entryHeight({r,d}){
  return r.y*Math.min(1,(d+r.steps)/(r.steps-r.landing));
}
