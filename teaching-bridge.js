import {portal,gallery,gallerySides} from './buildings/teaching.js?v=46';
import {tiles,sign,exhibit} from './classroom-art.js?v=46';
import {surface} from './classroom-kit.js?v=42';
import {bridgeDoors,bridgeBenches} from './indoor-plan.js?v=46';
import {half,oak,walnut,steel,pine,ivory,iron,gold,wall,openFrame,railCeiling,
  picture,poster,notebook} from './room-craft.js?v=46';

const jade=0x285e5b,blue=0x31596a,bronze=0x694437,stone=0xbebcb1;

function portals(kit){
  const {box,rod,light,panel,timber}=kit;
  for(const v of bridgeDoors){
    openFrame(kit,0,v,portal.width,2.56,bronze);
    openFrame(kit,portal.depth+.005,v,portal.width,2.561,bronze);
    box(stone,-1.966,-.08,v,3.934,.158,2.388);
    panel(tiles(3.78,2.39),-1.862,.001,v,3.78,2.39,0,-half);
    for(const s of [-1,1]){
      const z=v+s*portal.width/2;
      box(ivory,-1.874,1.324,z,3.742,2.647,.137);
      box(0xa5c4b7,-1.874,.551,z,3.742,1.102,.155);
      box(jade,-1.874,.084,z,3.742,.168,.179);
      timber(oak,-1.874,1.104,z,3.742,.052,.214);
      rod(steel,.023,[-.104,.891,z-s*.194],[-3.631,.891,z-s*.194]);
      for(let i=0;i<4;i++)rod(iron,.015,[-.309-1.021*i,.891,z-s*.193],[-.309-1.021*i,.891,z]);
    }
    box(ivory,-1.874,2.738,v,3.742,.181,2.438);
    for(const d of [.924,2.745]){
      box(iron,-d,2.614,v,.23,.062,1.232);
      light(-d,2.569,v,.193,.032,1.118);
    }
    panel(sign('博 学 楼（1）  ·  中 厅','#245565'),-3.79,2.92,v,2.005,.371,-half);
  }
}

function windows(kit){
  const {box,rod,timber,plant}=kit;
  for(const s of [-1,1]){
    const v=9.538*s;
    // The outside model supplies both panes and structural grids here.
    box(0xdddaca,-10.838,.184,v,14.402,.367,.296);
    box(iron,-10.838,.07,v-.129*s,14.398,.14,.108);
    timber(oak,-10.838,.381,v,14.411,.054,.563);
    for(let j=0;j<5;j++){
      const x=-3.638-3.6*j;
      box(ivory,x,1.927,9.616*s,.361,3.07,.30);
      box(steel,x,.466,9.616*s,.373,.096,.32);
      if(j===4)continue;
      const mid=x-1.8;
      for(const t of [-1,1]){
        const u=mid+t*.803;
        rod(iron,.013,[u,1.381,9.74*s],[u,1.381,9.635*s]);
        rod(iron,.018,[u,1.381,9.638*s],[u,1.541,9.638*s]);
      }
      for(let i=-7;i<=7;i++)rod(steel,.011,[mid+i*.197,.366,v],[mid+i*.197,1.029,v]);
      rod(steel,.022,[mid-1.652,1.038,v],[mid+1.652,1.038,v]);
    }
    for(const x of [-4.317,-17.149])plant(x,s*8.706,1.399);
  }
}

