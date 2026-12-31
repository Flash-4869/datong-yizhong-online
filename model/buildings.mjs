// Read the same metre grids as the real scene. Keep Blender, fs and assertions
// outside the browser bundle. Capture the drawing calls BEFORE paper scaling.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync,writeFileSync,realpathSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build,render} from '../web/drawings/atlas.js';
import {pick,plates} from '../web/drawings/catalog.js';
import {Drawing} from '../web/drawings/pen.js';
import {levels,classrooms,desks,furniture,stairs,run,turn,steps,halfWidth,lower,plazaDoors,hallWindows,
  elevation,schoolPath} from '../web/classroom-layout.js';
import {room,deskGrid,fanCentres,tallSash,paneWidth,gallery,gallerySides,portal,bridgeDoors} from '../web/buildings/teaching.js';
import {bridge,bridgeBenches,tierSeats} from '../web/indoor-plan.js';
import {library,rotunda,centre,libraryStair,readingTable,readingSeats,chairOffset,windowStools,
  archive,bookRows,archiveTables,link,eastDoors,stacks} from '../web/buildings/library.js';
import {canteen,diningShell,diningAreas,southEntry,clearSouth,southFront,serviceWindows,mealDoors,
  mealRise,eastEntry,flight,starts,run as mealRun,benchX,benchZ,tablesOn,table,lineUp,passage} from '../web/buildings/dining.js';
import {diningWalk,diningHeight,diningFloor} from '../web/dining-plan.js';
import {diningFaces} from '../web/dining-shell.js';
import {wingAreas,floorLinks,wingSeats} from '../web/wing-plan.js';
import {passages} from '../web/passage-plan.js';
import {staircases,floorOf} from '../web/buildings/staircases.js';
import {standSeats,standRows,standAisles} from '../web/field-plan.js';
import {foyers,exits} from '../web/entry-layout.js';
import {commonSeats,diningSeats,extensionSeats,commonsHeight,commonsPath} from '../web/commons-layout.js';

