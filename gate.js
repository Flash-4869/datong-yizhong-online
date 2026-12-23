// Xiangyang Street, detailed scene only. Local X is relative to the plaque.
// Dimensions not visible from the street use the original canopy footprint.
import * as T from './three.js';
import {separate} from './surfaces.js?v=22';

const axis=-15.85, pier=7.28, front=142.35, back=137.8, gateLine=143.42;
const graphite=0x384046, silver=0x8b9293, edge=0x52585b, dark=0x20282c, brass=0xc49854;
const foot=1.4, railEnd=pier-foot/2-.05;
const lift=10.84, ridge=14.96, width=7.77;
const outer=22.56, backEdge=135.84;

// Remove only complete triangles of the replaceable assemblies. The gatehouse
// walls, window frames, flagpole, road and the baked vertex order are retained.
export function removeOriginal(root){
  const all=new Set(['awning','awning2','bronze','#134371','metal','gold']);
  const whole=new Set([...all,'frame','silver','lightstone','stone']);
  root.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const k=mesh.material.name;
    if(!whole.has(k))return;
    separate(mesh,({x,y,z})=>{
      const r=Math.abs(x-axis);
      if(r>22.7||z<135.68||z>144.68)return false;
      if(all.has(k))return true;
      if(k==='frame')return y>8.9||(r<16.03&&z>142.49&&z<142.69&&y<2.55);
      if(k==='silver')return y<4.1||y>4.3;
      if(k==='lightstone')return y>.88&&y<1.1;
      return y<.99&&(Math.abs(r-6.71)<.69||Math.abs(r-18.39)<.55)&&z>137.09&&z<142.68;
    });
  });
}

// Existing collision map includes the old round posts. Override only their
// immediate footprint and the new side grilles, leaving the plaza unchanged.
export function walkable(x,z){
  const d=Math.abs(x-axis);
  if(z<136.6||z>143.97||d>15.77)return;
  if(Math.abs(d-pier)<.96&&Math.min(Math.abs(z-front),Math.abs(z-back))<.96)return false;
  if(d>pier+.18&&z>141.93&&z<143.89)return false;
  if(d<8.45)return true;
}
export function opening(x,z){
  // Smooth sliding motion in either walking direction, independent of FPS.
  return 1-T.MathUtils.smoothstep(Math.hypot(z-gateLine,Math.max(0,Math.abs(x-axis)-6)),2.2,9.3);
}

// Batch all repeated fittings of one material, including diagonal members
// and the curved ironwork. Each movable leaf retains its own local transform.
function kit(parent,materials){
  const stock={block:new T.BoxGeometry(),pane:new T.PlaneGeometry(),
    stud:new T.CylinderGeometry(1,1,1,10),tip:new T.SphereGeometry(1,10,7)};
  const pose=new T.Object3D(),Y=new T.Vector3(0,1,0),batches=new Map();
  function part(type,finish,color,x,y,z,w,h,d,rotation){
    const key=type+'-'+finish;
    if(!batches.has(key))batches.set(key,{shape:stock[type],finish,parts:[]});
    pose.position.set(x,y,z);
    pose.scale.set(w,h,d);
    if(rotation?.isQuaternion)pose.quaternion.copy(rotation);
    else pose.rotation.set(rotation||0,0,0);
    pose.updateMatrix();
    batches.get(key).parts.push([pose.matrix.clone(),new T.Color(color)]);
  }
  const box=(c,x,y,z,w,h,d,finish='steel',rx=0)=>part('block',finish,c,x,y,z,w,h,d,rx);
  const pane=(c,x,y,z,w,h,rx)=>part('pane','glass',c,x,y,z,w,h,1,rx);
  const tip=(c,x,y,z,r,h=r)=>part('tip','steel',c,x,y,z,r,h,r);
  function beam(c,a,b,w,d=w,round=false){
    const v=new T.Vector3(...b).sub(new T.Vector3(...a)),length=v.length();
    const mid=a.map((x,i)=>(x+b[i])/2);
    part(round?'stud':'block','steel',c,...mid,w,length+.002,d,new T.Quaternion().setFromUnitVectors(Y,v.normalize()));
  }
  function finish(){
    for(const [key,{shape,finish,parts}] of batches){
      const m=new T.InstancedMesh(shape,materials[finish],parts.length);
      m.name=parent.name+' · '+key;
      parts.forEach(([matrix,tint],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,tint)});
      m.receiveShadow=finish!=='lamp';
      m.castShadow=finish!=='glass'&&finish!=='lamp'&&finish!=='iron';
      parent.add(m);
    }
  }
  return {box,pane,beam,tip,finish};
}

