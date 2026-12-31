import {axis as x,lower as a,elevation,soffit,colors} from './classroom-layout.js?v=47';
import {tiles} from './classroom-art.js?v=47';

const half=Math.PI/2,bronze=0x514539,brass=0xbb965b,cream=0xe9e4d7,stone=0x92897a;
const metal=0xa3a9ab,jade=0x1e514c,base=0x423e39;
const y=a.ground,deck=elevation(1),z=a.door;

function coveredWalk({box,panel,light},sign){
  const length=21.94,mid=(a.back+z)/2,depth=a.back-z;
  box(stone,x,y-.058,mid,length,.112,depth);
  panel(tiles(length,depth),x,y,mid,length,depth,0,-half);
  // A flat soffit under the landing meets the inclined stair slab.
  const slope=Math.atan(.465),dz=a.back-68.5,at=68.5+dz/2;
  box(cream,x,4.35,67.93,length,.185,1.19);
  box(cream,x,soffit(at)-.08,at,length,.18,dz/Math.cos(slope)+.08,slope);
  box(0xa49c91,x,1.278,a.back,length,2.55,.21);
  box(base,x,.157,a.back-.112,length,.21,.06);
  // Stone joints, plinths and reveal trims on both sides of the door.
  for(const s of [-1,1]){
    const u=x+s*6.804;
    box(0x786f67,u,2.18,z,8.334,4.37,.172);
    box(base,u,.266,z+.105,8.331,.418,.084);
    for(let i=0;i<7;i++)for(let j=0;j<5;j++){
      const v=x+s*(3.245+i*1.187);
      box([0xb3a99b,0xb6ad9f,0xb0a99e][(i+2*j)%3],v,.852+j*.76,z+.093,1.176,.747,.056);
    }
    const end=x+s*10.79;
    box(0xc5bdad,end,2.113,z+.258,.388,4.23,.488);
    box(base,end,.229,z+.273,.407,.424,.509);
    box(0xc1b9aa,end,1.235,a.back-.156,.397,2.47,.5);
    box(base,end,.229,a.back-.156,.412,.424,.519);
    // Return the edge of the original solid steps down to the soffit.
    box(stone,end,4.268,67.96,.404,.32,1.15);
    box(stone,end,soffit(at)-.011,at,.404,.45,dz/Math.cos(slope)+.1,slope);
    box(0x645f54,end,soffit(at)-.242,at,.408,.034,dz/Math.cos(slope)+.08,slope);
    const arrow=s>0?'一层入口   →':'←   一层入口';
    // Mark the solid stair cheek where the walk turns in from the plaza.
    box(jade,x+s*10.824,1.316,74.413,.075,.426,1.499);
    panel(sign(arrow,jade),x+s*10.869,1.317,74.413,1.422,.379,s*half);
    for(const j of [3.89,7.96]){
      box(bronze,x+s*j,1.973,z+.175,.23,.588,.121);
      light(x+s*j,1.977,z+.244,.136,.431,.027);
    }
    for(let j=0;j<5;j++){
      box(0x90887e,x+s*(1.94+j*1.943),1.291,a.back-.11,.015,2.151,.015);
    }
  }
  for(const d of [-8.63,-4.32,0,4.32,8.63]){
    box(0x9a968d,x+d,3.403,70.21,1.589,.096,.276,slope);
    light(x+d,3.342,70.187,1.477,.029,.188,slope);
  }
  box(bronze,x,1.469,a.back-.137,3.067,.82,.063);
  panel(sign('←  东侧广场     西侧广场  →',jade),x,1.469,a.back-.176,2.998,.754,Math.PI);
}