// Original desk-scale interpretation of the stepped teaching facade. It is an
// exhibit in the virtual gallery, not a claim about the real school's displays.
function campusModel(kit){
  const {box,rod,round,timber,board,glass,panel,light,contact,sphere}=kit,x=-10.873;
  contact(x,.004,0,3.179,6.921);
  box(iron,x,.086,0,1.986,.171,4.897);
  timber(walnut,x,.483,0,2.077,.714,5.138);
  for(const s of [-1,1]){
    for(let j=-30;j<=30;j++)timber(oak,x+1.048*s,.478,j*.083,.039,.627,.059);
    box(pine,x+1.091*s,.521,0,.042,.291,1.533);
    panel(sign('博 学 楼   ·   建 筑 模 型','#214a44','#ffe4ac'),x+1.114*s,.521,0,1.478,.25,s*half);
    glass(x+s*1.113,1.436,0,.009,1.105,5.389);
    glass(x,1.436,s*2.687,2.226,1.105,.01);
    for(const k of [-1,1])box(gold,x+1.113*s,1.432,k*2.688,.02,1.108,.021);
    rod(iron,.009,[x+.824*s,2.646,0],[x+.824*s,3.401,0]);
    box(iron,x+.824*s,2.614,0,.152,.077,3.727);
    light(x+.824*s,2.572,0,.107,.023,3.656);
  }
  board(0xe2c99a,x,.844,0,2.295,.079,5.416);
  glass(x,1.982,0,2.215,.009,5.351);
  box(0xcbd3be,x,.897,0,2.174,.036,5.297);
  box(stone,x+.47,.918,0,1.181,.018,1.343);
  const brick=0x544744,mint=0x6593a1;
  for(const s of [-1,1]){
    for(let j=0;j<4;j++){
      const u=x-.332+j*.081,v=s*(.74+j*.404);
      box(brick,u,1.299,v,.512,.764,.407);
      box(stone,u,1.687,v,.533,.031,.424);
      for(let i=0;i<5;i++){
        const y=1.003+i*.146;
        for(const t of [-1,1]){
          box(mint,u+t*.258,y,v,.012,.087,.342);
          for(let k=-2;k<=2;k++)box(ivory,u+t*.263,y,v+.0571*k,.008,.09,.005);
          box(stone,u+t*.261,y-.049,v,.02,.009,.351);
        }
      }
    }
    const v=s*2.297;
    box(brick,x+.043,1.329,v,.723,.828,.323);
    box(ivory,x+.053,1.762,v,.748,.067,.36);
    for(let i=0;i<5;i++)box(mint,x+.41,1.017+i*.146,v,.018,.099,.268);
    for(let j=0;j<7;j++){
      const u=x+.674+.094*Math.sin(2.18*j),v=s*(.868+.23*j);
      rod(walnut,.009,[u,.92,v],[u,1.048,v]);
      sphere(j%2?0x617a55:0x7e9257,u,1.098,v,.063,.094,.059);
    }
  }
  box(brick,x-.27,1.348,0,.614,.87,1.133);
  box(mint,x+.051,1.366,0,.028,.793,.526);
  for(let j=-4;j<=4;j++)box(iron,x+.074,1.37,j*.061,.026,.794,.009);
  for(let j=0;j<6;j++)box(ivory,x+.074,1.072+j*.129,0,.031,.011,.545);
  box(stone,x-.164,1.792,0,.878,.048,1.217);
  box(0x929797,x+.263,1.579,0,.468,.035,.729);
  for(const s of [-1,1]){
    for(const a of [.351,.434])rod(ivory,.023,[x+a,.919,.28*s],[x+a,1.559,.28*s]);
    for(let i=0;i<8;i++)box(stone,x+.589-.039*i,.928+.019*i,.297*s,.045,.047,.213);
  }
  const seal=surface(256,256,(c,w,h)=>{
    c.fillStyle='#9e1e24';c.strokeStyle='#f5c367';c.lineWidth=14;
    c.beginPath();c.arc(128,128,119,0,Math.PI*2);c.fill();c.stroke();
    c.fillStyle='#ffd980';c.textAlign='center';c.font='bold 163px "Noto Serif CJK SC",serif';c.fillText('博',128,181);
  });
  rod(gold,.085,[x+.096,1.695,0],[x+.141,1.695,0]);
  panel(seal,x+.143,1.695,0,.163,.163,half);
  round(gold,x+.98,.959,0,.142,.063,1.237,0,0,-.28);
  panel(sign('崇 德 树 人    博 学 求 真','#184742','#ffefad'),x+1,.998,0,1.078,.118,half,-1.29);
}

