import test from 'node:test';
import assert from 'node:assert/strict';
import {canteen,diningFloor,diningHeight,diningWalk,diningStep,diningShell,centre,mealRise,
  mealStarts,mealLocation,serviceWindows,southFront,southRun,southTreads,westGate,westPass,inDining} from '../web/dining-plan.js';
import {commonSeats,diningSeats,extensionSeats,commonSeatAt,savedCommonSeat,roomVisits} from '../web/commons-layout.js';
import {clearApproach} from '../web/entry-layout.js';
import {Walker,paces} from '../web/walk.js';

const point=(d,v,level)=>({x:canteen.x-d,z:canteen.z+v,level});
const floor=p=>diningFloor(p.x,p.z,p.level);
const height=p=>diningHeight(p.x,p.z,p.level);

test('both dining floors, all public aisles and seat exits connect to the east door without a single step change',()=>{
  // 12.5 cm cells. A storey change must follow the same direction-aware
  // transition as a real walking step, including when descending.
  const scale=8,half=Math.floor(diningShell.d*scale/2);
  const width=Math.ceil((centre+diningShell.w/2)*scale),size=width*(2*half+1);
  const key=(i,j,n)=>i+(j+half)*width+(n-1)*size;
  const seen=new Uint8Array(size*2),queue=[key(1,0,1)];
  seen[queue[0]]=1;
  function reached(p){
    return !!seen[key(Math.round((canteen.x-p.x)*scale),Math.round((p.z-canteen.z)*scale),floor(p))];
  }
  for(let k=0;k<queue.length;k++){
    const id=queue[k],i=id%width,j=Math.floor((id%size)/width)-half;
    const p=point(i/scale,j/scale,id<size?1:2),y=height(p);
    for(const [a,b] of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]]){
      const {x,z}=point(a/scale,b/scale);
      if(!inDining(x,z))continue;
      const level=diningStep(p,x,z),index=key(a,b,level);
      if(!diningWalk(x,z,level))continue;
      assert.ok(Math.abs(y-diningHeight(x,z,level))<.08);
      assert.equal(diningStep({x,z,level},p.x,p.z),p.level);
      if(!seen[index]){
        seen[index]=1;
        queue.push(index);
      }
    }
  }
  for(const level of [1,2]){
    for(let i=0;i<width;i++)for(let j=-half;j<=half;j++){
      const p=point(i/scale,j/scale,level);
      if(floor(p)===level&&diningWalk(p.x,p.z,level)&&!seen[key(i,j,level)]){
        assert.fail('isolated area '+JSON.stringify(p));
      }
    }
  }
  for(const p of [
    ...roomVisits.canteen,...serviceWindows.map(v=>point(18.29,v,1)),
    point(4.91,10.72,1),point(centre,29,1),point(centre,0,2),
    point(50.31,27,1),point(50.31,-27,2),point(20.5,-14.4,2)
  ])assert.ok(reached(p),JSON.stringify(p));
  const seats=[...commonSeats,...extensionSeats,...diningSeats].filter(s=>s.id==='canteen');
  assert.equal(seats.length,1028);
  for(const {eye,stand} of seats){
    const {x,z,level}=stand;
    assert.ok(reached(stand));
    assert.equal(diningWalk(eye.x,eye.z,eye.level),false);
    assert.equal(height(eye),height(stand));
    assert.equal(commonSeatAt(x,z,1.074,undefined,level).eye,eye);
    const view=Object.fromEntries(Object.entries(eye).map(([k,n])=>[k,+n.toFixed(4)]));
    assert.deepEqual(savedCommonSeat(view,'canteen'),stand);
    assert.equal(savedCommonSeat({...view,y:1.65},'canteen'),undefined);
  }
});