function canopy({box,pane,beam,tip},mid,span,cols,central){
  const x0=mid-span/2, x1=mid+span/2, bay=span/cols;
  const z=central?144.48:144.1, top=central?ridge:13.88;
  const base=central?lift:10.73, run=central?1.58:1.21, high=top-base;
  const length=Math.hypot(high,run), angle=-Math.atan2(run,high);
  const at=(x,t,dz=0)=>[x,base+high*t,z-run*t+dz];
  const glass=[0xc4dedc,0xcadfdd,0xc1d9d7,0xc4dada,0xc7dedc];
  // Inclined front glazing. Dark rubber beds either side of the exposed
  // mullions, independent translucent panels, and a recessed Warren truss.
  for(let i=0;i<=cols;i++){
    const x=x0+i*bay, outside=i===0||i===cols;
    box(dark,...at(x,.5),outside?.119:.088,length,.068,'steel',angle);
    box(edge,...at(x,.5,.044),outside?.094:.061,length,.031,'steel',angle);
    if(outside){
      for(let j=0;j<10;j++)tip(silver,...at(x,(j+.5)/10,.067),.025);
    }
    if(i===cols)continue;
    for(let row=0;row<3;row++){
      pane(glass[(i*3+row)%glass.length],...at(x+bay/2,(row+.5)/3,-.014),bay-.047,length/3-.031,angle);
    }
    const a=(i%2===0?.04:.95),b=.99-a;
    beam(graphite,at(x,a,-.34),at(x+bay,b,-.34),.094,.098);
    // The roof has five runs of glass back to the original rear bearing.
    const roofZ=z-run, depth=roofZ-backEdge;
    pane(0x97b7b8,x+bay/2,top-.025,roofZ-depth/2,bay-.04,depth,-Math.PI/2);
    box(graphite,x,top-.09,roofZ-depth/2,.081,.165,depth);
    if(i%2===0){
      beam(edge,[x,base-.12,backEdge],[x,top-.18,roofZ],.09,.09);
      beam(edge,[x,top-.18,backEdge],[x,base-.12,roofZ],.09,.09);
    }
    beam(edge,[x,base-.094,backEdge],[x+bay,top-.105,backEdge],.106,.115);
    box(edge,x,base-.17,(z+backEdge)/2,.075,.135,z-backEdge);
  }
  for(let i=0;i<=3;i++){
    const end=i===0||i===3;
    box(dark,...at(mid,i/3),span+.08,end?.09:.067,.078,'steel',angle);
    box(edge,...at(mid,i/3,.05),span+.09,end?.056:.043,.032,'steel',angle);
    box(graphite,...at(mid,Math.max(.031,Math.min(.966,i/3)),-.58),span,.12,.16);
  }
  for(let i=0;i<=5;i++){
    box(edge,mid,top-.052,backEdge+(z-run-backEdge)*i/5,span+.065,.128,.058);
  }
  box(graphite,mid,top-.15,backEdge,span,.22,.19);
  box(graphite,mid,base-.1,backEdge,span,.2,.21);
  box(dark,mid,base-.068,z-.094,span,.143,.28);
  box(silver,mid,base-.015,z+.064,span,.025,.034);
  for(const x of [x0,x1]){
    box(graphite,x,top-.08,(backEdge+z-run)/2,.16,.17,z-run-backEdge);
    box(graphite,x,(top+base)/2,backEdge,.14,high,.14);
    beam(edge,[x,base-.07,z-.16],[x,top-.16,backEdge],.125);
    beam(graphite,[x,base-.14,backEdge],[x,base-.14,z-.15],.174);
    beam(graphite,[x,base-.095,z-.055],[x,top-.035,z-run],.122);
  }
}

