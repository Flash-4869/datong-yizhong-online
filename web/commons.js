import {indoorSurface} from './indoor-surface.js?v=47';
import {eastEntry} from './buildings/dining.js?v=46';
import {link} from './buildings/library.js?v=47';
import {buildDiningArea} from './dining-areas.js?v=47';
import {diningAreas,inDiningStair} from './dining-plan.js?v=47';
import {interiorView,publicSight,approachDistance} from './interior-visibility.js?v=47';
import {passages,passageAt} from './passage-plan.js?v=47';
import {buildPassages} from './passage-interiors.js?v=47';
import {staircases} from './buildings/staircases.js?v=47';
import {buildStaircase} from './stair-interiors.js?v=47';
import {wingGroups,wingAt} from './wing-plan.js?v=47';
import {distantWing} from './wing-distance.js?v=47';
import {buildWing} from './wing-interiors.js?v=47';
import {foyers} from './entry-layout.js?v=47';
import {buildFoyer} from './entry-halls.js?v=47';
// Public interiors are illustrative. Steps and doors follow the existing
// facade, with all dimensions relative to the top of the last tread.
import * as T from './three.js';
import {roomKit,surface} from './classroom-kit.js?v=42';
import {sign} from './classroom-art.js?v=47';
import {library,canteen} from './commons-layout.js?v=47';
import {buildLibrary} from './library.js?v=47';
import {buildCanteen,buildUpperCanteen} from './dining-room.js?v=47';

import {buildings,studio,arena,bridge,mealRise} from './indoor-plan.js?v=47';
import {gateLeaves} from './room-craft.js?v=47';
import {buildStudio} from './recording-room.js?v=47';
import {buildBridge} from './teaching-bridge.js?v=47';
import {buildArena} from './venue.js?v=47';
import {interiorState} from './indoor-routine.js?v=34';
import {buildResidence} from './residence.js?v=47';

function doors(kit,isLibrary){
  const {box,glass,rod,panel,light}=kit;
  const frame=isLibrary?0x5a5046:0x848e8c,edge=0xb8b9b2,pull=0xabb3ad;
  const {step,count,open:openBays}=isLibrary?link.entry:eastEntry;
  const span=step*count,top=isLibrary?3.702:4.49,h=2.516;
  const brand=isLibrary?'图 书 馆   ·   阅 览 室':'学 生 食 堂';
  const color=isLibrary?'#184a42':'#90422c';
  const face=sign(brand,color),exit=sign(isLibrary?'平 台 出 口':'东 门 出 口','#25584d');
  box(edge,0,.005,0,.298,.02,span);
  for(let j=0;j<count;j++){
    const z=(j-(count-1)/2)*step;
    const open=openBays.includes(j);
    for(const s of [-1,1]){
      const v=z+s*(step/2-.028);
      box(frame,0,top/2,v,.136,top,.056);
      const center=z+s*step*.25;
      glass(0,(top+h)/2,center,.011,top-h-.05,step*.5-.026);
      if(open){
        const mid=v-s*.061;
        for(const x of [-.033,-.895])box(frame,x,h/2,mid,.05,h,.055);
        for(const y of [.109,h-.064])box(frame,-.46,y,mid,.892,y<1?.193:.125,.054);
        glass(-.46,h*.516,mid,.837,h-.32,.012);
        box(edge,-.458,1.196,mid,.838,.051,.017);
        rod(pull,.021,[-.79,.794,mid-s*.096],[-.79,1.708,mid-s*.096]);
        for(const y of [.861,1.648])rod(edge,.015,[-.79,y,mid],[-.79,y,mid-s*.096]);
        rod(frame,.016,[0,h-.034,mid],[-.347,h+.009,mid-s*.201]);
      }else{
        box(frame,0,h/2,z+s*.014,.122,h,.027);
        glass(0,h/2,center,.011,h,step*.5-.02);
        box(frame,0,.096,center,.11,.189,step*.5-.04);
        box(edge,0,1.193,center,.014,.059,step*.5-.039);
      }
    }
  }
  for(const y of [h+.027,top-.03])box(frame,0,y,0,.159,.088,span);
  const d=isLibrary?3.57:3.335;
  box(frame,.038,3.129,0,.176,.729,d+.094);
  panel(face,.129,3.132,0,d,.656,Math.PI/2);
  panel(exit,-.057,3.135,0,d,.65,-Math.PI/2);
  light(.141,3.466,0,.079,.023,d-.068);
}

