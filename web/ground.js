// Shared links, the map, archive and keyboard navigation enter the same
// walkable scene. Never project an old aerial pose vertically onto a roof.
import {eyeHeight} from './walk.js?v=43';

export const aerialStop=id=>id==='overview'||id==='field';
export const streetStop=id=>id==='overview'?'gate':id==='field'?'track':id;

export function firstPersonPose(start,saved,free){
  const valid=saved&&['x','y','z','yaw','pitch','fov'].every(k=>Number.isFinite(saved[k]))&&
    saved.y>=1&&saved.y<=2.5&&Math.abs(saved.pitch)<=1.58&&Math.abs(saved.yaw)<=1e5&&
    saved.fov>=16&&saved.fov<=110&&free(saved.x,saved.z);
  const {x,z,yaw,pitch,fov}=valid?saved:start;
  return {x,y:eyeHeight,z,yaw,pitch,fov,range:0};
}
