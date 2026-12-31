import {fixtureAt} from './fixture-map.js?v=47';
import {commonsPath,commonsHeight} from './commons-layout.js?v=47';
import {diningStep} from './dining-plan.js?v=47';
import {passageLevel} from './passage-plan.js?v=47';
import {wingAt,wingLevel} from './wing-plan.js?v=47';
import {entryLevel} from './entry-layout.js?v=47';
export function indoorSurface(school,obstructed=fixtureAt){
  return {
    sheltered:(x,z,level)=>!wingAt(x,z,level)?.open,
    nextLevel:(pose,x,z)=>diningStep(pose,x,z)??wingLevel(pose,x,z)??
      passageLevel(pose,x,z)??entryLevel(pose,x,z)??school.nextLevel(pose,x,z),
    floor:(x,z,level)=>school.floor(x,z,level)??commonsHeight(x,z,level),
    path:(x,z,level)=>obstructed?.(x,z,level)?false:commonsPath(x,z,level)??school.path(x,z,level),
  };
}
