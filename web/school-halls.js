import {room,gallery,portal} from './buildings/teaching.js?v=46';
import {glazedBay,lobbyCenter,towerOffset,towerSide} from './window-bays.js?v=39';
import * as T from './three.js';
import {gallery as displayGallery} from './school-gallery.js?v=42';
import {roomKit,surface,randomStream} from './classroom-kit.js?v=42';
import {lowerEntry} from './lower-entry.js?v=46';
import {tiles} from './classroom-art.js?v=46';
import {wings,levels,stairs,steps,run,turn,halfWidth,rise,elevation,axis,colors,
  plazaDoors,classDoors,hallWindows} from './classroom-layout.js?v=46';

const ivory=0xf1ede1,cream=0xede8db,base=0x514f48,steel=0x9aa6a7,walnut=0x73462d;
const half=Math.PI/2;

// Aggregate is drawn at a consistent world scale on risers and treads.
function terrazzo(depth,tint){
  const next=randomStream(814+Math.round(depth*317));
  return surface(768,Math.ceil(768*depth/halfWidth),(c,w,h)=>{
    c.fillStyle=tint;c.fillRect(0,0,w,h);
    for(let i=0;i<w*h/15;i++){
      const x=next()*w,y=next()*h,s=next()**3*3+.44;
      c.beginPath();c.moveTo(x-s,y);c.lineTo(x,y-s);c.lineTo(x+s*1.8,y+.2);c.lineTo(x+s*.5,y+s);
      c.fillStyle=['#44302546','#ffe8ce8c','#884a2a3d','#f8fbf7ad','#4843435c'][i%5];c.fill();
    }
    const fade=c.createLinearGradient(0,0,w,0);
    for(const [p,v] of [[0,.48],[.12,.06],[.44,0],[.86,.04],[1,.48]])fade.addColorStop(p,'rgba(59,41,30,'+v+')');
    c.fillStyle=fade;c.fillRect(0,0,w,h);
    const rim=c.createLinearGradient(0,0,0,h);
    rim.addColorStop(0,'#493d2d5a');rim.addColorStop(.4,'#51443600');rim.addColorStop(1,'#ffffff13');
    c.fillStyle=rim;c.fillRect(0,0,w,h);
  });
}
let treads;

// Each landing is part of the corridor floor. The two runs are separated
// by a handrail and meet at the far edge on a shared half landing.
function flight(kit,s,n,plaque){
  const {box,rod,light,panel}=kit;
  const {x,z}=s,y=elevation(n),h=rise/2,w=halfWidth,dy=h/steps,dz=run/steps;
  const edge=z-run;
  treads??=[terrazzo(dz,'#bfb5a2'),terrazzo(dy,'#a99f8e'),terrazzo(turn,'#cdc2b2')];
  box(0xd4ccba,x,y+h-.102,edge-turn/2,w*2,.204,turn);
  for(const side of [-1,1])panel(treads[2],x+side*w/2,y+h+.001,edge-turn/2,w,turn,0,-half);
  box(0x908571,x,y+h+.001,edge-.052,w*2,.005,.078);
  box(0xc4ccc7,x,y+h+2.96,edge-.58,1.474,.076,.217);
  light(x,y+h+2.91,edge-.58,1.356,.03,.134);
  panel(plaque,x,y+h+1.58,edge-turn+.103,1.88,.551);
  for(const dir of [-1,1]){
    const mid=x+dir*w/2;
    const foot=dir>0?y:y+rise;
    const at=t=>foot+dir*t*h;
    for(let i=0;i<steps;i++){
      const cy=at((i+(dir>0?1:0))/steps),cz=z-(i+.5)*dz;
      box(i%2?0xded8cc:0xd6d0c4,mid,cy-dy*.755,cz,w-.011,dy*1.51,dz+.003);
      const nose=cz+dir*(dz/2-.027);
      const heading=dir>0?0:Math.PI;
      panel(treads[0],mid,cy+.001,cz,w-.011,dz,heading,-half);
      panel(treads[1],mid,cy-dy/2,cz+dir*(dz/2+.0025),w-.011,dy,heading);
      box(0x6b6356,mid,cy+.002,nose,w-.053,.005,.052);
      for(let k=-1;k<=1;k++)box(0x302e2b,mid,cy+.005,nose+k*.016,w-.146,.003,.009);
      box(0xca9b54,mid,cy+.003,nose-dir*.046,w-.071,.005,.015);
      // Bullnose, end screws and the wall-side skirting follow each step.
      box(0xb4956c,mid,cy-.012,cz+dir*(dz/2+.004),w-.07,.027,.008);
      for(const side of [-1,1]){
        const u=mid+side*(w/2-.176);
        rod(steel,.009,[u,cy+.005,nose],[u,cy+.008,nose]);
      }
      box(0x847f71,x+dir*(w-.08),cy+.039,cz,.037,.097,dz+.001);
    }
    box(0xc8c8be,mid,at(.5)-.214,z-run/2,w-.014,.141,Math.hypot(h,run),
      Math.atan2(dir*h,run));
    for(const off of [.106,w-.122]){
      const u=x+dir*off;
      const point=(t,l)=>[u,at(t)+l,z-run*t];
      for(let j=0;j<=12;j++){
        const t=j/12;
        rod(steel,j%3?.012:.022,point(t,-.071),point(t,.961));
        if(j%3===0){
          rod(0x5b6162,.037,point(t,.85),point(t,.899));
          rod(0xbb965f,.029,point(t,.904),point(t,.933));
        }
      }
      rod(walnut,.043,point(0,.964),point(1,.964));
      rod(steel,.022,point(0,.914),point(1,.914));
      rod(steel,.011,point(0,.637),point(1,.637));
      kit.sphere(walnut,u,foot+.964,z,.043,.043,.043);
      rod(steel,.016,point(0,.277),point(1,.277));
      if(off>.5)rod(walnut,.04,point(1,.964),[u,y+h+.964,edge-turn+.1]);
    }
  }
  rod(walnut,.04,[x-w+.12,y+h+.964,edge-turn+.13],[x+w-.12,y+h+.964,edge-turn+.13]);
  rod(walnut,.042,[x-.106,y+h+.964,edge],[x+.106,y+h+.964,edge]);
}

