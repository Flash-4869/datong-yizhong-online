// Original articulated miniatures. Colours and V-shaped panels follow the
// spring/autumn and summer outfits in the 2025 registration notice.
import * as T from './three.js';
import {routes} from './routes.js?v=11';

const white=0xfffcf3, navy=0x193971, red=0xda283d, ink=0x1e2635;
const tau=2*Math.PI;
function node(parent,x,y,z){
  const pivot=new T.Object3D();
  parent.add(pivot);pivot.position.set(x,y,z);return pivot;
}

// Each skeleton is computed off scene. All the pupils share the same few
// instanced draws, including their moving arms, knees, shoes and bags.
function uniformPanel(){
  const geo=new T.CylinderGeometry(.47,.51,1,12);
  const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){
    if(pos.getY(i)<0)pos.setY(i,pos.getY(i)-.64*(1-Math.abs(pos.getX(i))/.51));
  }
  geo.computeVertexNormals();return geo;
}
function pupil(add,id,route){
  const pony=id%2===1,summer=id>=15;
  const color=summer?0x192e51:pony?red:navy;
  const hair=id%3?0x29212a:0x413039,skin=id%3?0xf4bc91:0xf8cba5;
  const actor=new T.Object3D(),hips=node(actor,0,.84,0);
  const body=node(hips,0,0,0),head=node(body,0,.57,0);
  actor.scale.setScalar([1.055,1,1.02,.984,1.04][id%5]);
  const part=(parent,type,tint,x,y,z,w,h,d)=>{
    const joint=node(parent,x,y,z);
    joint.scale.set(w,h,d);add(type,joint,tint);
    return joint;
  };
  const ball=(parent,...args)=>part(parent,'ball',...args);
  const box=(parent,...args)=>part(parent,'box',...args);
  const band=(parent,...args)=>part(parent,'band',...args);
  band(body,summer?white:color,0,.232,0,.407,.558,.286);
  if(!summer){
    part(body,'yoke',white,0,.429,0,.435,.18,.304);
    box(body,white,0,.22,.146,.014,.52,.009);
    band(body,color,0,.526,0,.25,.065,.21);
    box(body,color,.102,.426,.14,.052,.054,.009);
  }else{
    band(body,color,0,.497,0,.238,.055,.192);
    box(body,color,.095,.407,.129,.045,.047,.018);
  }
  band(body,skin,0,.55,0,.145,.123,.135);
  ball(head,skin,0,.105,.014,.326,.361,.326);
  ball(head,hair,0,.206,-.013,.364,.256,.37);
  ball(head,hair,0,.104,-.074,.322,.281,.242);
  for(const s of [-1,1]){
    ball(head,hair,s*.124,.169,.082,.086,.166,.114);
    ball(head,skin,s*.157,.089,.002,.049,.075,.049);
    ball(head,ink,s*.056,.099,.162,.021,.031,.017);
  }
  const fringe=ball(head,hair,.045,.214,.125,.201,.095,.11);
  fringe.rotation.z=-.26;
  if(pony){
    ball(head,hair,0,.214,-.19,.147,.17,.14);
    ball(head,hair,0,.077,-.236,.16,.34,.123).rotation.x=.32;
  }
  if(!summer&&id%4!==3){
    const bag=[0x35415b,0xd19743,0x346363][id%3];
    box(body,bag,0,.261,-.188,.332,.388,.164);
    box(body,bag,0,.189,-.275,.278,.161,.067);
    box(body,0xe8ce9d,0,.302,-.275,.088,.037,.012);
    for(const s of [-1,1])box(body,bag,s*.149,.39,.089,.034,.268,.049).rotation.z=s*.15;
  }
  const limbs=[-1,1].map(s=>{
    const shoulder=node(body,.237*s,.435,0),elbow=node(shoulder,0,-.262,0);
    const thigh=node(hips,s*.102,0,0),knee=node(thigh,0,-.393,0),ankle=node(knee,0,-.393,0);
    ball(shoulder,summer?color:white,0,0,0,.154,.151,.173);
    band(shoulder,summer?color:white,0,-.057,0,.159,.15,.161);
    band(shoulder,summer?skin:color,0,-.196,0,.138,.153,.142);
    band(shoulder,summer?white:color,0,-.128,0,.161,.028,.168);
    band(elbow,summer?skin:color,0,-.108,0,.119,.259,.128);
    ball(elbow,summer?skin:color,0,0,0,.132,.127,.128);
    ball(elbow,skin,0,-.261,0,.093,.126,.106);
    band(thigh,color,0,-.17,0,.177,.467,.199);
    ball(knee,color,0,0,0,.167,.17,.18);
    band(knee,color,0,-.188,0,.161,.396,.167);
    box(ankle,white,0,-.03,.05,.15,.099,.256);
    box(ankle,0xb4bcbd,0,-.075,.05,.155,.027,.261);
    box(ankle,ink,0,-.015,.074,.152,.031,.047);
    return {s,shoulder,elbow,thigh,knee,ankle};
  });
  const shadow=node(actor,0,.009,0);
  shadow.scale.set(1.14,1,1.01);add('shadow',shadow,0xffffff);
  const stride=id*.27;
  return (t,detail)=>{
    const {x,y,z,yaw,speed}=route(t);
    actor.position.set(x,detail?y:0,z);actor.rotation.y=yaw;
    const running=speed>2,move=Math.min(1,speed);
    const phase=t*(running?1.48:summer?1.09:.94)+stride;
    const swing=Math.cos(phase*tau)*move;
    hips.position.y=.874-move*(running?.073:.045)+(running?.034:.028)*move*Math.cos(2*tau*(phase-.25));
    body.rotation.y=.103*swing;
    body.rotation.x=running?.18:.038*move;
    head.rotation.y=-body.rotation.y+.15*Math.sin(.94*t+id);
    head.rotation.x=.041*Math.sin(1.9*t+id);
    for(const {s,shoulder,elbow,thigh,knee,ankle} of limbs){
      shoulder.rotation.z=s*.086;
      shoulder.rotation.x=s*swing*(running?.64:.35)+(running?.55:.11);
      elbow.rotation.x=running?-1.31:-.23-(1-move)*.26*(1+Math.sin(t*1.5+id+s));
      // Planted foot moves backwards at the travel speed. Lift on the return
      // stroke and solve the two equal leg segments to keep both knees forward.
      const u=(phase+(s>0?0:.5))%1;
      const contact=running?.34:.54;
      const a=Math.max(0,(u-contact)/(1-contact));
      const reach=Math.min(.316,speed*contact/(2*(running?1.48:summer?1.09:.94)));
      const forward=reach*(u<contact?1-2*u/contact:-Math.cos(a*Math.PI));
      const down=hips.position.y-.089-Math.sin(a*Math.PI)*(running?.267:.108)*move;
      const bend=Math.acos(Math.min(1,Math.hypot(down,forward)/.786));
      thigh.rotation.x=-Math.atan2(forward,down)-bend;
      knee.rotation.x=2*bend;
      ankle.rotation.x=-thigh.rotation.x-knee.rotation.x+Math.sin(a*Math.PI)*.39;
    }
    actor.updateMatrixWorld(true);
  };
}
export function students(){
  const group=new T.Group(),batches={};
  const geometry={box:new T.BoxGeometry(),ball:new T.SphereGeometry(.5,9,7),
    band:new T.CylinderGeometry(.5,.47,1,9),yoke:uniformPanel(),shadow:new T.PlaneGeometry().rotateX(-Math.PI/2)};
  function add(kind,joint,color){(batches[kind]??=[]).push({joint,color})}
  const walkers=routes.map((route,i)=>pupil(add,i,route));
  const c=document.createElement('canvas');c.width=c.height=64;
  const ctx=c.getContext('2d'),fade=ctx.createRadialGradient(32,32,5,32,32,32);
  fade.addColorStop(0,'rgba(23,31,37,.49)');fade.addColorStop(1,'rgba(23,31,37,0)');
  ctx.fillStyle=fade;ctx.fillRect(0,0,64,64);
  const mat=new T.MeshLambertMaterial();
  const contact=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false});
  const upload=Object.entries(batches).map(([kind,items])=>{
    const mesh=new T.InstancedMesh(geometry[kind],kind==='shadow'?contact:mat,items.length);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled=false;
    group.add(mesh);
    items.forEach(({color},i)=>mesh.setColorAt(i,new T.Color(color)));
    return ()=>{
      items.forEach(({joint},i)=>mesh.setMatrixAt(i,joint.matrixWorld));
      mesh.instanceMatrix.needsUpdate=true;
    };
  });
  function update(time,detail){
    for(const walk of walkers)walk(time,detail);
    for(const sync of upload)sync();
  }
  return {group,update};
}
