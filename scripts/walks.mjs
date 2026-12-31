// Optional full regression after changing the geometry or the controller.
// The normal preflight checks all samples and the union of target routes.
// Here we also walk *every* edge both ways and steer, brake and reverse
// from the gate for every distinct target. This can take tens of minutes.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {encodeRoutes} from '../model/route-cache.mjs';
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
  assert(encodeRoutes(data)===source,'Run npm run build:routes after editing the layout.');
  const {parent,start}=data;
  for(let i=0;i<parent.length;i++){
    if(!parent[i]||i===start)continue;
    const a=point(i),b=point(parent[i]-1);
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
