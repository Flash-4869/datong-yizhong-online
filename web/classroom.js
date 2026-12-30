import {room as bayPlan,paneWidth,tallSash,deskGrid} from './buildings/teaching.js?v=46';
// Walkable teaching block. For the source of the bay spacing, staircase locations
// and the limits of this reconstruction see docs/classroom.md.
import * as T from './three.js';
import {roomField} from './indoor-light.js?v=34';
import {rota,chalkTools} from './study-props.js?v=42';
import {classroomMirror} from './window-light.js?v=34';
import {classroomProfile,roomSetting,courseCount} from './indoor-routine.js?v=34';
import {roomKit,surface,deferSurfaces,applyStage} from './classroom-kit.js?v=42';
import {chalkboard,classCard,exhibit,sign,tiles,subjects} from './classroom-art.js?v=46';
import {fanSet} from './school-fittings.js?v=46';
import {furnish} from './classroom-furniture.js?v=46';
import {openClassroom} from './classroom-openings.js?v=46';
import {classrooms,currentRoom,classDoors,desks,furniture,elevation,schoolFloor,schoolPath,nextLevel,stairs} from './classroom-layout.js?v=46';
import {buildHalls} from './school-halls.js?v=46';

const half=Math.PI/2,ivory=0xf1ede1,cream=0xf1eee4,sage=0xc1d1c4,trim=0x789990;
const base=0x56564f,frame=0x684334,black=0x293538,silver=0xa9afad;

function chalkWall({box,panel,rod,stage},art,lesson,boards){
  for(const s of [-1,1]){
    const z=64.5+1.121*s;
    box(black,1.239,1.674,z,.118,1.408,2.241);
    box(silver,1.302,1.674,z,.029,1.384,2.223);
    for(const mode of ['writing','review','erasing','wiped']){
      const page=mode==='writing'?chalkboard(s<0,lesson):boards[mode][Number(s<0)];
      stage(mode,()=>panel(page,1.319,1.674,z,2.187,1.346,half));
    }
    box(black,1.316,2.506,64.5+2.788*s,.226,.354,.235);
    for(let j=0;j<10;j++)box(0x4a5555,1.432,2.41+j*.019,64.5+2.788*s,.008,.009,.207);
  }
  box(0x8c8478,1.331,.961,64.5,.16,.061,4.567);
  box(silver,1.41,.994,64.5,.015,.03,4.567);
  box(0x1d4a43,1.357,1.023,65.464,.076,.059,.154);
  box(0xd3b676,1.357,1.058,65.464,.08,.017,.161);
  for(let i=0;i<5;i++)rod([0xebc35b,0xe6dfd3][i%2],.008,[1.38-i*.016,1,63.113],[1.38-i*.016,1,63.208]);
  const flag=surface(384,256,c=>{
    c.fillStyle='#cf2623';c.fillRect(0,0,384,256);c.fillStyle='#ffdf65';
    for(const [x,y,r] of [[5,5,3],[10,2,1],[12,4,1],[12,7,1],[10,9,1]]){
      c.beginPath();
      for(let j=0;j<10;j++){
        const a=j*Math.PI/5+(x===5?-half:Math.atan2(5-y,5-x)),d=r*(j%2?.382:1);
        c.lineTo((x+Math.cos(a)*d)*12.8,(y+Math.sin(a)*d)*12.8);
      }
      c.closePath();c.fill();
    }
  });
  panel(flag,1.21,2.831,64.5,.771,.514,half);
  // Rear board, timepieces and exhibition of student work.
  box(frame,10.194,1.853,64.5,.08,1.455,4.369);
  box(0x295652,10.145,1.853,64.5,.035,1.398,4.305);
  panel(sign(subjects[lesson]+'  ·  学习园地','#295652'),10.118,2.301,64.5,1.61,.312,-half);
  art.forEach((_,i)=>{
    const z=63.175+i*1.325,angle=.011*Math.sin(i+lesson*5);
    panel(art[(i+lesson)%3],10.115,1.714,z,1.173,.825,-half,0,angle);
    for(const s of [-1,1])rod(0xe6b660,.017,[10.11,2.075,z+s*.50],[10.09,2.075,z+s*.50]);
  });
}

