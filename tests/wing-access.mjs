import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {commonsPath,commonsHeight,insideCommons,commonSeatAt,savedCommonSeat,roomVisits,
  commonSeats,extensionSeats,diningSeats} from '../web/commons-layout.js';
import {arena,galleryAisles,galleryRows,tierSeats,rowRise} from '../web/indoor-plan.js';
import {staircases} from '../web/buildings/staircases.js';
import {wingAreas,wingLevel,wingSeats,wingStops} from '../web/wing-plan.js';
import {entryLevel,foyerAt,walkingStarts} from '../web/entry-layout.js';
import {replay} from '../web/updates.js';
import {passageLevel,passages} from '../web/passage-plan.js';
import {nextLevel} from '../web/classroom-layout.js';
import {Walker} from '../web/walk.js';
import {publicRoofs} from '../web/facades.js';

// Independent starting points on existing entrance routes. No jumping or
// relocation to an interior viewpoint is allowed during this traversal.
const routes={
  gate:[-41,10,131,146,[-34.875,134.625,2]],
  library:[-156,-96,87,139,[-101,95,1]],
  corridor:[-80,54,16,54,[-13.125,32,1]],
  boshi:[-80,54,-101,-41,[-13.125,-84,2]],
  hall:[70,130,29,143,[76,51.625,2]],
  'dorm-south':[-156,-99,-74,-52,[-127.75,-71,2]],
  'dorm-north':[-156,-99,-146,-126,[-127.5,-129,2]]
};
const step=(a,x,z)=>wingLevel(a,x,z)??passageLevel(a,x,z)??entryLevel(a,x,z)??nextLevel(a,x,z);
const seats=commonSeats.concat(extensionSeats,wingSeats,tierSeats);

test('each indoor shortcut is unique and each comparison reopens on a walkable floor',()=>{
  assert.equal(seats.length+diningSeats.length,3981);
  assert.equal(Object.values(wingStops).flat().length,50);
  for(const [zone,stops] of Object.entries(wingStops)){
    const ids=walkingStarts(zone).concat(stops).map(s=>s.id);
    assert.equal(new Set(ids).size,ids.length,zone);
  }
  const rows=JSON.parse(readFileSync(new URL('../web/updates.json',import.meta.url)));
  const views=rows.find(row=>row.lighting?.views.some(v=>v.image==='wing-lib-gate')).lighting.views;
  assert.equal(views.length,9);
  for(const v of views){
    const url=new URLSearchParams(replay(v));
    const [,,,x,,z]=url.get('v').split(',').map(Number),level=Number(url.get('floor')||2);
    assert.equal(url.get('mode'),'real');
    assert.equal(insideCommons(x,z,level),url.get('start'),v.image);
    assert.ok(commonsPath(x,z,level),v.image);
  }
});

const SCALE=8;
test('precipitation stays outside the wings, passage ceilings and stairwells',()=>{
  const inside=(x,z,y)=>publicRoofs.some(([a,b,c,d,h])=>x>a&&x<b&&z>c&&z<d&&y<h);
  const edges=(a,b,k)=>[a,b,...publicRoofs.flatMap(r=>r.slice(k,k+2)).filter(n=>n>a&&n<b)];
  const indoors=wingAreas.filter(r=>!r.open).concat(passages.flatMap(p=>p.cells),
    staircases.map(t=>({...t.bounds,roof:t.roof})));
  for(const {x0,x1,z0,z1,roof} of indoors){
    for(const x of edges(x0,x1,0))for(const z of edges(z0,z1,2)){
      assert.ok(inside(x,z,roof),'exposed inside '+[x,z,roof]);
    }
  }
  for(const [x,z] of [[-134,110],[11,4],[-45,-72],[-130,-101],[-142,102.9],[87,82],[96,110]])
    assert.equal(inside(x,z,1.65),false,'outdoor path '+[x,z]);
});

