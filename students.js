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
// Lathed profiles keep the padded channels continuous around the torso.
function insulated(rows){
  return new T.LatheGeometry(rows.map(([y,r])=>new T.Vector2(r,y)),20);
}
function pupil(add,id,route,shadows,uniform){
  const pony=id%2===1,summer=uniform==='summer',winter=uniform==='winter';
  const color=winter?0x183561:summer?0x192e51:pony?red:navy;
  const hair=id%3?0x29212a:0x413039,skin=id%3?0xf4bc91:0xf8cba5;
  const actor=new T.Object3D(),hips=node(actor,0,.84,0);
  const body=node(hips,0,0,0),head=node(body,0,.57,0);
  actor.scale.setScalar([1.055,1,1.02,.984,1.04][id%5]);
  if(shadows){
    head.scale.set(.665,.72,.69);
    head.position.y+=.038;
    actor.scale.x*=.92;
    actor.scale.z*=.92;
  }
  const part=(parent,type,tint,x,y,z,w,h,d)=>{
    const joint=node(parent,x,y,z);
    joint.scale.set(w,h,d);add(type,joint,tint);
    return joint;
  };
  const ball=(parent,...args)=>part(parent,'ball',...args);
  const box=(parent,...args)=>part(parent,'box',...args);
  const band=(parent,...args)=>part(parent,'band',...args);
  if(winter){
    part(body,'parka',color,0,0,0,1,1,.746);
    band(body,0x112849,0,-.086,0,.464,.038,.324);
    ball(body,0x142e54,0,.445,-.131,.431,.201,.255);
    band(body,color,0,.508,0,.295,.114,.237);
    band(body,0x112849,0,.556,0,.298,.019,.241);
    box(body,0x112847,0,.18,.173,.026,.552,.019);
    box(body,0x537199,0,.189,.183,.004,.532,.004);
    box(body,0xb0becc,0,.432,.18,.011,.037,.013);
    for(const s of [-1,1]){
      const pocket=box(body,0x10294b,s*.134,.066,.147,.014,.116,.013);
      pocket.rotation.set(-.25,-s*.48,-s*.54);
    }
  }else{
    band(body,summer?white:color,0,.232,0,.407,.558,.286);
  }
  if(!summer&&!winter){
    part(body,'yoke',white,0,.429,0,.435,.18,.304);
    box(body,white,0,.22,.146,.014,.52,.009);
    band(body,color,0,.526,0,.25,.065,.21);
    box(body,color,.102,.426,.14,.052,.054,.009);
  }else if(summer){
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
  if(shadows){
    for(const s of [-1,1])ball(head,hair,s*.062,.136,.164,.064,.009,.009).rotation.z=s*.09;
    ball(head,skin,0,.068,.177,.03,.055,.04);
    ball(head,0xac675c,0,.024,.153,.053,.008,.009);
  }
  const fringe=ball(head,hair,.045,.214,.125,.201,.095,.11);
  fringe.rotation.z=-.26;
  if(pony){
    ball(head,hair,0,.214,-.19,.147,.17,.14);
    ball(head,hair,0,.077,-.236,.16,.34,.123).rotation.x=.32;
  }
  if(!summer&&route(0).speed<=2&&id%4!==3){
    const bag=[0x35415b,0xd19743,0x346363][id%3];
    box(body,bag,0,.261,-.188,.332,.388,.164);
    box(body,bag,0,.189,-.275,.278,.161,.067);
    box(body,0xe8ce9d,0,.302,-.275,.088,.037,.012);
    for(const s of [-1,1])box(body,bag,s*.149,.39,winter?.129:.089,.034,.268,.049).rotation.z=s*.15;
  }
  const limbs=[-1,1].map(s=>{
    const shoulder=node(body,(winter?.244:shadows?.212:.237)*s,.435,0),elbow=node(shoulder,0,-.262,0);
    const thigh=node(hips,s*.102,0,0),knee=node(thigh,0,-.393,0),ankle=node(knee,0,-.393,0);
    if(winter){
      ball(shoulder,color,0,-.012,0,.187,.181,.209);
      part(shoulder,'sleeve',color,0,0,0,1,1.09,1.08);
      ball(elbow,color,0,0,0,.174,.157,.177);
      part(elbow,'sleeve',color,0,0,0,.9,.87,.97);
      band(elbow,0x102546,0,-.214,0,.126,.056,.138);
      ball(elbow,ink,0,-.266,0,.099,.136,.112);
      ball(elbow,ink,-s*.036,-.256,.035,.054,.076,.055);
    }else{
      ball(shoulder,summer?color:white,0,0,0,.154,.151,.173);
      band(shoulder,summer?color:white,0,-.057,0,.159,.15,.161);
      band(shoulder,summer?skin:color,0,-.196,0,.138,.153,.142);
      band(shoulder,summer?white:color,0,-.128,0,.161,.028,.168);
      band(elbow,summer?skin:color,0,-.108,0,.119,.259,.128);
      ball(elbow,summer?skin:color,0,0,0,.132,.127,.128);
      ball(elbow,skin,0,-.261,0,.093,.126,.106);
    }
    band(thigh,color,0,-.17,0,.177,.467,.199);
    ball(knee,color,0,0,0,.167,.17,.18);
    band(knee,color,0,-.188,0,.161,.396,.167);
    box(ankle,white,0,-.03,.05,.15,.099,.256);
    box(ankle,0xb4bcbd,0,-.075,.05,.155,.027,.261);
    box(ankle,ink,0,-.015,.074,.152,.031,.047);
    if(shadows){
      const trim=winter?0x526886:summer?0xb9c9cf:0xe6edf1;
      box(thigh,trim,s*.088,-.203,0,.006,.39,.018);
      box(knee,trim,s*.079,-.19,0,.006,.361,.018);
      band(knee,color,0,-.359,0,.165,.049,.172);
      if(!summer&&!winter){
        band(elbow,color,0,-.228,0,.129,.041,.138);
        box(elbow,trim,s*.058,-.111,0,.006,.18,.012);
      }
    }
    return {s,shoulder,elbow,thigh,knee,ankle};
  });
  shadows?.track(actor,head,hips,limbs);
  const shadow=node(actor,0,.009,0);
  shadow.scale.set(1.14,1,1.01);add('shadow',shadow,0xffffff);
  const stride=id*.27;
  return (t,detail)=>{
    const {x,y,z,yaw,speed}=route(t);
    actor.position.set(x,detail?y:0,z);actor.rotation.y=yaw;
    const running=speed>2,move=Math.min(1,speed);
    const cadence=running?1.48:.98;
    const phase=t*cadence+stride;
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
      const reach=Math.min(.316,speed*contact/(2*cadence));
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
function roundedBox(){
  const g=new T.BoxGeometry(1,1,1,4,4,4);
  const {position,normal}=g.attributes;
  const v=new T.Vector3(),base=new T.Vector3();
  for(let i=0;i<position.count;i++){
    v.fromBufferAttribute(position,i);
    base.copy(v).clampScalar(-.31,.31);
    v.sub(base).normalize();
    normal.setXYZ(i,v.x,v.y,v.z);
    base.addScaledVector(v,.19);
    position.setXYZ(i,base.x,base.y,base.z);
  }
  return g;
}

export function students(shadows,uniform='tracksuit'){
  const group=new T.Group(),batches={};
  const geometry={box:shadows?roundedBox():new T.BoxGeometry(),ball:new T.SphereGeometry(.5,9,7),
    band:new T.CylinderGeometry(.5,.47,1,9),yoke:uniformPanel(),shadow:new T.PlaneGeometry().rotateX(-Math.PI/2)};
  function add(kind,joint,color){(batches[kind]??=[]).push({joint,color})}
  if(uniform==='winter'){
    geometry.parka=insulated([[-.097,.21],[-.079,.234],[-.028,.248],[.052,.24],[.06,.232],
      [.072,.242],[.162,.245],[.186,.228],[.205,.241],[.297,.239],[.308,.229],
      [.325,.236],[.409,.233],[.466,.218],[.503,.157],[.517,.102]]);
    geometry.sleeve=insulated([[-.244,.063],[-.224,.081],[-.183,.088],[-.141,.085],
      [-.132,.079],[-.12,.088],[-.055,.096],[-.013,.095],[.006,.089]]);
  }
  const walkers=routes.map((route,i)=>pupil(add,i,route,shadows,uniform));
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
  const project=shadows?.install(group);
  if(shadows){
    mat.color.setRGB(.79,.81,.84);
    for(const m of group.children)if(m.material===mat)m.receiveShadow=true;
  }
  function update(time,detail,sun){
    for(const walk of walkers)walk(time,detail);
    for(const sync of upload)sync();
    project?.(sun);
  }
  return {group,update};
}
