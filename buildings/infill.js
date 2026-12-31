// Areas bounded by the existing shells without an interior in the old
// model. All new openings are for virtual circulation, not surveyed doors.
export const booths=[-34.87,3.17].map(x=>({
  x,z:140.07,front:137.38,run:1.64,landing:1.31,width:2.08,rise:.528,steps:4
}));
export const hallCrossing={x:81.744,width:1.93,north:36.75,south:66.34};

// A wing and a foyer meet on one wall. The foyer owns its frame and
// labels. The opposing room omits its trim over precisely that opening.
export function sideExits(r){
  if(r.end&&!r.link)return [-1,1].map(side=>({side,at:3.39,width:2.133,wing:true,
    to:side*r.c===(r.z< -70?1:-1)?'休息室':'交流室'}));
  if(r.zone!=='hall')return [];
  if(r.id==='south')return [-1,1].map(side=>({side,at:3.76,width:2.23,to:'休息室',wing:true}));
  if(r.id==='west')return [-1,1].map(side=>({side,at:3.944,width:2.23,
    to:side===1?'活动区':'展廊',wing:true}));
  return [];
}

export function addInfill({room,wing,link,door,bay,item,table,cuts,areas,foyers}){
  const hostWall=(r,side,at,width)=>door(r,side,at,width,'twin');
  // Through the footprint of the former fixed glass, on the campus
  // side only. Keep the street-facing side closed and glazed.
  for(const booth of booths){
    const {x,z,front,width,landing,run,rise}=booth;
    const g=wing('gate',x<0?'西门房':'东门房',rise,3.705);
    const r=room(g,x<0?'西门房':'东门房',x-2.59,x+2.59,front,142.74);
    r.booth=booth;
    g.booth=booth;
    door(r,'z0',x,width,'outside','校园','访客休息');
    cuts.push({box:[x-width/2-.025,x+width/2+.025,rise-.04,3.143,136.78,front+.042]});
    cuts.push({box:[x-1.453,x+1.453,.026,rise-.009,front-landing-run,front-landing+.01]});
    bay(r,'z1',x,4.29,143.02,rise+.85,3.18,5);
    for(const s of [-1,1]){
      bay(r,s>0?'x1':'x0',z,4.17,x+s*2.999,rise+.84,3.18);
      bay(r,'z0',x+s*1.784,1.114,137.07,rise+.85,3.18,1);
    }
    item(r,'bench',x,141.848,2.581,1.27,-1);
    item(r,'print',x+Math.sign(x)*1.834,139.22,1.071,.655,2);
  }

  // The central court has neither an intermediate floor nor a roof.
  // Keep it open to daylight. Three returns make a first-floor loop.
  const lower=name=>areas.find(r=>r.zone==='library'&&r.level===1&&r.name===name);
  const yard=room(wing('library','天井花园',.499,3.91,1),'天井花园',-140.39,-126.74,101.46,117.642);
  yard.open=true;
  link(lower('期刊阅览区'),'x1',yard,111.936,2.245);
  link(lower('图书展厅'),'z1',yard,-138.536,2.135);
  link(yard,'z1',lower('新书区'),-132.836,2.15);
  // The north-west return between the stacks and the periodicals room
  // is part of the patio. The three neighbouring walls already exist.
  const patio=room(yard.group,'天井步道',lower('西翼连廊').x1,yard.x0,yard.z0,lower('期刊阅览区').z0);
  patio.open=true;
  patio.shared=['x0','x1','z0','z1'];
  for(const [r,side] of [[patio,'x1'],[yard,'x0']]){
    hostWall(r,side,(patio.z0+patio.z1)/2,patio.z1-patio.z0);
  }
  for(const z of [105.14,113.97]){
    const sign=z<110?1:-1;
    item(yard,'bed',-134.477,z,5.157,1.633,sign);
    item(yard,'bench',-134.477,z+sign*1.486,2.581,1.27,sign);
  }
  item(yard,'bed',-127.92,109.123,1.364,7.253,0);

  // Inside the ground-storey contours, beside the original turns of
  // the central stairs. Keep the void directly above each flight clear.
  for(const sign of [-1,1]){
    const X=x=>sign===1?x:-26.3-x;
    function pocket(group,name,x0,x1,z0,z1){
      return room(group,name,Math.min(X(x0),X(x1)),Math.max(X(x0),X(x1)),z0,z1);
    }
    const end=sign>0?'东':'西';
    const rear=wing('corridor',end+'梯侧厅',.508,4.019,1);
    const gallery=pocket(rear,'习作长廊',-6.463,6.52,19.253,23.36);
    const next=areas.find(r=>r.zone==='corridor'&&r.level===1&&r.z1===24.4&&
      Math.abs(r[sign>0?'x0':'x1']-X(6.52))<.001);
    link(gallery,sign>0?'x1':'x0',next,21.268,2.126);
    door(gallery,'z1',X(4.419),2.203);
    gallery.shared=gallery.shared.filter(k=>k!=='z1');
    for(const x of [-4.287,-.45])item(gallery,'print',X(x),22.325,1.62,.854,sign>0?1:2);
    for(const x of [-1.227,3.735])bay(gallery,'z0',X(x),2.968,18.71,1.343,3.339);
    const nook=pocket(rear,'休息角',-6.463,-1.12,26.62,31.42);
    door(nook,'z1',X(-3.839),2.108);
    item(nook,'bench',X(-3.789),27.602,2.581,1.27,1);
    const group=wing('boshi','北楼 '+end+'侧门廊',.508,4.017);
    const roomAtPorch=pocket(group,'科普展廊',-6.463,1.49,-96.72,-91.68);
    door(roomAtPorch,'z1',X(-2.167),2.215);
    roomAtPorch.shared=[];
    item(roomAtPorch,'model',X(-4.681),-94.343,1.62,.854,sign>0?1:2);
    bay(roomAtPorch,'z0',X(-1.114),2.921,-97.29,1.325,3.35);
  }

  const group=wing('hall','入口休息区',.373,3.861);
  const wingDoor=(r,s,name,a,b,c,d)=>{
    const {at,width}=sideExits(r).find(t=>t.side===s);
    const n=room(group,name,a,b,c,d);
    hostWall(n,r.s?(s*r.s>0?'x0':'x1'):(s*r.c>0?'z0':'z1'),
      r.s?r.z+r.s*at:r.x-r.c*at,width);
    return n;
  };
  // Both sides of the south lobby, also reflected in the door drawings.
  const south=foyers.find(r=>r.zone==='hall'&&r.id==='south');
  for(const sign of [-1,1]){
    const edge=south.x+sign*south.width/2;
    const r=wingDoor(south,-sign,'休息室',sign>0?edge:95.524,sign>0?125.476:edge,133.911,139.17);
    const x=edge+sign*5.352;
    item(r,'bench',x,138.195,2.581,1.27,-1);
    item(r,'sport',x,134.781,2,.94,1);
    for(const s of [-1,1])bay(r,'z1',x+2.025*s,3.182,139.77,1.151,3.405);
  }
  const west=foyers.find(r=>r.zone==='hall'&&r.id==='west');
  const top=wingDoor(west,1,'活动角',81.585,89.64,77.16,81.79);
  door(top,'z0',83.965,2.24);
  door(top,'x1',79.405,2.15);
  item(top,'bench',86.835,78.117,2.581,1.27,1);
  const end=wingDoor(west,-1,'运动展室',81.38,87.766,91.63,101.658);
  const gallery=areas.find(n=>n.name==='活动展廊');
  link(end,'x1',gallery,95.159,2.222);
  for(let i=0;i<2;i++)item(end,'sport',84.452,97.693+2.449*i,2,.94,i);
  bay(end,'z1',84.37,3.424,102.473,.989,3.086);
  bay(end,'x0',95.36,3.06,80.791,1.024,3.15);

  // Fit a horseshoe passage into the room between the tall outer wall
  // and the back of the auditorium. The two western window reveals are
  // full-height light wells and remain clear on both sides of the glass.
  const ring=wing('hall','场外环廊',.373,3.956);
  const north=room(ring,'北廊',74.83,122.19,32.979,hallCrossing.north);
  const east=room(ring,'东廊',117.154,122.19,hallCrossing.north,66.551);
  const southRun=room(ring,'南廊',84.97,122.19,66.551,70.272);
  const corner=room(ring,'西南廊',74.88,80.167,66.551,70.272);
  door(north,'z1',hallCrossing.x,hallCrossing.width,'arena','北侧看台','北廊');
  // The two brick towers project beyond the north wall. The GLB
  // has no upper floors inside them. Use their feet as display alcoves.
  for(const [mid,at] of [[75.4,75.997],[121.4,120.966]]){
    const corner=room(ring,'展角',mid-1.717,mid+1.717,30.386,north.z0);
    link(corner,'z1',north,at,1.948);
    corner.exhibit=mid<100?0:1;
    corner.reveal=mid<100?['z1',corner.x0,north.x0]:['z1',north.x1,corner.x1];
  }
  link(north,'z1',east,119.777,2.646);
  link(east,'z1',southRun,119.777,2.646);
  door(southRun,'x0',68.45,2.24);
  door(corner,'x1',68.45,2.24);
  for(const r of [north,southRun]){
    const z=r===north?33.795:69.456;
    for(let i=0;i<4;i++){
      const x=90.517+i*7.713;
      if(i%2===0)item(r,'bench',x,z,2.581,1.27,r===north?1:-1);
      else item(r,'sport',x,z,2,.94,i%3);
    }
  }
  item(corner,'sport',76.346,68.464,2,.94,2);
  for(const z of [41.984,48.37,54.756,61.142])item(east,'sport',120.339,z,2,.94,1);
}