function bench(kit,d,s){
  const {box,timber,rod,board,contact}=kit,x=-d,v=s*5.771;
  contact(x,.003,v,3.147,1.177);
  for(const t of [-1,1]){
    for(const k of [-1,1]){
      const u=x+t*1.092;
      rod(iron,.031,[u,.018,v+k*.206],[u,.422,v+k*.206]);
      box(iron,u,.033,v+k*.206,.106,.055,.098);
    }
    rod(iron,.029,[x+t*1.092,.424,v],[x+t*1.092,.768,v+s*.239]);
  }
  for(let j=-2;j<=2;j++)board(oak,x,.435,v+.091*j,2.545,.058,.083);
  for(let j=0;j<3;j++)timber(oak,x,.591+j*.098,v+s*(.218+j*.019),2.532,.084,.042,-s*.121);
  for(const u of [-1.084,1.084])for(const y of [.594,.788])rod(steel,.009,[x+u,y,v+s*.286],[x+u,y,v+s*.188]);
}
function galleryCase(kit,d,s){
  const {box,board,timber,glass,light,rod,sphere,contact,panel}=kit;
  const v=s*6.104,x=-d;
  contact(x,0,v,2.728,1.464);
  timber(walnut,x,.383,v,2.261,.721,.725);
  board(oak,x,.753,v,2.334,.064,.764);
  for(const k of [-1,1])timber(oak,x+k*1.109,1.558,v,.083,1.621,.644);
  glass(x,1.587,v-s*.331,2.213,1.598,.02);
  for(const k of [-1,0,1])board(oak,x,1.581+.788*k,v,2.242,.042,.679);
  light(x,2.328,v,.395,.036,.216);
  for(let i=-1;i<=1;i++){
    const u=x+.674*i;
    if(s===1){
      box(iron,u,.859,v,.344,.091,.335);
      rod(gold,.059,[u,.903,v],[u,1.059,v]);
      sphere(gold,u,1.143,v,.133,.142,.133);
      for(const t of [-1,1])rod(gold,.021,[u+t*.066,1.038,v],[u+t*.18,1.277,v]);
      rod(gold,.157,[u,1.283,v],[u,1.316,v]);
      rod(bronze,.139,[u,1.315,v],[u,1.319,v]);
    }else{
      for(let j=0;j<3+i;j++)notebook(kit,u, .814+.032*j,v-.053*s,.161*j,j===0?jade:bronze);
      panel(sign('习 作','#205249'),u,.724,v-s*.384,.387,.094,s===1?Math.PI:0);
    }
    const a=s===1?Math.PI:0;
    timber(bronze,u,1.902,v,.516,.497,.067);
    panel(exhibit(i+1),u,1.901,v-s*.041,.469,.362,a);
  }
}
function northLanding(kit){
  const {box,timber,panel,plant,rod}=kit;
  const h=3.42;
  wall(kit,gallery.south.d,-9.69,9.69,h,[[0,gallery.south.w,2.727]],ivory,jade);
  openFrame(kit,gallery.south.d,0,gallery.south.w,2.727,bronze);
  panel(sign('博 学 楼（2）','#255865'),-17.881,3.096,0,2.399,.449,half);
  panel(sign('玻 璃 连 廊','#255865'),-18.069,3.096,0,2.401,.439,-half);
  for(const s of [-1,1]){
    // Fit the stair openings in the clear spans between the bench pairs.
    const [first,stair,last]=gallerySides;
    for(const [a,b] of [[gallery.south.d+.01,first.lo],[first.hi,stair.lo],[stair.hi,last.lo],[last.hi,gallery.length-.023]]){
      const u=-(a+b)/2;
      box(ivory,u,h/2,s*gallery.half,b-a,h,.159);
      box(0xc9d7cb,u,.55,s*gallery.half,b-a,1.1,.183);
      box(jade,u,1.096,s*gallery.half,b-a,.051,.2);
      box(iron,u,.112,s*gallery.half,b-a,.224,.199);
    }
    box(ivory,-stair.d,(h+2.46)/2,s*gallery.half,stair.w,h-2.46,.159);
    box(ivory,-35.474,h/2,s*5.283,.181,h,2.553);
    box(iron,-35.474,.103,s*5.283,.227,.206,2.551);
    box(ivory,-35.724,1.934,s*4.051,.536,3.129,.085);
    plant(-34.841,s*3.303,1.087);
    plant(-18.607,s*4.682,1.057);
    for(const [i,t] of ['向阳街','四季校园'].entries()){
      picture(kit,-17.846,1.831,s*(4.241+i*2.243),half,
        poster(t,'博 学 楼    /    校 园 印 象',i===0?['南门与广场','屋脊下的博字','两翼阶梯状窗列']:['春天看新芽','秋天看金黄的树叶','冬天看雪线'],i),1.208,1.669);
    }
    galleryCase(kit,22.538,s);
    for(const d of bridgeBenches){
      bench(kit,d,s);
      picture(kit,-d,1.834,6.394*s,s===1?Math.PI:0,exhibit(d<28?0:2),2.066,1.298);
    }
  }
  wall(kit,gallery.partition.d,-6.449,6.449,h,[[0,gallery.partition.w,2.852]],ivory,blue);
  openFrame(kit,gallery.partition.d,0,gallery.partition.w,2.852);
  for(const s of [-1,1])panel(sign(s===1?'中央庭院    ↑':'博学楼（1）  ↑','#2e535e'),-gallery.partition.d-.003+.098*s,3.148,0,2.092,.382,s*half);
  box(ivory,-35.702,.319,0,.62,.639,8.176);
  box(ivory,-35.66,3.414,0,.823,.18,8.149);
  timber(oak,-35.642,.653,0,.722,.068,8.176);
  for(let j=-16;j<=16;j++)rod(steel,.015,[-35.458,.654,.244*j],[-35.458,1.184,.244*j]);
  rod(iron,.028,[-35.458,1.186,-4.051],[-35.458,1.186,4.051]);
}
export function buildBridge(kit,r){
  const {box,panel}=kit,h=r.height;
  portals(kit);
  wall(kit,portal.depth,-9.683,9.683,h,bridgeDoors.map(z=>[z,portal.width,2.563]),ivory,jade);
  for(const [a,b,w] of [[3.619,18.002,19.37],[17.993,35.697,12.932]]){
    const u=-(a+b)/2;
    box(stone,u,-.087,0,b-a,.169,w);
    panel(tiles(b-a,w),u,.001,0,b-a,w,0,-half);
    railCeiling(kit,a,b,-w/2,w/2,h,a<10?4:5,a<10?5:3);
    for(const s of [-1,1]){
      box(jade,u,.003,s*(w/2-.488),b-a,.005,.086);
      box(gold,u,.003,s*(w/2-.579),b-a,.005,.024);
    }
  }
  windows(kit);
  northLanding(kit);
  campusModel(kit);
}