function stairTower(kit,s,sign){
  const {box,panel,light}=kit;
  const {x,z}=s,w=halfWidth,back=z-run-turn,top=elevation(5)+3.04,low=elevation(1);
  const h=top-low;
  const outer=Math.sign(x-axis);
  for(const dir of [-1,1]){
    const side=x+dir*w;
    if(dir!==outer){
      box(ivory,side,low+h/2,(z+back)/2,.139,h,z-back+.17);
      continue;
    }
    // The outer stair flight looks through the northern part of the same
    // window as the stair lobby. Keep the landing and stair stringers.
    box(ivory,side,low+h/2,(61.22+back)/2,.139,h,61.22-back+.1);
    for(const n of levels){
      glazedBay(kit,{u:62.344,width:2.267,wall:side,side:true,face:dir===1?49.702:-75.94,
        y:elevation(n),height:n===5?3.04:rise,lo:.537,hi:2.574,columns:2,rail:true});
    }
  }
  const rearTop=s.id==='center'?elevation(5)+.55:top;
  box(ivory,x,(low+rearTop)/2,back,w*2,rearTop-low,.154);
  if(s.id==='center'){
    glazedBay(kit,{u:x,wall:back,face:50.477,width:4.49,y:elevation(5),lo:.552,hi:2.954,
      height:3.04,columns:4,rail:true});
  }
  box(cream,x,top,back+(z-back)/2,w*2,.138,z-back);
  for(const n of levels){
    const y=elevation(n),color=colors[n-1];
    if(n<5){
      flight(kit,s,n,sign(n+' F    ↗    '+(n+1)+' F',color));
      box(0xb8c6bb,x,y+rise/2+.534,back+.081,4.37,1.054,.026);
      box(color,x,y+rise/2+1.05,back+.086,4.37,.047,.034);
      box(base,x,y+rise/2+.065,back+.093,4.37,.122,.049);
    }
    for(const dir of [-1,1]){
      const stopped=dir===1?n===5:n===1;
      const u=x+dir*w*.5;
      box(cream,u,y+3.491,z,w,.965,.21);
      box(color,u,y+2.806,z,w,.426,.17);
      const mark=stopped?(dir===1?'顶层':'首层'):(dir===1?'↑ 上楼  '+(n+1)+'F':'↓ 下楼  '+(n-1)+'F');
      panel(sign(mark,color),u,y+2.808,z+.091,1.362,.367);
      if(stopped){
        box(0xd0d8cf,u,y+1.315,z-.013,w,2.63,.158);
        box(base,u,y+.078,z+.07,w,.15,.03);
        panel(sign(s.name+'  ·  '+n+'F',color),u,y+1.575,z+.103,1.51,.438);
      }
      if(dir===outer)continue;
      box(color,x+dir*(w-.086),y+1.62,z-.713,.038,.786,1.121);
      panel(sign(n+' F',color),x+dir*(w-.112),y+1.603,z-.713,1.11,.391,-dir*half);
    }
    if(n===5)light(x-w*.5,y+2.92,z-1.38,.21,.035,1.13);
  }
}

