// Use the same level-aware ownership as walking. In particular, the foot of
// the plaza steps and the first-floor entrance occupy the same XZ rectangle.
import {currentRoom,inHall,axis,lower,schoolPath} from './classroom-layout.js?v=43';
import {foyerAt} from './entry-layout.js?v=43';
import {insideCommons} from './commons-layout.js?v=43';

export function interiorView(x,z,level=2){
  const entry=foyerAt(x,z,level);
  const publicRoom=entry?(entry.d>0&&!entry.r.link?entry.r.zone:null):insideCommons(x,z,level);
  const teaching=!publicRoom&&!!(currentRoom(x,z)||
    (inHall(x,z,level)&&schoolPath(x,z,level)===true&&
     !(level===1&&z>lower.door&&Math.abs(x-axis)<lower.edge)));
  const zone=teaching?'teaching':publicRoom;
  return {x,z,level,zone,teaching};
}

// At the south approach the continuous teaching wings screen the rear
// buildings. Keep the glazed bridge, library and arena behind the open views.
// Outside this narrow approach the GPU decides, including through glazing.
export function publicSight(view,zone,part){
  const {x,z,level,teaching}=view;
  // Both side stair doors and the upper curtain wall look into the
  // library and arena. Let their depth tests decide, even inside school.
  if(zone==='library'||zone==='hall')return true;
  if(teaching)return zone==='corridor'&&(part!=='side'||level===1);
  if(!view.zone&&z>=58&&Math.abs(x-axis)<19)return zone==='corridor'&&part==='bridge';
  return true;
}

// The artwork on a rear wall is already needed when the visitor steps onto
// the landing. Measure to the footprint, not the origin of a long hall (or
// the campus origin used for the passages).
export function approachDistance(x,z,target,part){
  if(target.bounds){
    const {x0,x1,z0,z1}=target.bounds;
    return Math.hypot(Math.max(0,x0-x,x-x1),Math.max(0,z0-z,z-z1));
  }
  const dx=x-target.x,dz=z-target.z;
  if(target.id==='library')return Math.hypot(Math.max(0,Math.abs(dx+7)-11),Math.max(0,Math.abs(dz-3)-26));
  if(target.id==='canteen'){
    const upper=part==='upper';
    return Math.hypot(Math.max(0,Math.abs(dx+11)-11),Math.max(0,Math.abs(dz+(upper?22:2))-(upper?7:15)));
  }
  const depth=dz*target.s-dx*target.c;
  const across=dx*target.s+dz*target.c-(target.offset||0);
  return Math.hypot(Math.max(0,-depth,depth-(target.length??target.depth)),Math.max(0,Math.abs(across)-target.width/2));
}