const rounded=v=>typeof v==='number'?Math.round(v*1e5)/1e5:v;
const key=(name,args)=>name+' '+args.map(rounded).join(' ');
function inspect(id,level=1){
  const p=new Drawing(),plate=pick(id,level),calls=new Set();
  for(const name of ['opening','stair','box','chair','dot','case','rect','entrance','study','bench']){
    const original=p[name];
    p[name]=function(...args){
      for(let n=2;n<=args.length;n++)calls.add(key(name,args.slice(0,n)));
      return original.apply(this,args);
    };
  }
  build(plate,p);
  // Each request below names a real primitive and an ordered prefix of its
  // arguments. Tolerance is 0.01 mm. Ink and symbol style may change freely.
  return {p,has(name,...args){
    const expected=key(name,args);
    assert(calls.has(expected),plate.no+' missing '+expected);
  }};
}
function checkTeaching(){
  assert(room.doors[1]-room.doors[0]>room.clear && room.clear>.54,'overlapping or narrow classroom doors');
  assert(gallerySides.every((d,i,a)=>d.w>.54&&(!i||d.lo>a[i-1].hi)),'gallery openings overlap');
  const rooms=classrooms.map(({code,level,dx,dz})=>({code,level,dx,dz,y:elevation(level)}));
  const south=room.windows,doors=room.doors;
  assert.equal(rooms.length,40);
  assert.equal(new Set(rooms.map(r=>r.code)).size,rooms.length);
  assert.equal(new Set(desks.map(({x,z})=>key('desk',[x,z]))).size,desks.length);
  const detail=inspect('classroom');
  for(const {x,z} of fanCentres)detail.has('dot',x,z,.074);
  for(const level of levels){
    const {has}=inspect('teaching',level);
    for(const {dx,dz,code} of rooms.filter(r=>r.level===level)){
      for(const u of doors){
        const x=dx+u,z=dz+room.front;
        has('opening','z',z,x,room.clear,'door');
        for(const offset of [-.25,0,.25])assert(schoolPath(x,z+offset,level),code+' blocked door '+u);
      }
      for(const x of south)has('opening','z',room.back+dz,x+dx,paneWidth(tallSash(level)),'glass');
      for(const {x,z} of desks){
        has('box',x+dx,z+dz,furniture.depth,furniture.top,'fit');
        assert.equal(schoolPath(x+dx,z+dz,level),false,code+' desk is walkable');
      }
    }
    for(const {x,z} of stairs)has('stair','z',z,z-run,x+.04,x+halfWidth,steps);
  }
  const bridgePlan=inspect('bridge'),main=inspect('teaching',2);
  for(const u of bridgeDoors){
    for(const plan of [main,bridgePlan])plan.has('opening','z',bridge.z,bridge.x+u,portal.width,'open');
  }
  for(const sign of [-1,1])for(const {z,w} of gallerySides){
    bridgePlan.has('opening','x',bridge.x+sign*gallery.half,z,w,'open');
    assert(commonsPath(bridge.x+sign*gallery.half,z,2),'rear passage blocked '+z);
  }
  return {rooms,room,desks,furniture,deskGrid,fanCentres,stairs,run,turn,steps,halfWidth,lower,plazaDoors,hallWindows,
    bridge,bridgeBenches,gallery,portal,bridgeDoors,windows:levels.map(n=>paneWidth(tallSash(n)))};
}
function checkLibrary(){
  const low=inspect('library'),high=inspect('library',2);
  const {x,z}=library;
  const {shelf,table:t,side,westDoor}=archive;
  for(const {p} of [low,high]){
    // Check the actual outline, not just a label at the centre.
    const arc=p===low.p?p.layers.survey:p.layers.glass;
    for(const [a,b] of [[1,0],[0,1],[-1,0]]){
      const pt=[centre.x+a*rotunda.r,centre.z+b*rotunda.r].map(n=>+n.toFixed(4)).join(' ');
      assert(arc.some(s=>s.includes('L'+pt)||s.includes('M'+pt)),'library projection '+pt);
    }
  }
  high.has('opening','x',x+link.east,z,link.entry.step*link.entry.count,'gap');
  for(const u of eastDoors){
    high.has('opening','x',x,z+u,link.entry.step-.1,'door');
    assert(commonsPath(x,z+u,2),'library entry');
  }
  for(const [line,d] of [[archive.west,westDoor],[archive.east,side]])
    high.has('opening','x',x+line,z+d.z,d.w,'gap');
  for(const d of bookRows)high.has('case',x-d,z+shelf.z,shelf.w,shelf.d);
  for(const v of archiveTables){
    high.has('box',x+t.x,z+v,t.w,t.d);
    for(const i of [-1,0,1])high.has('chair',x+t.chair,z+v+i*t.pitch);
  }
  const {foot,run,steps,divider,half}=libraryStair;
  high.has('box',centre.x,centre.z,readingTable.w,readingTable.d);
  const chairs=[];
  for(const s of [-1,1]){
    high.has('stair','x',foot,foot-run,z+s*divider,z+s*half,steps);
    for(const [i,dz] of readingSeats.entries()){
      const u=centre.x+s*chairOffset(i),v=centre.z+dz;
      high.has('chair',u,v);
      chairs.push([u,v]);
    }
  }
  return {origin:library,rotunda,centre,libraryStair,readingTable,chairs,windowStools,archive,bookRows,archiveTables,link,eastDoors,stacks};
}
function checkDining(){
  assert(starts[1]+mealRun<flight.back && flight.landing>0 && flight.count>0,'dining landings');
  assert(clearSouth>.54 && clearSouth/2<southEntry.cut,'south opening');
  const {x,y,z}=canteen;
  const seats=[...commonSeats,...extensionSeats,...diningSeats].filter(s=>s.id==='canteen');
  const positions=new Set(seats.map(({eye:p})=>key(diningFloor(p.x,p.z,p.level),[p.x,p.z])));
  const tables=[];
  for(const level of [1,2]){
    const {has}=inspect('canteen',level);
    for(const {d,v} of tablesOn(level)){
      const u=x-d,w=z+v;
      tables.push({level,x:u,z:w,y:y+(level-1)*mealRise});
      has('box',u,w,table.w,table.d);
      assert.equal(diningWalk(u,w,level),false,'walkable dining table '+[level,u,w]);
      for(const dx of [-benchX,benchX])for(const dz of [-benchZ,benchZ]){
        has('dot',u+dx,w+dz,table.r,'seat');
        assert(positions.has(key(level,[u+dx,w+dz])),'missing seat '+[level,u,w]);
      }
    }
    for(const face of diningFaces)for(const bay of face.bays){
      if((bay.lo<5)!==(level===1))continue;
      const ns=face.name==='north'||face.name==='south';
      has('opening',ns?'z':'x',ns?face.z:face.x,
        ns?face.x+bay.center*Math.cos(face.angle):face.z-bay.center*Math.sin(face.angle),bay.width,'glass');
    }
    for(const d of starts){
      const a=x-d,b=a-mealRun;
      has('stair','x',level===1?a:b,level===1?b:a,z+flight.mid-flight.width/2,z+flight.mid+flight.width/2,flight.count);
    }
  }
  assert.equal(tables.length*4,positions.size);
  assert.equal(seats.length,positions.size);
  for(const view of [inspect('canteen'),inspect('gate',2)]){
    view.has('opening','z',southFront,diningShell.x,clearSouth,'door');
  }
  const east=inspect('canteen');
  east.has('opening','x',diningShell.x+diningShell.w/2,z,eastEntry.step*eastEntry.count,'gap');
  for(const v of mealDoors){
    east.has('opening','x',x,z+v,eastEntry.step-.1,'door');
    assert(diningWalk(x,z+v,1),'east door '+v);
  }
  assert(diningWalk(diningShell.x,southFront,1),'south door');
  for(const [j,d] of starts.entries())for(let i=0;i<flight.count;i++){
    const u=x-d-(i+.5)*flight.tread,w=z+flight.mid;
    assert(diningWalk(u,w,j+1),'blocked stair '+[j,i]);
    const y0=y+(j+(i+.5)/flight.count)*mealRise/2;
    assert(Math.abs(diningHeight(u,w,j+1)-y0)<1e-6,'stair height '+[j,i]);
  }
  return {origin:canteen,diningShell,southFront,southEntry,clearSouth,mealDoors,eastEntry,serviceWindows,mealRise,
    flight,starts,tables,table,benchX,benchZ,lineUp,passage,faces:diningFaces,
    areas:diningAreas.map(({name,level,rect,columns})=>({name,level,rect,columns}))};
}