function entry(kit,sign,frontDoor){
  const {box,glass,rod,panel}=kit;
  const y=elevation(2);
  box(cream,frontDoor,y+3.032,57.379,1.485,.652,.388);
  for(const s of [-1,1]){
    const x=frontDoor+s*.706;
    box(steel,x,y+1.345,57.724,.071,2.691,.779);
    for(const z of [57.856,58.518])box(steel,x,y+1.338,z,.046,2.671,.058);
    for(const dy of [.11,2.578])box(steel,x,y+dy,58.191,.044,.206,.695);
    glass(x,y+1.348,58.191,.012,2.363,.619);
    rod(steel,.026,[x-s*.112,y+.771,58.431],[x-s*.112,y+1.621,58.431]);
    for(const dy of [.846,1.556])rod(steel,.019,[x-s*.112,y+dy,58.431],[x,y+dy,58.431]);
  }
  panel(sign('博学楼  ·  入口'),frontDoor,y+2.735,57.982,1.394,.197);
  panel(sign('广场出口'),frontDoor,y+2.799,57.147,1.363,.338,Math.PI);
}

function endLobby(kit,s,n,wall,deck,fixture,sign,art){
  const y=elevation(n),dir=Math.sign(s.x-axis),x=s.x,color=colors[n-1];
  const {box,rod,glass,panel}=kit;
  deck(x,69.25,10.974,11.4);
  for(const a of [-1,1]){
    if(a===dir)wall(x+a*3.864,s.z,3.24);
    else{
      // This light shares a jamb with the solid side of the stairwell.
      glazedBay(kit,{u:x+a*3.787,wall:s.z,face:57.666,width:2.937,y,lo:.463,hi:2.767,columns:1,rail:true});
      wall(x+a*5.369,s.z,.227);
      wall(x+a*5.35,70.574,8.752,false);
      continue;
    }
    const east=dir>0,edge=x+dir*5.35;
    let last=s.z;
    for(const [z,w,lo,hi,cols] of towerSide(east,n)){
      const start=z-w/2;
      if(start>last)wall(edge,(last+start)/2,start-last,false);
      if(n===1&&z>65&&z<69){
        // The side entrance kit supplies the door, threshold and steps.
        box(cream,edge,y+2.756,z,.161,.685,w);
      }else{
        glazedBay(kit,{u:z,wall:edge,face:east?49.652:-75.976,width:w,lo,hi,y,side:true,columns:cols,rail:hi<2.5});
      }
      last=z+w/2;
    }
    wall(edge,(74.95+last)/2,74.95-last,false);
  }
  for(const u of [x-2.56,x,x+2.56])for(const v of [65.19,68.53,72.22])fixture(u,v);
  // Reveal the existing south-facing pair of lights instead of adding an
  // invented door to the exterior of the stair tower.
  const windowX=x+dir*2.46;
  wall(x-dir*5.303,74.953,.387);
  wall(x-dir*.274,74.953,3.343);
  glazedBay(kit,{u:x-dir*towerOffset,wall:74.953,face:75.628,width:3.202,
    y,lo:.452,hi:2.774,columns:4,rail:true});
  wall(x+dir*4.506,74.953,1.955);
  box(0xc3d0c2,windowX,y+.304,75.096,2.231,.608,.365);
  box(ivory,windowX,y+2.898,75.096,2.231,.787,.365);
  box(cream,windowX,y+.595,75.094,2.281,.062,.524);
  for(const a of [-1,1])box(cream,windowX+a*1.07,y+1.555,75.173,.081,1.971,.57);
  glass(windowX,y+1.544,75.411,2.13,1.902,.009);
  const c=x-dir*.244;
  box(color,c,y+1.784,74.841,2.971,1.423,.104);
  panel(sign(s.name+'   /   '+n+' F',color),c,y+1.999,74.779,2.639,.68,Math.PI);
  panel(sign((dir===1?'东翼':'西翼')+'   4   ·   3   ·   2   ·   1',color),c,y+1.352,74.779,2.418,.429,Math.PI);
  // Framed student work opposite the bench.
  const display=x-dir*5.239;
  box(walnut,display,y+1.698,70.212,.072,1.512,5.202);
  box(0xfff4d8,display+dir*.041,y+1.698,70.212,.018,1.411,5.098);
  for(let i=0;i<3;i++)panel(art[(n+i)%3],display+dir*.054,y+1.698,68.568+i*1.644,1.52,1.11,dir*half);
  // Timber benches and a recessed fire equipment cabinet clear the path.
  for(const z of n===1?[71.016]:[68.41,71.016]){
    for(let j=0;j<5;j++)box(j%2?0xb17b52:0x996141,x+dir*(4.614+.123*j),y+.468,z,.113,.059,2.38);
    for(const dz of [-.95,.95]){
      box(steel,x+dir*4.862,y+.231,z+dz,.515,.464,.065);
      rod(steel,.026,[x+dir*5.133,y+.411,z+dz],[x+dir*5.139,y+1.064,z+dz]);
    }
    for(let j=0;j<3;j++)box(0xa67955,x+dir*5.097,y+.719+.121*j,z,.056,.107,2.36);
  }
  const cabinet=n===1?73.8:65.531;
  box(0x9c3426,x+dir*5.182,y+1.279,cabinet,.173,1.345,.923);
  panel(sign('消 火 栓',0x9c3426),x+dir*5.086,y+1.285,cabinet,.757,.234,-dir*half);
}

