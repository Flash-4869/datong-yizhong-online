// The browser and the offline route checks share the complete movement
// contract. Only the decoder for the 1600 x 1600 terrain mask differs.
import {occupied,onCourt} from './facilities.js?v=47';
import {inShelter} from './landmarks.js?v=47';
import {renewedGround} from './layout.js?v=11';
import {diningFloor,westPass} from './dining-plan.js?v=47';
import {standPath} from './field-plan.js?v=47';

export function terrain(clearPixel){
  return (x,z,simple)=>Math.abs(x)<188&&Math.abs(z)<182&&!occupied(x,z,simple)&&
    (westPass(x,z)??(inShelter(x,z)||onCourt(x,z)||renewedGround(x,z)||
      clearPixel(Math.floor(x*4+800),Math.floor(z*4+800))));
}
export function walkingSurface(current,free){
  function walkable(x,z,level=diningFloor(x,z)??2){
    const path=current.school?.path(x,z,level);
    if(path!==undefined)return path;
    if(current.name==='real'){
      // A missing room on an upper storey cannot resolve to a patch of
      // lawn several metres below it. Reach the ground via a stair.
      if(level!==2)return false;
      const stands=standPath(x,z);
      if(stands!==undefined)return stands;
    }
    if(current.facadeObstacle?.(x,z))return false;
    return current.entrance?.walkable(x,z)??free(x,z,current.name!=='real');
  }
  function advance(pose,x,z){
    if(!current.school)return walkable(x,z);
    const level=current.school.nextLevel(pose,x,z);
    if(!walkable(x,z,level))return false;
    if(level!==2||diningFloor(x,z,level))pose.level=level;
    else if(pose.level)delete pose.level;
    return true;
  }
  return {walkable,advance};
}
