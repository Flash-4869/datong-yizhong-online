import {frame,joint,lerp,point,vec} from './people-kit.js?v=31';
import {handProps} from './school-props.js?v=32';
import {ramp} from './campus-scenes.js?v=32';

const half=Math.PI/2;
const white=0xfffcf3,navy=0x1a3c74,red=0xc82b40,ink=0x192431;
const darkHair=[0x2b2525,0x24242b,0x3a2a29,0x302b30,0x2d2323];
const skinTones=[0xe4a47d,0xf2bc96,0xeeb490,0xd89970,0xf3be99,0xe8ad84];
const packs=[0x314963,0x914434,0x386369,0x77677d,0x414a50];
const sides=[-1,1];

function portrait({add,link},h,o){
  const {p,near,skin,hair,pony,phase,winter,t,close}=o;
  const {id,staff,kind}=p;
  const bob=pony&&id%3===1,bun=kind==='librarian';
  const glasses=id%5===1||id%7===3||kind==='teach'||bun;
  const d=.205+(id%4)*.003;
  add('face',skin,h,0,0,0,d,.252,.211);
  // Crown, nape, side locks and a swept fringe. The hair line stays above
  // the eyebrows when the reader bends forward.
  add('ball',hair,h,0,.014,-.042,d+.019,.242,.176);
  add('dome',hair,h,0,.047,-.006,d+.029,.205,.232,-.097,.014,-.057);
  if(pony||bun){
    const k=phase*1.65;
    const a=frame(h,0,.034,-.129,.35+.119*Math.sin(k),.102*Math.sin(k*.89),.124*Math.sin(k));
    add('ball',hair,h,0,.024,-.071,.216,.207,.157);
    if(bob&&!staff){
      add('ball',hair,h,0,-.043,-.085,.214,.183,.119);
    }else{
      add('ball',hair,a,0,.014,-.025,.098,.112,.097);
      if(!bun&&kind!=='cook'){
        add('tube',winter?0x426080:0xa95142,a,0,-.017,-.039,.079,.028,.08);
        add('ball',hair,a,0,-.113,-.041,.091,.208,.079,-.034);
        add('ball',hair,a,.008,-.192,-.041,.058,.099,.046,.19,0,.16);
      }
    }
  }
  if(kind==='cook'){
    add('tube',white,h,0,.086,-.013,.248,.083,.248);
    add('ball',0xf7f4e6,h,0,.131,-.022,.269,.129,.259);
    add('tube',0xc8d3da,h,0,.058,-.013,.251,.016,.251);
  }
  if(!near)return;
  const part=id%3===2?-1:1;
  for(const s of sides){
    add('ball',skin,h,.1*s,-.024,-.011,.032,.056,.035);
    add('dot',0xbd7861,h,.113*s,-.025,-.006,.009,.03,.023);
    add('ball',hair,h,.092*s,.027,.02,.04,.094,.081,0,0,.19*s);
    if(bob)add('ball',hair,h,.095*s,-.033,-.041,.054,.191,.112,.245,0,.061*s);
    if(kind!=='cook'){
      const shift=part===s?.012:0;
      add('ball',hair,h,.053*s,.071-shift,.076,.112,.056,.051,
        .02,.483*s,s*(-.688+shift*18));
    }
  }
  if(kind!=='cook'&&id%3!==2){
    for(let j=0;j<4;j++){
      const x=(j-.99)*.027*part;
      add('ball',hair,h,x,.073+.003*(j%2),.090-.005*j,.035,.083-.008*(j%3),.036,.148,.16*part,.63*part);
    }
  }
  const blink=(t+.41*id)%(3.29+id%5*.46);
  const eyes=.0019+.0126*ramp(Math.abs(blink-.115),.006,.107);
  const mouth=kind==='talk'||kind==='teach'?.004+.009*(.5+.5*Math.sin(phase*8.21)):.004;
  for(const s of sides){
    const x=.042*s;
    add('ball',0x2c2223,h,x,-.009,.096,.0125,eyes,.009);
    add('dot',hair,h,x,.012,.096,.032,.006,.006,0,s*.27,.091*s);
    if(close){
      if(eyes>.011)add('dot',white,h,x-.002,-.006,.101,.003,.003,.002);
      add('dot',0xe99877,h,.06*s,-.032,.081,.024,.007,.006,0,.49*s);
    }
    if(glasses){
      add('torus',0x39373d,h,.044*s,-.009,.106,.076,.059,.064,0,s*.097);
      link('tube',ink,h,vec(.081*s,-.003,.103),vec(.111*s,.004,-.016),.004);
    }
  }
  if(glasses)add('box',ink,h,0,-.005,.106,.022,.004,.004);
  add('dot',skin,h,0,-.035,.099,.019,.024,.022,.35);
  add('ball',0x8d4e47,h,0,-.063,.087,.034,mouth,.007,.17);
}

