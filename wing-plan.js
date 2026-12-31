import {library,archive,centre,outerRadius} from './buildings/library.js?v=47';
import {gallerySides,landing} from './buildings/teaching.js?v=46';
// Public space inside the existing shells. Clearances and room uses are
// illustrations. Every threshold belongs to two adjoining walkable surfaces.
import {northHome,southHome} from './indoor-plan.js?v=47';
import {foyers} from './entry-layout.js?v=47';
import {addInfill} from './buildings/infill.js?v=47';

import {changeDeck,stairAt,staircases,schoolBlocks,deckOf,homeLanding} from './buildings/staircases.js?v=47';
import {addStoreys} from './buildings/storeys.js?v=47';
export const wingAreas=[],wingSeats=[],wingCuts=[];
const near=new Map();
const bin=(x,z)=>Math.floor(x/8)*1000+Math.floor(z/8);
const padding=.355;
// Reach into the thick lining of existing doors, including across grid cells.
const reach={library:1.249,corridor:1.382,arena:1.658};
const margin=Math.max(...Object.values(reach));
const flip={x0:'x1',x1:'x0',z0:'z1',z1:'z0'};
const label={gate:'向阳街南门',library:'图书馆',corridor:'博学楼后楼',boshi:'博士楼',hall:'东南区',
  'dorm-south':'公寓南楼','dorm-north':'公寓北楼'};

function room(group,name,x0,x1,z0,z1){
  const {zone,level,y,roof}=group;
  const r={group,zone,level,y,roof,name,x0,x1,z0,z1,doors:[],bays:[],items:[],shared:[]};
  wingAreas.push(r);
  wingCuts.push({box:[x0-.03,x1+.03,y-.023,roof+.023,z0-.03,z1+.03]});
  return r;
}
function wing(zone,section,y,roof,level=2){
  return {zone,level,name:label[zone]+' · '+section+'（示意）',y,roof};
}
function door(r,side,at,width,host='passage',back='走廊',to=r.name){
  const axis=side[0],line=r[side],dir=side[1]==='1'?1:-1;
  r.doors.push({side,axis,line,dir,at,width,host,back,to,level:r.level});
  if(['passage','old'].includes(host))r.shared.push(side);
}
function link(a,side,b,at,width=2.22,to=b.name,back=a.name){
  door(a,side,at,width,'room',to,back);
  door(b,flip[side],at,width,'twin');
  // The longer edge supplies both faces of the common partition.
  const u=side[0]==='x'?'z':'x';
  const short=a[u+1]-a[u+0]<=b[u+1]-b[u+0]?a:b;
  short.shared.push(short===a?side:flip[side]);
}

// Opening dimensions follow the panes already present in the export. In
// particular the two halves of a teaching wing step in different directions.
const skins=['schoolbrick','brick','window','window2','window3','glass','shadow',
  '#756f66','#756e5d','#494443','#71695b','#9e9584','#7b7367','#81766b','#736d63'];
// The southeast facade also has a continuous ivory infill and a wide
// frame behind the panes. Limit the extra cut to those window openings.
const annexSkins=[...skins,'ivory','cladding','frame','#7a8587','#687780','#7e8f94','#763e37'];
function bay(r,side,u,width,face,lo,hi,columns=3,grille=false){
  const axis=side[0],line=r[side];
  // The north wall of the southern science block has a second brick skin.
  const inset=r.zone==='boshi'||r.zone==='library'?.263:.115;
  const a=Math.min(line,face)-inset,b=Math.max(line,face)+inset;
  const l=u-width/2-.012,h=u+width/2+.012;
  r.bays.push({side,u,width,face,lo:lo-r.y,hi:hi-r.y,columns,grille});
  wingCuts.push({box:axis==='x'?[a,b,lo-.012,hi+.012,l,h]:[l,h,lo-.012,hi+.012,a,b],
    materials:r.zone==='gate'?undefined:r.zone==='hall'||r.zone==='library'?annexSkins:skins});
}