export function inspectBuildings(){
  const teaching=checkTeaching(),library=checkLibrary(),dining=checkDining();
  const wings=wingAreas.map(({group,...area})=>({...area,group:group.name}));
  const plans=new Map();
  function plan(zone,bounds,level){
    const sheet=zone==='boshi'&&bounds.z1< -79?'boshi-north':
      zone==='hall'&&bounds.z0>71?'annex':zone;
    const floor=zone==='hall'||zone==='gate'?1:floorOf(zone,level);
    const id=sheet+floor;
    if(!plans.has(id))plans.set(id,inspect(sheet,floor));
    return plans.get(id);
  }
  for(const r of wings){
    const {has}=plan(r.zone,r,r.level);
    has('rect',r.x0,r.z0,r.x1,r.z1);
    for(const d of r.doors){
      plan(r.zone,r,d.level).has('opening',d.axis,d.line,d.at,d.width);
      assert(commonsPath(d.axis==='x'?d.line:d.at,d.axis==='z'?d.line:d.at,d.level),r.group+' / '+r.name);
    }
    for(const b of r.bays)has('opening',b.side[0],r[b.side],b.u,b.width,'glass');
    for(const {kind,x,z,w,d} of r.items){
      if(kind==='table')has('study',x,z,w);
      else if(kind==='bench')has('bench',x,z,w);
      else if(['book','shelf','print'].includes(kind))has('case',x,z,w,d);
      else has('box',x,z,w,d);
    }
  }
  for(const t of staircases){
    const {bounds,center:x,width,line,dir,foot,turn,steps,opening}=t;
    for(let level=t.level;level<=t.last;level++){
      const {has}=plan(t.zone,bounds,level);
      const y=t.heights[level-t.level],z=d=>line+dir*d;
      has('rect',bounds.x0,bounds.z0,bounds.x1,bounds.z1);
      has('opening','z',line,x,opening,'open');
      if(level<t.last)has('stair','z',z(foot),z(turn),x-width/2+.066,x-.066,steps);
      if(level>t.level)has('stair','z',z(turn),z(foot),x+.066,x+width/2-.066,steps);
      const bay=t.bays[Math.max(0,level-t.level-1)];
      has('opening','z',bay.wall,bay.u,bay.width,'glass');
      const connects=d=>d.axis==='z'&&d.level===level&&Math.abs(d.line-line)<.001&&
        Math.abs(d.at-x)<.001&&Math.abs(d.width-opening)<.001;
      assert([...wings,...passages].some(r=>r.zone===t.zone&&r.doors.some(connects))&&
        Math.abs(commonsHeight(x,z(-.5),level)-y)<.001,
        t.name+' / '+level+' unaligned landing');
    }
  }
  const stands=inspect('track',2);
  for(const {eye} of standSeats)stands.has('chair',eye.x,eye.z,90);
  return {schema:1,unit:'m',teaching,library,dining,wings,staircases,
    floorLinks,wingSeatCount:wingSeats.length,tierSeatCount:tierSeats.length,
    stands:{seats:standSeats,rows:standRows,aisles:standAisles},
    passages,foyers:foyers.map(({path,...r},i)=>({...r,exits:exits(foyers[i])}))};
}
export function serialize(model){
  return JSON.stringify(model,(k,v)=>{
    if(typeof v==='number')assert(Number.isFinite(v),'non-finite '+k);
    return rounded(v);
  })+'\n';
}
if(process.argv[1]&&realpathSync(process.argv[1])===fileURLToPath(import.meta.url)){
  const model=inspectBuildings(),bytes=serialize(model);
  const args=process.argv.slice(2);
  if(args.length){
    assert(args.length===2&&args[0]==='--out','usage: node model/buildings.mjs [--out NEW_DIRECTORY]');
    const dir=resolve(args[1]);
    mkdirSync(dir);
    for(const pl of plates)writeFileSync(join(dir,pl.no+'.svg'),render(pl).markup);
    writeFileSync(join(dir,'buildings.json'),bytes);
  }
  const {rooms,desks,fanCentres}=model.teaching;
  console.log('Checked',rooms.length,'classrooms,',rooms.length*desks.length,'desks,',rooms.length*fanCentres.length,
    'fans,',model.wings.length,'wing areas,',model.staircases.length,'stairwells,',model.stands.seats.length,'track seats,',model.dining.tables.length,'dining tables,',plates.length,'sheets');
  console.log('Building layout SHA-256',createHash('sha256').update(bytes).digest('hex'));
}