function walk(zone,[x0,x1,z0,z1,[startX,startZ,first]]){
  const width=(x1-x0)*SCALE,rows=(z1-z0)*SCALE,size=width*rows;
  const last=Math.max(...wingAreas.filter(r=>r.zone===zone).map(r=>r.level));
  const cells=new Uint8Array(size*(1+last-first)),heights=new Float32Array(cells.length);
  const index=(x,z,level=2)=>(level-first)*size+Math.round((z-z0)*SCALE)*width+Math.round((x-x0)*SCALE);
  const pos=i=>({x:x0+(i%width)/SCALE,z:z0+Math.floor(i%size/width)/SCALE,level:first+Math.floor(i/size)});
  for(let i=0;i<cells.length;i++){
    const {x,z,level}=pos(i);
    if(!commonsPath(x,z,level))continue;
    // The outdoor twin stairs at the library belong to the terrain mesh.
    if(!foyerAt(x,z,level)&&insideCommons(x,z,level)!==zone)continue;
    const y=commonsHeight(x,z,level);
    assert.ok(Number.isFinite(y));
    cells[i]=1;
    heights[i]=y;
  }
  // These two booths meet only on the outdoor paving. The campus-wide
  // check starts at a single point outside and traverses that link too.
  const queue=[index(startX,startZ,first)];
  if(zone==='gate')queue.push(index(3.125,134.625,2));
  for(const start of queue){
    assert.equal(cells[start],1);
    cells[start]=2;
  }
  for(let k=0;k<queue.length;k++){
    const i=queue[k],p=pos(i);
    for(const offset of [-width,-1,1,width]){
      const n=i+offset;
      if(n<0||n>=cells.length||Math.floor(n/size)!==p.level-first||Math.abs(i%width-n%width)>1)continue;
      const {x,z}=pos(n),level=step(p,x,z),j=n+(level-p.level)*size;
      if(!cells[j])continue;
      assert.ok(Math.abs(heights[j]-heights[i])<.124,'step at '+[zone,x,z,level]);
      assert.equal(step({x,z,level},p.x,p.z),p.level);
      if(cells[j]===1){cells[j]=2;queue.push(j)}
    }
  }
  const missed=cells.indexOf(1);
  if(missed!==-1)assert.fail('isolated at '+JSON.stringify(pos(missed)));
  return ({x,z,level})=>cells[index(x,z,level)]===2;
}

for(const [zone,bounds] of Object.entries(routes)){
  test(zone+' public floors, portals, viewpoints and seat exits connect to an entrance',()=>{
    const reaches=walk(zone,bounds);
    for(const v of [...(roomVisits[zone]??[]),...(wingStops[zone]??[]).map(s=>s.view)]){
      assert.ok(reaches(v),JSON.stringify(v));
      assert.equal(insideCommons(v.x,v.z,v.level),zone);
      assert.equal(commonSeatAt(v.x,v.z,1.074,undefined,v.level),undefined);
    }
    for(const r of wingAreas.filter(r=>r.zone===zone)){
      for(const d of r.doors){
        const {axis,line,at,level}=d;
        for(const delta of [-.762,0,.762]){
          const x=axis==='x'?line+delta:at,z=axis==='x'?at:line+delta;
          assert.ok(reaches({x,z,level}),JSON.stringify([r.name,x,z,level]));
          assert.ok(commonsPath(x,z,level));
        }
        const x=axis==='x'?line:at+d.width/2,z=axis==='x'?at+d.width/2:line;
        assert.equal(commonsPath(x,z,level),false,'jamb '+[x,z,level]);
      }
      for(const {x,z} of r.items)assert.equal(commonsPath(x,z,r.level),false);
    }
    for(const {eye,stand} of seats.filter(s=>s.id===zone)){
      const {x,z,level}=stand;
      assert.ok(reaches(stand),'stand '+JSON.stringify(stand));
      assert.equal(commonsPath(x,z,level),true);
      assert.equal(commonsPath(eye.x,eye.z,level),false);
      assert.equal(commonsHeight(x,z,level),commonsHeight(eye.x,eye.z,level));
      assert.deepEqual(commonSeatAt(x,z,1.074,undefined,level)?.eye,eye);
      const saved=Object.fromEntries(Object.entries(eye).map(([k,n])=>[k,+n.toFixed(4)]));
      assert.deepEqual(savedCommonSeat(saved,zone),stand);
      assert.equal(savedCommonSeat({...saved,y:1.65},zone),undefined);
    }
  });
}

