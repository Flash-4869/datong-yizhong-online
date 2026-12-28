// West avenue. The original tree centres, lamp bases and the five manholes
// are retained. Cut the paving around each tree grate, including the first
// one south of the old lawn mesh.
import {avenueTrees} from './street-layout.js?v=30';

const granite=0xaaa79f,basalt=0x686560,iron=0x514c44;
const pavers=[0x98665e,0xa8786b,0x986056,0xa47263,0x906057,0xa67469];
export const avenue={west:-96.238,east:-90.679,from:-80.6,to:86.4};
const entrances=[[-51,3],[-13,6],[0,3],[20,5],[44,4],[80,6]];
const bays=[22.1,...avenueTrees.flatMap(z=>[z-.929,z+.929]),81.1];

function sidewalk({slab,box}){
  // The longitudinal grey strip borders the line of red and grey setts.
  // Continue the walking strip behind the grate so the tree never blocks it.
  for(let j=1;j<bays.length;j++){
    const a=bays[j-1],b=bays[j],pit=j%2===0;
    const runs=pit?[[-99.748,-98.469,6],[-96.611,-96.428,1]]:[[-99.748,-96.428,16]];
    for(const [left,right,lanes] of runs){
      const w=(right-left)/lanes;
      box(0x5e5249,(left+right)/2,.049,(a+b)/2,right-left,.08,b-a);
      const count=Math.round((b-a)/.316),stride=(b-a)/count;
      for(let col=0;col<lanes;col++){
        const stagger=(col%2)*.5;
        for(let k=0;k<count+stagger;k++){
          const lo=a+Math.max(0,k-stagger)*stride,hi=a+Math.min(count,k+1-stagger)*stride;
          const tone=(col%5===1)?0x958c85:pavers[(col*31+17*k+j*j+Math.floor(k/4))%pavers.length];
          slab(col===0||col===lanes-1?granite:tone,left+(col+.5)*w,.091,(hi+lo)/2,
            w-.004,.032,hi-lo-.004,0,.004);
        }
      }
    }
  }
  // The lamp and bin bases are set in a narrower brick margin on the east.
  for(let i=0;i<500;i++){
    const z=avenue.from+(i+.5)*.334;
    slab(i%6?pavers[i%5]:granite,-90.333,.032,z,.284,.049,.329,0,.005);
  }
}

function grate({box,tube,slab},x,z,side){
  // Split the stone gutter into a frame and leave the gaps between ribs dark.
  box(0x1c2022,x,.035,z,.391,.014,.722);
  for(const s of [-1,1]){
    box(iron,x+.18*s,.052,z,.032,.027,.718);
    box(iron,x,.052,z+.346*s,.338,.027,.029);
    for(const d of [-1,1]){
      const u=x+s*.177,v=z+d*.285;
      tube(0x99998e,.012,[u,.065,v],[u,.073,v]);
    }
  }
  for(let j=-6;j<=6;j++)box(0x645d50,x,.051,z+j*.052,.334,.022,.021);
  box(iron,x,.054,z,.026,.029,.662);
  for(const s of [-1,1])slab(basalt,x+.017*side,.039,z+s*.425,.411,.028,.123,0,.004);
}

export function avenueEdges(kit){
  const {slab,box}=kit;
  sidewalk(kit);
  for(const side of [-1,1]){
    const x=side<0?avenue.west:avenue.east;
    for(let i=0;i<167;i++){
      const z=avenue.from+i+.5;
      const drop=entrances.some(([mid,span])=>Math.abs(z-mid)<span);
      const high=drop?.05:.115;
      slab(i%3?granite:0x98968e,x+.092*side,.5*high,z,.189,high,.991,0,.012);
      if(!drop)box(0x494540,x-.003*side,.043,z,.021,.024,.995);
      if(side<0&&(z<22.1||z>81.1))slab(0xa96859,x+side*.269,.032,z,.157,.064,.99);
      const drain=!drop&&i%14===2;
      if(drain)grate(kit,x-.208*side,z,side);
      else slab(i%2?0x877e72:0x908980,x-.142*side,.032,z,.995,.031,.275,Math.PI/2,.004,-.036*side);
    }
  }
}
