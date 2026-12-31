// The same west bleacher survey drives the mesh, walking lanes, saved
// seats and C302. Seats face the track (+X). The outer ends remain railed.
export const standBanks=[-80.46,-70.6,-60.74];
export const standAisles=[[-84.845,.51],[-75.53,1.059],[-65.67,1.059],[-56.355,.51]];
export const standRows=Array.from({length:6},(_,i)=>{
  const x=71.768-.75*i;
  return {x,lip:x+.402,lane:x+.318,y:.272+.305*i};
});
export const standSeats=[];
for(const bank of standBanks)for(const [row,{x,lane}] of standRows.entries()){
  for(let j=-7;j<=7;j++){
    const z=bank+j*.515;
    standSeats.push({id:'track',row,bank,
      eye:{x,y:1.19,z,yaw:Math.PI/2,pitch:-.106,fov:72},stand:{x:lane,z}});
  }
}
export const inStands=(x,z)=>x>67.49&&x<72.59&&z> -85.53&&z< -55.67;
const inAisle=z=>standAisles.some(([mid,half])=>Math.abs(z-mid)<half-.212);
export function seatRow(x){
  return Math.round((standRows[0].lane-x)/.75);
}
export function standPath(x,z){
  if(!inStands(x,z))return;
  if(x<68.065||z< -85.143||z> -56.057)return false;
  if(inAisle(z))return true;
  const row=standRows[seatRow(x)];
  return !!row&&Math.abs(x-row.lane)<.153;
}
export function standHeight(x,z){
  // Flat at a seat and across its entire row. Blend into the continuous
  // stair incline inside the bays, without a discontinuity at either end.
  const r=standRows[seatRow(x)];
  const slope=Math.min(1.797,(72.59-x)*.305/.75);
  if(!r)return slope;
  const bank=standBanks.find(t=>Math.abs(z-t)<4.2);
  if(bank===undefined)return slope;
  return slope+(r.y-slope)*Math.min(1,(4.2-Math.abs(z-bank))/.36);
}
