import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readUpdates,validateUpdates,checkContext,checkRelease,localMinute} from '../scripts/updates.mjs';
import {groupUpdates,categories,replay} from '../web/updates.js';

const rows=readUpdates();
test('ledger matches the latest published note by time and title',()=>{
  checkContext(rows);
  const marker='**最近核对** '+rows[0].at+' · '+rows[0].title;
  checkContext(rows,marker+'\r\n');
  for(const bad of ['',marker+'旧',marker.replace(/20/,'19'),marker+'\n'+marker])
    assert.throws(()=>checkContext(rows,bad),/PROJECT_CONTEXT/);
});
const base=rows.filter(r=>r.at<='2026-12-23 17:00');
test('backfill has the original 22 public commits and four dated groups',()=>{
  validateUpdates(rows);
  assert.equal(base.length,22);
  assert.equal(new Set(base.map(r=>r.commit)).size,22);
  assert.ok(base.every(r=>r.commit));
  assert.deepEqual([...groupUpdates(base)].map(([date,items])=>[date,items.length]),[
    ['2026-12-23',5],['2026-12-22',5],['2026-12-21',10],['2026-12-20',2]
  ]);
  assert.equal(localMinute(Date.UTC(2026,11,22,16,3)),'2026-12-23 00:03');
  for(const v of base[0].community.views){
    for(const version of ['before','after']){
      const file=new URL('../web/updates/'+v.image+'-'+version+'.jpg',import.meta.url);
      assert.equal(readFileSync(file).readUInt16BE(0),0xffd8);
    }
  }
});

test('date and category filters intersect without losing archived days',()=>{
  for(const [id,name] of Object.entries(categories)){
    const items=[...groupUpdates(base,id).values()].flat();
    assert.ok(items.length);
    assert.deepEqual(items,base.filter(r=>r.kind===name));
  }
  assert.equal(groupUpdates(base,'environment','2026-12-23').get('2026-12-23').length,4);
  assert.equal(groupUpdates(base,'model','2026-12-23').get('2026-12-23')[0].community.place,'gate');
  assert.equal(groupUpdates(base,'interaction','2026-12-20').size,0);
});

test('release checks catch missing notes, lost history and invalid public data',()=>{
  for(const path of ['web/app.js','web/simple/gate.jpg','web/updates/site.jpg','model/studio.py','server/api.js','drizzle/0001.sql']){
    assert.throws(()=>checkRelease(base,base,[path]),/缺少新日志/);
    checkRelease(rows,base,[path,'web/updates.json']);
  }
  checkRelease(base,base,['web/updates.json','model/README.md','docs/Third-party.md','tests/updates.mjs','server/api.test.mjs']);
  assert.throws(()=>checkRelease(base.slice(1),base,[]),/保留/);
  for(const patch of [{at:'2026-02-31 07:00'},{kind:'unknown'},{title:''},{detail:null},{commit:'no'},{photoId:123}]){
    assert.throws(()=>validateUpdates([{...base[0],...patch}]));
  }
  assert.throws(()=>validateUpdates([...base].reverse()),/时间/);
  const community={...base[0].community,views:[{name:'正面',image:'missing-render-0001'}]};
  assert.throws(()=>validateUpdates([{...base[0],community}]),/缺少对比/);
  community.views[0].image='../private';
  assert.throws(()=>validateUpdates([{...base[0],community}]),/文件名/);
});

test('teaching comparisons restore a floor without changing older replay links',()=>{
  const original=rows.find(r=>r.lighting?.views.some(v=>v.image==='fit-room'));
  const view=original.lighting.views.find(v=>v.image==='fit-room');
  const check=patch=>validateUpdates([{...original,lighting:{title:'主楼',views:[{...view,...patch}]}}]);
  assert.equal(new URLSearchParams(replay(view)).has('floor'),false);
  for(let floor=1;floor<=5;floor++){
    check({floor});
    const url=new URLSearchParams(replay({...view,floor}));
    assert.equal(url.get('floor'),String(floor));
    assert.equal(url.get('v'),view.camera.join(','));
  }
  for(const floor of [0,2.5,6,'3'])assert.throws(()=>check({floor}),/楼层/);
  for(const floor of [1,2]){
    check({floor,place:'canteen'});
    assert.equal(new URLSearchParams(replay({...view,place:'canteen',floor})).get('floor'),String(floor));
  }
  for(const floor of [0,1.5,3,'2'])assert.throws(()=>check({floor,place:'canteen'}),/楼层/);
  for(const place of ['library','corridor','boshi','dorm-south','dorm-north']){
    const top=place==='library'?4:5;
    for(let floor=1;floor<=top;floor++){
      check({floor,place});
      const url=new URLSearchParams(replay({...view,place,floor}));
      assert.equal(url.get('floor'),String(floor));
      assert.equal(url.get('start'),place);
    }
    for(const floor of [top+1,0,'1'])assert.throws(()=>check({floor,place}),/楼层/);
  }
});
