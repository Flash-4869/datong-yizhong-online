// Offline texture compiler for the WebGL materials. Run from the repository
// root with Node and ImageMagick. RG is tangent slope, B is roughness.
import {execFileSync} from 'node:child_process';
import {writeFileSync,mkdtempSync,unlinkSync,rmdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
const N=1024, folder='web/tex/', size=N+'x'+N;
const bytes=new Uint8Array(3*N*N);
const convert=(args,input)=>execFileSync('convert',args,{input,maxBuffer:16*1024*1024});
function store(name,quality){
  const dir=mkdtempSync(tmpdir()+'/finish-'),temp=dir+'/material.rgb';
  writeFileSync(temp,bytes);
  try{convert(['-size',size,'-depth','8',temp,'-quality',String(quality),folder+name])}
  finally{unlinkSync(temp);rmdirSync(dir)}
}
const clamp=v=>Math.max(0,Math.min(1,v));
const index=(x,y)=>(y&1023)*N+(x&1023);
let seed=4869;
const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
function noise(n){
  const a=Float32Array.from({length:n*n},rnd);
  const at=(i,j)=>a[(j%n)*n+i%n];
  return (x,y)=>{
    const u=x*n/N,v=y*n/N,i=Math.floor(u),j=Math.floor(v);
    const p=u-i,q=v-j;
    return ((1-p)*at(i,j)+p*at(i+1,j))*(1-q)+((1-p)*at(i,j+1)+p*at(i+1,j+1))*q;
  };
}
const clouds=noise(7),stone=noise(37),fleck=noise(196),pits=noise(524);
const height=new Float32Array(N*N),rough=new Float32Array(N*N);
function pack(name){
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const k=index(i,j),dx=height[index(i-1,j)]-height[index(i+1,j)],dy=height[index(i,j-1)]-height[index(i,j+1)];
    const gain=.5/Math.hypot(dx,dy,1);
    bytes[3*k]=255*(.5+gain*dx);
    bytes[3*k+1]=255*(.5+gain*dy);
    bytes[3*k+2]=255*clamp(rough[k]);
  }
  store(name+'-finish.webp',91);
}
// Six courses, four slabs per course. Separate cut edges, polish and
// mineral aggregate so highlights don't follow the colour of every speck.
const slabs=Array.from({length:24},()=>[rnd()-.5,rnd()-.5,rnd()]);
for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const k=index(x,y),u=(x+.5)/256,v=6*(y+.5)/1024;
  const [tone,tint,polish]=slabs[Math.floor(v)*4+Math.floor(u)];
  const grain=fleck(x,y),salt=pits(x,y),wear=stone(x,y),vein=clouds(x,y),w=rnd();
  const border=Math.min(256*Math.abs(u-Math.round(u)),N/6*Math.abs(v-Math.round(v)))+.92*(salt-.5);
  const seam=1-clamp((border-.52)/1.45),lip=1-clamp((border-1.8)/2.55);
  const chip=clamp((salt-.78)*5+lip*.54);
  const marble=159+16*tone+17*(vein-.5)+9*(wear-.5)+12*(grain-.5)+21*(salt-.5)+17*(w-.5)
    -32*chip-63*seam+7*lip;
  bytes[3*k]=marble+4+tint*6;bytes[3*k+1]=marble+1;bytes[3*k+2]=marble-5-tint*7;
  height[k]=-.37*chip-.74*lip-.65*seam+.061*w+.074*grain+.071*salt;
  rough[k]=.49+.14*polish+.105*wear+.16*(grain-.5)+.29*seam+.17*chip;
}
store('granite.webp',91);
pack('granite');
for(const [name,slope,base] of [['brick',-4.7,.78],['pave',4.3,.64],['stone',1.7,.54],['facade',1.3,.76]]){
  const src=convert([folder+name+'.jpg','-colorspace','gray','-depth','8','gray:-']);
  if(src.length!==N*N)throw Error(name+' must be '+size);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const k=index(x,y),c=src[k]/255;
    const soft=(src[index(x+1,y)]+src[index(x-1,y)]+src[index(x,y+1)]+src[index(x,y-1)])/1020;
    const local=stone(x,y)-.5,grain=fleck(x,y)-.5;
    height[k]=slope*(soft*.87+c*.13)+.13*grain+.082*rnd();
    rough[k]=base+local*.18+grain*.2+(name==='brick'?1:-1)*(soft-.5)*.43;
  }
  pack(name);
}