// The whole footprint, including chair backs, is solid. Stand points lie
// outside it and are also used when restoring a seated share.
function item(r,kind,x,z,w,d,style=0){
  r.items.push({kind,x,z,w,d,style});
  if(kind==='bench')for(const dx of [-.819,0,.819]){
    wingSeats.push({id:r.zone,
      eye:{x:x+dx,z:z+style*.186,y:1.19,level:r.level,yaw:style===1?Math.PI:0,pitch:-.061,fov:70},
      stand:{x:x+dx,z:z+style*1.135,level:r.level}});
  }
}
function table(r,x,z,style=0){
  item(r,'table',x,z,2.096,2.274,style);
  for(const s of [-1,1])for(const dx of [-.51,.51]){
    const level=r.level;
    wingSeats.push({id:r.zone,
      eye:{x:x+dx,z:z+s*.877,y:1.19,level,yaw:s===1?0:Math.PI,pitch:-.246,fov:68},
      stand:{x:x+dx,z:z+s*1.667,level}});
  }
}

const outer=[[3.735,3.554],[7.673,3.554],[13.147,3.554],[17.085,3.554],
  [22.558,3.554],[26.496,3.554],[31.969,3.554],[35.907,3.554]];
const narrow=[[3.514,3.243],[7.156,3.243],[12.19,3.243],[15.831,3.243],
  [20.86,3.243],[24.496,3.243],[29.538,3.243],[33.175,3.243]];
const upperBays=[3.56,7.85,12.97,17.26,22.38,26.67,31.79,36.08].map(x=>[x,3.178]);
// Wrap each existing two-flight shaft. The landing in the middle remains
// the only vertical connection. Two flat paths pass on its outside edges.
function rearGallery(group,X,east){
  const span=(name,a,b,z0,z1)=>room(group,name,Math.min(X(a),X(b)),Math.max(X(a),X(b)),z0,z1);
  const aisle=span(east?'东翼走廊':'西翼走廊',2.636,38.186,24.4,27.85);
  for(const front of [true,false]){
    const side=front?'z0':'z1',inside=east?'x0':'x1';
    const near=span('连廊通道',-6.634,6.52,front?31.779:19.238,front?35.429:23.035);
    const turn=span('楼梯侧廊',2.636,6.52,front?27.85:23.035,front?31.779:24.4);
    const opening=gallerySides[front?0:2];
    door(near,inside,opening.z,opening.w,'old','玻璃连廊',aisle.name);
    link(near,side,turn,X(4.578),2.642,aisle.name,'玻璃连廊');
    link(turn,side,aisle,X(4.578),2.642,'两翼教室','玻璃连廊');
    bay(near,flip[side],X(3.56),3.178,front?35.982:18.71,5.338,7.386);
  }
  return aisle;
}
const high=[[5.707,2.995],[15.116,2.995],[24.526,2.995],[33.935,2.995]];
for(const [zone,north,a,b,first,walls,upper] of [
  ['corridor',false,24.4,27.85,6.52,[19.253,18.067,35.428,34.092]],
  ['corridor',false,24.4,27.85,6.52,[19.253,18.067,35.428,34.092],true],
  ['boshi',false,-55.76,-52.31,1.39,[-63.225,-61.91,-47.261,-45.977]],
  ['boshi',true,-91.68,-88.172,1.49,[-96.72,-97.97,-80.704,-82.018]]
]){
  const school=zone==='corridor',level=school&&!upper?1:2;
  for(const s of [-1,1]){
    const X=x=>s===1?x:-26.3-x;
    const section=(north?'北楼':upper?'二层':school?'一层':'南楼')+(s===1?'东翼':'西翼');
    const group=wing(zone,section,upper?landing:.508,upper?8.239:school?4.019:4.017,level);
    const aisle=upper&&rearGallery(group,X,s===1);
    const edges=north?[first,18.31,26.96,35.17]:[first,19.83,29.24,38.186];
    for(const front of [false,true])for(let i=0;i<3;i++){
      const p=edges[i],q=edges[i+1],x0=Math.min(X(p),X(q)),x1=Math.max(X(p),X(q));
      const wall=walls[(front?2:0)+(i===0?0:1)];
      const z0=front?b:wall,z1=front?wall:a,mid=(z0+z1)/2;
      const type=(i+(s<0?1:0)+(front?2:0)+(north?1:0)+(upper?2:0))%3;
      const title=(school?['自习室','作品展室','讨论室']:['研习室','科学展室','讨论室'])[type];
      const r=room(group,title,x0,x1,z0,z1);
      if(i===2)r.shared.push(s===1?'x0':'x1');
      // Retain a straight line of sight to either door, even behind chairs.
      for(const x of [x0+1.798,x1-1.798]){
        if(upper)link(r,front?'z0':'z1',aisle,x,2.045);
        else door(r,front?'z0':'z1',x,2.045);
      }
      const set=upper?upperBays:north?narrow:!school&&!front?high:outer;
      const face=school?front?(i?34.686:35.982):(i?17.391:18.71):
        north?front?(i?-81.337:-80.05):(i?-98.58:-97.29):
        front?(i?-45.341:-46.65):(i?-62.615:-63.927);
      for(const [u,w] of set){
        const start=Math.max(p+.155,u-w/2),end=Math.min(q-.155,u+w/2);
        if(end-start<.75)continue;
        bay(r,front?'z1':'z0',X((start+end)/2),end-start,face,
          upper?5.338:set===high?1.392:1.316,upper?7.386:set===high?3.53:3.603,Math.round((end-start)/1.14));
      }
      const pieces=Math.floor((q-p)/4.2);
      for(let j=0;j<pieces;j++){
        // One metre of straight approach from the side gallery, with
        // clearance for both the first chair and a standing visitor.
        const inset=school&&!front&&level===1&&i===0&&s>0&&j===0?.433:0;
        const x=x0+(x1-x0)*(j+.5)/pieces+inset;
        if(type===1)item(r,school?'print':'model',x,mid,1.62,.854,(i+j+(north?2:0))%3);
        else table(r,x,mid,type);
      }
    }
  }
}

