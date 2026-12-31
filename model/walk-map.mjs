// Node counterpart of the canvas readback in world.js. walk.png is a
// lossless, 1-bit grayscale obstacle mask. Use only Node's built-in zlib.
import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {Walker} from '../web/walk.js';
import {walkingRoute} from '../web/drawings/walk-route.js';
import {walkingSurface,terrain} from '../web/walking-surface.js';
import {indoorSurface} from '../web/indoor-surface.js';
import {schoolPath,schoolFloor,nextLevel} from '../web/classroom-layout.js';
import {facadeObstacle,floorHeight} from '../web/facades.js';
import {walkable as gate} from '../web/gate.js';

export function decodeWalk(data){
  assert.equal(data.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  const width=data.readUInt32BE(16),height=data.readUInt32BE(20);
  assert.deepEqual([width,height,...data.subarray(24,29)],[1600,1600,1,0,0,0,0],'unsupported terrain mask');
  const chunks=[];
  for(let i=8;i+12<=data.length;){
    const n=data.readUInt32BE(i);
    const type=data.toString('ascii',i+4,i+8);
    if(type==='IDAT')chunks.push(data.subarray(i+8,i+8+n));
    i+=n+12;
  }
  const stride=width/8,size=(stride+1)*height;
  const raw=inflateSync(Buffer.concat(chunks),{maxOutputLength:size});
  assert.equal(raw.length,size);
  for(let i=0;i<size;i+=stride+1){
    const filter=raw[i];
    assert(filter<=4);
    if(filter===0)continue;
    for(let j=i+1;j<=i+stride;j++){
      const a=j>i+1?raw[j-1]:0,b=i?raw[j-1-stride]:0,c=i&&j>i+1?raw[j-2-stride]:0;
      const da=Math.abs(b-c),db=Math.abs(a-c),dc=Math.abs(a+b-2*c);
      const paeth=da<=db&&da<=dc?a:db<=dc?b:c;
      raw[j]+=filter===1?a:filter===2?b:filter===3?(a+b)>>1:paeth;
    }
  }
  return (u,v)=>(raw[v*(stride+1)+1+(u>>3)]&(128>>(u&7)))===0;
}

export function walkingMap(obstructed){
  const free=terrain(decodeWalk(readFileSync(new URL('../web/walk.png',import.meta.url))));
  const school=indoorSurface({nextLevel,path:schoolPath,floor:schoolFloor},obstructed);
  const movement=walkingSurface({name:'real',school,facadeObstacle,entrance:{walkable:gate}},free);
  return {...movement,school,height:(x,z,level)=>school.floor(x,z,level)??floorHeight(x,z)};
}

// Replay the same separate X and Z advances as the first-person controller.
// A successful move must be repeatable in the opposite direction. Level
// changes are exclusively those chosen by the application at each step.
export function followSegment(map,from,to,step=.03125){
  const pose={...from},dx=to.x-from.x,dz=to.z-from.z;
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/step));
  let y=map.height(pose.x,pose.z,pose.level);
  if(!map.walkable(pose.x,pose.z,pose.level))return false;
  for(let i=1;i<=steps;i++){
    for(const axis of ['x','z']){
      if(!(axis==='x'?dx:dz))continue;
      const x=axis==='x'?from.x+dx*i/steps:pose.x;
      const z=axis==='z'?from.z+dz*i/steps:pose.z;
      if(!map.advance(pose,x,z))return false;
      pose.x=x;pose.z=z;
      const height=map.height(x,z,pose.level??2);
      if(!Number.isFinite(height)||Math.abs(height-y)>.185)return false;
      y=height;
    }
  }
  return pose;
}

export function walkSegment(map,from,to){
  const end=followSegment(map,from,to);
  return !!end&&(end.level??2)===(to.level??2);
}

// Drive the same guide the visitor can use. Do not change position,
// velocity or floor at a corner or between outbound and return legs.
export function walkDirections(map,g,path,no,fast=false){
  const body=new Walker(),[x,z,level]=g.point(g.start),pose={x,z,level,yaw:0,pitch:0};
  const move=(x,z)=>map.advance(pose,x,z);
  for(const steps of [path,[...path].reverse()]){
    const trip=walkingRoute(g,steps);
    const [x,z,level]=g.point(steps.at(-1));
    for(let i=0;!trip.done&&!trip.blocked&&i<2400+150*trip.length;i++){
      const dt=fast?[.15,.046,.012,.017][i%4]:1/30;
      if(fast)body.pace=Math.floor(i/100)%3;
      trip.advance(dt,body,pose,move,fast);
      trip.look(dt,pose,map.height);
    }
    assert(trip.done&&Math.hypot(x-pose.x,z-pose.z)<.003&&(pose.level??2)===level
      &&Number.isFinite(pose.yaw+pose.pitch)&&trip.remaining===0,
      no+' stopped short '+JSON.stringify({x,z,level,pose,remaining:trip.remaining}));
  }
}
