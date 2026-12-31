// Offline regression for the free-origin planner. The gate walk in
// check:walks uses the original shared tree, not the point-to-point search.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {plates} from '../web/drawings/catalog.js';
import {routeGrid,routeSheet} from '../web/drawings/route-grid.js';
import {planner} from '../web/navigation/planner.js';
import {walkingMap,walkDirections} from '../model/walk-map.mjs';

const data=JSON.parse(readFileSync(new URL('../web/drawings/paths.json',import.meta.url)));
const grid=routeGrid(data),plan=planner(grid,data.links),map=walkingMap();
const stops=plates.map(p=>{
  const id=routeSheet(grid,p,data.info.bounds[p.no]).example();
  assert(grid.value(id),'没有可走的示例点 '+p.no);
  return {sheet:p.no,id};
});
let pairs=0,same=0;
for(const b of stops){
  for(const a of stops){
    if(a===b)continue;
    const label=a.sheet+' → '+b.sheet;
    const route=plan(a.id,b.id);
    assert.equal(route[0],a.id,label);
    assert.equal(route.at(-1),b.id,label);
    if(a.id===b.id){
      assert.deepEqual(route,[a.id],label);
      same++;
    }else{
      const local={...grid,start:a.id};
      for(const fast of [false,true])walkDirections(map,local,route,label,fast);
    }
    pairs++;
  }
  console.log('已核对至 '+b.sheet+'，共 '+pairs+' 组');
}
console.log({sheets:stops.length,pairs,walked:pairs-same,same});
