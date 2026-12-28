// HXYKZY-021 dimensions come from the procurement result. The grip, corner
// radii, finish, rake, fasteners and the location of each fan are illustrative.
import * as T from './three.js';

const half=Math.PI/2, steel=0x84949a, rubber=0x33414a;
function outline(shape,w,h,r,y=0){
  const a=w/2-r,b=h/2-r;
  shape.moveTo(-a,y-h/2);
  for(const [u,v,k] of [[a,-b,-1],[a,b,0],[-a,b,1],[-a,-b,2]])
    shape.absarc(u,y+v,r,k*half,(k+1)*half,false);
  shape.closePath();
  return shape;
}
function board(w,h,depth,grip=false){
  // Bevels are inside, rather than in addition to, the specified dimensions.
  const edge=.0025,profile=outline(new T.Shape(),w-2*edge,h-2*edge,.026);
  if(grip)profile.holes.push(outline(new T.Path(),.127,.032,.015,h/2-.052));
  const geo=new T.ExtrudeGeometry(profile,{depth:depth-2*edge,bevelSize:edge,
    bevelThickness:edge,bevelSegments:1,curveSegments:4}).center();
  const {position:p,uv}=geo.attributes;
  for(let i=0;i<p.count;i++)uv.setXY(i,.5+p.getX(i)/w,.5+p.getY(i)/h);
  return geo;
}
// 20 × 40 mm rectangular steel, 1.2 mm wall. Extrude once along the local
// vertical, then instance the cut lengths between the actual joint centres.
function tube(){
  const rect=(p,a,b)=>p.moveTo(-a,-b).lineTo(a,-b).lineTo(a,b).lineTo(-a,b).closePath();
  const section=rect(new T.Shape(),.02,.01);
  section.holes.push(rect(new T.Path(),.0188,.0088));
  return new T.ExtrudeGeometry(section,{depth:1,bevelEnabled:false}).center().rotateX(-half);
}
const parts=new Map();
function panels(size){
  if(!parts.has(size)){
    const seat=board(size.width,size.length,.019).rotateX(-half).rotateY(-half);
    const back=board(size.back,size.rise,.018,true).rotateY(-half);
    parts.set(size,{seat,back,section:size.model?tube():null});
  }
  return parts.get(size);
}

export function chair(kit,size,x,z,tone){
  const {metal,box,casting,joinery,rod}=kit;
  const {seat,back,section}=panels(size);
  const h=size.seat,rake=.13,depth=size.length/2,span=size.width/2-.04;
  const centre=h+.096+size.rise/2;
  const post=y=>depth+.024+(y-h)*Math.tan(rake);
  const backX=post(centre)-.029/Math.cos(rake);
  joinery(seat,tone,x,h-.0095,z,1,1,1);
  joinery(back,tone,x+backX,centre,z,1,1,1,0,0,-rake);
  for(const s of [-1,1]){
    const v=z+s*span;
    function frame(a,b,c,d){
      if(section)casting(section,steel,x+(a+c)/2,(b+d)/2,v,1,Math.hypot(c-a,d-b),1,0,0,-Math.atan2(c-a,d-b));
      else rod(steel,.014,[x+a,b,v],[x+c,d,v]);
    }
    const leg=depth-.052;
    for(const end of [-1,1]){
      const u=end*(leg+.025);
      frame(u,.015,end*leg,h-.04);
      box(rubber,x+u,.019,v,section?.046:.035,.036,.035);
      rod(0xa9afad,.0055,[x+end*leg,h-.001,v],[x+end*leg,h+.001,v]);
    }
    // Under-seat rail, rear upright, capped ends and two through bolts.
    const top=h+.068+size.rise;
    frame(post(h-.037),h-.037,post(top),top);
    metal(steel,x+.025,h-.039,v,size.length+.015,.04,.021);
    box(rubber,x+post(top),top,v,.041,.009,.022,0,0,-rake);
    for(const y of [h+.138,top-.047]){
      const u=x+post(y);
      rod(0x5b6568,.012,[u+.019,y,v],[u+.023,y,v]);
      rod(0xb9b8ad,.008,[u+.022,y,v],[u+.026,y,v]);
      rod(0x78848a,.008,[u-.042,y,v],[u-.037,y,v]);
    }
    metal(steel,x-leg,h-.046,v,.036,.031,.033);
  }
  metal(steel,x-.13,h-.063,z,.022,.035,span*2);
  metal(steel,x+depth+.024,h-.064,z,.024,.034,span*2);
}

// Stationary fans in the sample classroom. Each stamped blade and the spun
// housing are solid geometry so the same shape survives the Blender export.
export function fanSet({casting,rod,metal}){
  const profile=[[0,-.075],[.076,-.075],[.103,-.064],[.119,-.033],[.119,.024],
    [.104,.049],[.066,.064],[.052,.101],[0,.101]];
  const hub=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),32);
  const rim=new T.Shape();
  rim.moveTo(.091,-.031);
  rim.lineTo(.207,-.057);rim.lineTo(.585,-.076);
  rim.quadraticCurveTo(.661,-.075,.656,.008);
  rim.quadraticCurveTo(.646,.08,.585,.072);
  rim.lineTo(.191,.047);rim.lineTo(.091,.032);rim.closePath();
  const blade=new T.ExtrudeGeometry(rim,{depth:.005,bevelEnabled:false,curveSegments:6}).rotateX(half-.123);
  const ivory=0xe9e7db;
  for(const [i,x] of [4.47,7.25].entries())for(const side of [-1,1]){
    const z=64.5+side*1.57;
    metal(0xd7d4c6,x,3.056,64.5+side*.785,.034,.019,1.57);
    rod(ivory,.082,[x,3.026,z],[x,3.065,z]);
    rod(ivory,.051,[x,2.99,z],[x,3.03,z]);
    rod(steel,.014,[x,2.779,z],[x,3,z]);
    casting(hub,ivory,x,2.704,z,1,1,1);
    rod(0x49585c,.12,[x,2.687,z],[x,2.696,z]);
    rod(0xbca675,.058,[x,2.621,z],[x,2.633,z]);
    for(let j=0;j<3;j++){
      const a=i*1.36+side*.412+j*Math.PI*2/3;
      casting(blade,ivory,x,2.704,z,1,1,1,0,a);
      const pos=d=>[x+d*Math.cos(a),z-d*Math.sin(a)];
      const [u,v]=pos(.152);
      metal(0xa5b0ab,u,2.693,v,.117,.013,.043,0,a);
      for(const d of [.133,.183]){
        const [px,pz]=pos(d);
        rod(0x637377,.007,[px,2.681,pz],[px,2.69,pz]);
      }
    }
  }
}