function portal({box,glass,rod,panel,light},sign){
  // One opening with two fixed sidelights and a pair of open glazed leaves.
  box(cream,x,3.536,z,5.411,1.117,.28);
  box(bronze,x,2.967,z,5.287,.112,.265);
  box(bronze,x,2.513,z,5.287,.099,.254);
  box(jade,x,3.381,z+.157,4.264,.694,.103);
  for(const h of [3.068,3.694])box(brass,x,h,z+.218,4.192,.019,.026);
  panel(sign('博学楼    ·    一层入口',jade),x,3.377,z+.217,2.649,.552);
  panel(sign('广场出口',jade),x,3.37,z-.151,1.743,.441,Math.PI);
  box(bronze,x,3.816,z+.167,4.42,.069,.38);
  light(x,3.772,z+.278,3.886,.019,.075);
  box(stone,x,y+.009,z,2.107,.02,.267);
  for(const s of [-1,1]){
    for(const u of [a.doorHalf,1.853,2.601]){
      box(bronze,x+s*u,1.53,z,.089,2.99,.232);
      box(0x938577,x+s*u,1.481,z+.119,.033,2.785,.018);
    }
    for(const u of [1.484,2.226]){
      box(bronze,x+s*u,.199,z,.704,.249,.193);
      box(bronze,x+s*u,.988,z,.704,.063,.17);
      glass(x+s*u,1.387,z,.727,2.149,.017);
      box(brass,x+s*u,1.392,z+.021,.7,.039,.024);
    }
    glass(x+s*1.315,2.739,z,2.541,.367,.016);
    const u=x+s*1.06;
    for(const v of [z-.063,z-1.065])box(bronze,u,1.262,v,.087,2.356,.091);
    for(const h of [.192,1.001,2.405])box(bronze,u,h,z-.565,.095,h<.5?.205:.085,1.019);
    glass(u,1.34,z-.562,.015,2.075,.941);
    for(const side of [-1,1]){
      const grip=u+side*.112;
      rod(metal,.025,[grip,.857,z-.921],[grip,1.714,z-.921]);
      for(const h of [.933,1.637])rod(metal,.018,[grip,h,z-.921],[u,h,z-.921]);
    }
  }
  box(bronze,x,2.745,z,.068,.412,.177);
}

function vestibule({box,rod,panel,light},sign,art){
  const w=2*a.half,first=57.29,depth=z-first;
  const floor=(start,end,h)=>{
    box(stone,x,h-.086,(start+end)/2,w,.168,end-start);
    panel(tiles(w,end-start),x,h,(start+end)/2,w,end-start,0,-half);
  };
  floor(first,a.top,deck);
  floor(a.bottom,z,y);
  box(cream,x,4.079,(z+first)/2,w,.216,depth);
  box(cream,x,3.71,first,4.413,.711,.23);
  panel(sign('广场出口    ↓',jade),x,3.633,first-.129,1.785,.441,Math.PI);
  panel(sign('一层  /  中央楼梯',colors[0]),x,3.642,first+.124,2.106,.449);
  for(const v of [58.38,60.77,63.255,65.919]){
    box(metal,x,3.941,v,1.621,.076,.298);
    light(x,3.895,v,1.496,.034,.193);
  }
  const step=(deck-y)/a.steps,tread=(a.bottom-a.top)/a.steps;
  for(let j=0;j<a.steps;j++){
    const h=y+(j+1)*step,v=a.bottom-(j+.5)*tread;
    box(j%2?0xcec7bb:0xdbd4c6,x,h-.102,v,w,.204,tread+.002);
    box(base,x,h+.002,v+tread/2-.039,w-.05,.005,.042);
    box(0xd1a458,x,h+.003,v+tread/2-.081,w-.05,.006,.023);
  }
  for(const s of [-1,1]){
    const u=x+s*a.half,r=x+s*(a.half-.166);
    box(cream,u,2.07,(first+z)/2,.169,4.14,depth);
    for(const [start,end,h] of [[first,a.top,deck],[a.bottom,z,y]]){
      box(0xc2d0c8,u,h+.526,(start+end)/2,.179,1.061,end-start);
      box(base,u,h+.066,(start+end)/2,.192,.132,end-start);
      box(jade,u,h+1.067,(start+end)/2,.201,.041,end-start);
    }
    const run=a.bottom-a.top,rise=deck-y;
    for(let i=0;i<a.steps;i++){
      const h=y+(i+1)*step,v=a.bottom-(i+.5)*tread;
      box(0xc2d0c8,u,h+.512,v,.179,1.092,tread);
      box(base,u,h+.063,v,.19,.126,tread);
    }
    for(const h of [.318,1.221]){
      rod(bronze,.031,[r,deck+h,a.top],[r,y+h,a.bottom]);
      for(const v of [a.top-.31,a.bottom+.31]){
        const dy=(v<a.top?deck:y)+h;
        rod(bronze,.031,[r,dy,v],[r,dy,v<a.top?a.top:a.bottom]);
      }
    }
    for(let i=0;i<=4;i++){
      const v=a.top+run*i/4,h=deck-rise*i/4;
      rod(metal,.029,[r,h-.05,v],[r,h+1.22,v]);
    }
    box(bronze,u-s*.118,deck+1.704,60.021,.061,1.352,3.546);
    for(let j=0;j<3;j++)panel(art[j],u-s*.158,deck+1.704,58.901+j*1.12,1.081,.921,-s*half);
  }
}

export function lowerEntry(kit,sign,art){
  coveredWalk(kit,sign);
  portal(kit,sign);
  vestibule(kit,sign,art);
}
