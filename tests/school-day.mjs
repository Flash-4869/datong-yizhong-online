import test from 'node:test';
import assert from 'node:assert/strict';
import {schoolDay,calendarDay,moments,momentView,findMoment} from '../web/school-day.js';
import {campusCast,commonOccupied,deskOccupied,lunchWalk,footballAt} from '../web/campus-scenes.js';
import {weatherControls} from '../web/weather.js';
import {seasonAt} from '../web/seasons.js';
import {peopleKit,point} from '../web/people-kit.js';
import {poseCast} from '../web/campus-life.js';
import {pupil} from '../web/pupil.js';
import {commonSeatAt,commonSeats,commonsPath,canteen,lunchTables} from '../web/commons-layout.js';
import {roomView,elevation,nearbySeat,schoolPath,wings,seatedAt} from '../web/classroom-layout.js';
import {replay} from '../web/updates.js';

const midnight=d=>Date.parse(d+'T00:00:00+08:00');
const at=(hour,sky={},d='2026-12-24')=>schoolDay({hour,sky,season:seasonAt(midnight(d))});
const sample=(id,sky={})=>schoolDay({hour:0,moment:id,sky,
  season:seasonAt(midnight('2026-12-26'),findMoment(id).season)});
const view=id=>momentView(findMoment(id));

test('Beijing midnight, inclusive high-school vacations, national breaks and ordinary weekends',()=>{
  assert.equal(calendarDay(midnight('2026-02-07')-1),'上学日');
  for(const [d,label] of [
    ['2026-02-07','寒假'],['2026-03-04','寒假'],['2026-03-05','上学日'],
    ['2026-07-09','上学日'],['2026-07-10','暑假'],['2026-08-23','暑假'],['2026-08-24','上学日'],
    ['2026-10-01','节假日'],['2026-12-26','周末'],['2027-01-22','寒假'],['2027-02-21','寒假'],
    ['2027-02-22','上学日'],['2028-07-17','上学日']])assert.equal(calendarDay(midnight(d)),label,d);
  assert.equal(at(23).phase,'quiet');
  assert.equal(at(12,{},'2026-12-26').phase,'free');
  assert.equal(at(16,{},'2026-07-14').phase,'quiet');
  assert.equal(at(10).phase,'break');
  assert.equal(at(10+10/60).phase,'lesson');
  for(let m=0;m<=1440;m++)assert.ok(at(m/60).title);
  assert.equal(findMoment('constructor'),undefined);
});

test('postcard hours stay on an illustrative school day even on a midsummer holiday',()=>{
  assert.equal(new Set(moments.map(m=>m.id)).size,6);
  for(const m of moments){
    const d=sample(m.id),v=view(m.id);
    assert.equal(d.phase,m.id);
    assert.equal(d.minute,m.minute);
    assert.equal(d.date,'示例上学日');
    if(m.place==='teaching')assert.equal(schoolPath(v.x,v.z,v.level),true);
    if(m.place==='library'||m.place==='canteen')assert.equal(commonsPath(v.x,v.z),true);
    assert.equal(v.y,1.65);
    assert.equal(new URLSearchParams(replay({...m,moment:m.id,weather:'clear',hour:m.minute/60})).get('moment'),m.id);
    assert.ok(campusCast(d,7,v).length>0);
  }
  assert.equal(schoolDay({season:seasonAt(midnight('2026-07-14')),hour:10,exampleDay:true}).phase,'break');
  assert.equal(sample('lesson').uniform,'winter');
  assert.equal(sample('sports').uniform,'summer');
  assert.equal(sample('break').uniform,'tracksuit');
});