// The two ground-floor lounges return along the front of the building.
// The model bedroom and study remain independent of circulation.
for(const r of [southHome,northHome])for(const sign of [-1,1]){
  const south=r===southHome,Z=d=>r.z+r.s*d;
  const half=south?27.727:27.295,step=half*2/15;
  const stair=staircases.find(t=>t.block===r.id&&t.sign===sign);
  const outer=r.x+sign*(half-.294);
  const side=sign>0?'x1':'x0',front=r.s===1?'z0':'z1',back=flip[front];
  const group=wing(r.id,sign>0?'东翼':'西翼',r.y,r.y+r.height);
  function space(title,edge,d0,d1,end=outer){
    const inside=r.x+sign*edge;
    return room(group,title,Math.min(inside,end),Math.max(inside,end),Math.min(Z(d0),Z(d1)),Math.max(Z(d0),Z(d1)));
  }
  const common=space('共享书房',3.103,8.01,r.length-.215);
  const lounge=space('休息区',6.463,1.366,8.01,outer-sign*stair.width);
  for(const area of [common,lounge])area.shared.push(flip[side]);
  door(common,front,r.x+sign*4.718,2.18,'old','公寓门厅',(sign>0?'东翼':'西翼')+' · 共享书房');
  for(const x of [8.488,18.524])link(common,front,lounge,r.x+sign*x,2.26);
  door(common,front,stair.center,stair.opening,'stair');
  for(let j=1;j<=7;j++){
    const broad=[2,3,6,7].includes(j);
    const end=j*step+(broad?step-.62:step/2)/2;
    for(const [area,edge,face,along] of [[common,3.17,south?-53.242:-145.421,back],
      [lounge,6.51,south?-72.093:-127.977,front]]){
      const start=Math.max(edge,2*j*step-end);
      const limit=area===lounge?Math.min(end,half-.437-stair.width):end;
      if(limit-start>.42)bay(area,along,r.x+sign*(start+limit)/2,limit-start,face,
        broad?1.002:1.082,broad?3.47:3.18,broad?3:2,true);
    }
  }
  const width=(south?18.648:17.242)/5;
  for(let j=2;j<5;j++){
    const u=(south?-62.668:-136.699)+r.s*(j-2)*width,broad=j===0||j===4;
    const area=common;
    const w=broad?width-.62:width/2;
    const lo=Math.max(u-w/2,area.z0+.077),hi=Math.min(u+w/2,area.z1-.077);
    if(hi-lo>.36)bay(area,side,(lo+hi)/2,hi-lo,r.x+sign*(half+.101),broad?1.002:1.082,broad?3.47:3.18,2,true);
  }
  for(const dx of [6.363,11.181,16.073,20.976,25.056]){
    table(common,r.x+sign*dx,Z(r.length-3.126),south?1:2);
    if(dx>7&&dx<24)item(common,'shelf',r.x+sign*dx,Z(9.27),2.479,.552);
  }
  for(const dx of [10.672,15.67,20.668])item(lounge,'bench',r.x+sign*dx,Z(4.277),2.581,1.27,sign*r.s);
}

