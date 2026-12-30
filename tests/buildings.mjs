import test from 'node:test';
import assert from 'node:assert/strict';
import {appendFileSync,copyFileSync,cpSync,mkdirSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {join,extname} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {inspectBuildings,serialize} from '../model/buildings.mjs';
import {render} from '../web/drawings/atlas.js';
import {plates} from '../web/drawings/catalog.js';

const original=inspectBuildings();
test('metric export covers the three occupied buildings, staircases and both rear floors',()=>{
  const {teaching,library,dining,wings,passages}=JSON.parse(serialize(original));
  assert.equal(teaching.rooms.length,40);
  assert.equal(teaching.desks.length*teaching.rooms.length,1440);
  assert.equal(teaching.fanCentres.length*teaching.rooms.length,160);
  assert.equal(teaching.stairs.length,3);
  for(const zone of ['library','corridor']){
    assert.deepEqual(new Set(wings.filter(w=>w.zone===zone).map(w=>w.level)),new Set([1,2]));
    assert(passages.some(r=>r.zone===zone));
  }
  assert.deepEqual([1,2].map(n=>dining.tables.filter(t=>t.level===n).length),[123,134]);
  assert.equal(library.chairs.length,10);
  assert.equal(library.libraryStair.steps,28);
  assert.equal(serialize(original),serialize(inspectBuildings()));
  assert.throws(()=>serialize({x:NaN}),/non-finite/);
});

// Load an independent module graph so derived arrays, masks and seats are
// evaluated again, just as they would be on the next page load.
function fixture(t){
  const dir=mkdtempSync(join(tmpdir(),'building-grid-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  writeFileSync(join(dir,'package.json'),'{"type":"module"}');
  mkdirSync(join(dir,'model'));
  copyFileSync(new URL('../model/buildings.mjs',import.meta.url),join(dir,'model/buildings.mjs'));
  cpSync(new URL('../web/',import.meta.url),join(dir,'web'),{
    recursive:true,filter:p=>!extname(p)||extname(p)==='.js'
  });
  return {
    append:(file,line)=>appendFileSync(join(dir,'web',file+'.js'),'\n'+line+'\n'),
    load:file=>import(pathToFileURL(join(dir,file)))
  };
}
test('a single layout edit reaches all dependent sheets, including the library projection below',async t=>{
  const {append,load}=fixture(t);
  append('buildings/library','rotunda.r+=.20;');
  append('buildings/teaching','deskGrid.first+=.03;fanCentres[0].x-=.08;room.doors[0]+=.035;');
  append('buildings/dining','lunchTables[0].z+=.03;upperTables[0].v-=.04;');
  const {inspectBuildings:check}=await load('model/buildings.mjs');
  const {render:draw}=await load('web/drawings/atlas.js');
  const updated=check();
  assert.notEqual(serialize(updated),serialize(original));
  assert(Math.abs(updated.library.rotunda.r-original.library.rotunda.r-.2)<1e-6);
  assert(Math.abs(updated.teaching.desks[0].x-original.teaching.desks[0].x-.03)<1e-6);
  assert(Math.abs(updated.teaching.fanCentres[0].x-original.teaching.fanCentres[0].x+.08)<1e-6);
  const different=plates.filter(p=>draw(p).markup!==render(p).markup).map(p=>p.no);
  for(const id of ['G001','A101','A102','A103','A104','A105','A601','B101','B102','B201','B202'])
    assert(different.includes(id),id+' stayed unchanged');
});
test('a stale copy of a coordinate in the drawing fails the publication check',async t=>{
  const {append,load}=fixture(t);
  append('drawings/west',`
    const ordinary=readingRoom;
    readingRoom=p=>{
      const chair=p.chair;
      p.chair=function(x,z,...rest){chair.call(this,x+.2,z,...rest)};
      ordinary(p);
      p.chair=chair;
    };
  `);
  const {inspectBuildings:check}=await load('model/buildings.mjs');
  assert.throws(()=>check(),/B102 missing chair/);
});