test('no sports on a wet, foggy or snow-covered ground, no umbrellas just for residual snow',()=>{
  const view={x:126,z:-13};
  for(const sky of [{rain:.7},{fog:true},{snow:.3},{cover:{road:.21}},{cover:{grass:.72}}]){
    const day=sample('sports',sky);
    assert.equal(day.play,false);
    assert.ok(campusCast(day,2,view).every(p=>!['dribble','defend','pass'].includes(p.kind)));
    const gate=campusCast(at(7.4,sky),12,{x:-13,z:161});
    assert.ok(gate.length>0);
    assert.ok(gate.every(p=>p.umbrella===!!sky.rain));
  }
  const team=campusCast(sample('sports'),2,view);
  assert.equal(team.filter(p=>p.kind==='pass').length,2);
  assert.ok(team.some(p=>p.speed>2.7));
  for(const t of [0,2.4,4.8])assert.ok(Math.abs(footballAt(t+1e-6).x-footballAt(t+4.8-1e-6).x)<.001);
  assert.deepEqual(campusCast(at(23),0,view),[]);
});

test('40 rooms share the exact seat geometry, the visitor always has priority',()=>{
  const day=sample('lesson');
  for(const level of [1,2,3,4,5])for(const bay of wings){
    const v=roomView(level,bay.id);
    const people=campusCast(day,2.18,v).filter(p=>p.indoor);
    assert.equal(people.filter(p=>p.seated).length,26);
    assert.equal(people.filter(p=>p.kind==='teach').length,1);
    for(let i=0;i<36;i++){
      const chair=seatedAt(i,bay,level);
      const present=people.find(p=>p.seat&&Math.hypot(p.seat.x-chair.x,p.seat.z-chair.z)<.1);
      assert.equal(deskOccupied(day,bay,level,i),!!present);
      const pick=nearbySeat(chair.x,chair.z,(b,j)=>!deskOccupied(day,b,level,j));
      assert.ok(pick===undefined||!deskOccupied(day,bay,level,pick));
      if(!present)continue;
      assert.equal(present.y,elevation(level));
      assert.equal(present.seated,level===2&&bay.id==='E1'?.42:.44);
      assert.equal(present.seat.y,chair.y);
      const skip=campusCast(day,2.18,v,{...chair,floor:elevation(level)});
      assert.ok(!skip.some(p=>p.id===present.id));
    }
  }
});

test('every occupied public seat agrees with its visible actor, including the moving tray reservation',()=>{
  for(const id of ['lunch','library','break','evening','sports']){
    const d=sample(id);
    for(const room of ['library','canteen']){
      const v=view(room==='library'?'library':'lunch');
      const cast=campusCast(d,17,v);
      for(const s of commonSeats.filter(s=>s.id===room)){
        const {x,z}=s.eye;
        const visible=cast.find(p=>p.seat&&Math.hypot(x-p.seat.x,z-p.seat.z)<.01);
        assert.equal(!!visible,commonOccupied(d,s));
        const choice=commonSeatAt(s.stand.x,s.stand.z,1.074,a=>!commonOccupied(d,a));
        assert.ok(!choice||!commonOccupied(d,choice));
        if(visible)assert.ok(!campusCast(d,17,v,{x,z,floor:visible.y}).some(p=>p.id===visible.id));
      }
    }
  }
  assert.ok(!commonOccupied(sample('lunch'),commonSeats.find(s=>s.id==='canteen')));
  assert.ok(!commonOccupied(sample('library'),commonSeats.find(s=>s.id==='library')));
});

test('queue, tray, seat and book follow continuous paths and can return to the first frame',()=>{
  for(const id of ['lunch','library']){
    const d=sample(id),v=view(id),step=1/16;
    let last;
    const dining=id==='lunch',period=dining?38:31;
    for(let i=0;i<=period/step;i++){
      const people=campusCast(d,i*step,v).filter(p=>p.indoor);
      const a=people.find(p=>p.kind===(dining?'serve':'borrow'));
      if(last)assert.ok(Math.hypot(last.x-a.x,last.z-a.z)<2.1*step);
      last=a;
      for(const other of people){
        if(other!==a)assert.ok(Math.hypot(a.x-other.x,a.z-other.z)>.61);
        if(['wait','order','borrow','shelve'].includes(other.kind))assert.equal(commonsPath(other.x,other.z),true);
      }
      if(dining){
        for(const table of lunchTables){
          const dx=Math.abs(a.x-canteen.x-table.x),dz=Math.abs(a.z-canteen.z-table.z);
          assert.ok(dx>.62||dz>1.02);
        }
      }
    }
    assert.deepEqual(campusCast(d,0,v).filter(p=>p.indoor).map(p=>[p.x,p.z,p.kind]).filter(p=>!['wait','order'].includes(p[2])),
      campusCast(d,period,v).filter(p=>p.indoor).map(p=>[p.x,p.z,p.kind]).filter(p=>!['wait','order'].includes(p[2])));
  }
  assert.equal(lunchWalk(6).carry,1);
  assert.equal(lunchWalk(16).sit,1);
  assert.equal(lunchWalk(22).eat,1);
  assert.equal(lunchWalk(31).sit,0);
});