function hallFront(kit,n,y,wall,deck,fixture,art){
  const {half:w,plane:z,bays,sill}=hallWindows[n];
  const {box,metal,glass,rod,panel}=kit;
  const depth=z-57.3,mid=57.3+depth/2,pitch=w*2/bays;
  // Continue the corridor to the actual window plane, closing the jambs
  // and slab ends so the opening works from the plaza as well as indoors.
  deck(axis,mid,w*2,depth);
  for(const side of [-1,1]){
    wall(axis+side*w,mid,depth,false);
    if(n===5){
      const x=axis+side*w;
      for(const dz of [-2.54,0,2.54]){
        box(walnut,x-side*.104,y+1.81,mid+dz,.059,1.15,1.65);
        panel(art[dz<0?0:dz>0?2:1],x-side*.137,y+1.81,mid+dz,1.55,1.06,-side*half);
      }
    }
  }
  if(n===5){
    for(const dz of [-3.15,0,3.15])for(let i=-2;i<=2;i++)fixture(axis+i*3.123,mid+dz);
  }
  box(0xc3d2c8,axis,y+sill/2,z-.134,w*2,sill,.235);
  box(base,axis,y+.056,z-.14,w*2,.112,.251);
  box(0xc9c1ab,axis,y+sill,z-.152,w*2,.051,.322);
  box(cream,axis,y+3.151,z-.093,w*2,.249,.186);
  const rail=z-.251;
  rod(0x899697,.032,[axis-w,y+1.064,rail],[axis+w,y+1.064,rail]);
  for(let i=0;i<=bays;i++){
    const x=axis-w+i*pitch;
    if(i<bays)glass(x+pitch/2,y+(sill+3.06)/2,z,pitch,3.06-sill,.009);
    const h=3.06-sill,cy=y+sill+h/2;
    metal(0x242e34,x,cy,z-.02,n===4?.123:.096,h,.03);
    if(n===4)metal(0x74838d,x,cy,z,.098,h,.133);
    else metal(0x33414b,x,cy,z-.062,.068,h,.092);
    if(i&&i<bays){
      rod(0x899697,.021,[x,y+sill,rail],[x,y+1.064,rail]);
      metal(0x5b6263,x,y+sill+.035,rail,.094,.029,.092);
    }
  }
  if(n===4){
    metal(0x242e34,axis,y+1.897,z-.02,w*2,.118,.03);
    metal(0x74838d,axis,y+1.897,z,w*2,.093,.127);
  }
}

