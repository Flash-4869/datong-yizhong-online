import {routeGrid,routeSheet,stopsAlong,waypoints} from '../web/drawings/route-grid.js';
import {plates} from '../web/drawings/catalog.js';
import {build} from '../web/drawings/atlas.js';

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {clearEdge} from '../model/reachability.mjs';
import {planOpenings,throughOpening} from '../model/plan-openings.mjs';
import {walkingMap,walkSegment,decodeWalk} from '../model/walk-map.mjs';
import {staircases,deckOf,floorOf} from '../web/buildings/staircases.js';
import {standSeats,standAisles,standRows,standBanks} from '../web/field-plan.js';
import {savedCommonSeat,commonSeatAt} from '../web/commons-layout.js';
import {wingAreas,floorLinks} from '../web/wing-plan.js';
const map=walkingMap();
const both=(a,b)=>walkSegment(map,a,b)&&walkSegment(map,b,a);
test('offline mask matches the number of black pixels in the canvas',()=>{
  const source=readFileSync(new URL('../web/walk.png',import.meta.url));
  const clear=decodeWalk(source);
  let free=0;
  for(let y=0;y<1600;y++)for(let x=0;x<1600;x++)if(clear(x,y))free++;
  assert.equal(free,2404952);
  assert.throws(()=>decodeWalk(source.subarray(0,64)));
  source[24]=8;
  assert.throws(()=>decodeWalk(source),/unsupported terrain/);
});

test('turn past the rail to change deck, including descending from the fifth floor',()=>{
  let count=0;
  for(const {center:x,dir,line,width,level,last,turn,foot,length} of staircases){
    for(let n=level;n<last;n++){
      const lane=(sign,d)=>({x:x+sign*width/4,z:line+dir*d,level:sign<0?n:n+1});
      const cross=d=>both(lane(-1,d),lane(1,d));
      assert(!cross(foot+.53));
      assert(!cross(turn-.05));
      assert(cross(length-.51));
      for(const sign of [-1,1])assert(both(lane(sign,.68),lane(sign,length-.51)));
      count++;
    }
    for(const [n,s] of [[last,-1],[level,1]]){
      assert.equal(map.walkable(x+s*width/4,line+dir*(foot+.43),n),false);
    }
  }
  assert.equal(count,42);
  // A bare ground pixel must never catch somebody on an upper deck.
  for(const level of [1,3,4,5,6])assert.equal(map.walkable(-15.875,148,level),false);
});

test('both exits from every outdoor seating row and all 270 saved seats work',()=>{
  for(const [i,bank] of standBanks.entries()){
    for(const {lane:x} of standRows)for(const side of [0,1]){
      assert(both({x,z:bank},{x,z:standAisles[i+side][0]}));
    }
  }
  assert.equal(standSeats.length,270);
  for(const {stand,eye} of standSeats){
    const seat=commonSeatAt(stand.x,stand.z);
    assert.deepEqual(seat.eye,eye);
    assert.deepEqual(savedCommonSeat(eye,'track'),stand);
    assert.equal(map.walkable(stand.x,stand.z),true);
  }
});

test('direct floor links, both booth porches and the open-air court use the normal movement rules',()=>{
  for(const {zone,stops} of floorLinks){
    for(const {view:{x,z,level},floor} of stops){
      assert.equal(deckOf(zone,floor),level);
      assert.equal(floorOf(zone,level),floor);
      assert(map.walkable(x,z,level));
    }
  }
  for(const {booth:{x,front,run,landing}} of wingAreas.filter(a=>a.booth)){
    assert(both({x,z:front-run-landing-.67},{x,z:front+.53}));
  }
  assert.equal(map.school.sheltered(-138.948,109.748,1),false);
  assert.equal(map.school.sheltered(-106.157,92.136,2),true);
});

test('a clear symbol must connect to a full approach, including the first study table',()=>{
  const all=planOpenings();
  assert.equal(all.length,1011);
  const east=all.find(d=>d.no==='A201'&&d.axis==='x'&&d.line===6.52);
  assert(east);
  assert(throughOpening(map,east));
  // A wall on the far side would be missed by just testing the centre.
  const stale={...map,advance:(p,x,z)=>x<east.line+.9&&map.advance(p,x,z)};
  assert(!throughOpening(stale,east));
  assert.equal(all.filter(d=>d.kind==='door').length,118);
});

test('two adjacent outdoor samples need a clear path between them',()=>{
  const a={x:-123.375,z:-77.375,level:2},b={...a,z:-77.25};
  for(const p of [a,b])assert(map.walkable(p.x,p.z,p.level));
  assert(!both(a,b));
  assert(!clearEdge(map,a,b,false));
  assert(!clearEdge(map,b,a,false));
});

test('every sheet has a walking example, using the encoded release data and actual floor changes',()=>{
  const data=JSON.parse(readFileSync(new URL('../web/drawings/paths.json',import.meta.url)));
  const g=routeGrid(data);
  const sheets=new Map(plates.map(p=>{
    const bounds=build(p).bounds;
    assert.deepEqual(bounds,data.info.bounds[p.no],p.no);
    return [p,routeSheet(g,p,bounds)];
  }));
  const used=new Set();
  for(const [pl,sheet] of sheets){
    const i=sheet.example(),path=g.path(i),stops=stopsAlong(sheets,path,pl);
    assert(sheet.includes(i),pl.no);
    assert.equal(path[0],g.start);
    assert.equal(path.at(-1),i);
    if(!sheet.site)assert.equal(stops.at(-1),pl);
    assert(waypoints(g,sheet,path).length);
    for(const stop of stops)assert(waypoints(g,sheets.get(stop),path).length);
    assert.equal(sheet.sample(-1000,-1000),-1);
    assert.equal(sheet.sample(...g.point(i)),i);
    if(pl.no==='B104')assert.deepEqual(stops.map(p=>p.no),['D101','B102','B103','B104']);
    if(pl.no==='A405')assert.deepEqual(stops.map(p=>p.no),['D101','A401','A402','A403','A404','A405']);
    for(let j=1;j<path.length;j++){
      if(used.has(path[j]))continue;
      const pose=k=>{
        const [x,z,level]=g.point(path[k]);
        return {x,z,level};
      };
      assert(both(pose(j-1),pose(j)),pl.no+' / '+path[j]);
      used.add(path[j]);
    }
  }
  assert.throws(()=>g.path(0));
  assert.throws(()=>routeGrid({...data,rows:[]}));
  assert.throws(()=>routeGrid({...data,info:{...data.info,version:2}}));
  assert(used.size>10000);
});
