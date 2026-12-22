// Rebuild locally with "node model/train-views.mjs" from the repo root.
// Only project-owned renders are used. No training on submitted photographs.
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {W,H,descriptor,views,clamp} from '../web/inspection.js';

const keys=[...Object.keys(views),'other'],d=descriptor(new Uint8Array(W*H)).length+1;
const rows=Array.from({length:d},()=>new Float64Array(d+keys.length));
const load=file=>execFileSync('convert',[file,'-resize',W+'x'+H+'!','-colorspace','gray','-depth','8','gray:-']);
const examples=keys.slice(0,-1).map(id=>[load('web/survey/'+id+'.jpg')]);
examples.push(['track','bike','canteen','court','dorm-north','hall','tennis','boshi','corridor','courtyard','field','overview'].map(id=>load('web/thumb/'+id+'.jpg')));
let seed=4869;
function rand(n=1){seed=Math.imul(1664525,seed)+1013904223>>>0;return (seed/4294967296-.5)*2*n}
function vary(a){
  const b=new Uint8ClampedArray(a.length);
  const scale=1+rand(.21),sx=scale+rand(.123),sy=scale+rand(.095),turn=rand(.062);
  const ox=rand(11),oy=rand(7),gamma=1+rand(.34),offset=rand(38),gain=1+rand(.23);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const x=clamp(Math.round((i-W/2)*sx+W/2+ox+(j-H/2)*turn),0,W-1);
    const y=clamp(Math.round((j-H/2)*sy+H/2+oy-(i-W/2)*turn),0,H-1);
    b[j*W+i]=255*gain*(a[y*W+x]/255)**gamma+offset+rand(5);
  }
  return b;
}
// Multi-class ridge regression on histograms of oriented image gradients.
examples.forEach((group,label)=>{
  for(let n=0;n<220;n++){
    const source=group[n%group.length];
    const x=[...descriptor(n<12?source:vary(source)),1];
    for(let i=0;i<d;i++){
      const row=rows[i],v=x[i];
      for(let j=0;j<d;j++)row[j]+=x[j]*v;
      row[d+label]+=v;
    }
  }
});
for(let i=0;i<d-1;i++)rows[i][i]+=10;
for(let i=0;i<d;i++){
  const scale=rows[i][i];
  for(let k=i;k<rows[i].length;k++)rows[i][k]/=scale;
  for(let j=0;j<d;j++){
    if(j===i)continue;
    const v=rows[j][i];
    for(let k=i;k<rows[i].length;k++)rows[j][k]-=v*rows[i][k];
  }
}
const weights=Object.fromEntries(keys.map((key,i)=>[key,rows.map(row=>+row[d+i].toFixed(6))]));
writeFileSync('web/survey/views.json',JSON.stringify(weights)+'\n');
