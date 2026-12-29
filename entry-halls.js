// Keep the outside thresholds. Cut only the spans that lead to a passage.
import {exits} from './entry-layout.js?v=43';
import {wall,wayThrough,gateLeaves,railCeiling,poster,picture,half,ivory,oak,iron,walnut,gold} from './room-craft.js?v=43';
import {sign,tiles} from './classroom-art.js?v=43';

const palettes={
  library:[0x31574f,'#1b4e45','书香校园','阅 读','在书页之间','看见更远的世界'],
  corridor:[0x275462,'#164754','博学楼','求 知','学而不思则罔','思而不学则殆'],
  boshi:[0x294969,'#223f67','博士楼','探 索','观察与思考','从一个问题开始'],
  hall:[0x804c36,'#81442f','校园光影','四 季','晨光与树影','从春天走到冬天']
};

function sideSteps({box,rod,panel,light},r){
  const run=(r.steps-r.landing)/5,rise=r.y/6;
  const tread=0xb8b4a8;
  // Match the existing strip between the kerbs. The two-tone borders
  // leave the mature trees and the pavement outside the doorway intact.
  box(0x817e77,r.path,-r.y+.011,0,3.344,.023,1.924);
  for(let j=-2;j<=2;j++)for(let k=-1;k<=1;k++)
    box(k?0xbfb9a9:0xccc4b6,r.path+j*.665,.018-r.y,k*.631,.651,.032,.614);
  for(let i=0;i<6;i++){
    const x=i?r.landing+(i-.5)*run:r.landing/2,w=i?run:r.landing;
    const y=-rise*i;
    box(tread,x,y/2-r.y/2-.018,0,w,r.y+y-.036,3.66);
    box(ivory,x,y-.018,0,w+.008,.036,3.67);
    box(iron,x+w/2-.036,y+.004,0,.044,.012,3.57);
  }
  for(const s of [-1,1]){
    const z=s*1.723;
    rod(iron,.034,[.14,.923,z],[r.landing,.923,z]);
    rod(iron,.034,[r.landing,.923,z],[r.steps,.923-5*rise,z]);
    for(const i of [-1,0,2,4,5]){
      const x=i<0?.154:r.landing+run*i;
      rod(iron,.022,[x,-r.y,z],[x,.923-Math.max(i,0)*rise,z]);
    }
    box(iron,.01,1.194,s*1.652,.366,2.435,.089);
    box(ivory,-.261,1.202,s*1.591,.46,2.412,.086);
  }
  // A low transom leaves room for a sign under the existing canopy.
  box(iron,1.122,2.417,0,.1,.246,1.69);
  panel(sign(r.label),1.177,2.415,0,1.644,.224,half);
  light(1.112,2.277,0,.097,.024,1.416);
  box(iron,-.504,2.49,0,.064,.251,1.108);
  panel(sign('出   口'),-.542,2.49,0,1.054,.222,-half);
  if(r.link){
    box(0xddd8c8,-.32,-.05,0,.659,.098,3.166);
    box(ivory,-.27,2.403,0,.496,.094,3.219);
  }
}