function tunic({add,link},body,o){
  const {p,skin,top,suit,near,close,summer,winter,coat,bag}=o;
  const {staff,kind}=p;
  const deep=winter?.287:.249,width=winter?.405:.379;
  const zip=winter?0x8c9bb1:0xdce1eb;
  add('tube',skin,body,0,.54,0,.123,.178,.119);
  add(winter?'quilt':'jacket',top,body,0,.211,0,width,.555,deep);
  add('tube',suit,body,0,-.036,0,width*.932,.06,deep*.942);
  if(winter){
    add('tube',0x172f57,body,0,.495,0,.209,.107,.197);
    // Folded, padded hood and storm placket.
    add('ball',coat,body,0,.422,-.114,.349,.18,.146,-.26);
    add('ball',0x152c51,body,0,.471,-.121,.301,.083,.113,-.31);
    if(near)add('box',0x193364,body,.011,.206,.142,.035,.491,.014);
  }else if(staff){
    if(kind==='cook'){
      add('box',0x276159,body,0,.065,.127,.304,.591,.017);
      for(const s of sides)add('box',0x276159,body,s*.117,.413,.092,.034,.167,.021,-.346,0,-s*.26);
      add('box',0xe1ebde,body,0,.241,.138,.141,.066,.006);
    }else{
      add('box',white,body,0,.413,.104,.103,.139,.023,-.352);
      for(const s of sides)add('box',suit,body,s*.052,.374,.121,.056,.212,.024,-.21,0,-s*.431);
      if(kind==='teach')add('box',0x8e383b,body,0,.391,.127,.022,.127,.016,-.24);
    }
  }else{
    add('bib',summer?navy:white,body,0,.336,0,width*1.054,1,deep*1.072);
    add('tube',summer?navy:suit,body,0,.49,0,.167,.076,.17);
    for(const s of sides)add('box',summer?navy:white,body,.055*s,.463,.09,.064,.057,.024,-.43,.32*s,.48*s);
  }
  if(!near)return;
  if(!staff){
    add('box',winter?0x8796b4:zip,body,0,.206,deep/2+.008,.006,.494,.006);
    add('box',steel,body,0,.426,deep/2+.013,.016,.031,.009);
    if(!winter){
      add('tube',navy,body,.121,.295,.11,.044,.012,.044,half,.52);
      add('tube',white,body,.126,.295,.116,.031,.003,.031,half,.52);
    }
    if(close)for(const s of sides){
      link('tube',suit,body,vec(.153*s,.038,deep*.31),vec(.094*s,.143,deep*.454),.011);
      if(winter)add('box',0x5c7290,body,.119*s,.084,.115,.013,.021,.009,0,0,.36*s);
    }
  }
  if(bag){
    const c=packs[p.id%packs.length];
    add('ball',c,body,0,.232,-.175,.347,.496,.225);
    add('box',c,body,0,.203,-.192,.304,.311,.166);
    add('ball',ink,body,0,.173,-.264,.303,.215,.077);
    add('box',0xb7935f,body,0,.223,-.303,.091,.032,.013);
    for(const s of sides){
      add('box',ink,body,.138*s,.241,.112,.04,.433,.031,.022,0,.077*s);
      add('ball',ink,body,.138*s,.431,0,.048,.133,.295);
    }
  }
}
const steel=0xbdc8ce;
function trousers({add,link},o,s){
  const {p,root,hip,scale,sit,near,close,walking,run,tempo,leg,slacks}=o;
  const phase=tempo+(s<0?Math.PI:0);
  const swing=Math.sin(phase),lift=Math.max(0,Math.cos(phase));
  const step=walking*swing*(run?.385:.275);
  const spring=walking*lift*lift*(run?.267:.132);
  const kick=p.kind==='pass'&&s<0?p.kick:0;
  const spread=p.kind==='defend'?.324:p.kind==='dribble'?.237:.104;
  const bias=p.kind==='defend'?.074*Math.cos(o.t*1.39):0;
  const behind=run?.091:0;
  const hipPoint=vec(s*.088,hip,0);
  const heel=vec(lerp(s*spread+Math.max(-.072,Math.min(.072,step*leg.x))+bias,s*.091,sit),
    .084+spring+kick*.129,lerp(step*leg.z-behind+(s>0?.055:-.023)+kick*.304,.345+.038*s+.021*Math.cos(p.id),sit));
  const knee=joint(hipPoint,heel,vec(s*.119,0,1),.417*scale,.407*scale)
    .lerp(vec(s*.103,hip-.087,.387),sit);
  const mid=hipPoint.clone().lerp(knee,.5);
  link('pants',slacks,root,hipPoint,knee,.169,.169,1.099);
  add('ball',slacks,root,s*.083,hip-.012,0,.175,.156,.207);
  add('ball',slacks,root,knee.x,knee.y,knee.z,.128,.126,.141);
  link('sleeve',slacks,root,knee,heel,.124,.126,1.07);
  if(near){
    const band=p.staff?slacks:o.winter?0x566886:0xe6e5de;
    const stripe=(a,b,w)=>link('tube',band,root,a.clone().add(vec(s*w,0,0)),b.clone().add(vec(s*w*.852,0,0)),.012);
    stripe(hipPoint,mid,.081);stripe(mid,knee,.073);stripe(knee,heel,.062);
    link('tube',slacks,root,heel.clone().lerp(knee,.17),heel,.117,.116);
  }
  const foot=frame(root,heel.x,heel.y,heel.z,lift*walking*(run?.892:.413)-kick*.19,s*.072);
  const sneaker=p.staff?ink:p.id%4===0?0x334557:white;
  add('shoe',sneaker,foot,0,-.014,.044,.116,.094,.235);
  add('shoe',p.staff?0x2f2824:0xd3d7d6,foot,0,-.069,.051,.122,.03,.254);
  if(near){
    const accent=p.staff?0x554b42:packs[p.id%packs.length];
    add('box',accent,foot,s*.054,-.031,.039,.009,.024,.086,-.27);
    if(close&&!p.staff)for(let i=0;i<3;i++)add('box',0xf2f2e9,foot,0,.024-i*.005,.047+.014*i,.073,.006,.006,.21,.056*i);
  }
  add('shadow',0,root,heel.x,.006,heel.z+.05,.359,.487,1,-half);
  return {knee:frame(root,knee.x,knee.y,knee.z),ankle:foot};
}