// The east stair already serves both floors. A second run, entirely
// inside the south return, completes a loop at the far end of the stacks.
const returns=[];
for(const level of [1,2]){
  const low=level===1,y=low?.499:4.4,roof=low?3.91:7.988;
  const group=wing('library',level+'F 西翼',y,roof,level);
  const north=room(group,low?'图书展厅':'西翼书库',-155.32,low?-124.054:library.x+archive.west,89.15,101.46);
  if(low){
    for(const z of [92.314,98.557])door(north,'x1',z,2.343,'passage','东门 · 楼梯');
  }else door(north,'x1',library.z+archive.westDoor.z,archive.westDoor.w,'old','开架书库');
  for(const x of [-151.48,-142.086,...(low?[-132.702]:[])]){
    bay(north,'z0',x,2.953,88.492,y+.919,y+3.021);
  }
  if(low)for(const x of [-134.656,-130.72])bay(north,'z1',x,3.47,101.831,1.321,3.593);
  for(const x of low?[-152.136,-146.947,-141.758,-136.569,-131.38,-127.324]:[-152.136,-146.947,-141.758]){
    for(const z of low?[90.885,100.096]:[92.185,98.352]){
      if(x===-146.947&&z>95)continue;
      if(!low||x===-127.324)item(north,'shelf',x,z,2.634,.556);
      else item(north,'book',x,z,2.115,.9);
    }
  }
  const linkway=room(group,'西翼连廊',-147.725,-145.852,101.46,103.951);
  link(north,'z1',linkway,-146.789,1.818,'西翼阅览区');
  const west=room(group,low?'期刊阅览区':'安静阅览区',-155.32,-140.39,103.951,130.692);
  link(west,'z0',linkway,-146.789,1.818,low?'图书展厅':'西翼书库');
  const extra=room(group,low?'新书区':'专题书架',-140.39,-131.108,117.642,134.325);
  for(const z of [120.066,128.571])link(west,'x1',extra,z,2.36);
  for(const u of [106.212,110.147,115.601,119.433,123.396,128.597]){
    bay(west,'x0',u,low?3.419:3.054,-155.866,y+(low?.85:.945),y+(low?3.053:2.982));
  }
  bay(west,'x1',108.181,2.936,-139.79,y+.916,y+3.024);
  for(const x of [-152.679,-148.058,-143.12]){
    for(const z of [107.671,113.989,120.294,126.606])table(west,x,z,low?1:0);
  }
  for(const z of [120.132,124.032,127.932,131.832])item(extra,'shelf',-135.663,z,4.358,.568);
  returns.push(west);
}
const stairs=room(wing('library','西翼楼梯',.499,7.988,1),'西翼楼梯',-155.32,-140.39,130.692,134.325);
stairs.flight={axis:'x',from:-151.866,to:-143.844,top:4.4,count:24};
for(const [i,r] of returns.entries()){
  // Each landing has just one portal, at its own height.
  const at=i?-142.151:-153.574;
  door(r,'z1',at,2.255,'room','西翼楼梯 · '+(i?'下一层':'上二层'));
  door(stairs,'z0',at,2.255,'twin');
  stairs.doors.at(-1).level=i+1;
}
stairs.shared.push('z0');

