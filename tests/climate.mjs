import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../web/three.js';
import {clock,conditions,hhmm,sunPath,weatherAt} from '../web/climate.js';
import {atmosphere} from '../web/atmosphere.js';
import {addArchitecture} from '../web/architecture.js';

const now=Date.parse('2026-12-23T03:15:00Z');
const sample={time:now/1000,temperature_2m:-7.6,weather_code:0,precipitation:0,
  snowfall:0,wind_speed_10m:3,wind_direction_10m:90,cloud_cover:0};

test('Beijing date rolls over at 16 UTC, including New Year',()=>{
  const epoch=Date.parse('2026-12-31T16:00:00Z');
  assert.deepEqual(clock(epoch),{hour:0,midnight:epoch,date:'1月1日'});
  assert.equal(clock(epoch-1).date,'12月31日');
  assert.equal(hhmm(clock(epoch-1).hour),'23:59');
  assert.equal(hhmm(17.9999),'18:00');
});

test('Xiangyang winter sunrise and sunset agree with the Open-Meteo daily values within two minutes',()=>{
  const {midnight}=clock(now);
  const {sunrise,noon,sunset}=sunPath(midnight,11);
  for(const [hour,epoch] of [[sunrise,1797983162],[sunset,1798016737]]){
    assert.ok(Math.abs(midnight/1000+hour*3600-epoch)<120);
    assert.ok(Math.abs(sunPath(midnight,hour).elevation+.833)<.001);
  }
  assert.ok(sunPath(midnight,sunrise).east>.5);
  assert.ok(sunPath(midnight,sunset).east<-.5);
  assert.ok(sunPath(midnight,noon).south>.8);
  assert.ok(Math.abs(sunPath(midnight,noon).east)<.0001);
  const june=sunPath(clock(Date.parse('2026-06-21')).midnight,12.5);
  assert.ok(june.sunrise<5.1&&june.sunset>19.9&&june.elevation>72);
  assert.ok(sunset-sunrise<9.5);
});

test('invalid reports, stale cache, previews and winds from the east',()=>{
  for(const input of [null,{}, {...sample,weather_code:900},{...sample,wind_direction_10m:null},
    {...sample,cloud_cover:110},{...sample,temperature_2m:'12'}])assert.equal(conditions(input),null);
  const data=conditions(sample);
  assert.equal(data.name,'晴');
  assert.equal(data.dx,-3);
  assert.ok(Math.abs(data.dz)<.001);
  assert.equal(weatherAt(data,now).source,'current');
  assert.equal(weatherAt(data,now+35*60000).source,'stale');
  assert.equal(weatherAt(data,now+90*60000).source,'unknown');
  assert.equal(weatherAt(data,now-6*60000).source,'unknown');
  assert.equal(weatherAt(data,now,'snow').source,'preview');
  assert.equal(weatherAt(null,now,'__proto__').source,'unknown');
  assert.equal(weatherAt(null,now).temp,undefined);
});

test('changing weather replaces precipitation and follows the eye in the scene',()=>{
  const scene=new T.Scene();
  scene.fog=new T.FogExp2();
  const air=atmosphere(scene);
  const [sky,drops]=scene.children;
  const sun=sunPath(clock(now).midnight,11);
  for(const [code,visible,snow,fog] of [[61,true,false,false],[75,true,true,false],[45,false,false,true],[0,false,false,false]]){
    const data=conditions({...sample,weather_code:code});
    air.update(sun,data,1,0);
    assert.equal(drops.visible,visible);
    assert.equal(!!drops.material.uniforms.flake.value,snow);
    assert.equal(data.fog,fog);
    assert.equal(sky.material.uniforms.cloud.value,data.clouds);
    const n=drops.geometry.instanceCount;
    assert.ok(n>=0&&n<=drops.geometry.attributes.seed.count);
  }
  const eye=new T.Vector3(-14,1.65,98);
  air.move(eye,12);
  assert.deepEqual(sky.position,eye);
  assert.ok(sky.material.uniforms.solar.value.x>0);
});

test('new fittings stay within the three existing locations and their lamps go out by day',()=>{
  const campus=new T.Group();
  const setLights=addArchitecture(campus);
  const ranges=[[-67,40,57,80],[-128,-113,122,141],[-38,7,135,145]];
  assert.equal(campus.children.length,3);
  for(const [i,group] of campus.children.entries()){
    const b=new T.Box3().setFromObject(group);
    const [west,east,north,south]=ranges[i];
    assert.ok(b.min.x>=west&&b.max.x<=east&&b.min.z>=north&&b.max.z<=south);
    assert.ok(b.min.y>0);
    const lamp=group.children.find(c=>c.name.endsWith('lamp'));
    setLights(1);assert.ok(lamp.material.emissiveIntensity>1);
    setLights(0);assert.equal(lamp.material.emissiveIntensity,0);
    for(const mesh of group.children)assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
  }
});
