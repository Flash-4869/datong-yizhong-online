import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {advanceSnow,coverage,initialPack,recentRecord,snowExample,snowRecord} from '../web/snow.js';
import {snowField} from '../web/snow-cover.js';
import {weatherAt} from '../web/climate.js';

const hour=3600000,midnight=Date.parse('2026-12-23T00:00:00+08:00');
function series(start,n,temp=-6){
  return {hourly:{time:Array.from({length:n},(_,k)=>(start+k*hour)/1000),
    temperature_2m:Array(n).fill(temp),snowfall:Array(n).fill(0),rain:Array(n).fill(0),
    shortwave_radiation:Array(n).fill(0),snow_depth:Array(n).fill(0)}};
}
const sample=(time,snowfall=0)=>({time:time/1000,temperature_2m:-6,precipitation:snowfall/.7,snowfall,interval:900});
const cold={temp:-6,snow:0,rain:0,solar:0};

test('the last completed hour drives snow even when the current sky is clear',()=>{
  const data=series(midnight,24);
  data.hourly.snowfall[2]=2.8;
  data.hourly.snowfall[8]=30;
  const now=midnight+7.8*hour;
  const packed=snowRecord(data,now);
  assert.equal(packed.count,8);
  assert.equal(packed.total,2.8);
  assert.ok(packed.pack.grass>3.8&&packed.pack.grass<=4);
  assert.ok(packed.pack.grass>packed.pack.road&&packed.pack.canopy<packed.pack.grass);
  const replay=snowRecord(data,now,JSON.parse(JSON.stringify(packed)));
  assert.deepEqual(replay,packed);
});

test('seed regional depth once without counting the snowfall ending at the same timestamp twice',()=>{
  const data=series(midnight,3);
  data.hourly.snow_depth.fill(.02);
  data.hourly.snowfall[0]=2;
  const p=snowRecord(data,midnight+3*hour).pack;
  assert.ok(p.grass>3&&p.grass<3.2);
  assert.equal(p.canopy,0);
  assert.ok(p.roadShade<p.grass);
});

test('the seven-day rollover keeps older snow and reloads the overlap only once',()=>{
  const start=midnight-7*24*hour,data=series(start,192,-12);
  data.hourly.snowfall[3]=7;
  const previous=snowRecord(data,midnight+23*hour);
  const next=series(start+24*hour,169,-12);
  const result=snowRecord(next,midnight+24*hour,previous);
  const expected=advanceSnow(previous.pack,{...cold,temp:-12});
  assert.deepEqual(result.pack,expected);
  assert.ok(result.pack.grassShade>7);
});

test('quarter-hour snowfall persists when flakes stop, then hourly totals replace those samples',()=>{
  const data=series(midnight,2),at=midnight+1.25*hour;
  data.current=sample(at,.7);
  const first=snowRecord(data,at);
  assert.ok(first.pack.road>.95);
  assert.deepEqual(snowRecord(data,at,first),first);
  data.current=sample(at+.25*hour);
  const stopped=snowRecord(data,at+.25*hour,first);
  assert.ok(stopped.pack.road>.9&&stopped.pack.road<first.pack.road);
  const complete=series(midnight,3);
  complete.hourly.snowfall[2]=.7;
  complete.current=sample(midnight+2*hour,.7);
  const done=snowRecord(complete,midnight+2*hour,stopped);
  assert.equal(done.pending.length,0);
  assert.ok(done.pack.grass>.99&&done.pack.grass<=1);
});

test('cold pavement loses snow gradually and direct sun, warmth and rain speed up melting',()=>{
  const storm=advanceSnow(initialPack(),{...cold,snow:4.2});
  const after=advanceSnow(storm,{...cold,hours:5});
  assert.ok(after.road>storm.road*.88&&after.road<storm.road);
  const mild={...cold,temp:3,solar:450};
  const sunny=advanceSnow(after,mild),rain=advanceSnow(after,{...mild,rain:3});
  assert.ok(sunny.road<sunny.roadShade&&sunny.road<sunny.grass);
  assert.ok(sunny.grassShade>sunny.grass);
  assert.ok(sunny.wet>0&&rain.road<sunny.road);
  let end=sunny;
  for(let i=0;i<48;i++)end=advanceSnow(end,mild);
  assert.equal(end.grassShade,0);
  assert.ok(end.wet<.001&&end.wetShade<.001);
  assert.equal(advanceSnow(end,cold).grass,0);
});

test('invalid, stale or future snow data never creates a new cover',()=>{
  const data=series(midnight,4);
  data.hourly.snowfall=[-8,NaN,null,80];
  assert.equal(snowRecord(data,midnight+2*hour),null);
  assert.equal(snowRecord({hourly_units:{snowfall:'inch'},...series(midnight,3)},midnight+2*hour),null);
  const packed=snowRecord({current:sample(midnight,.7)},midnight);
  assert.ok(recentRecord(packed,midnight+12*hour));
  assert.equal(recentRecord(packed,midnight+19*hour),null);
  assert.equal(recentRecord({...packed,pack:{road:Infinity}},midnight),null);
  assert.equal(snowRecord({current:sample(midnight+hour,5)},midnight),null);
  assert.deepEqual(snowRecord({},midnight,packed),packed);
});

test('preview can scrub backwards, keep snow with a clear sky and drain meltwater',()=>{
  const end=snowExample(24),after=snowExample(0),early=snowExample(-4),melt=snowExample(10);
  assert.ok(after.cover.road>early.cover.road&&after.cover.road>.90);
  assert.ok(melt.cover.road<melt.cover.grass&&melt.cover.wet>0);
  assert.ok(end.cover.grassShade===0&&end.cover.wet<.01);
  assert.deepEqual(snowExample(0),after);
  const field=snowField(null);
  field.update({...weatherAt(null,midnight,'clear'),cover:after.cover});
  assert.ok(field.uniforms.snowRoad.value.x>.90);
  field.update({...weatherAt(null,midnight,'rain'),cover:melt.cover});
  assert.ok(field.uniforms.snowWater.value.x>0&&field.uniforms.snowLawn.value.y>0);
  field.update({snow:1,cover:coverage(initialPack())});
  assert.equal(field.uniforms.snowEnabled.value,0);
});

test('the winter sun exposure field covers the model at half-metre resolution',()=>{
  const png=readFileSync(new URL('../web/tex/snow-exposure.png',import.meta.url));
  assert.equal(png.readUInt32BE(16),768);
  assert.equal(png.readUInt32BE(20),768);
});
