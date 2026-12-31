// Exhaustive four-neighbour connectivity over the walking surface, followed
// by continuous two-way replay of the paths to the individual checkpoints.
// No preview pose, jump or floor selection is a source for this search.
import assert from 'node:assert/strict';
import {walkingMap,walkSegment} from './walk-map.mjs';
import {planOpenings,throughOpening} from './plan-openings.mjs';
import {levels,classrooms,roomView,stairs,stairView,entryView,savedSeat,seatedAt,desks,
  classDoors,nearbySeat,plazaDoors} from '../web/classroom-layout.js';
import {room} from '../web/buildings/teaching.js';
import {staircases} from '../web/buildings/staircases.js';
import {wingAreas,wingStops} from '../web/wing-plan.js';
import {passages} from '../web/passage-plan.js';
import {walkingStarts,foyers,lanes} from '../web/entry-layout.js';
import {allSeats,commonSeatAt,roomVisits} from '../web/commons-layout.js';
import {diningFloor,inDining,diningWalk} from '../web/dining-plan.js';
import {standAisles,standRows,standBanks,inStands} from '../web/field-plan.js';
import {landmarks} from '../web/landmarks.js';

const x0=-188,z0=-182;
const origin={x:-15.875,z:148,level:2};
const last=Math.max(...levels,...wingAreas.map(r=>r.level),...staircases.map(s=>s.last));
const metre=8;
const width=-2*x0*metre,depth=-2*z0*metre,plane=width*depth;
const index=(x,z,level=2)=>Math.round((x-x0)*metre)+Math.round((z-z0)*metre)*width+(level-1)*plane;
const position=i=>({x:x0+i%width/metre,z:z0+Math.floor(i%plane/width)/metre,level:1+Math.floor(i/plane)});
const start=index(origin.x,origin.z);
const neighbours=[-1,1,-width,width];

// Cover the original overlapping surfaces and derive the scan bounds of
// every additional storey from its rooms and stairs. The default deck also
// includes the whole outdoor terrain (one sample every 12.5 cm).
function ranges(level){
  if(level===2)return [[x0,-x0,z0,-z0]];
  const bounds=[];
  if(level<=5)bounds.push([-82,56,49,82]);
  if(level===1)bounds.push([-160,-92,-45,22],[-159,-93,85,141],[-82,56,14,51]);
  for(const a of wingAreas)if(a.level===level)bounds.push([a.x0,a.x1,a.z0,a.z1]);
  for(const t of staircases)if(t.level<=level&&level<=t.last){
    const b=t.bounds;
    bounds.push([b.x0,b.x1,b.z0,b.z1]);
  }
  return bounds;
}

// Adjacent nodes can straddle the rounded edge of a tree or a plinth.
// On a level axis-aligned edge both directions visit the same three
// intermediate samples. On stairs replay both level decisions in full.
export function clearEdge(map,p,q,sloped){
  if(sloped||p.level!==q.level)return walkSegment(map,p,q)&&walkSegment(map,q,p);
  for(let i=1;i<4;i++){
    if(!map.walkable(p.x+(q.x-p.x)*i/4,p.z+(q.z-p.z)*i/4,p.level))return false;
  }
  return true;
}

