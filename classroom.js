// A walk-in study of one teaching bay. The room and corridor are illustrative,
// not a surveyed floor plan. See docs/classroom.md for evidence and assumptions.
import * as T from './three.js';
import {roomKit,surface} from './classroom-kit.js?v=27';
import {chalkboard,exhibit,sign,tiles} from './classroom-art.js?v=27';
import {furnish} from './classroom-furniture.js?v=27';
import {openClassroom} from './classroom-openings.js?v=27';
import {landing,frontDoor,classDoors,schoolFloor,schoolPath} from './classroom-layout.js?v=27';

const half=Math.PI/2,ivory=0xf1ede1,cream=0xf1eee4,sage=0xc1d1c4,trim=0x789990;
const base=0x56564f,frame=0x684334,black=0x293538,silver=0xa9afad;

function chalkWall({box,panel,rod},art){
  for(const s of [-1,1]){
    const z=64.5+1.121*s;
    box(black,1.239,1.674,z,.118,1.408,2.241);
    box(silver,1.302,1.674,z,.029,1.384,2.223);
    panel(chalkboard(s<0),1.319,1.674,z,2.187,1.346,half);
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
  panel(sign('学 习 园 地','#295652'),10.118,2.301,64.5,1.61,.312,-half);
  art.forEach((map,i)=>panel(map,10.115,1.714,63.175+i*1.325,1.173,.825,-half));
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

function windows({box,rod,glass,sphere}){
  // The original two banks of three opening lights overlook the actual plaza.
  box(ivory,5.705,.27,68.55,9.12,.54,.22);
  box(cream,5.705,.536,68.608,9.05,.068,.616);
  box(ivory,5.705,2.992,68.55,9.12,.859,.22);
  for(const x of [1.552,5.705,9.856]){
    box(ivory,x,1.569,68.576,x===5.705?1.127:.794,2.095,.287);
  }
  for(const mid of [3.56,7.85]){
    glass(mid,1.564,68.871,3.185,2.071,.009);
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
      // Gathered folds narrow towards the tie. A continuous face avoids gaps
      // through which light would leak at glancing angles.
      for(let j=0;j<13;j++){
        const k=j-6,shade=[0x668897,0x88a8b2,0x9fb8bf,0x849fae][j%4];
        const top=x+k*.052,belt=x+s*.123+k*.022,hem=x+s*.066+k*.035;
        const z=68.187+.025*Math.cos(j*1.57);
        box(shade,(top+belt)/2,1.926,z,.063,1.748,.055,0,0,Math.atan((belt-top)/1.73));
        box(shade,(hem+belt)/2,.828,z,.047,.493,.055,0,0,Math.atan((hem-belt)/.475));
      }
      box(0xc2ac81,x+s*.121,1.073,68.174,.335,.078,.122);
      sphere(0xbda46f,x+s*.12,1.004,68.098,.023,.079,.021);
    }
  }
}

function interior({box,glass,panel,light,rod},art){
  function floor(x,z,w,d,room=false){
    box(0xaba69b,x,-.062,z,w,.12,d);
    panel(tiles(w,d,room),x,0,z,w,d,0,-half);
    box(cream,x,3.275,z,w,.16,d);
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
      rod(silver,.008,[u,3.007,v],[u,3.34,v]);
    }
    box(0xced3cf,x,3.012,z,.242,.073,length,0,ry);
    for(const s of [-1,1])light(x+Math.cos(ry)*s*.052,2.964,z-Math.sin(ry)*s*.052,.06,.029,length-.058,0,ry);
  }
  floor(5.705,64.5,9.11,8,true);
  wall(1.106,64.5,8,false);wall(10.304,61.4,14.28,false);
  for(const x of [3.08,5.86,8.64]){
    for(const z of [62.22,64.5,66.78])fixture(x,z,1.389);
    box(cream,x,3.184,64.5,.182,.131,7.764);
  }
  for(const z of [63.49,65.51])fixture(1.957,z,1.76);
  // Two open classroom doors. The high transoms share a single head line.
  for(const x of classDoors){
    for(const s of [-1,1])box(frame,x+s*.625,1.4,60.54,.09,2.8,.211);
    for(const y of [2.31,2.77])box(frame,x,y,60.54,1.26,.076,.208);
    glass(x,2.54,60.54,1.155,.404,.009);
    const dir=x<5?-1:1,edge=x+dir*.58;
    box(frame,edge,1.16,59.924,.061,2.295,1.151);
    box(0x94603f,edge-dir*.036,.672,59.924,.021,1.067,.959);
    box(black,edge-dir*.035,1.829,59.924,.021,.678,.825);
    box(0x8dacae,edge-dir*.048,1.829,59.924,.01,.599,.752);
    rod(silver,.023,[edge-dir*.097,1.102,59.48],[edge-dir*.097,1.102,59.638]);
    panel(sign('示 意 教 室'),x,2.987,60.451,1.147,.229,Math.PI);
  }
  for(const [x,w] of [[1.258,.311],[5.73,6.05],[10.156,.29]])wall(x,60.54,w);
  box(ivory,5.71,3.085,60.54,9.11,.588,.149);
  // A row of framed clerestory panes above the notice rail.
  for(const s of [-1,1]){
    const z=60.54+s*.081;
    for(let i=0;i<5;i++){
      box(frame,3.434+i*1.149,2.485,z,1.146,.59,.026);
      box(0x9fb7b7,3.434+i*1.149,2.485,z+s*.019,1.064,.497,.016);
    }
  }
  for(let j=0;j<3;j++){
    box(frame,4.014+j*1.703,1.657,60.625,1.103,.804,.044);
    panel(art[j],4.014+j*1.703,1.657,60.651,1.045,.749);
  }
  floor(.006,55.777,20.51,2.998);
  floor(5.705,58.887,9.11,3.223);
  wall(-.002,54.246,20.609);wall(-10.32,55.771,3.17,false);
  wall(-9.872,57.283,.906);wall(-3.429,57.283,9.047);wall(1.106,58.89,3.27,false);
  box(cream,frontDoor,3.032,57.379,1.485,.652,.388);
  for(const s of [-1,1]){
    const x=frontDoor+s*.706;
    box(silver,x,1.345,57.724,.071,2.691,.779);
    for(const z of [57.856,58.518])box(silver,x,1.338,z,.046,2.671,.058);
    for(const y of [.11,2.578])box(silver,x,y,58.191,.044,.206,.695);
    glass(x,1.348,58.191,.012,2.363,.619);
    rod(silver,.026,[x-s*.112,.771,58.431],[x-s*.112,1.621,58.431]);
    for(const y of [.846,1.556])rod(silver,.019,[x-s*.112,y,58.431],[x,y,58.431]);
  }
  for(const x of [-8.69,-5.22,-1.75,1.72,5.19,8.66])fixture(x,55.81,1.355,half);
  for(const x of classDoors)fixture(x+.5,58.65,1.3,half);
  for(const [i,x] of [-5.62,-2.8,.02,2.84,5.66,8.48].entries()){
    box(frame,x,1.846,54.332,1.544,1.1,.055);
    panel(art[i%3],x,1.846,54.364,1.47,1.044);
  }
  const arrow=sign('示意教室   →');
  panel(arrow,frontDoor,1.71,54.34,2.151,.448);
  panel(sign('广场出口   →'),1.209,2.46,58.834,1.691,.349,half);
  panel(sign('广场出口   →'),-.449,1.851,57.196,1.952,.409,Math.PI);
  panel(sign('示意教室   ↑'),frontDoor,2.735,57.977,1.394,.172);
  panel(sign('博 学 楼  ·  习 作 展'),5.687,1.747,60.437,2.86,.576,Math.PI);
}

export function addClassroom(root){
  openClassroom(root);
  const room=new T.Group();
  room.name='博学楼（1） · 示意教室与东翼走廊';
  room.position.y=landing;root.add(room);
  const kit=roomKit(room),art=[0,1,2].map(exhibit);
  interior(kit,art);windows(kit);chalkWall(kit,art);furnish(kit);
  const time=clock(kit,room),lighting=kit.build();
  return {path:schoolPath,floor:schoolFloor,update(hour,day,sky){
    time(hour);lighting(hour,day,sky);
  }};
}
