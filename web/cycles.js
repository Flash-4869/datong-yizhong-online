import * as T from './three.js';

// Local coordinates are height, distance along the frame, and lateral offset.
// All variants share the same small set of indexed, instanced mesh buffers.
export function bicycleBuilder(part,tyre){
  const steel=0xa7b3af,rubber=0x233038,chain=0x43525a,red=0xd34429,brass=0xf7ac45;
  const rim=new T.TorusGeometry(.288,.012,5,32);
  const fender=new T.TorusGeometry(.361,.017,5,22,Math.PI);
  const gear=new T.TorusGeometry(.091,.014,5,16);
  const ring=new T.TorusGeometry(.118,.012,6,19);
  const stem=new T.CylinderGeometry(.5,.5,1,7);
  const saddle=new T.SphereGeometry(1,12,6);
  const up=new T.Vector3(0,1,0),delta=new T.Vector3(),q=new T.Quaternion();
  return (x,z,facing,color,basket,n)=>{
    const type=n%4,lean=(n%7-3)*.021;
    const pt=([y,t,s=0])=>[x+s-y*lean,y+.12,z+facing*t];
    const obj=(c,y,t,s,w,h,d,rx=0,ry=0,rz=0,geometry)=>part(c,...pt([y,t,s]),w,h,d,rx,ry,rz+lean,geometry);
    function line(c,a,b,d=.022){
      const p=pt(a),r=pt(b);
      delta.set(r[0]-p[0],r[1]-p[1],r[2]-p[2]);
      const length=delta.length();
      part(c,(p[0]+r[0])/2,(p[1]+r[1])/2,(p[2]+r[2])/2,d,length+.001,d,
        q.setFromUnitVectors(up,delta.normalize()),0,0,stem);
    }
    const high=type===0||type===2;
    const seat=[.734,-.183],front=[high?.812:.852,.36],crank=[.307,-.045];
    for(const t of [-.52,.52]){
      const wheel=(col,shape)=>obj(col,.35,t,0,1,1,1,0,Math.PI/2,0,shape);
      wheel(rubber,tyre);wheel(steel,rim);
      if(type!==0)wheel(type===1?steel:color,fender);
      line(chain,[.35,t,-.084],[.35,t,.084],.047);
      for(let j=0;j<20;j++){
        const a=j*Math.PI*.1+(n%7)*.23;
        const rim=r=>[.35+Math.sin(a)*r,t+Math.cos(a)*r];
        line(steel,rim(.291),[.35,t,j%2?.049:-.049],.005);
        if(j===3||j===13)line(brass,rim(.151),rim(.23),.018);
      }
      for(const s of [-1,1])line(chain,[.35,t,.081*s],[.35,t,.096*s],.028);
    }
    line(color,crank,seat,.044);
    line(color,crank,[.707,.384],high?.057:.044);
    line(color,[.621,.408],front,.055);
    if(high)line(color,[.695,-.177],front,.042);
    else{
      line(color,[.428,-.084],[.488,.167],.034);
      line(color,[.488,.167],[.769,.373],.034);
    }
    line(steel,seat,[.898,-.227],.033);
    obj(type===3?0x714932:rubber,.902,-.202,0,.081,.044,.145,.09*facing,0,0,saddle);
    obj(rubber,.896,-.121,0,.044,.038,.098,0,0,0,saddle);
    for(const s of [-1,1]){
      const v=s*.068;
      line(color,[.35,-.52,v],seat,.024);
      line(color,[.35,-.52,v],[.307,-.045,s*.022],.022);
      line(color,[.35,.52,v],[.62,.408,s*.022],.032);
      const p=s*.098;
      line(steel,[.307,-.045,p],[.307+s*.127,-.045+s*.079,p],.021);
      obj(rubber,.307+s*.127,-.045+s*.079,s*.139,.087,.03,.068);
      obj(brass,.307+s*.127,-.045+s*.079,s*.182,.005,.014,.052);
    }
    obj(chain,.307,-.045,.071,1,1,1,0,Math.PI/2,0,gear);
    for(const s of [-1,1])line(chain,[.307+s*.094,-.045,.071],[.35+s*.043,-.52,.071],.011);
    line(steel,[.356,-.455,-.052],[.018,-.505,-.219],.019);
    // Rear carrier with two stays, spring hook, mudguard and reflector.
    if(type!==0){
      for(const s of [-1,1]){
        const u=s*.071;
        line(steel,[.35,-.52,u],[.756,-.709,u],.014);
        line(steel,[.35,-.52,u],[.756,-.373,u],.014);
        line(chain,[.761,-.796,u],[.761,-.311,u],.018);
      }
      for(let j=0;j<5;j++)line(steel,[.759,-.788+j*.113,-.073],[.759,-.788+j*.113,.073],.012);
      obj(rubber,.704,-.792,0,.111,.089,.042);
      obj(red,.711,-.817,0,.087,.054,.013);
    }else obj(red,.816,-.253,0,.078,.047,.03);
    // A locked rear wheel. A coiled cable is carried on alternate frames.
    if(n%2){
      const lock=n%5?0x222f37:0xe38f2c;
      obj(lock,.624,-.438,.069,1,1,1,0,Math.PI/2,0,ring);
      obj(steel,.522,-.415,.075,.041,.038,.085);
    }else{
      for(const v of [-.086,.086])line(rubber,[.596,-.604,v],[.773,-.718,v],.023);
      line(rubber,[.596,-.604,-.086],[.596,-.604,.086],.023);
      obj(0xcf8d31,.773,-.718,0,.216,.037,.046);
    }
    // Handlebar, brake levers and cable bends.
    const grip=high?.986:1.061;
    line(steel,front,[grip,.32],.037);
    line(steel,[grip,.32,-.168],[grip,.32,.168],.026);
    for(const s of [-1,1]){
      line(rubber,[grip,.32,s*.155],[grip+.008,.282,s*.296],.035);
      line(steel,[grip,.322,s*.135],[grip-.037,.37,s*.254],.012);
      line(chain,[grip,.322,s*.135],[grip-.092,.426,s*.066],.009);
      line(chain,[grip-.092,.426,s*.066],[.675,.393],.009);
    }
    obj(steel,grip+.019,.294,.117,.029,.028,.029,0,0,0,saddle);
    if(basket||type===3){
      const metal=type===3?0x85633e:chain;
      obj(metal,.786,.592,0,.311,.021,.251);
      for(let j=0;j<3;j++){
        const y=.791+j*.102,w=.156+j*.014,d=.129+j*.012;
        for(const k of [-1,1]){
          line(metal,[y,.588+k*d,-w],[y,.588+k*d,w],.01);
          line(metal,[y,.588-d,k*w],[y,.588+d,k*w],.01);
        }
      }
      for(let j=-3;j<=3;j++)for(const k of [-1,1]){
        line(metal,[.781,.588+k*.129,j*.05],[.998,.588+k*.153,j*.061],.007);
        line(metal,[.781,.588+j*.043,k*.156],[.998,.588+j*.051,k*.184],.007);
      }
      line(steel,[.79,.707],[.35,.52,.067],.013);
      line(steel,[.79,.707],[.35,.52,-.067],.013);
    }
  };
}
