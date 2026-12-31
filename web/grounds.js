import {southEntrance,campusWest} from './dining-entrances.js?v=47';
import * as T from './three.js';
import {shelter} from './landmarks.js?v=47';
import {avenueTrees,avenueLamps,binStops,benchStops} from './street-layout.js?v=30';
import {roomKit,surface,randomStream} from './classroom-kit.js?v=42';
import {fitSports} from './sports.js?v=42';

const dark=0x313d3e,metal=0x747f7f,stainless=0xa9b5b3,wood=0xb57d4e;
const half=Math.PI/2;

function recycling({box,rod,contact,panel}){
  const plates=['可回收物','其他垃圾'].map((label,i)=>surface(432,184,c=>{
    c.fillStyle=i?'#515b56':'#26556d';c.fillRect(0,0,432,184);
    c.font='bold 42px "Noto Sans CJK SC",sans-serif';c.textAlign='center';
    c.fillStyle='#eeeede';c.fillText(label,216,149);
    c.strokeStyle='#f8f6e7';c.lineWidth=6;
    c.translate(216,56);
    if(i){
      c.strokeRect(-25,-21,50,48);c.fillRect(-33,-32,66,6);c.fillRect(-11,-41,22,6);
      for(const j of [-1,0,1])c.fillRect(j*12-2,-15,4,32);
    }else{
      for(let j=0;j<3;j++){
        c.beginPath();c.moveTo(-23,-30);c.lineTo(3,-30);c.lineTo(23,4);c.stroke();
        c.beginPath();c.moveTo(29,13);c.lineTo(10,2);c.lineTo(29,-6);c.fill();
        c.rotate(2*Math.PI/3);
      }
    }
  }));
  for(const z of binStops){
    const x=-90.117;
    contact(x,.047,z,1.177,1.983);
    box(dark,x,.091,z,.59,.141,1.256);
    for(const side of [-1,1]){
      const v=z+.294*side,i=side>0?1:0;
      box(dark,x,.564,v,.488,.852,.573);
      // Recessed slot, slatted housing, printed steel plate and hinged lid.
      for(const dir of [-1,1]){
        for(let j=-3;j<=3;j++)box(wood,x+dir*.254,.465,v+.075*j,.025,.575,.061);
        box(metal,x+.272*dir,.741,v,.051,.05,.523);
        box(0x172324,x+.246*dir,.855,v,.009,.143,.424);
        box(dark,x+.269*dir,.547,v,.022,.213,.451);
        panel(plates[i],x+.281*dir,.547,v,.435,.198,dir*half);
        for(const k of [-1,1])rod(stainless,.009,[x+.28*dir,.619,v+.206*k],[x+.289*dir,.619,v+.206*k]);
      }
      box(i?0x536059:0x265068,x,1.007,v,.522,.041,.548);
    }
    for(const s of [-1,0,1])box(metal,x,.567,z+s*.598,.562,.897,.043);
    box(dark,x,1.046,z,.639,.068,1.336);
    box(metal,x,1.084,z,.602,.022,1.291);
  }
}

function restStop({box,rod,timber,contact}){
  for(const z of benchStops){
    const x=-97.458;
    for(let j=-2;j<=2;j++)for(let i=0;i<2;i++){
      box((i+j)%2?0x989282:0xaba293,x-.286+i*.611,.031,z+.619*j,.602,.062,.612);
    }
    contact(x,.064,z,1.166,3.086);
    for(const side of [-1,1]){
      const v=z+side*.899;
      box(dark,x,.433,v,.618,.076,.077);
      box(dark,x,.069,v,.497,.088,.151);
      for(const k of [-1,1]){
        rod(metal,.046,[x+k*.165,.11,v],[x+k*.259,.414,v]);
        rod(stainless,.013,[x+k*.197,.106,v],[x+k*.197,.134,v]);
      }
      rod(dark,.039,[x-.237,.409,v],[x-.383,1.074,v]);
      rod(dark,.027,[x+.173,.412,v],[x+.173,.712,v]);
      rod(dark,.027,[x+.173,.712,v],[x-.301,.712,v]);
    }
    for(let i=0;i<5;i++)timber(i%2?0xb27a4f:0x98633f,x-.226+i*.115,.497,z,.104,.057,2.465);
    for(let i=0;i<3;i++){
      timber(wood,x-.248-i*.033,.651+i*.169,z,.047,.152,2.454,0,0,.188);
      for(const s of [-1,1])rod(dark,.009,[x-.225-i*.033,.652+i*.169,z+s*.906],[x-.213-i*.033,.652+i*.169,z+s*.906]);
    }
  }
}