test('the east and west library stairs form a full loop in either direction',()=>{
  // Independent of the generated partitions. Walk from inside the east
  // entrance, through the west stacks and back without changing viewpoints.
  const loop=[[-108,95],[-108,93.48],[-122.36,93.48],[-122.36,92.314],[-125,92.314],
    [-125,95.5],[-146.79,95.5],[-146.79,105.1],[-150.36,105.1],[-150.36,129.05],
    [-153.57,129.05],[-153.57,132.5],[-142.15,132.5],[-142.15,129.05],[-145.52,129.05],
    [-145.52,105.2],[-146.79,105.2],[-146.79,95.967],[-132.78,95.967],[-132.78,99.93],
    [-112.86,99.93],[-112.86,93.48],[-108,93.48],[-108,95]];
  for(const points of [loop,loop.toReversed()]){
    let pose={x:points[0][0],z:points[0][1],level:1};
    const changes=[];
    for(const [a,b] of points.slice(1)){
      const start=pose,count=Math.ceil(Math.hypot(a-start.x,b-start.z)/.04);
      for(let i=1;i<=count;i++){
        const x=start.x+(a-start.x)*i/count,z=start.z+(b-start.z)*i/count,level=step(pose,x,z);
        assert.equal(commonsPath(x,z,level),true,'library at '+[x,z,level]);
        assert.ok(Math.abs(commonsHeight(x,z,level)-commonsHeight(pose.x,pose.z,pose.level))<.045);
        if(level!==pose.level)changes.push(level);
        pose={x,z,level};
      }
    }
    assert.deepEqual(changes,[2,1]);
  }
});

test('the original flat aisle is clear and every set of bleacher steps can be walked up and down',()=>{
  const places=seats.filter(s=>s.id==='hall'&&(tierSeats.includes(s)||extensionSeats.includes(s)));
  assert.equal(places.length,192);
  assert.equal(wingSeats.length,2690);
  for(let i=0;i<=200;i++){
    const z=51.65+i*.09;
    assert.equal(commonsPath(81.744,z),true);
    assert.ok(Math.abs(commonsHeight(81.744,z)-arena.y)<.003);
  }
  for(const side of [-1,1])for(const d of galleryAisles){
    const p={x:arena.x+d,z:arena.z+side*9.7,yaw:side===1?Math.PI:0};
    const walk=(ahead,fast)=>{
      const body=new Walker();
      body.pace=2;
      for(let i=0;i<(fast?12:40);i++)body.advance(.09,p,0,ahead,fast,(x,z)=>commonsPath(x,z));
    };
    walk(1,false);
    assert.equal(commonsHeight(p.x,p.z),arena.y+2*rowRise);
    assert.ok(Math.abs(Math.abs(arena.z-p.z)-galleryRows[2]+.63)<.22);
    walk(-1,true);
    assert.ok(Math.abs(arena.z-p.z)<10);
  }
});

test('one storey does not restore a seat or a stair landing from a different floor',()=>{
  const lower=wingSeats.find(s=>s.id==='library'&&s.eye.level===1);
  const view={...lower.eye,level:2};
  assert.equal(savedCommonSeat(view,'library').level,2);
  assert.equal(savedCommonSeat(lower.eye,'library').level,1);
  assert.equal(commonsPath(-153.574,132,2),false);
  assert.equal(commonsPath(-142.151,132,1),false);
  assert.equal(commonsPath(-149,130.692,1),false);
  assert.equal(commonsPath(-149,130.692,2),false);
});
