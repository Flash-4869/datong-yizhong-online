import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {planEvidence,exportEvidence} from '../web/evidence.js';

const jpeg=await readFile(new URL('../web/gate.jpg',import.meta.url));
const hash=createHash('sha256').update(jpeg).digest('hex');
const read=async()=>new Blob([jpeg],{type:'image/jpeg'});
const item={place:'gate',direction:'front',year:2023,width:1440,height:810,id:'gate-1',
  status:'approved',sha256:hash,allowPublic:false,note:'校牌',reviewNote:'已核对',createdAt:'2026-11-01T16:48:29.098Z'};
const sample=(id,patch)=>({...item,id,sha256:id,...patch});

test('coverage is separate by year and excludes rejected, unreviewed and low resolution photos',()=>{
  const a=[
    item, {...item,id:'duplicate-1',status:'used'},
    sample('left',{direction:'left',year:2018}),
    sample('front',{direction:'front',year:2018}),
    sample('right',{direction:'right',status:'pending'}),
    sample('detail',{direction:'detail',width:480,height:320}),
    sample('old',{direction:'left',year:null}),
    sample('hidden',{direction:'right',consent:false}),
    sample('hidden-2',{direction:'right',status:'rejected'}),
    sample('local',{direction:'right',local:true}),
    sample('other',{place:'forbidden'})
  ];
  const plans=planEvidence(a);
  assert.equal(plans.length,17);
  const gate=plans[0];
  assert.equal(gate.accepted,5);
  assert.equal(gate.used,1);
  assert.equal(gate.lowResolution,1);
  assert.deepEqual(gate.directions,['front']);
  assert.deepEqual(gate.missing,['left','right','detail']);
  assert.deepEqual(gate.checkAcrossYears,['front']);
  assert.equal(gate.priority,'跨年核对');
  assert.equal(plans[1].priority,'待征集');
  assert.deepEqual(gate.years.map(g=>g.year),[2023,2018,null]);
  const ready=['front','left','right','detail'].map(d=>sample(d,{direction:d}));
  assert.equal(planEvidence(ready)[0].priority,'可校对');
  assert.equal(planEvidence(ready.map(i=>({...i,status:'used'})))[0].priority,'已采用');
  assert.equal(planEvidence([{...item,year:null}])[0].priority,'待定年');
});

test('old pavilion photos share the bicycle shelter category without changing original records',async()=>{
  const legacy={...item,place:'pavilion'};
  const recent=sample('racks',{place:'bike',direction:'left'});
  const plans=planEvidence([legacy,recent]);
  const bike=plans.find(p=>p.place==='bike');
  assert.equal(bike.count,2);
  assert.equal(bike.accepted,2);
  assert.equal(bike.priority,'待补角度');
  assert.deepEqual(bike.directions,['front','left']);
  assert.ok(!plans.some(p=>p.place==='pavilion'));
  const data=await exportEvidence([legacy],read);
  assert.ok((await data.text()).includes('photos/bike/0001.jpg'));
  assert.equal(legacy.place,'pavilion');
});

test('package verifies each photo, deduplicates inputs and never exports hidden credentials or unapproved uploads',async()=>{
  const pose={x:-16,y:3.2,z:163.5,yaw:0,pitch:.17,fov:44};
  const reviewSheet={v:1,view:'sign',coverage:.8,correlation:.47,transform:{x:1,y:2,zoom:1,angle:0},
    issues:[{kind:'manual',text:'对照校牌边框',box:[.2,.3,.75,.6]}],internalToken:'no'};
  const records=[{...item,id:'../../unsafe',pose:{...pose,privateKey:'no'},internalToken:'no',reviewSheet},
    {...item,id:'duplicate'},sample('pending',{status:'pending'}),sample('rejected',{status:'rejected'}),
    sample('local',{status:'local'}),sample('unknown',{place:'../../escape'}),sample('forbidden',{consent:false})];
  let reads=0;
  const zip=await exportEvidence(records,()=>{reads++;return read()});
  assert.equal(reads,1);
  assert.equal(zip.type,'application/zip');
  const data=Buffer.from(await zip.arrayBuffer());
  const entries=new Map();
  let pos=0;
  while(data.readUInt32LE(pos)===0x04034b50){
    const nameLength=data.readUInt16LE(pos+26), size=data.readUInt32LE(pos+18);
    const name=data.toString('utf8',pos+30,pos+30+nameLength);
    pos+=30+nameLength;
    entries.set(name,data.subarray(pos,pos+size));
    pos+=size;
  }
  assert.equal(data.readUInt32LE(pos),0x02014b50);
  assert.equal(data.readUInt32LE(data.length-22),0x06054b50);
  assert.deepEqual([...entries.keys()],['photos/gate/0001.jpg','manifest.json','校对清单.txt']);
  assert(entries.get('校对清单.txt').toString().includes('向阳街南门'));
  const m=JSON.parse(entries.get('manifest.json').toString());
  assert.equal(m.items.length,1);
  const r=m.items[0];
  assert.equal(r.sha256,hash);
  assert(entries.get(r.path).equals(jpeg));
  assert.deepEqual(r.pose,pose);
  assert.equal(r.calibration.source,'review');
  assert.equal(r.calibration.modelPose.fov,25);
  assert.equal(r.calibration.internalToken,undefined);
  assert.deepEqual(r.calibration.issues,reviewSheet.issues);
  assert.ok(entries.get('校对清单.txt').toString().includes('对照校牌边框'));
  assert.equal(r.allowPublic,false);
  assert(!Object.hasOwn(r,'internalToken'));
  assert.equal(r.note,'校牌');
});

test('empty and integrity errors abort without emitting archives',async()=>{
  await assert.rejects(exportEvidence([],read),/暂无审核通过/);
  await assert.rejects(exportEvidence([sample('invalid',{})],read),/不符/);
  await assert.rejects(exportEvidence([item],async()=>new Blob(['not an image'])),/JPEG/);
});