export function buildHalls(root,art){
  const group=new T.Group(),cache=new Map();
  group.name='三座楼梯 · 东西走廊和门厅';
  root.add(group);
  const kit=roomKit(group,false);
  const {box,light,panel}=kit;
  function sign(label,bg=0x18514c){
    const key=label+bg;
    if(!cache.has(key))cache.set(key,surface(416,112,c=>{
      c.fillStyle='#'+bg.toString(16).padStart(6,'0');c.fillRect(0,0,416,112);
      c.fillStyle='#fffbed';c.textBaseline='middle';c.textAlign='center';
      c.font='bold 62px "Noto Sans CJK SC", sans-serif';c.fillText(label,208,54,385);
    }));
    return cache.get(key);
  }
  const hang=displayGallery(kit,sign);
  for(const door of plazaDoors)entry(kit,sign,door);
  lowerEntry(kit,sign,art);
  for(const s of stairs)stairTower(kit,s,sign);
  for(const n of levels){
    const y=elevation(n),color=colors[n-1];
    function deck(x,z,w,d){
      const name=w+'x'+d;
      if(!cache.has(name))cache.set(name,tiles(w,d));
      box(0xaca798,x,y-.106,z,w,.206,d);
      panel(cache.get(name),x,y,z,w,d,0,-half);
      box(cream,x,y+3.182,z,w,.232,d);
    }
    function wall(x,z,l,alongX=true){
      const piece=(c,dy,h,dep)=>box(c,x,y+dy,z,alongX?l:dep,h,alongX?dep:l);
      piece(ivory,2.182,2.26,.146);
      piece(0xc3d2c8,.538,1.082,.151);
      piece(color,1.079,.045,.169);
      piece(base,.056,.112,.174);
      piece(cream,3.065,.27,.221);
    }
    function fixture(x,z){
      box(0xc9c9c1,x,y+3.038,z,1.423,.074,.296);
      light(x,y+2.993,z,1.315,.024,.187);
    }
    // Corridor widens into a stair lobby at each end. The central stair
    // projects slightly south, leaving the door to the plaza on its east.
    deck(axis,56.14,28.3,2.32);
    for(const d of [-1,1]){
      const edge=axis+d*lobbyCenter;
      deck(axis+d*8.2,54.61,11.9,.74);
      function returnWall(a,b,z){
        wall(axis+d*(a+b)/2,z,b-a);
      }
      // The narrow windows on either side of the central volume line up
      // vertically through all five storeys. Leave the stair portals clear.
      for(const [z,face] of [[gallery.start,50.732],[57.277,67.012]]){
        glazedBay(kit,{u:edge,wall:z,face,width:2.879,y,lo:.521,hi:2.595,columns:3,bars:[1.981],rail:true});
        returnWall(13.501,14.15,z);
      }
      if(n===2){
        returnWall(2.25,portal.offset-portal.width/2-.001,gallery.start);
        returnWall(portal.offset+portal.width/2-.005,10.627,gallery.start);
        box(ivory,axis+d*portal.offset,y+2.943,gallery.start,2.431,.734,.148);
      }else if(n===5){
        glazedBay(kit,{u:axis+d*5.697,wall:gallery.start,face:50.477,width:6.723,
          y,lo:.552,hi:2.954,columns:1,rail:true});
        returnWall(9.057,10.627,gallery.start);
      }else returnWall(2.25,10.627,gallery.start);
      returnWall(n===1?2.2:n===5?hallWindows[5].half:hallWindows[4].half,10.627,57.277);
    }
    if(n===2){
      // Return the fixed panes and sills between the three open pairs.
      const west=axis-hallWindows[4].half,east=axis+hallWindows[4].half;
      for(let j=0;j<=plazaDoors.length;j++){
        const left=j?plazaDoors[j-1]+.74:west,right=j===plazaDoors.length?east:plazaDoors[j]-.74;
        glazedBay(kit,{u:(left+right)/2,wall:57.277,face:57.775,width:right-left,y,lo:.104,hi:2.794,columns:2,frame:steel});
        box(steel,(left+right)/2,y+.922,57.393,right-left,.033,.047);
      }
    }else if(n===3){
      glazedBay(kit,{u:axis,wall:57.277,face:57.551,width:2*hallWindows[4].half,y,lo:.317,hi:3.022,columns:10,rail:true,frame:steel});
      // The real outside display is opaque. Its back, supports and the
      // visible strips at the edges belong behind the glass, not on it.
      for(let j=-3;j<=3;j++){
        box(0x3b4347,axis+j*1.42,y+1.424,58.104,.063,2.818,.085);
        box(0x50575a,axis+j*1.42,y+2.765,57.92,.066,.063,.447);
      }
    }else if(n>3)hallFront(kit,n,y,wall,deck,fixture,art);
    if(n===5){
      // A sealed upper gallery can be seen from the stair. No new route or
      // assumption about access to the other teaching block.
      deck(axis,43.408,19.45,14.305);
      for(let j=-2;j<=2;j++)for(const z of [38.23,42.04,45.83,49.17])fixture(axis+j*3.186,z);
    }
    for(let i=-4;i<=4;i++)fixture(axis+3.123*i,56.13);
    for(const dir of [-1,1]){
      const x=axis+dir*portal.offset;
      const arrow=dir===1?'东翼  1 – 4   →':'←   西翼  4 – 1';
      if(n===2)panel(sign('博 学 楼（2）  ↑',color),x,y+2.83,54.417,2.059,.374);
      else if(n!==5)panel(sign(arrow,color),x,y+1.775,54.333,2.868,.697);
      else panel(sign(arrow,color),axis+dir*9.839,y+1.792,54.333,1.414,.351);
      const gap=hallWindows[n===5?5:4].half,span=10.627-gap;
      const u=axis-dir*(gap+span/2),w=Math.min(3.28,span-.122);
      if(n!==1){
        box(color,u,y+1.733,57.171,w,w*.312,.095);
        panel(sign(n+' F  ·  '+(n===5?'博学楼':'博 学 楼'),color),u,y+1.733,57.113,w*.96,w*.254,Math.PI);
      }
      const label=n<=2?(dir===1?'←  广场出口':'广场出口  →'):(dir===1?'←  中央楼梯':'中央楼梯  →');
      panel(sign(label,color),u,y+(n===1?1.73:1.079),57.105,w*.8,w*.204,Math.PI);
      if(n<5)for(let j=0;j<2;j++){
        const v=axis+dir*(7.017+j*2.211);
        box(walnut,v,y+1.832,54.336,1.54,1.1,.058);
        panel(art[(j+n)%3],v,y+1.832,54.369,1.47,1.044);
      }
    }
    for(const bay of wings){
      const {x,dz,east,number}=bay,dir=east?1:-1;
      deck(x,57.37+dz,9.41,6.26);
      for(const d of [-1,1])wall(x+d*3.1,gallery.start+dz,3.21);
      glazedBay(kit,{u:x,wall:gallery.start+dz,face:52.639+dz,width:room.hallWindow,y,lo:.782,hi:2.593,
        columns:3,bars:[1.947],rail:true});
      const edge=x+dir*4.705;
      if(number<4){
        wall(edge,55.195+dz,1.91,false);
        wall(edge,61.455+dz,1.91,false);
        box(walnut,edge-dir*.118,y+1.817,55.192+dz,.058,1.119,1.56);
        panel(art[(number+n+(east?0:1))%3],edge-dir*.15,y+1.817,55.192+dz,1.48,1.039,-dir*half);
      }else wall(edge,61.76,3.614,false);
      if(number===1)wall(x-dir*4.705,58.9,3.22,false);
      for(const pos of [-2.726,0,2.726]){
        for(const offset of [55.891,58.981])fixture(x+pos,offset+dz);
      }
      // Continuous floor stripe and a legible floor/wing code over both doors.
      box(color,x,y+.0025,54.65+dz,9.41,.005,.058);
      box(color,x,y+.0025,60.04+dz,9.41,.005,.058);
      const label=sign(n+' F   ·   '+(east?'东':'西')+' '+number,color);
      for(const door of classDoors){
        const u=door+bay.dx;
        box(color,u,y+2.891,room.front-.109+dz,1.394,.305,.057);
        panel(label,u,y+2.891,room.front-.146+dz,1.364,.302,Math.PI);
      }
      hang(bay,n,y,color,art);
    }
    for(const s of stairs)if(s.id!=='center')endLobby(kit,s,n,wall,deck,fixture,sign,art);
  }
  return kit.build();
}
