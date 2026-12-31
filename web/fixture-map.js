// These few remaining obstructions are too narrow for the old terrain
// image or project beyond their host wall. The full route tree is not
// needed to honour them during ordinary first-person walks.
import {fixtures} from './fixture-runs.js?v=47';

export function fixtureMap({x0,z0,metre,width,depth,runs}){
  const cells=new Set(),size=width*depth;
  let cursor=0;
  for(let j=0;j<runs.length;j+=2){
    cursor+=runs[j];
    for(let n=0;n<runs[j+1];n++)cells.add(cursor++);
  }
  return (x,z,level=2)=>{
    const u=Math.round((x-x0)*metre),v=Math.round((z-z0)*metre);
    return u>=0&&u<width&&v>=0&&v<depth&&cells.has(u+v*width+(level-1)*size);
  };
}
export const fixtureAt=fixtureMap(fixtures);