function arm(kit,o,s,hold){
  const {add,link}=kit;
  const {p,root,body,skin,top,coat,near,close,winter,summer,run,tempo,phase,walking,sit}=o;
  const shoulder=point(body,s*(winter?.197:.188),.411,.005).applyMatrix4(root.clone().invert());
  const swing=-s*Math.sin(tempo)*walking;
  const idle=Math.sin(phase*.93)*.018;
  const hand=vec(s*(.244+.009*Math.cos(phase)),o.hip-.163+.034*Math.abs(swing)+(run?.392:0),
    .082+idle+swing*(run?.362:.284)+(run?.159:0));
  if(hold)hand.lerp(hold.where,hold.amount);
  const elbow=joint(shoulder,hand,vec(s*(sit?.581:.48),-.731,-.73),.304,.331);
  const wrist=hand.clone().lerp(elbow,.219);
  const upper=winter?.154:.13,lower=winter?.121:.107;
  add('ball',top,root,shoulder.x,shoulder.y,shoulder.z,upper,upper+.019,upper);
  link('sleeve',top,root,shoulder,shoulder.clone().lerp(elbow,summer?.647:1),upper,upper,1.098);
  if(summer){
    const a=shoulder.clone().lerp(elbow,.629);
    link('tube',navy,root,a,shoulder.clone().lerp(elbow,.702),.116,.116);
    link('sleeve',skin,root,a,elbow,.092,.089,1.092);
  }
  const c=summer?skin:top,w=summer?.083:lower;
  add('ball',c,root,elbow.x,elbow.y,elbow.z,w,w,w);
  link('sleeve',c,root,elbow,wrist,w,w,1.053);
  if(!summer)link('tube',coat,root,elbow.clone().lerp(wrist,.841),wrist,w*.886);
  if(near&&!winter&&!p.staff){
    const base=summer?navy:white;
    link('tube',base,root,shoulder.clone().add(vec(s*.059,.023,0)),
      shoulder.clone().lerp(elbow,summer?.65:1).add(vec(s*.047,0,0)),.019);
    if(!summer)link('tube',white,root,elbow.clone().add(vec(s*.047,0,0)),wrist.clone().add(vec(s*.039,0,0)),.016);
  }
  const fingers=hand.clone().lerp(wrist,-.376);
  link('sleeve',skin,root,wrist,fingers,.065,.076);
  add('ball',skin,root,hand.x,hand.y,hand.z,.071,.063,.077);
  if(near){
    add('dot',skin,root,hand.x-s*.028,hand.y+.011,hand.z,.029,.03,.059,-.28);
    if(close){
      const d=fingers.clone().sub(wrist).normalize();
      const across=vec(0,1,0).cross(d);
      if(across.length()<.15)across.set(0,0,1);
      across.normalize();
      for(let j=0;j<4;j++){
        const a=hand.clone().addScaledVector(across,(j-1.5)*.014);
        const b=a.clone().addScaledVector(d,(hold?.039:.061)-Math.abs(j-1.6)*.005);
        b.y-=hold?.013:.004;
        link('tube',skin,root,a,b,.017);
        add('dot',skin,root,b.x,b.y,b.z,.016,.017,.016);
      }
    }
  }
  return {shoulder:frame(root,shoulder.x,shoulder.y,shoulder.z),hand:frame(root,hand.x,hand.y,hand.z)};
}