function connected(map){
  const flags=new Uint8Array(plane*last);
  const height=new Float32Array(flags.length);
  const parent=new Int32Array(flags.length);
  let count=0,indoor=0;
  for(let level=1;level<=last;level++)for(const [a,b,c,d] of ranges(level)){
    const left=Math.max(0,Math.floor((a-x0)*metre)),right=Math.min(width-1,Math.ceil((b-x0)*metre));
    const bottom=Math.min(depth-1,Math.ceil((d-z0)*metre));
    for(let v=Math.max(0,Math.floor((c-z0)*metre));v<=bottom;v++){
      const z=z0+v/metre,row=v*width+(level-1)*plane;
      for(let u=left;u<=right;u++){
        const x=x0+u/metre,i=row+u;
        if(flags[i]||!map.walkable(x,z,level))continue;
        // The outside of the dining steps is terrain. The two halves of
        // its stairs choose their own deck, even for legacy URLs.
        if(inDining(x,z)?diningFloor(x,z,level)!==level:
          level!==2&&diningWalk(x,z,level)!==undefined)continue;
        const inside=map.school.path(x,z,level)===true;
        if(!inside&&level!==2)throw Error('Unowned upper surface '+JSON.stringify(position(i)));
        if(inside||inStands(x,z)||x< -93&&x> -159&&z> -44&&z<126)height[i]=map.height(x,z,level);
        flags[i]=inside?2:1;
        if(inside)indoor++;
        count++;
      }
    }
  }
  assert(flags[start],'South gate starting point blocked');
  const queue=new Int32Array(count);
  let length=1,reached=0;
  queue[0]=start;parent[start]=start+1;
  for(let k=0;k<length;k++){
    const i=queue[k],p=position(i),level=p.level;
    if(flags[i]===2)reached++;
    // The grid includes a non-walkable border at x0 and z0. Use the
    // movement engine to choose the landing before looking up its node.
    for(const step of neighbours){
      const flat=i+step;
      if(parent[flat]&&flags[i]===1&&flags[flat]===1)continue;
      const q=position(flat);
      if(q.level!==level||Math.abs(q.x-p.x)>.126)continue;
      const to=map.school.nextLevel(p,q.x,q.z),next=flat+(to-level)*plane;
      if(!flags[next]||parent[next]||Math.abs(height[next]-height[i])>.185)continue;
      q.level=to;
      if(map.school.nextLevel(q,p.x,p.z)!==level||!clearEdge(map,p,q,height[i]!==height[next]))continue;
      parent[next]=i+1;
      queue[length++]=next;
    }
  }
  if(length!==count){
    const miss=[];
    for(let i=0;i<flags.length&&miss.length<6;i++)if(flags[i]&&!parent[i])miss.push(position(i));
    throw Error('Unreachable samples '+(count-length)+' ('+(indoor-reached)+' indoor) '+JSON.stringify(miss));
  }
  return {flags,height,parent,indoor,outside:length-reached,unclaimed:count-length};
}

// Share the already verified prefix when a second seat uses the same aisle.
// A rounded grid point alone cannot prove access to an exact door centre.
function replayer(map,grid){
  const {parent}=grid;
  const checked=new Set([start]);
  const both=(a,b)=>walkSegment(map,a,b)&&walkSegment(map,b,a);
  function replay(at){
    const path=[];
    for(let j=at;!checked.has(j);j=parent[j]-1)path.push(j);
    for(let k=path.length-1;k>=0;k--){
      const dest=path[k],from=parent[dest]-1;
      if(!both(position(from),position(dest)))return false;
      checked.add(dest);
    }
    return true;
  }
  function access(p){
    if(!map.walkable(p.x,p.z,p.level))return false;
    const i=index(p.x,p.z,p.level);
    for(const step of [0,...neighbours,width+1,width-1,1-width,-1-width]){
      if(parent[i+step]&&both(position(i+step),p)&&replay(i+step))return true;
    }
    return false;
  }
  return {access,both,checked};
}