// The reticulated frieze below the eaves, made of open square steel tube.
function frieze({box},from,to,base,h,z){
  const half=(to-from)/2,x=from+half,cy=base+h/2;
  const n=Math.round(half*2/1.05),bay=half*2/n;
  const line=(a,b,w,height,d=.046)=>box(graphite,a,b,z,w,height,d);
  for(const s of [-1,1]){
    line(x,cy+s*h*.5,half*2,.082,.136);
    line(x,cy+s*h*.34,half*2,.036);
  }
  for(let j=0;j<n;j++){
    const m=from+(j+.5)*bay;
    line(m-bay/2,cy,.038,h);
    for(const s of [-1,1]){
      const u=m+s*bay*.22;
      line(u,cy+s*h*.17,.032,h*.68);
      line(m+s*bay*.1,cy+s*h*.21,.56*bay,.036);
      line(m-s*bay*.17,cy+s*h*.11,.035,h*.21);
      line(m-s*bay*.32,cy,.32*bay,.037);
    }
    line(m,cy,.031,h*.42);
  }
  line(to,cy,.057,h);
}

function supports(k,parent,couplets){
  const {box,beam,tip}=k;
  const material=new T.MeshStandardMaterial({map:couplets,emissiveMap:couplets,color:0xd6c5ba,roughness:.93,metalness:0});
  for(const side of [-1,1]){
    const x=side*pier;
    for(const z of [front,back]){
      const primary=z===front;
      // Plinth, shadow joints and polished slabs on the central pair.
      box(0x777676,x,.072,z,1.51,.113,1.49,'stone');
      box(0x9e9a93,x,.52,z,foot,.825,foot,'stone');
      box(graphite,x,.95,z,1.36,.05,1.36);
      box(0xb4b2aa,x,1.009,z,1.33,.088,1.33,'stone');
      box(0x504f4e,x,5.66,z,.855,9.34,.872,'stone');
      for(let j=0;j<10;j++){
        box(j%3===0?0x92908a:0x98948e,x,1.51+j*.923,z,.905,.911,.922,'stone');
      }
      for(const s of [-1,1]){
        box(0x96938d,x+s*.427,5.67,z+.465,.029,9.214,.018);
      }
      box(0x565b5a,x,10.224,z,.983,.17,.996);
      box(dark,x,10.32,z,1.069,.048,1.06);
      box(0xffe5b7,x,10.278,z+.505,.865,.045,.068,'lamp');
      if(primary){
        const shape=new T.PlaneGeometry(.69,7.48);
        const uv=shape.attributes.uv;
        for(let j=0;j<uv.count;j++)uv.setX(j,uv.getX(j)*.5+(side===1?.5:0));
        const scroll=new T.Mesh(shape,material);
        scroll.name=side===1?'东柱 · 红联':'西柱 · 红联';
        scroll.position.set(x,4.823,z+.475);
        scroll.receiveShadow=true;
        parent.add(scroll);
        box(0x6b3829,x,4.825,z+.465,.716,7.521,.013);
        for(const dy of [1.07,8.58])box(0x79604d,x,dy,z+.48,.731,.026,.029);
      }
    }
    const end=side*18.39;
    for(const z of [front,back]){
      box(0x93938f,end,7.095,z,.69,6.01,.716,'stone');
      for(let j=0;j<7;j++)box(0x54595b,end,4.36+j*.94,z,.696,.014,.722);
      box(edge,end,10.098,z,.89,.158,.87);
    }
    for(const u of [x,end]){
      const y=u===x?10.43:10.255;
      box(graphite,u,y,140.09,.41,.26,8.49);
      for(const s of [-1,1])box(edge,u,y+.126*s,140.09,.63,.055,8.59);
      for(const z of [front,back]){
        beam(edge,[u,y-.25,z],[u+side*1.14,y+.23,z],.106);
        for(const s of [-1,1])tip(silver,u+s*.19,y,z+.215,.046);
      }
    }
    const from=side<0?-pier+.45:3.04,to=side<0?-3.04:pier-.45;
    frieze(k,from,to,8.48,1.916,142.657);
    frieze(k,side<0?-outer:pier+.46,side<0?-pier-.46:outer,8.82,1.35,142.616);
    for(const dx of [pier+.46,11.26,14.81,18.39,outer]){
      box(edge,side*dx,9.707,142.606,.093,1.823,.097);
    }
    box(edge,side*3.05,9.52,142.657,.147,2.19,.158);
  }
  box(graphite,0,8.485,142.652,6.22,.12,.138);
  box(edge,0,8.571,144.068,6.02,.092,.124);
  box(graphite,0,10.54,142.42,2*outer,.246,.32);
  box(edge,0,10.636,137.89,2*outer,.25,.39);
  for(let j=-14;j<=14;j++){
    const x=j*1.509;
    box(edge,x,10.56,143.405,.089,.143,1.994);
    if(Math.abs(j)>2)continue;
    box(dark,x,10.664,144.52,.22,.145,.257);
    box(0xffeaca,x,10.607,144.625,.168,.027,.08,'lamp',.43);
  }
  box(0x795f40,0,10.423,144.401,6.132,.056,.39);
  box(0xfff5dd,0,10.385,144.593,5.93,.022,.035,'lamp');
  for(const x of [-2.58,-1.26,1.26,2.58]){
    box(dark,x,9.665,144.057,.116,2.169,.115);
    box(edge,x,8.582,143.319,.136,.092,1.705);
  }
  return material;
}