export function pupil(kit,p,t,uniform,distance){
  const {id,kind,staff}=p;
  const sit=p.sit??Number(!!p.seated),speed=p.speed||0,run=speed>2.2;
  const winter=!staff&&uniform==='winter',summer=!staff&&uniform==='summer';
  const style=(Math.imul(id,2654435761)>>>15);
  const pony=kind==='librarian'||!staff&&style%2===1;
  const coat=winter?0x173460:staff?kind==='cook'?0xebeae0:kind==='teach'?0x364255:0x577377:
    summer?navy:pony?red:navy;
  const top=summer?white:coat;
  const slacks=staff?0x35353d:summer?0x203a60:winter?0x182d50:pony?0x9d2037:0x1a3260;
  const phase=t*(1+(id%9-4)*.042)+id*.31;
  const look=p.listen?.5+.5*Math.tanh(4*(Math.sin(phase*.711)-.32)):0;
  const scale=lerp(staff?1.044:.964+.014*(id%7),1,sit);
  const tempo=t*(run?10.124:5.82)+id*.79;
  const walking=Math.min(1,speed/(run?3.07:1.149));
  const crouch=kind==='dribble'?.084+.045*Math.cos(t*Math.PI*3.18):kind==='defend'?.122:0;
  const bounce=walking*(.5+.5*Math.cos(tempo*2))*(run?.082:.029);
  const hip=lerp(.884*scale+bounce-crouch,(p.seated||0)+.077,sit);
  const leg=p.vx!==undefined&&speed>.001?
    {x:(p.vx*Math.cos(p.yaw)-p.vz*Math.sin(p.yaw))/speed,z:(p.vx*Math.sin(p.yaw)+p.vz*Math.cos(p.yaw))/speed}:
    {x:0,z:1};
  const root=frame(null,p.x,p.y,p.z,0,p.yaw);
  const turn=(p.turn||0)*.69;
  const lean=kind==='write'?.284-.192*look:kind==='read'?.106-.066*look:kind==='eat'?.189:
    kind==='serve'?.064+.137*sit:kind==='dribble'?.323:kind==='defend'?.197:
    kind==='cook'?.131:kind==='librarian'?.084+.155*p.slide:kind==='borrow'?.013+.152*(p.take+p.replace+p.handover):
    kind==='wipe'?.082:kind==='teach'?.032+.056*p.point:run?.228:.036;
  const body=frame(root,.016*Math.sin(tempo)*walking+(kind==='defend'?.084*Math.cos(t*1.39):0),
    hip+.004*Math.sin(phase*2.17),0,lean+.013*Math.sin(phase),turn+.086*Math.cos(tempo)*walking,
    .023*Math.cos(phase)+.024*walking*Math.sin(tempo));
  const nod=kind==='write'?.433-.586*look:kind==='read'?.498-.521*look:
    kind==='eat'||kind==='serve'?.36-.161*Math.sin(phase):kind==='teach'?.046:
    kind==='wipe'?-.138:kind==='dribble'?-.126:kind==='cook'?.235:kind==='librarian'?.253:-lean*.71;
  const head=frame(body,0,.663,.039,nod+.043*Math.cos(phase*1.359),
    turn*.957+.152*Math.sin(phase*.987),.039*Math.sin(phase*1.23));
  const o={p,phase,root,body,head,t,hip,scale,look,sit,near:distance<12,close:distance<4.3,
    skin:skinTones[style%skinTones.length],hair:darkHair[id%darkHair.length],pony,leg,walking,run,tempo,
    summer,winter,top,coat,slacks,suit:staff?0x233238:winter?0x112744:coat,bag:p.bag};
  kit.actor(id);
  kit.add('shadow',0,root,0,.004,.074,.997,1.065,1,-half);
  tunic(kit,body,o);
  portrait(kit,head,o);
  const hands=handProps(kit,o);
  const limbs=sides.map((s,i)=>({...trousers(kit,o,s),...arm(kit,o,s,hands[i])}));
  return {body,head,limbs};
}