test('overlapping tables keep their own storey, old links retain their visits',()=>{
  const p=diningSeats[0];
  const other=savedCommonSeat({...p.eye,level:2},'canteen');
  assert.equal(other.level,2);
  assert.equal(height(other),height(p.stand)+mealRise);
  for(const v of roomVisits.canteen)assert.equal(diningFloor(v.x,v.z),v.level);
  for(const [d,v,l] of [[4.12,-11.764,2],[17.4,-17.09,1],[19,-14.4,1],
    [centre,29.18,2],[21.959,-15.281,1],[17.27,-16.55,1]]){
    const {x,z}=point(d,v,l);
    // At the stair the plan resolves physical height, so also approach the
    // underside of the upper landing from the lower north dining room.
    if(v===-16.55)assert.equal(diningStep(point(d,-17.2,l),x,z),0);
    else if(d===4.12)assert.equal(diningStep({x,z,level:l},x,z-.03),0);
    else if(d===17.4)assert.equal(diningStep({x,z,level:l},x,z+.03),0);
    else assert.equal(diningWalk(x,z,l),false);
  }
});

test('west gate replaces a narrow strip of the old fence, and the south door is central',()=>{
  const {x,z}=westGate;
  assert.equal(mealStarts[1].view.x,diningShell.x);
  assert.equal(mealStarts[2].view.z,z);
  const pins=mealStarts.filter(s=>s.pin);
  assert.deepEqual(pins.map(s=>s.pin),[[diningShell.x,z],[x,z]]);
  assert.deepEqual(pins.map(s=>mealLocation(s.view)),['食堂南侧','校园西门']);
  assert.ok(pins[1].view.x<x&&Math.sin(pins[1].view.yaw)>.99);
  assert.ok(clearApproach(['broad',-162.842,0,23.034]));
  for(const s of [-1,1]){
    assert.equal(westPass(x,z+s*2.6),true);
    assert.equal(westPass(x,z+s*3.6),false);
    assert.equal(westPass(x,z+s*4.5),undefined);
    assert.equal(diningWalk(diningShell.x+s*1.98,southFront-.2,1),true);
    assert.equal(diningWalk(diningShell.x+s*2.61,southFront-.2,1),false);
    assert.equal(diningWalk(diningShell.x+s*4.47,southFront+2.18,2),false);
  }
});

test('south entrance follows the individual tread widths and falls to grade on both sides',()=>{
  const {x}=diningShell;
  for(const t of southTreads){
    assert.ok(Math.abs(diningHeight(x,t.z)-t.top)<1e-8);
    for(const sign of [-1,1]){
      const edge=x+sign*t.width/2;
      assert.ok(Math.abs(diningHeight(edge,t.z)-t.top/2)<1e-8);
      assert.ok((diningHeight(edge+sign*.26,t.z)??0)<1e-8);
      assert.ok(Math.abs(diningHeight(edge-sign*.26,t.z)-t.top)<1e-8);
    }
  }
  assert.ok(diningHeight(x,southFront+southRun)<1e-8);
  assert.equal(diningHeight(x+4.25,southFront+.56),0);
  for(const sign of [-1,1])for(let i=0;i<=160;i++){
    const u=x+sign*i/32;
    let last;
    for(let j=0;j<=southRun*32;j++){
      const z=southFront+.001+j/32,h=diningHeight(u,z)??0;
      if(last!==undefined)assert.ok(Math.abs(h-last)<.03);
      last=h;
    }
  }
});

test('pace presets change only boosted speed, keep fine collision checks and cannot run through a wall',()=>{
  assert.deepEqual(paces.map(p=>p.speed),[3.85,5.8,8]);
  for(const [i,{speed}] of paces.entries()){
    const body=new Walker(),p={x:0,z:0,yaw:0};
    body.pace=i;
    const move=fast=>{
      for(let j=0;j<20;j++)body.advance(.1,p,0,1,fast,(x,z)=>{
        assert.ok(Math.abs(p.z-z)<.0321);
        return true;
      });
    };
    move(true);
    assert.ok(Math.abs(body.speed-speed)<.001);
    move(false);
    assert.ok(Math.abs(body.speed-1.85)<.001);
    body.reset();
    assert.equal(body.pace,i);
    const pose={...point(centre,26,2),yaw:Math.PI};
    for(let j=0;j<16;j++)body.advance(.12,pose,0,1,true,(x,z)=>diningWalk(x,z,pose.level));
    assert.ok(pose.z>southFront-.52&&pose.z<southFront-.4);
    assert.equal(body.speed,0);
  }
});