function clock(kit,group){
  const {rod,panel}=kit,x=1.236,y=2.033,z=67.614;
  rod(black,.233,[x-.048,y,z],[x+.014,y,z]);
  const face=surface(256,256,c=>{
    c.fillStyle='#fff8e9';c.beginPath();c.arc(128,128,128,0,2*Math.PI);c.fill();
    c.fillStyle='#1e3435';c.textAlign='center';c.textBaseline='middle';c.font='bold 32px sans-serif';
    for(let i=0;i<60;i++){
      const a=Math.PI*i/30,s=Math.sin(a),t=-Math.cos(a);
      c.fillRect(127+s*116,127+t*116,3,3);
      if(i%5===0)c.fillText(i/5||12,128+s*91,128+t*91);
    }
  });
  panel(face,x+.017,y,z,.429,.429,half);
  const hands=[.102,.154].map((length,i)=>{
    const hand=new T.Mesh(new T.BoxGeometry(.007,length,i?.008:.013).translate(0,length/2,0),
      new T.MeshBasicMaterial({color:0x212c2f}));
    hand.position.set(x+.022+i*.009,y,z);group.add(hand);
    return hand;
  });
  return hour=>hands.forEach((hand,i)=>hand.rotation.x=(i?-2:-1/6)*Math.PI*hour);
}

// A continuous gathered textile, including a hem and a pinched waist.
// Actual folds cast moving shadows across the window reveal.
function curtain(side){
  const mesh=new T.PlaneGeometry(1,1,72,26),p=mesh.attributes.position;
  for(let i=0;i<p.count;i++){
    const u=p.getX(i),v=p.getY(i)+.5,top=v>.211;
    const a=top?(v-.211)/.789:(.211-v)/.211;
    const reach=Math.pow(a,top?.77:.64);
    const width=.269+(top?.411:.174)*reach;
    const drape=(1-reach)*(1-reach);
    const phase=u*12*Math.PI+.38*Math.sin(v*6+u*3.8);
    p.setXYZ(i,side*(.12-(top?.12:.04)*reach+.036*drape)+u*width,
      .574+v*2.186+.022*Math.cos(phase)*((1-v)**9-.46*v**9),
      .044*Math.cos(phase)*(.47+reach*.75)+.021*Math.sin(u*6.7+v*9)-.025*drape);
  }
  mesh.computeVertexNormals();
  return mesh;
}
const gathered=new Map();
function windows({box,rod,glass,sphere,cloth},tall){
  // The original two banks of three opening lights overlook the actual plaza.
  box(ivory,5.705,.27,68.55,9.12,.54,.22);
  box(cream,5.705,.536,68.608,9.05,.068,.616);
  box(ivory,5.705,2.992,68.55,9.12,.859,.22);
  for(const x of [1.552,5.705,9.856]){
    box(ivory,x,1.569,68.576,x===5.705?(tall?.454:1.127):.794,2.095,.287);
  }
  for(const mid of bayPlan.windows){
    glass(mid,1.564,bayPlan.glass,paneWidth(tall),2.071,.009);
    box(0xa29b88,mid,.306,68.228,2.689,.348,.092);
    for(let j=-17;j<=17;j++){
      box(0xe3dccc,mid+j*.077,.305,68.183,.064,.372,.114);
    }
    for(const y of [.124,.462])rod(0xddd4c1,.025,[mid-1.58,y,68.19],[mid+1.58,y,68.19]);
    rod(0x8d9283,.032,[mid-1.478,.015,68.19],[mid-1.478,.458,68.19]);
    rod(frame,.02,[mid-1.772,2.779,68.196],[mid+1.772,2.779,68.196]);
    for(const s of [-1,1]){
      const x=mid+s*1.596;
      box(cream,x+s*.022,1.531,68.662,.058,2.07,.376);
      if(!gathered.has(s))gathered.set(s,curtain(s));
      cloth(gathered.get(s),0x9eb9c8,x,0,68.147);
      for(let j=0;j<7;j++){
        const u=x+(j-3)*.107;
        rod(silver,.011,[u,2.735,68.154],[u,2.79,68.191]);
      }
      const belt=x+s*.148;
      box(0xb89760,belt,1.044,68.124,.328,.061,.137);
      box(0xe1c38c,belt,1.045,68.052,.327,.045,.007);
      rod(0xcdaf73,.007,[belt,1.032,68.04],[belt+s*.019,.941,68.028]);
      sphere(0xd6b582,belt+s*.019,.932,68.028,.019,.026,.019);
      for(let j=0;j<6;j++)rod(0xb89b60,.005,[belt+s*.019,.925,68.028],[belt+s*.019+(j-2.5)*.008,.841,68.028]);
      // Casement pulls, radiator valve and the pipe collar.
      const handle=mid+s*(tall?.664:.54);
      box(0x5a5d57,handle,1.473,68.745,.037,.112,.084);
      rod(silver,.012,[handle,1.496,68.71],[handle,1.496,68.638]);
      rod(black,.013,[handle,1.496,68.638],[handle,1.362,68.638]);
      rod(silver,.042,[mid+s*1.372,.46,68.19],[mid+s*1.415,.46,68.19]);
    }
  }
}

