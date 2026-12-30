import {southEntry} from './buildings/dining.js?v=46';
// The centre of the south facade and the westward route are confirmed.
// Metalwork, paving and signs are illustrative, in the palette of the east door.
import {diningShell,canteen,southFront,westGate} from './dining-plan.js?v=46';
import {surface} from './classroom-kit.js?v=42';
import {sign} from './classroom-art.js?v=46';

const iron=0x2d393d,alloy=0x828e8e,steel=0xbac1bc,brass=0xc79958,stone=0xb8b4aa;
const half=Math.PI/2;

export function southEntrance({box,metal,glass,rod,light,panel,contact}){
  const x=diningShell.x,z=southFront,y=canteen.y;
  const head=2.66,h=4.65-y;
  const {jamb,post,piers,offset,steps,landing,tread}=southEntry;
  // Broad top landing, shallow granite treads down to the road.
  for(let i=0;i<steps;i++){
    const top=y*(steps-i)/steps,depth=i?tread:landing,v=z+(i?landing+(i-.5)*tread:landing/2),w=7.9+i*.51;
    box(0x736f67,x,top/2-.014,v,w,top-.004,depth);
    for(let j=0;j<8;j++){
      const u=x+w*((j+.5)/8-.5);
      box([0xbcb8aa,0xb5b3aa,0xb7b4ae][(j+3*i)%3],u,top-.016,v,w/8-.007,.032,depth-.006);
    }
    for(const k of [1,2,3])box(0x64645d,x,top+.002,v+depth/2-k*.032,w-.07,.005,.012);
  }
  metal(steel,x,y+.009,z,8.883,.018,.227);
  // Side lights and open sliding leaves, with a central passage between the jambs.
  for(const s of [-1,1]){
    const mid=x+s*3.347;
    for(const dx of [jamb,3.347,4.39])metal(iron,x+s*dx,y+h/2,z,post,h,.156);
    for(const height of [.114,1.122,head,h-.072])metal(alloy,mid,y+height,z,2.08,.114,.113);
    for(const v of [-.035,.119]){
      glass(mid,y+head/2,z+v,1.997,head-.141,.014);
      metal(iron,mid,y+.103,z+v,2.047,.178,.058);
      metal(steel,mid,y+1.163,z+v,2.046,.048,.046);
      for(const k of [-1,1])metal(iron,mid+k*.998,y+head/2,z+v,.062,head,.064);
      const u=x+s*(jamb+.211),b=z+v+(v<0?-.111:.111);
      rod(steel,.027,[u,y+.834,b],[u,y+1.787,b]);
      for(const t of [.942,1.71])rod(steel,.021,[u,y+t,z+v],[u,y+t,b]);
    }
    box(0xd7d8cf,x+4.557*s,2.591,z+.039,.275,4.237,.403);
    const u=x+s*piers,p=z+offset;
    contact(u,.01,p,1.261,1.174);
    box(0x68665c,u,.134,p,.51,.268,.51);
    box(0xaaa798,u,.322,p,.441,.148,.441);
    metal(iron,u,2.238,p,.248,3.743,.252);
    for(const k of [-1,1])metal(alloy,u+.113*k,2.235,p+.123,.036,3.691,.028);
    for(const t of [.447,3.763,3.881])metal(brass,u,t,p,.279,.049,.279);
    rod(iron,.048,[u,3.474,p],[u,4.055,p-.639]);
    rod(iron,.048,[u,3.474,p],[u-s*.738,4.058,p]);
  }
  metal(iron,x,y+head,z,8.896,.174,.28);
  for(let i=-4;i<=4;i++){
    const u=x+i*1.005;
    glass(u,y+(head+h)*.5,z,.974,h-head,.014);
    if(Math.abs(i)<3)metal(alloy,u+.502,y+(head+h)*.5,z,.06,h-head,.116);
  }
  // Retain the high transom above the open door and a glazed lean-to.
  for(let i=-5;i<=5;i++){
    const u=x+i*1.003;
    metal(iron,u,4.175,z+1.36,.073,.164,2.786);
    if(i<5)glass(u+.5015,4.25,z+1.371,.956,.026,2.671);
    if(i%2===0)light(u,4.085,z+1.153,.066,.027,1.487);
  }
  for(const dz of [.16,1.43,2.2,2.713])metal(iron,x,4.121,z+dz,10.176,.196,.123);
  metal(brass,x,4.156,z+2.781,10.165,.03,.024);
  metal(iron,x,3.627,z+2.709,4.628,.882,.131);
  panel(sign('学 生 食 堂','#6d362c','#ffedc4'),x,3.627,z+2.78,4.48,.799);
  for(const t of [3.205,4.04])metal(brass,x,t,z+2.788,4.604,.026,.019);
  light(x,3.181,z+2.676,4.312,.025,.08);
  box(iron,x,3.548,z-.131,3.565,.746,.115);
  panel(sign('南门出口    西门 →','#1b5548'),x,3.548,z-.194,3.461,.658,Math.PI);
  box(0x344946,x,y+.008,z-.771,4.564,.016,1.121);
  for(let i=-10;i<=10;i++)box(0x425e5c,x,y+.018,z-.771+i*.05,4.516,.005,.024);
  // Replace the downpipe removed from the middle of the entrance.
  rod(alloy,.061,[x+5.186,.228,z+.265],[x+5.186,12.53,z+.265]);
  rod(alloy,.064,[x+5.186,.228,z+.265],[x+5.186,.084,z+.478]);
}