test('arm spans, pose buffers, contact cues and clearing a classroom at night',()=>{
  const kit=peopleKit(),kinds=new Set();
  for(const {id} of moments){
    const d=sample(id),v=view(id);
    for(const t of [0,1.86,4.12,8.912,13,14.5,16.99,27,30.03]){
      const cast=campusCast(d,t,v);
      poseCast(kit,d,t,cast,v);
      for(const {mesh,n} of Object.values(kit.slots)){
        assert.equal(mesh.count,n);
        assert.ok(mesh.instanceMatrix.array.subarray(0,n*16).every(Number.isFinite));
      }
      for(const kind of new Set(cast.map(p=>p.kind))){
        kinds.add(kind);
        const p=cast.find(a=>a.kind===kind);
        const {limbs}=pupil(kit,p,t,d.uniform,2);
        for(const {shoulder,hand} of limbs){
          const reach=point(shoulder).distanceTo(point(hand));
          assert.ok(reach<.73,kind+' arm stretched '+reach);
        }
      }
    }
  }
  for(const kind of ['teach','write','read','wipe','borrow','shelve','librarian','cook','order',
    'wait','eat','serve','walk','talk','pass','dribble','defend'])assert.ok(kinds.has(kind),kind);
  poseCast(kit,at(23),0,[],view('lesson'));
  assert.ok(Object.values(kit.slots).every(v=>!v.mesh.visible&&!v.mesh.count));
});

test('manual snow persists across a camera swap and a share link without dropping the sample day',()=>{
  const doc=globalThis.document,win=globalThis.window;
  const slots=new Map();
  const button=id=>{
    if(!slots.has(id))slots.set(id,{style:{},dataset:{},setAttribute(){}});
    return slots.get(id);
  };
  const snow=button('snow');snow.dataset.sky='snow';
  try{
    // No clock timer or weather fetch while this simulated page is hidden.
    globalThis.document={hidden:true,getElementById:button,addEventListener(){},
      querySelectorAll:q=>q==='[data-sky]'?[snow]:[]};
    globalThis.window={addEventListener(){}};
    let state;
    const controls=params=>{
      const api=weatherControls(new URLSearchParams(params),()=>'',s=>state=s);
      api.render();return api;
    };
    const api=controls('mode=real&moment=sports');
    assert.equal(schoolDay(state).phase,'sports');assert.ok(schoolDay(state).play);
    snow.onclick();
    api.selectMoment(findMoment('sports'),true);
    assert.ok(state.sky.snow);assert.ok(!schoolDay(state).play);
    const q=new URLSearchParams('mode=real');api.share(q);
    assert.equal(q.get('angle'),'second');
    const replay=controls(q);
    assert.ok(state.sky.snow);assert.equal(state.second,true);
    assert.equal(state.cue,findMoment('sports').alt.cue);
    button('hour').oninput({target:{value:'605'}});
    assert.equal(state.moment,undefined);assert.equal(schoolDay(state).phase,'break');
    const shared=new URLSearchParams('mode=real');replay.share(shared);
    assert.equal(shared.get('school'),'sample');
    replay.follow();replay.render();
    assert.equal(state.follows,true);assert.equal(state.exampleDay,false);
    controls('mode=simple&moment=lesson');
    assert.equal(state.moment,undefined);
  }finally{
    if(doc===undefined)delete globalThis.document;else globalThis.document=doc;
    if(win===undefined)delete globalThis.window;else globalThis.window=win;
  }
});