function interior(kit,art){
  const {box,glass,panel,light,rod}=kit;
  chalkTools(kit);
  function floor(x,z,w,d,room=false){
    box(0xaba69b,x,-.062,z,w,.12,d);
    panel(tiles(w,d,room),x,0,z,w,d,0,-half);
    box(cream,x,3.145,z,w,.16,d);
  }
  function wall(x,z,length,alongX=true){
    const part=(tint,y,h,depth)=>box(tint,x,y,z,alongX?length:depth,h,alongX?depth:length);
    part(ivory,2.19,2.34,.14);
    part(sage,.552,1.11,.148);
    part(trim,1.101,.04,.163);
    part(base,.062,.123,.17);
    part(cream,3.216,.269,.264);
  }
  function fixture(x,z,length,ry=0){
    for(const s of [-1,1]){
      const u=x+Math.sin(ry)*s*length*.355,v=z+Math.cos(ry)*s*length*.355;
      rod(silver,.008,[u,2.921,v],[u,3.027,v]);
      box(silver,u,3.034,v,.101,.041,.081);
    }
    box(0xced3cf,x,2.904,z,.242,.073,length,0,ry);
    for(const s of [-1,1]){
      const u=x+Math.sin(ry)*s*(length/2-.017),v=z+Math.cos(ry)*s*(length/2-.017);
      box(silver,u,2.863,v,.242,.077,.031,0,ry);
    }
    for(const s of [-1,1])light(x+Math.cos(ry)*s*.052,2.857,z-Math.sin(ry)*s*.052,.06,.029,length-.058,0,ry);
  }
  floor(bayPlan.centre,bayPlan.middle,9.11,bayPlan.back-bayPlan.front+.04,true);
  wall(1.106,64.5,8,false);wall(10.304,64.5,8,false);
  for(const x of [3.08,5.86,8.64]){
    for(const z of [-deskGrid.aisle,0,deskGrid.aisle].map(v=>bayPlan.middle+v))fixture(x,z,1.389);
    box(cream,x,3.058,64.5,.182,.085,7.764);
  }
  for(const z of [63.49,65.51])fixture(1.957,z,1.76);
  // Two open classroom doors. The high transoms share a single head line.
  const {front,clear}=bayPlan;
  for(const x of classDoors){
    for(const s of [-1,1])box(frame,x+s*(clear/2+.045),1.4,front,.09,2.8,.211);
    for(const y of [2.31,2.77])box(frame,x,y,front,clear+.1,.076,.208);
    glass(x,2.54,front,clear-.005,.404,.009);
    const dir=x<bayPlan.centre?-1:1,edge=x+dir*clear/2,leaf=front-clear/2-.036;
    box(frame,edge,.749,leaf,.061,1.473,1.151);
    box(frame,edge,2.163,leaf,.061,.283,1.151);
    for(const s of [-1,1])box(frame,edge,1.753,leaf+s*.471,.061,.558,.209);
    box(0x94603f,edge-dir*.036,.672,leaf,.021,1.067,.959);
    glass(edge,1.753,leaf,.012,.557,.753);
    for(const s of [-1,1]){
      const u=edge+s*.043;
      for(const v of [leaf-.367,leaf+.367])box(black,u,1.754,v,.017,.571,.029);
      for(const y of [1.495,2.02])box(black,u,y,leaf,.017,.028,.765);
      box(0x3a3934,u,1.104,leaf-.434,.021,.19,.066);
      rod(silver,.017,[u,1.146,leaf-.434],[u+s*.066,1.146,leaf-.434]);
      rod(silver,.016,[u+s*.066,1.146,leaf-.434],[u+s*.066,1.146,leaf-.296]);
      box(0x976247,u,.094,leaf,.012,.06,.983);
    }
  }
  // Close the returns up to the actual door frames, including after a door moves.
  const [first,last]=classDoors,centre=(first+last)/2,span=last-first-clear-.09;
  const a=first-clear/2-.087,b=last+clear/2+.041;
  wall((a+1.103)/2,front,a-1.103);
  wall((b+10.311)/2,front,10.311-b);
  box(sage,centre,.551,front,span,1.1,.148);
  box(trim,centre,1.101,front,span,.04,.163);
  box(base,centre,.062,front,span,.123,.17);
  box(ivory,centre,1.642,front,span,1.099,.14);
  box(ivory,5.71,3.085,front,9.11,.588,.149);
  // A row of framed clerestory panes above the notice rail.
  for(const y of [2.201,2.766])box(frame,centre,y,front,span+.01,.062,.19);
  for(let i=0;i<6;i++){
    const pane=(span-.305)/5,x=first+clear/2+.204+i*pane;
    box(frame,x,2.485,front,i===0||i===5?.32:.068,.588,.165);
    if(i<5)glass(x+pane/2-.0005,2.485,front,pane-.004,.537,.009);
  }
  for(let j=0;j<2;j++){
    box(frame,4.521+j*1.749,1.657,60.625,1.456,.946,.044);
    panel(art[j],4.521+j*1.749,1.657,60.651,1.392,.88);
  }
  box(frame,7.917,1.65,60.625,.795,.958,.045);
  panel(rota(),7.917,1.65,60.651,.751,.906);
}