// Grounded leaves have a tapered silhouette, a glazed pot and metal saucer.
function foyerPlant(kit,x,z,s=1){
  const {rod,sphere,contact}=kit;
  contact(x,0,z,s*.996,s*.968);
  const base=0x5b7166;
  rod(base,.242*s,[x,.006,z],[x,.523*s,z]);
  for(const h of [.043,.486])rod(0xb69960,.254*s,[x,h*s,z],[x,(h+.032)*s,z]);
  rod(0x47362a,.225*s,[x,.523*s,z],[x,.527*s,z]);
  for(let j=0;j<27;j++){
    const a=j*2.39996,b=.22+(j%8)*.141,d=(.13+.198*b)*s;
    const u=x+Math.cos(a)*d,v=z-Math.sin(a)*d,y=(1.34-.44*b+.083*Math.cos(j*7))*s;
    rod(0x556038,.006*s,[x,.484*s,z],[u,y,v]);
    sphere([0x44714c,0x83a44f,0x5b894a,0x335930][j%4],u,y,v,.028*s,.309*s,.087*s,0,a,-b);
  }
}

function doorMat({panel,box},isLibrary){
  const w=isLibrary?4.308:2.56;
  const mat=surface(512,144,(c,w,h)=>{
    c.fillStyle='#394340';c.fillRect(0,0,w,h);
    for(let i=3;i<h;i+=4){c.fillStyle='#242d2c';c.fillRect(0,i,w,2)}
    c.strokeStyle='#98885f';c.lineWidth=2;c.strokeRect(5,5,w-10,h-10);
  });
  box(0x222824,-1.694,.006,0,1.011,.012,w);
  panel(mat,-1.694,.013,0,w-.059,.954,-Math.PI/2,-Math.PI/2);
}