// The southeast galleries run beside the original route, without changing
// the three door halls or assuming a formal use for the buildings.
{
  const group=wing('hall','活动区',.373,3.861);
  const long=room(group,'活动厅',93.444,127.365,71.528,84.64);
  for(const x of [96.712,104.653,110.245])door(long,'z1',x,2.278,'passage','场馆通道');
  door(long,'x0',75.318,2.18,'passage','主场地');
  // Only the short shared lengths are lined by the older passage.
  long.shared=[];
  for(const x of [97.34,105.807,114.274,122.741])
    for(const z of [75.093,81.073])item(long,'ping',x,z,2.74,1.525);
  const lower=room(group,'活动展廊',87.766,108.84,88.78,101.658);
  for(const x of [90.654,104.917])door(lower,'z0',x,2.253,'passage','场馆通道');
  for(const z of [91.63,99.172])door(lower,'x1',z,2.244,'passage','南门 · 东门');
  for(let j=0;j<4;j++){
    for(const z of [92.22,98.076])item(lower,'sport',90.78+j*5.056,z,2,.94,j%3);
  }
  const side=room(group,'休息厅',112.74,127.365,84.64,101.658);
  for(const z of [86.739,99.016])door(side,'x0',z,2.195,'passage','场馆通道');
  for(const x of [116.225,120.515,124.805]){
    for(const z of [88.928,94.317,98.89])item(side,'bench',x,z,2.58,1.27,1);
  }
  link(long,'z1',side,120.32,2.55);
  for(const r of [long,side]){
    for(let i=0;i<8;i++){
      const z=73.194+i*3.871;
      if(z-1.31>r.z0&&z+1.31<r.z1)bay(r,'x1',z,2.56,128.228,.916,2.997);
    }
  }
  for(let i=1;i<5;i++)bay(lower,'z1',86.423+i*3.616,2.356,102.407,.957,2.966);
}
{
  const group=wing('hall','南段',.373,3.861);
  const lounge=room(group,'交流厅',112.74,124.96,103.121,130.795);
  for(const z of [105.176,113.35,121.322,128.337])door(lounge,'x0',z,2.345,'passage','场馆通道');
  for(const z of [107.356,113.722,120.088,126.454]){
    for(const x of [116.232,121.641])table(lounge,x,z,1);
  }
  for(let i=0;i<8;i++)bay(lounge,'x1',104.37+i*3.59,2.363,125.739,.914,2.979);
  for(const [a,b] of [[103.121,111.646],[122.174,130.795]]){
    const r=room(group,'休息区',102.032,108.84,a,b);
    const z=(a+b)/2;
    door(r,'x1',z,2.192,'passage','场馆通道');
    item(r,'bench',104.726,z,2.581,1.27,1);
    for(const u of a<110?[104.281,107.896]:[125.932,129.544])bay(r,'x0',u,2.238,101.268,.951,2.968);
  }
}

const layout={room,wing,link,door,bay,item,table,cuts:wingCuts,areas:wingAreas,foyers};
addInfill(layout);
addStoreys(layout);
export const wingGroups=[];
for(const r of wingAreas){
  const {group:g,x0,x1,z0,z1}=r;
  if(!g.rooms){
    g.rooms=[];g.bounds={x0,x1,z0,z1};wingGroups.push(g);
  }
  if(r.flight)g.stair=true;
  if(r.booth){
    g.bounds.z0=r.booth.front-r.booth.landing-r.booth.run;
  }
  g.rooms.push(r);
  for(const k of ['x0','x1','z0','z1'])g.bounds[k]=(k[1]==='0'?Math.min:Math.max)(g.bounds[k],r[k]);
  for(let i=Math.floor((x0-margin)/8);i<=Math.floor((x1+margin)/8);i++){
    for(let j=Math.floor(((r.booth?g.bounds.z0:z0)-margin)/8);j<=Math.floor((z1+margin)/8);j++){
      const key=i*1000+j;
      if(!near.has(key))near.set(key,[]);
      near.get(key).push(r);
    }
  }
}

export function wingLevel(pose,x,z){
  const next=changeDeck(pose,x,z);
  if(next!==undefined||pose.level>2)return next;
  if(z<=stairs.z0||z>=stairs.z1||pose.z<=stairs.z0||pose.z>=stairs.z1||
     x<stairs.x0||x>stairs.x1)return;
  const top=stairs.flight.to;
  if((pose.x<top)!==(x<top))return x<top?1:2;
}

function clear(r,x,z,level){
  // The glass drum flares outwards. Include the rain lip where it
  // projects past the rectangular outline of the upper reading rooms.
  if(r.zone==='library'&&level>=3&&z>121){
    const y=Math.min(13.696,r.y+1.96);
    const radius=outerRadius(y)+(level===4?.42:.18);
    if(Math.hypot(x-centre.x,z-centre.z)<radius+padding)return false;
  }
  for(const side of ['x0','x1','z0','z1']){
    const dx=side[0]==='x';
    if(Math.abs((dx?x:z)-r[side])>=padding)continue;
    if(!r.doors.some(d=>d.side===side&&d.level===level&&Math.abs(d.at-(dx?z:x))<d.width/2-padding))return false;
  }
  return !r.items.some(i=>Math.abs(i.x-x)<i.w/2+.292&&Math.abs(i.z-z)<i.d/2+.292);
}