function checkTargets(map,grid){
  const {access,both,checked}=replayer(map,grid);
  const problems=[],stats={};
  function test(key,label,point,valid=true){
    const {x,z}=point,level=point.level??diningFloor(x,z)??2;
    if(!valid||!access({x,z,level}))problems.push({key,label,x,z,level,valid});
    stats[key]=(stats[key]||0)+1;
  }
  for(const b of classrooms){
    test('classrooms',b.code,roomView(b.level,b.id));
    for(const d of classDoors)test('classDoors',b.code,{x:b.dx+d,z:room.front+b.dz,level:b.level});
    for(let i=0;i<desks.length;i++){
      const step=savedSeat({...seatedAt(i,b),level:b.level});
      test('desks',b.code+' / '+i,{...step,level:b.level},nearbySeat(step.x,step.z)===i);
    }
  }
  for(const x of plazaDoors)test('front','plaza',{x,z:57.6});
  for(const high of [false,true])test('front','entrance',entryView(high));
  for(const s of stairs)for(const level of levels)test('mainSteps',s.id,stairView(level,s.id));
  for(const seat of allSeats){
    const {x,z,level}=seat.stand;
    test('seats',seat.id,seat.stand,commonSeatAt(x,z,1.074,undefined,level)===seat);
  }
  for(const [zone,views] of Object.entries(roomVisits)){
    for(const v of views)test('visits',zone+' / '+v.label,v);
    for(const v of walkingStarts(zone))test('entrances',zone+' / '+v.label,v.view);
  }
  for(const stops of Object.values(wingStops))for(const v of stops)test('guide',v.id,v.view);
  for(const r of foyers)for(const v of lanes(r)){
    const level=['corridor','library'].includes(r.zone)?1:2;
    test('porches',r.label,{x:r.x+r.s*v,z:r.z+r.c*v,level});
  }
  // Check the plan independently, and also include any opening that
  // was accidentally omitted from the plan in the physical walk below.
  for(const door of planOpenings()){
    const {axis,line,at,level,kind}=door;
    const centre=axis==='x'?{x:line,z:at,level}:{x:at,z:line,level};
    test(kind==='door'?'drawnDoors':'drawnPassages',door.no,centre,
      [-.235,0,.235].every(offset=>throughOpening(map,door,offset)));
  }
  const ports=new Set();
  function opening(label,{axis,line,at,level}){
    const id=[axis,line.toFixed(4),at.toFixed(4),level].join('/');
    if(ports.has(id))return;
    ports.add(id);
    test('portals',label,{x:axis==='x'?line:at,z:axis==='x'?at:line,level});
  }
  for(const r of wingAreas){
    for(const d of r.doors)opening(r.group.name+' / '+r.name,d);
    // For each corner select the nearest genuinely free grid point, not
    // the wall itself, the back of a wardrobe or an unbuilt landing.
    if(r.flight)continue;
    const {x0,x1,z0,z1,level}=r;
    const corners=[[x0,z0],[x0,z1],[x1,z0],[x1,z1]].map(([x,z])=>({x,z,d:Infinity}));
    for(let u=Math.ceil(x0*metre);u<=x1*metre;u++)for(let v=Math.ceil(z0*metre);v<=z1*metre;v++){
      const x=u/metre,z=v/metre;
      if(grid.flags[index(x,z,level)]!==2)continue;
      for(const c of corners){
        const d=(x-c.x)**2+(z-c.z)**2;
        if(d<c.d){c.d=d;c.point={x,z,level}}
      }
    }
    for(const c of corners){
      assert(c.point,r.group.name+' / '+r.name+' is empty');
      test('corners',r.group.name+' / '+r.name,c.point);
    }
  }
  for(const p of passages)for(const d of p.doors)opening(p.name,d);
  for(const t of staircases){
    const {line,dir,center,width,foot,turn,length}=t;
    for(let n=t.level;n<=t.last;n++){
      opening(t.name,{axis:'z',line,at:center,level:n});
      if(n===t.last)break;
      const point=(u,d,level=n)=>({x:center+u,z:line+dir*d,level});
      const a=width/4,h=length-.594;
      const route=[point(0,-.629),point(0,.765),point(-a,.765),point(-a,foot),point(-a,turn),
        point(-a,h),point(a,h,n+1),point(a,turn,n+1),point(a,foot,n+1),point(a,.765,n+1),
        point(0,.765,n+1),point(0,-.629,n+1)];
      test('returns',t.name,route[0],route.every((p,i)=>i===0||both(route[i-1],p)));
    }
  }
  for(const [z] of standAisles)test('bleachers','top',{x:68.13,z});
  for(const [i,z] of standBanks.entries())for(const {lane:x} of standRows){
    const a={x,z:standAisles[i][0]},b={x,z:standAisles[i+1][0]};
    test('rows',i,{x,z},both(a,b));
  }
  for(const b of landmarks.filter(b=>b.ground))test('grounds',b.name,{x:b.ground[0],z:b.ground[2]});
  for(const [label,x,z] of [['basketball',151,74],['field',118.4,-70],['track',152.85,-4.95],
    ['tennis-ne',54.1,-151],['tennis-se',54.1,-130],['tennis-nw',35.8,-151],['bike',-13,-147.44],
    ['west gate',-168,20.88],['west road',-181.9,20.88],['bridge',-13.15,-72],
    ['east booth',3.17,140.07],['west booth',-34.87,140.07]])test('outside',label,{x,z});
  if(problems.length)throw Error('Unverified return routes '+problems.length+' '+JSON.stringify(problems.slice(0,8)));
  return {stats,edges:checked.size-1};
}

export function checkRoutes(map=walkingMap(),onGrid){
  const grid=connected(map);
  if(onGrid)onGrid({...grid,width,depth,metre,plane,last,x0,z0,start});
  const {stats,edges}=checkTargets(map,grid);
  const targets=Object.values(stats).reduce((a,b)=>a+b,0);
  return {indoor:grid.indoor,exteriorOnRoute:grid.outside,targets,edges,stats};
}