export function buildFoyer(kit,r){
  const {box,light,board,panel,plant,contact}=kit;
  const {width:w,depth:d,height:h,offset:v}=r;
  const [accent,color,title,subject,line1,line2]=palettes[r.zone];
  const compact=w<5;
  gateLeaves(kit,r);
  if(r.end)sideSteps(kit,r);
  if(r.link)return;
  const left=v-w/2,right=v+w/2;
  // The courtyard steps ended above bare ground. Continue their stone
  // landing all the way to each bank of leaves, including the cut reveal.
  if(r.s===1){
    const x=r.landing/2;
    box(0xa09886,x,-.116,0,r.landing+.007,.23,14.358);
    panel(tiles(r.landing,13.947),x,.001,0,r.landing,13.947,0,-half);
    for(const t of [-1,1]){
      box(0x756b60,x,.003,t*6.653,r.landing,.006,.154);
      box(0x605c59,x,.003,t*6.51,r.landing,.007,.032);
    }
    box(0x555b58,.686,.004,0,.061,.008,13.27);
  }else if(!r.end){
    box(0xafa89a,.16,-.039,0,.324,.077,r.span+.042);
  }
  wall(kit,.213,left,right,h,[[0,r.span,r.top]],ivory,accent);
  const doors=exits(r),far=doors.find(e=>!e.side);
  wall(kit,d,left,right,h,far?[[far.at,far.width,2.46]]:[],ivory,accent);
  if(far)wayThrough(kit,'x',-d,far.at,far.width,1,far.to,r.label+' · 出口',color);
  box(0xd4cdbd,-d/2,-.046,v,d+.018,.092,w);
  for(let j=1;j<d/.91;j++)box(0xa69986,-j*.91,.002,v,.009,.003,w);
  for(let j=1;j<w/.91;j++)box(0xa69986,-d/2,.002,left+j*.91,d,.003,.009);
  railCeiling(kit,.135,d,left,right,h,3,compact?2:4);
  const mat=r.span-.266;
  box(0x364642,-1.792,.009,0,.948,.012,mat);
  for(let j=-10;j<=10;j++)box(0x263431,-1.792+j*.043,.018,0,.012,.007,mat-.063);

  // Fluted lining flanks the opening. At a lateral turn the front panel
  // points toward the door, clear of the bench and the folded leaves.
  const width=compact?2.99:Math.min(w-.42,5.24);
  for(let i=-16;i<=16;i++){
    const u=v+i*width/33;
    if(far&&Math.abs(u-far.at)<=far.width/2+.171)continue;
    kit.timber(i%3?oak:walnut,-d+.121,h*.488,u,.128,h*.932,width/36);
  }
  if(!far){
    const band=compact?2.41:3.88;
    box(accent,-d+.219,1.772,v,.087,.988,band);
    for(const y of [1.306,2.238])box(gold,-d+.268,y,v,.014,.023,band-.088);
    panel(sign(compact?'二层阅览区  →':'←  东楼梯    西楼梯  →',color),-d+.27,1.774,v,band-.114,compact?.503:.707,half);
    light(-d+.262,2.827,v,.098,.035,width-.28);
  }
  const print=poster(title,subject,[line1,line2],['library','boshi','hall','corridor'].indexOf(r.zone));
  const memory=poster('向阳街','大 同 一 中',['一段校园时光','一座城市的记忆'],3);
  for(const s of [-1,1]){
    const edge=v+w/2*s;
    const door=doors.find(e=>e.side===s);
    const spans=door?[[0,door.at-door.width/2],[door.at+door.width/2,d]]:[[0,d]];
    for(const [a,b] of spans){
      const mid=-(a+b)/2;
      box(ivory,mid,h/2,edge,b-a,h,.152);
      box(accent,mid,.11,edge,b-a,.22,.19);
      box(0xb7a282,mid,.988,edge,b-a,.054,.193);
      box(accent,mid,.004,edge-.235*s,b-a,.004,.066);
    }
    if(w>8)picture(kit,-d+.109,1.788,v+s*3.28,half,s>0?memory:print,.968,1.335);
    if(door){
      const {at,width,to}=door;
      box(ivory,-at,(h+2.46)/2,edge,width,h-2.46,.152);
      wayThrough(kit,'z',edge,-at,width,-s,to,r.label+' · 出口',color);
      continue;
    }
    plant(-d+.83,edge-.794*s,compact?.76:r.end?.82:1.04);
    // Recess the seating into the perimeter, clear of both folded doors.
    const x=-(d+.35)/2,z=edge-.414*s,length=Math.min(2.36,d-4.01);
    contact(x,0,z,length+.23,.82);
    for(const t of [-1,1]){
      const u=x+t*(length/2-.23);
      box(iron,u,.213,z,.071,.424,.389);
      box(iron,u,.64,z+.201*s,.049,.501,.034);
    }
    for(let i=-2;i<=2;i++)board(oak,x,.448,z+.094*i,length,.064,.084);
    for(let i=0;i<3;i++)board(walnut,x,.615+i*.133,z+.17*s,length,.115,.052);
    picture(kit,x,1.931,edge-.112*s,-half*(1+s),s>0?print:memory,1.03,1.411);
  }
}
