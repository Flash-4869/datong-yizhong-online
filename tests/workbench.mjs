import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fit,inspect,identity,appearance,descriptor,views,pilots,viewPose,recognize,W,H} from '../web/inspection.js';
import {aerialStop,streetStop,firstPersonPose} from '../web/ground.js';
import {eyeHeight} from '../web/walk.js';
import {checkSheet,exportSheet} from '../web/worksheet.js';
import {landmarks} from '../web/landmarks.js';

const photo=(dx=0,dy=0)=>{
  const raw=new Uint8Array(W*H);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const x=i-dx,y=j-dy;
    raw[j*W+i]=(x>17&&x<97&&y>12&&y<71)?
      ((x%17<5&&y>16||y%15<2||x>47&&x<69&&y<39)?25:160):222;
  }
  return raw;
};
test('translation is recovered, poor light and tiny intersections suppress suggestions',()=>{
  const a=appearance(photo()),b=appearance(photo(8,-4));
  const t=fit(b,a,W/H);
  assert.ok(Math.abs(t.x+8)<=1&&Math.abs(t.y-4)<=1&&Math.abs(t.zoom-1)<.03,JSON.stringify(t));
  const aligned=inspect(b,a,W/H,t,'front');
  assert.ok(aligned.correlation>.95);
  assert.equal(aligned.obstacles,'');
  assert.deepEqual(aligned.findings,[]);
  const blank=inspect(appearance(new Uint8Array(W*H)),a,W/H,identity(),'front');
  assert.ok(blank.obstacles);
  assert.deepEqual(blank.findings,[]);
  const cropped=inspect(b,a,W/H,{...t,x:-112},'gate');
  assert.ok(cropped.obstacles);
  assert.deepEqual(cropped.findings,[]);
  assert.ok(cropped.delta.includes(-1));
  const raw=photo();
  for(let j=7;j<34;j++)raw.fill(222,j*W+44,j*W+82);
  const changed=inspect(appearance(raw),a,W/H,identity(),'front');
  assert.ok(changed.findings.some(f=>f.title.includes('校徽')));
});
test('trained weights, ten trusted poses, preview photos and all three samples agree',()=>{
  const load=n=>readFileSync(new URL('../web/survey/'+n,import.meta.url));
  const weights=JSON.parse(load('views.json'));
  assert.equal(Object.keys(views).length,10);
  assert.deepEqual(Object.keys(weights).sort(),[...Object.keys(views),'other'].sort());
  assert.ok(recognize(photo(),weights).every(r=>Number.isFinite(r.score)));
  for(const [key,[place]] of Object.entries(views)){
    assert.equal(weights[key].length,descriptor(photo()).length+1);
    assert.ok(pilots[place]);
    assert.ok(Object.values(viewPose(key)).every(Number.isFinite));
    for(const id of [key,'sample-'+place])assert.equal(load(id+'.jpg').readUInt16BE(0),0xffd8);
  }
});
test('reviewed annotations take priority, only a trusted pose is exported',()=>{
  const s={v:1,view:'door',transform:identity(),coverage:1,correlation:.45,issues:[],modelPose:{x:999}};
  assert.equal(checkSheet(s,'gate'),null);
  assert.equal(checkSheet({...s,issues:Array(9).fill({})},'library'),null);
  assert.equal(checkSheet({...s,transform:{...identity(),angle:21}},'library'),null);
  const record={place:'library',proposal:s};
  assert.equal(exportSheet(record).source,'contributor');
  const out=exportSheet({...record,reviewSheet:{...s,view:'annex'}});
  assert.equal(out.source,'review');
  assert.deepEqual(out.modelPose,viewPose('annex'));
});
test('gate markups keep the camera and render used at review time',()=>{
  for(const [view,oldFov,newFov] of [['gate',63,63],['facade',50,39],['sign',25,18]]){
    const base={view,transform:identity(),coverage:1,correlation:.45,issues:[],modelPose:{x:999}};
    for(const [v,fov] of [[1,oldFov],[2,newFov]]){
      const out=exportSheet({place:'gate',reviewSheet:{...base,v}});
      assert.equal(out.v,v);
      assert.equal(out.modelPose.fov,fov);
      assert.notEqual(out.modelPose.x,999);
      const file=view+(v===1?'-v1':'')+'.jpg';
      assert.equal(readFileSync(new URL('../web/survey/'+file,import.meta.url)).readUInt16BE(0),0xffd8);
    }
    assert.equal(checkSheet({...base,v:3},'gate'),null);
    assert.equal(checkSheet({...base,v:2,view:'door'},'library'),null);
  }
});
test('real mode reroutes every aerial stop and rejects airborne or obstructed camera poses',()=>{
  const names=landmarks.map(l=>l.id);
  for(const id of names){
    assert.ok(names.includes(streetStop(id)));
    assert.equal(aerialStop(streetStop(id)),false);
  }
  assert.equal(streetStop('field'),'track');
  assert.equal(streetStop('overview'),'gate');
  const start=viewPose('gate'),saved={...viewPose('steps'),y:2};
  const reset={...start,y:eyeHeight,range:0};
  for(const m of [null,{...saved,y:80},{...saved,y:8},{...saved,pitch:4},{...saved,fov:NaN}])
    assert.deepEqual(firstPersonPose(start,m,()=>true),reset);
  assert.deepEqual(firstPersonPose(start,saved,()=>false),reset);
  assert.deepEqual(firstPersonPose(start,saved,()=>true),{...saved,y:eyeHeight,range:0});
});