function castIron(){
  const rand=randomStream(43561);
  return surface(512,512,c=>{
    c.translate(256,256);c.beginPath();c.arc(0,0,254,0,Math.PI*2);c.clip();
    c.fillStyle='#49453b';c.fillRect(-256,-256,512,512);
    c.save();c.rotate(.56);
    for(let i=-14;i<=14;i++)for(let j=-14;j<=14;j++){
      c.fillStyle='#211e1b';c.fillRect(i*19-6,j*19-3,11,8);
      c.fillStyle='#776e61';c.fillRect(i*19-6,j*19-4,11,5);
    }
    c.restore();
    for(const r of [244,232,219,198,98,89]){
      c.beginPath();c.arc(0,0,r,0,Math.PI*2);
      if(r===98){c.fillStyle='#484338';c.fill()}
      c.lineWidth=r===219?13:5;c.strokeStyle=r===219?'#211e1b':'#807568';c.stroke();
    }
    for(const s of [-1,1]){c.fillStyle='#282822';c.fillRect(-22,157*s-10,44,21)}
    c.font='bold 104px "Noto Serif CJK SC",serif';c.textAlign='center';
    c.fillStyle='#24201c';c.fillText('雨',0,40);c.fillStyle='#857b68';c.fillText('雨',0,36);
    for(let i=0;i<14000;i++){
      c.fillStyle=rand()<.5?'#291c1466':'#cfbb8b44';c.fillRect(rand()*512-256,rand()*512-256,2,1);
    }
  });
}

function campusRoad(kit){
  const {box,disc,rod,panel}=kit;
  const cover=castIron();
  for(let j=0;j<5;j++){
    const z=68.6-j*32;
    disc(dark,-94.528,.036,z,.376,.009,.376);
    panel(cover,-94.528,.041,z,.734,.734,0,-half);
  }
  for(const z of avenueTrees){
    for(const s of [-1,1]){
      box(0xa7a290,-97.54,.082,z+s*.879,1.863,.133,.094);
      box(0x969482,-97.54+s*.879,.082,z,.092,.134,1.716);
      for(const k of [-1,1]){
        const x=-97.54+s*.772,v=z+k*.774;
        rod(stainless,.019,[x,.113,v],[x,.152,v]);
      }
    }
  }
  for(const z of avenueLamps){
    const x=-90.48;
    box(dark,x,.089,z,.456,.086,.457);
    box(0x53615c,x-.169,.435,z,.012,.411,.248);
    box(metal,x-.179,.435,z,.009,.367,.211);
    for(const s of [-1,1]){
      for(const k of [-1,1])rod(stainless,.019,[x+s*.178,.121,z+k*.178],[x+s*.178,.153,z+k*.178]);
      rod(metal,.023,[x,5.49,z],[x,5.82,z+s*.395]);
    }
    for(const h of [.96,1.041,5.74])rod(dark,.086,[x,h,z],[x,h+.038,z]);
  }
  recycling(kit);
  restStop(kit);
}

function canopy({box,rod,panel,contact}){
  const {x,z,w,d}=shelter;
  const span=w/10;
  for(let i=0;i<=10;i++){
    const u=x-w/2+i*span;
    for(const v of [z,z-d/2,z+d/2]){
      contact(u,.032,v,.832,.836);
      box(0x747e75,u,.115,v,.336,.186,.336);
      for(const dx of [-1,1])for(const dz of [-1,1]){
        const a=u+.124*dx,b=v+.124*dz;
        rod(0x445358,.016,[a,.211,b],[a,.239,b]);
      }
    }
    // Repeating colour bands identify the parking bays without changing
    // the silhouette or use of the original white roof.
    const color=i%2?'#225d66':'#2a4e5d';
    const plate=surface(256,160,c=>{
      c.fillStyle=color;c.fillRect(0,0,256,160);
      c.fillStyle='#fceab6';c.fillRect(0,0,10,160);
      c.textAlign='center';c.font='bold 92px sans-serif';c.fillText(String(i+1).padStart(2,'0'),129,115);
    });
    box(dark,u,2.488,z,.218,.318,.497);
    for(const k of [-1,1])panel(plate,u+k*.111,2.488,z,.472,.293,k*half);
  }
}

export function fitGrounds(root){
  const lights=[],signs=[];
  for(const [name,build] of [['食堂南门 · 居中入口与雨棚',southEntrance],['校园西门 · 食堂南路',campusWest],
    ['田径场与篮球场 · 训练器材',fitSports],['西侧校道 · 街具',campusRoad],['北侧白棚 · 柱脚与分区',canopy]]){
    const group=new T.Group(),kit=roomKit(group,'outside');
    group.name=name;
    build(kit);
    lights.push(kit.build());
    if(build===southEntrance||build===campusWest){
      // Warm backlighting preserves both signs when the campus clock
      // switches to night. Leave the entrance glazing and steel unlit.
      for(const {material} of group.children)if(material.map&&material.alphaTest>0){
        material.emissiveMap=material.map;
        material.emissive.setHex(0xffecc6);
        signs.push(material);
      }
    }
    root.add(group);
  }
  return (hour,day)=>{
    for(const update of lights)update(hour,day);
    for(const sign of signs)sign.emissiveIntensity=.66*(1-day);
  };
}