export function wingAt(x,z,level=2){
  const steps=stairAt(x,z,level);
  if(steps)return steps;
  const rooms=near.get(bin(x,z));
  if(!rooms)return;
  for(const r of rooms){
    if(level!==r.level&&(!r.flight||level!==2))continue;
    const {zone,name,y:height,x0,x1,z0,z1,flight}=r;
    if(x>=x0&&x<=x1&&z>=z0&&z<=z1){
      if(flight){
        const {from,to,top}=flight;
        const t=Math.min(1,Math.max(0,(x-from)/(to-from)));
        return {zone,name,stair:true,path:level===(x<to?1:2)&&clear(r,x,z,level),height:height+t*(top-height)};
      }
      return {zone,name,path:clear(r,x,z,level),height,open:r.open};
    }
    if(r.booth&&z<z0&&z>=r.group.bounds.z0&&Math.abs(x-r.booth.x)<1.63){
      const {front,run,landing,width,rise}=r.booth;
      const path=Math.abs(x-r.booth.x)<(z>front-.439?width/2-padding:1.066);
      return {zone,name,path,height:rise*Math.min(1,(z-r.group.bounds.z0)/run)};
    }
    // A few existing rooms have deep, offset liners. Only override their
    // margin in the clear gap between the two uprights of the new frame.
    for(const d of r.doors){
      if(d.host!=='old'&&d.host!=='arena')continue;
      const dx=d.axis==='x';
      if(Math.abs(d.at-(dx?z:x))<d.width/2-padding&&Math.abs(d.line-(dx?x:z))<(reach[d.host]??reach[zone]??.602))
        return {zone,name,path:true,height};
    }
  }
}

// Real-mode guide. These are ordinary standing positions on the same paths
// as keyboard and touch navigation. They never switch the walking rules.
function stop(id,label,x,z,yaw,level=2,pitch=-.112){
  return {id,label,view:{x,z,yaw,pitch,fov:73,level}};
}
export const wingStops={
  library:[stop('exhibition','一楼展厅',-125.359,94.954,-1.502,1),
    stop('reading','西翼阅览',-146.603,105.312,-2.882,1),
    stop('stair','西翼楼梯',-154.026,132.811,1.555,1,.212),
    stop('stacks','二楼书库',-138.03,95.285,-1.906),
    stop('court','天井花园',-138.948,109.748,1.584,1),
    stop('east-rise','东翼楼梯',-106.157,92.136,Math.PI,2,.061)],
  corridor:[stop('study','一楼东翼',7.265,23.562,.978,1),stop('exhibit','一楼西翼',-33.565,23.562,-.978,1),
    stop('upper-east','二楼东翼',4.612,26.087,1.543),stop('upper-west','二楼西翼',-30.912,26.087,-1.543)],
  boshi:[stop('south','南楼展室',-39.878,-56.634,.739),
    stop('north-wing','北楼展室',2.07,-92.957,1.163)],
  hall:[stop('stands','看台后排',89.134,64.783,-.391,2,-.232),stop('games','活动厅',94.625,78.118,1.286),
    stop('gallery','活动展廊',88.659,95.494,1.198),stop('lounge','交流厅',113.555,115.557,1.09),
    stop('ring','场外环廊',83.284,34.867,1.601)],
  'dorm-south':[stop('study','东翼书房',-123.019,-61.981,1.748),stop('lounge','西翼休息区',-134.973,-66.753,-1.26)],
  'dorm-north':[stop('study','西翼书房',-132.194,-136.229,-1.215),stop('lounge','东翼休息区',-120.442,-133.668,1.98)]
};

// These floor links and drawing targets are also ordinary standing points.
// Keep the visitor labels separate from the legacy internal deck numbers.
export const floorLinks=[];
function floorRow(zone,block,label,count,position){
  const stops=[];
  for(let floor=1;floor<=count;floor++){
    const view=stop(block+'-'+floor,floor+'F',...position(floor),deckOf(zone,floor));
    const target={...view,block,floor};
    stops.push(target);
    wingStops[zone].push(target);
  }
  floorLinks.push({zone,block,label,stops});
}
for(const b of schoolBlocks){
  const label={rear:'博学楼（2）',south:'博士楼（1）',north:'博士楼（2）'}[b.id];
  floorRow(b.zone,b.id,label,b.heights.length,()=>[b.edge-3.092,(b.a+b.b)/2,-1.531]);
}
for(const r of [southHome,northHome]){
  floorRow(r.id,r.id,r===southHome?'公寓南楼':'公寓北楼',5,floor=>
    floor===1?[r.x,r.z+r.s*2.64,r.s>0?Math.PI:0]:[r.x+19.45,r.z+r.s*(homeLanding+1.5),-1.55]);
}
floorRow('library','library','图书馆',4,n=>n===1?[-125.359,94.954,-1.502]:
  n===2?[-120.784,111.64,-1.12]:[-117.93,92.545,1.544]);