function ironwork(parent,materials,side,moving){
  const panel=new T.Group();
  parent.add(panel);
  panel.name=(side<0?'西':'东')+(moving?' · 活动门扇':' · 侧面铁艺');
  panel.position.z=moving?gateLine:front+.025;
  const {box,tip,finish}=kit(panel,materials);
  const left=moving?.031:pier+.53, right=moving?railEnd:15.92, w=right-left;
  const count=moving?37:43, step=w/count;
  const ink=0x27272a, polished=0x414045;
  const bar=(x,y,width,height,d=.045,z=0,c=ink)=>box(c,x*side,y,z,width,height,d,'iron');
  const height=t=>moving?2.563+.56*Math.cos(Math.min(1,t*1.31)*Math.PI*.77)**3+.09*t:
    2.37+.124*Math.cos(t*2*Math.PI);
  function stroke(x,y,u,v,size=.027,z=0){
    const dx=(u-x)*side,dy=v-y;
    const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-Math.atan2(dx,dy));
    box(ink,side*(x+u)/2,(y+v)/2,z,size,Math.hypot(dx,dy)+.008,.043,'iron',q);
  }
  for(const [y,h] of [[.112,.102],[.423,.055],[2.072,.059]]){
    bar(left+w/2,y,w,h,.104);
  }
  for(let i=0;i<=count;i++){
    const t=i/count,x=left+t*w,top=height(t);
    const post=i===0||i===count;
    bar(x,(.109+top)/2,post?.085:.029,top-.109,post?.109:.03);
    if(i%2===0||post){
      bar(x,top+.039,.029,.162,.028);
      tip(post?brass:polished,x*side,top+.141,0,post?.057:.036,post?.113:.071);
      bar(x,top-.022,.071,.043,.08,.002,polished);
    }
    if(i===count)break;
    const next=height((i+1)/count);
    for(const h of [0,-.204])stroke(x,top+h,x+step,next+h,h===0?.063:.034);
    if(i%2===0&&i+2<=count){
      // Bent iron diamonds and the open scroll at the shoulder of the leaf.
      const mid=x+step, base=height((i+1)/count)-.276;
      for(const sign of [-1,1]){
        stroke(mid,.153,mid+sign*.126,.266,.019);
        stroke(mid,.39,mid+sign*.126,.266,.019);
        let last=[mid,base-.22];
        for(let j=0;j<=8;j++){
          const a=j*.665-1.25, r=.098-.0073*j;
          const p=[mid+sign*(.078+Math.cos(a)*r),base-.057+Math.sin(a)*r];
          stroke(...last,...p,.018);last=p;
        }
      }
    }
  }
  for(const x of [left+.164,right-.164]){
    for(const off of [-1,1])bar(x+.128*off,1.1,.035,1.945,.058);
    for(let i=0;i<7;i++){
      const cy=.285+i*.266;
      for(const sign of [-1,1]){
        bar(x,cy+sign*.096,.213,.024);
        bar(x+sign*.091,cy,.027,.194);
        bar(x+sign*.029,cy-sign*.04,.109,.022);
      }
    }
  }
  if(moving){
    bar(left+.05,1.282,.056,.477,.065,.105,brass);
    for(const y of [1.068,1.495])bar(left+.05,y,.094,.075,.171,.056,polished);
    for(const t of [.125,.875])bar(left+t*w,.059,.194,.079,.146);
  }
  finish();
  // The iron rails move while the directional shadow atlas is static.
  panel.traverse(o=>{if(o.isMesh)o.castShadow=false});
  return panel;
}