// The neighbouring rooms share buffers and painted surfaces. The detailed
// desk hardware is brought in near a doorway, keeping views from outside
// populated without drawing 1,440 sets of individual fasteners.
function copyMeshes(template,parent,profile){
  for(const src of template.children){
    const obj=new T.InstancedMesh(src.geometry,src.material,0);
    obj.count=src.count;
    const {slots}=src.userData;
    obj.userData={...src.userData};
    if(slots){
      const matrix=src.instanceMatrix.clone();
      obj.userData.slots=slots.map((source,i)=>{
        if(source<0)return -1;
        const dest=profile.seats[source];
        matrix.array[i*16+12]+=desks[dest].x-desks[source].x;
        matrix.array[i*16+14]+=desks[dest].z-desks[source].z;
        return dest;
      });
      obj.instanceMatrix=matrix;
    }else obj.instanceMatrix=src.instanceMatrix;
    obj.instanceColor=src.instanceColor;
    obj.castShadow=src.castShadow;
    obj.receiveShadow=src.receiveShadow;
    if(slots)obj.computeBoundingSphere();
    else{
      if(!src.boundingSphere)src.computeBoundingSphere();
      obj.boundingSphere=src.boundingSphere;
    }
    parent.add(obj);
  }
}

export function addClassroom(root,stream){
  openClassroom(root);
  const building=new T.Group(),updates=[],rooms=[];
  building.name='博学楼（1） · 五层教学区';root.add(building);
  const art=[0,1,2].map(exhibit);
  const mirror=classroomMirror();
  let shared,current,last,setting;
  function subscribe(fn){
    updates.push(fn);
    if(last)fn(...last);
  }
  const occlusion=()=>shared();
  function template(make){
    const group=new T.Group(),kit=roomKit(group,true,occlusion,'teaching',mirror);
    make(kit);
    subscribe(kit.build());
    return group;
  }
  const shell=template(kit=>interior(kit,art));
  const sashes=[false,true].map(tall=>template(kit=>windows(kit,tall)));
  for(const sash of sashes)for(const mesh of sash.children)mesh.userData.sash=true;
  const subjectsReady=new Array(courseCount);
  const prepare=stream?deferSurfaces:build=>build();
  const boards=prepare(()=>Object.fromEntries(['wiped','review','erasing']
    .map(mode=>[mode,[false,true].map(side=>chalkboard(side,0,mode))])));
  function lesson(n){
    return subjectsReady[n]??={
      board:template(kit=>chalkWall(kit,art,n,boards)),
      desks:template(kit=>furnish(kit,n))
    };
  }
  const fans=template(fanSet);
  // This one profile is also used to compute indirect lighting in the shell.
  shared=prepare(()=>roomField(shell,sashes[0],lesson(0).board,lesson(0).desks));
  const distant=template(({box})=>{
    const size=furniture;
    for(const {x,z} of desks){
      box(0xe4be87,x,.734,z,size.depth,.052,size.top);
      box(0x8fa09e,x,.47,z,.27,.48,.53);
      box(0xd4ab77,x+.577,size.seat+.096+size.rise/2,z,.028,size.rise,size.back,0,0,-.13);
    }
    box(0x925f43,2.16,.524,64.5,.63,.927,1.65);
    box(0x855840,9.99,.45,64.5,.412,.856,4);
  });
  // The clock hands use the same minute across all floors.
  const hands=new T.Group();
  const dial=prepare(()=>template(kit=>subscribe(clock(kit,hands))));
  for(const room of classrooms){
    const {dx,dz,level,code}=room;
    const profile=classroomProfile(room),variant=profile.subject;
    const group=new T.Group(),near=new T.Group(),far=new T.Group();
    group.userData.classroom={...profile,furniture:furniture.model};
    group.name='教室 '+code;
    group.position.set(dx,elevation(level),dz);
    group.add(near,far);
    copyMeshes(shell,group);
    copyMeshes(sashes[Number(tallSash(level))],group);
    copyMeshes(distant,far);
    building.add(group);
    function furnishRoom(){
      const topic=lesson(variant);
      copyMeshes(topic.board,near);
      copyMeshes(dial,near);
      copyMeshes(fans,near);
      copyMeshes(topic.desks,near,profile);
      const card=template(({panel})=>panel(classCard(room,profile),10.216,1.744,67.332,.647,.878,-half));
      card.children[0].userData.classCard=code;
      copyMeshes(card,near);
      const needles=hands.clone();
      subscribe(()=>hands.children.forEach((hand,i)=>needles.children[i].rotation.copy(hand.rotation)));
      near.add(needles);
      if(setting)for(const mesh of near.children)applyStage(mesh,setting);
    }
    const request=stream?.register(near,furnishRoom,{bounds:group});
    if(!stream)furnishRoom();
    rooms.push({room,near,far,group,request});
  }
  const halls=buildHalls(building,art);
  function focus(x,z,level=2,view){
    const bay=currentRoom(x,z);
    const atStairs=stairs.some(s=>Math.abs(x-s.x)<10&&Math.abs(z-s.z)<13);
    current=null;
    for(const item of rooms){
      const {room,near,far,group,request}=item;
      const same=level===room.level;
      if(same&&room.id===bay?.id)current=item;
      // Keep both stair landings, corridors and glazed galleries in the
      // permanent shell. Only filter the classrooms behind solid slabs.
      group.visible=!view?.teaching||same;
      const dx=Math.abs(x-room.x),dz=Math.abs(z-room.dz-bayPlan.middle);
      const close=same&&dx<13.8&&dz<12;
      if(request){
        const adjacent=atStairs&&Math.abs(level-room.level)===1;
        const ahead=dx<31&&dz<41&&(same||adjacent);
        request(close,ahead?Math.hypot(dx,dz)+(same?0:12):Infinity);
      }else near.visible=close;
      far.visible=!close;
    }
    // A switch several rooms away need not invalidate the whole sun map.
    // On a direct visit, require an up-to-date shadow of the occupied room.
    return !!current&&!current.inShadow;
  }
  function shadowDrawn(){
    for(const item of rooms)item.inShadow=item.group.visible&&item.near.visible;
  }
  focus(0,140);
  function reflect(renderer,eye,actors,time,width,height){
    mirror.capture(renderer,eye,current,actors,time,width,height);
  }
  function update(hour,day,sky,state){
    last=[hour,day,sky,state];
    for(const update of updates)update(...last);
    halls(hour,day,sky,state);
    setting=roomSetting('teaching',state||{phase:'lesson',regular:true});
    for(const {near} of rooms)for(const mesh of near.children)applyStage(mesh,setting);
  }
  return {path:schoolPath,floor:schoolFloor,nextLevel,focus,reflect,update,shadowDrawn};
}