export function addCommons(root,school,stream){
  const updates=[],regions=[];
  const distant=new T.Group();
  distant.name='楼层外窗 · 远景';
  if(stream)root.add(distant);
  let last;
  function install(target,part,group,make){
    // Keep group order stable even when the visitor approaches from the back.
    root.add(group);
    function build(){
      const update=make();
      if(stream?.coatPane)group.traverse(stream.coatPane);
      updates.push(update);
      if(last)update(...last);
    }
    if(!stream){build();return}
    const shell=part==='wing'&&(target.level>2||target.zone==='gate')?distantWing(target):null;
    if(shell)distant.add(shell);
    regions.push({target,part,shell,request:stream.register(group,build,{preview:true})});
  }
  for(const room of [library,canteen]){
    const isLibrary=room===library;
    const group=new T.Group();
    group.name=isLibrary?'图书馆 · 二层连廊与圆厅（示意）':'学生食堂 · 一层用餐区（示意）';
    group.position.set(room.x,room.y,room.z);
    install(room,'main',group,()=>{
      const kit=roomKit(group,new T.Vector3(isLibrary?17.61:room.depth,isLibrary?30:16.74,room.height),null,room.id);
      kit.plant=(x,z,s)=>foyerPlant(kit,x,z,s);
      doors(kit,isLibrary);
      if(isLibrary)buildLibrary(kit,room);
      else buildCanteen(kit,room);
      doorMat(kit,isLibrary);
      return kit.build();
    });
  }
  {
    const group=new T.Group();
    group.position.set(canteen.x,canteen.y+mealRise,canteen.z);
    group.name='学生食堂 · 二层用餐区（示意）';
    install(canteen,'upper',group,()=>{
      const kit=roomKit(group,new T.Vector3(22.01,28.72,5.018),null,'canteen');
      kit.plant=(x,z,s)=>foyerPlant(kit,x,z,s);
      buildUpperCanteen(kit);
      return kit.build();
    });
  }
  for(const area of diningAreas){
    const {level,rect:[d0,d1,v0,v1]}=area;
    const group=new T.Group(),{x,y,z}=canteen;
    group.position.set(x,y+(level-1)*mealRise,z);
    group.name='学生食堂 · '+level+'F '+area.name+'（示意）';
    const bounds={x0:x-d1,x1:x-d0,z0:z+v0,z1:z+v1};
    install({id:'canteen',level,bounds},'dining',group,()=>{
      const kit=roomKit(group,new T.Vector3(d1-d0,v1-v0,canteen.height),null,'canteen');
      buildDiningArea(kit,area);
      return kit.build();
    });
  }
  const rooms={corridor:'博学楼 · 二层玻璃连廊与后楼门厅',boshi:'博士楼 · 录播教室与物理演示区',hall:'演运中心 · 门厅与主场地',
    'dorm-south':'学生公寓南楼 · 门厅与寝室','dorm-north':'学生公寓北楼 · 门厅与自习室'};
  for(const r of buildings){
    const group=new T.Group();
    group.position.set(r.x,r.y,r.z);
    group.rotation.y=r.angle;
    group.name=rooms[r.id]+'（示意）';
    install(r,r===bridge?'bridge':'main',group,()=>{
      const kit=roomKit(group,new T.Vector3(r.length,r.width/2,r.height),null,r.id);
      kit.plant=(x,z,s)=>foyerPlant(kit,x,z,s);
      if(r!==bridge)gateLeaves(kit,r);
      const assemble=r===studio?buildStudio:r===arena?buildArena:r===bridge?buildBridge:buildResidence;
      assemble(kit,r);
      return kit.build();
    });
  }
  for(const r of foyers){
    const group=new T.Group();
    group.position.set(r.x,r.y,r.z);
    group.rotation.y=Math.atan2(r.s,r.c);
    group.name=r.label+' · 一层入口（示意）';
    install(r,r.link?'side':'foyer',group,()=>{
      const kit=roomKit(group,new T.Vector3(r.depth,r.width/2,r.height),null,r.zone);
      kit.plant=(x,z,s)=>foyerPlant(kit,x,z,s);
      buildFoyer(kit,r);
      return kit.build();
    });
  }
  for(const p of passages){
    const group=new T.Group();
    group.name=p.name+'（示意）';
    install(p,'passage',group,()=>{
      const kit=roomKit(group,new T.Vector3(30,12,3.5),null,p.zone);
      buildPassages(kit,p);
      return kit.build();
    });
  }
  for(const shaft of staircases){
    const group=new T.Group();
    group.name=shaft.name;
    install(shaft,'shaft',group,()=>{
      const kit=roomKit(group,new T.Vector3(shaft.width,shaft.length,shaft.roof),null,shaft.zone);
      buildStaircase(kit,shaft);
      return kit.build();
    });
  }
  for(const area of wingGroups){
    const {name,zone,y,roof,bounds:{x0,x1,z0,z1}}=area;
    const group=new T.Group();
    group.name=name;
    group.position.y=y;
    install(area,'wing',group,()=>{
      const kit=roomKit(group,new T.Vector3(x1-x0,z1-z0,roof-y),null,zone);
      buildWing(kit,area);
      return kit.build();
    });
  }
  function focus(x,z,level=2){
    const view=stream&&interiorView(x,z,level);
    const refresh=school.focus(x,z,level,view);
    if(stream){
      // The nearest landing is always complete. On the return load
      // the adjoining deck in time for the turn, retaining both doors.
      const here=wingAt(x,z,level),tower=here?.shaft;
      const oldSteps=passageAt(x,z,level)?.cell?.shaft||here?.stair&&!tower;
      const adjacent=tower&&level+(level===tower.level?1:level===tower.last?-1:x<tower.center?1:-1);
      for(const {target,part,shell,request} of regions){
        const zone=target.zone??target.id;
        const d=approachDistance(x,z,target,part);
        const same=zone===view.zone;
        let show=publicSight(view,zone,part),prepare=show;
        if(part==='wing'){
          if(zone==='gate')show=d<21;
          if(target.level>2){
            show=same&&(level===target.level||adjacent===target.level);
          }else if(same&&!target.stair&&level!==target.level&&!oldSteps&&adjacent!==target.level){
            show=false;
          }
          prepare=(show||same&&tower&&Math.abs(target.level-level)===1)&&d<78;
          show=show&&d<68;
        }else if(part==='shaft'){
          prepare=show&&d<65;
          show=show&&d<54;
        }else if(part==='dining'){
          if(same&&level!==target.level&&!inDiningStair(canteen.x-x,z-canteen.z))show=false;
          prepare=show&&d<64;
          show=show&&d<96;
        }else prepare=d<64;
        if(shell)shell.visible=!show;
        request(show,prepare?d:Infinity,d<6);
      }
      stream.schedule();
    }
    return refresh;
  }
  return {...school,focus,stream,
    ...indoorSurface(school),
    update(hour,day,sky,climate){
      const state=interiorState(climate);
      last=[hour,day,sky,state];
      school.update(...last);
      for(const update of updates)update(...last);
    }
  };
}