// Edge seals, fine mineral deposits and soft streaks on each glass panel.
// Generated once for all panes, independent of the survey photograph.
function glazing(){
  const n=128,data=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=(x+.5)/n,v=(y+.5)/n,i=(x+y*n)*4;
    const rim=1-T.MathUtils.smoothstep(Math.min(u,1-u,v,1-v),0,.073);
    const streak=.045*Math.sin(86*u)+.028*Math.cos(154*u);
    const dirt=Math.max(0,1-v/.17)*(.29+streak);
    const tint=1-.31*rim-dirt;
    data[i]=Math.round(255*tint);
    data[i+1]=Math.round(255*(tint-.055*dirt));
    data[i+2]=Math.round(255*(tint-.19*dirt));
    data[i+3]=Math.round(209+39*rim+20*dirt);
  }
  const map=new T.DataTexture(data,n,n);
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

export function buildEntrance(plaque,couplets,stoneMap){
  const group=new T.Group();
  group.name='向阳街南门 · 立面';
  group.position.x=axis;
  couplets.anisotropy=4;
  const materials={
    steel:new T.MeshStandardMaterial({roughness:.43,metalness:.47}),
    iron:new T.MeshStandardMaterial({roughness:.54,metalness:.56}),
    stone:new T.MeshStandardMaterial({map:stoneMap,roughness:.82,color:new T.Color(2.28,2.42,2.52)}),
    lamp:new T.MeshStandardMaterial({emissive:0xffda9a,roughness:.32}),
    glass:new T.MeshStandardMaterial({map:glazing(),transparent:true,opacity:.62,side:T.DoubleSide,
      roughness:.28,metalness:.14,envMapIntensity:.62,depthWrite:false})
  };
  materials.glass.forceSinglePass=true;
  const k=kit(group,materials);
  canopy(k,0,width*2,9,true);
  for(const sign of [-1,1]){
    canopy(k,sign*(outer+width)/2,outer-width,10,false);
  }
  const scrolls=supports(k,group,couplets);
  k.finish();
  const leaves=[-1,1].map(s=>{
    ironwork(group,materials,s,false);
    return ironwork(group,materials,s,true);
  });
  plaque.name='大同一中 · 蓝底金字';
  plaque.position.x=-axis;
  const lit=new Set();
  plaque.traverse(o=>{
    if(!o.isMesh)return;
    o.receiveShadow=o.castShadow=true;
    const m=o.material;
    const blue=m.name.includes('蓝釉');
    // Keep the enamel legible under the nearly head-on winter sun.
    m.roughness=blue?.79:.57;
    m.envMapIntensity=blue?.17:.41;
    if(blue)m.color.setRGB(.001,.039,.147);
    if(m.name.includes('校名')||m.name.includes('边饰')||blue){
      m.emissive.copy(m.color);lit.add(m);
    }
  });
  group.add(plaque);
  return {
    group,removeOriginal,walkable,
    approach(x,z){
      const open=opening(x,z)*(railEnd+.15);
      leaves[0].position.x=-open;
      leaves[1].position.x=open;
    },
    lighting(lamps,day,sky){
      const snow=sky.cover?.canopy||0;
      materials.glass.opacity=.67+.085*(sky.clouds||0)+.23*snow;
      materials.glass.emissive.setRGB(.072,.094,.088).multiplyScalar(day+.37*snow+.128*lamps);
      materials.stone.emissive.setRGB(.045,.036,.024).multiplyScalar(lamps);
      scrolls.emissive.setRGB(.48,.38,.28).multiplyScalar(lamps);
      materials.steel.emissive.setRGB(.011,.012,.014).multiplyScalar(lamps);
      materials.lamp.emissiveIntensity=lamps*3.2;
      for(const m of lit)m.emissiveIntensity=.08+lamps*.9;
    }
  };
}

export async function loadEntrance(loader,texture){
  const [plaque,couplets,stone]=await Promise.all([
    loader.loadAsync('./gate-plaque.glb?v=22'),
    texture('./tex/gate-couplets.svg?v=22'),
    texture('./tex/stone.jpg?v=3')
  ]);
  return buildEntrance(plaque.scene,couplets,stone);
}
