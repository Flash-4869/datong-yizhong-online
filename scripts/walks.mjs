// Optional full regression after changing the geometry or the controller.
// The normal preflight checks all samples and the union of target routes.
// Here we also walk *every* edge both ways and steer, brake and reverse
// from the gate for every distinct target. This can take tens of minutes.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {encodeRoutes,walkLinks} from '../model/route-cache.mjs';
import {crossings} from '../web/navigation/planner.js';
import {checkRoutes} from '../model/reachability.mjs';
import {walkingMap,walkDirections,walkSegment} from '../model/walk-map.mjs';
import {routeGrid} from '../web/drawings/route-grid.js';

const source=readFileSync(new URL('../web/drawings/paths.json',import.meta.url),'utf8');
const grid=routeGrid(JSON.parse(source)),map=walkingMap();
const seen=new Set();
let edges=0;
function point(i){
  const [x,z,level]=grid.point(i);
  return {x,z,level};
}

function roundTrips(data){
  const links=walkLinks(map,data);
  assert(encodeRoutes(data,links)===source,'Run npm run build:routes after editing the layout.');
  const {next}=crossings(grid,links);
  const {parent,start}=data;
  for(let i=0;i<parent.length;i++){
    if(!parent[i]||i===start)continue;
    const j=parent[i]-1,a=point(i),b=point(j);
    const k=a.x===b.x?(a.z<b.z?3:2):(a.x<b.x?1:0);
    assert(next(i,k)===j&&next(j,k^1)===i,'Missing two-way navigation edge '+i);
    if(!walkSegment(map,a,b)||!walkSegment(map,b,a))throw Error('Blocked segment '+JSON.stringify({a,b}));
    if(++edges%500000===0)console.log('步行路段往返',edges);
  }
}

function visit(i,key,label){
  if(seen.has(i))return;
  walkDirections(map,grid,grid.path(i),key+' / '+label);
  seen.add(i);
  if(seen.size%250===0)console.log('已从南门走到并返回的目标位置',seen.size);
}

console.log('核对路线文件和实景通行规则…');
const {targets,indoor,exteriorOnRoute,stats}=checkRoutes(map,roundTrips,visit);
assert.equal(edges,indoor+exteriorOnRoute-1);
console.log({edges,targets,distinctStops:seen.size,stats});