function gatePlate(){
  return surface(216,456,(ctx,w,h)=>{
    ctx.fillStyle='#303c40';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#cda25f';ctx.lineWidth=5;ctx.strokeRect(7,7,w-14,h-14);
    ctx.fillStyle='#ffdc99';ctx.font='bold 125px "Noto Serif CJK SC",serif';
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText('西',w/2,143);ctx.fillText('门',w/2,307);
  });
}

export function campusWest({box,metal,rod,contact,panel,light}){
  const {x,z}=westGate,plate=gatePlate();
  for(const dx of [-1.55,-.97])metal(steel,x+dx,.038,z,.036,.01,4.53);
  for(const s of [-1,1]){
    const v=z+3.65*s;
    // Cap the two existing fence piers. Sliding leaves park parallel to
    // the wall, outside the opening, on the campus side of the fence.
    contact(x,.031,v,2.016,2.217);
    box(0x514f4d,x,1.368,v,.854,2.709,.854);
    for(let i=0;i<15;i++){
      const w=i<3?.964:.887;
      box(i<3?0x898782:[0x494749,0x484448,0x504c4e][i%3],x,.104+i*.174,v,w,.161,w);
    }
    for(const [y,w,h] of [[.153,1.029,.259],[.544,.946,.112],[2.596,.949,.145],[2.747,1.098,.147],[2.86,.904,.08]]){
      box(stone,x,y,v,w,h,w);
    }
    for(const k of [-1,1]){
      metal(brass,x+k*.466,1.579,v,.084,1.457,.667);
      panel(plate,x+k*.51,1.579,v,.631,1.411,k*half);
    }
    for(const y of [2.937,3.373])metal(iron,x,y,v,.556,.096,.556);
    light(x,3.156,v,.428,.367,.428);
    for(const i of [-1,1])for(const j of [-1,1]){
      metal(iron,x+i*.211,3.165,v+j*.211,.036,.424,.036);
      rod(iron,.023,[x+i*.234,3.408,v+j*.234],[x,3.546,v]);
    }
    const u=x+.502,w=v+s*2.027;
    for(const q of [.287,.519,1.556,1.918])metal(iron,u,q,w,.109,.086,3.142);
    for(const k of [-1,1])metal(iron,u,1.089,w+k*1.542,.131,1.876,.115);
    for(let j=-8;j<=8;j++){
      const l=w+j*.173;
      metal(iron,u,1.103,l,.039,1.69,.039);
      if(j%2===0)metal(brass,u,1.713,l,.074,.132,.074,Math.PI/4);
    }
    for(const k of [-1,1]){
      rod(iron,.094,[u-.056,.141,w+k],[u+.056,.141,w+k]);
      metal(steel,u,.223,w+k,.116,.137,.274);
    }
    // A dropped kerb on either side of the approach. The short pavement
    // bridges the original gap between the campus and the outside street.
    const start=z+s*2.23;
    for(let j=0;j<28;j++)for(let i=0;i<4;i++){
      const b=start+s*(j+.5)*.676;
      box([0x95938a,0x9e9a92,0xa5a39b][(i+2*j)%3],x-i-.5,.009,b,.992,.067,.665);
    }
    for(let j=0;j<68;j++){
      const b=x+1+j*1.01;
      if(Math.abs(b-diningShell.x)<5.3||Math.abs(b+162)<3.2)continue;
      box(j%6?0xb0ab9e:0xa19b90,b,.028,z+s*2.244,1.004,.071,.179);
    }
    // Short broken edge stripes at the junction and the entrances.
    for(let j=0;j<51;j++){
      const a=-169.569+j*1.424;
      if(Math.abs(a-diningShell.x)>3.53)box(0xe2dcca,a,.041,z+s*1.998,1.074,.01,.07);
    }
  }
  for(let j=-3;j<=3;j++){
    box(0xd8d7c8,diningShell.x+j*.702,.042,z,.423,.014,3.713);
  }
}
