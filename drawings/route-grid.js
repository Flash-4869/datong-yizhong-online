import {planLevel} from './catalog.js?v=47';
import {bridge,buildingAt} from '../indoor-plan.js?v=47';
import {diningShell} from '../dining-plan.js?v=47';

// Each non-empty row is run-length encoded. A sample stores only the step
// back to the gate. Decode a row when a sheet or a path actually needs it.
export function routeGrid({info,rows}){
  const {version,width,depth,metre,last,x0,z0,start}=info;
  const size=width*depth,dirs=[-1,1,-width,width];
  if(version!==1||!(size>0&&size<=1e7&&last<=16))throw Error('路线版本不匹配');
  const empty=new Uint8Array(width),lines=new Map(rows);
  const indoor=k=>k>12&&k<=24;
  function row(y){
    const data=lines.get(y);
    if(!data)return empty;
    if(typeof data!=='string')return data;
    const line=new Uint8Array(width),bytes=atob(data);
    let a=0,shift=0,v=0;
    for(let i=0;i<bytes.length;i++){
      const byte=bytes.charCodeAt(i);
      v|=(byte&127)<<shift;
      if(byte>=128){shift+=7;continue}
      const b=a+1+(v>>>5);
      if(b>width||(v&31)>25)throw Error('路线行无效');
      if(v&31)line.fill(v&31,a,b);
      a=b;v=shift=0;
    }
    if(shift)throw Error('路线行不完整');
    lines.set(y,line);
    return line;
  }
  function value(i){return row(Math.floor(i/width))[i%width]}
  if(value(start)!==25)throw Error('未找到南门');
  const index=(x,z,level)=>Math.round((x-x0)*metre)+Math.round((z-z0)*metre)*width+(level-1)*size;
  const point=i=>[x0+i%width/metre,z0+Math.floor(i%size/width)/metre,1+Math.floor(i/size)];
  function path(i){
    const out=[i];
    while(i!==start){
      const step=value(i)-1;
      if(!(step>=0&&step<24)||out.length>30000)throw Error('步行路线中断');
      i+=dirs[step&3]+(Math.floor((step%12)/4)-1)*size;
      out.push(i);
    }
    return out.reverse();
  }
  return {index,point,value,path,row,indoor,start,width,depth,metre,last,x0,z0};
}

// The west gate plan also shows part of the dining hall ground floor.
// Outside it the model's default walking deck is 2.
const yard=(x,z)=>z<=diningShell.z+diningShell.d/2&&Math.abs(x-diningShell.x)<=diningShell.w/2;
const outside=new Set(['G001','C301','C302','C401','C501','D101','D102','D201']);
export function routeSheet(grid,plate,bounds){
  const {index,point,value,indoor,metre}=grid;
  const {no}=plate,site=no==='G001',exterior=outside.has(no),deck=planLevel(plate);
  const [a,b,c,d]=bounds;
  const left=Math.ceil(a*metre)/metre,right=Math.floor(c*metre)/metre;
  const top=Math.ceil(b*metre)/metre,bottom=Math.floor(d*metre)/metre;
  // The south end of the A501 sheet also covers the main stairwell on
  // A102. Only the two portal lanes actually lead into the bridge.
  const clipped=no==='A501';
  const inBridge=(x,z)=>buildingAt(x,z,deck)?.r===bridge;
  function includes(i){
    const [x,z,l]=point(i);
    if(!site&&(l!==(no==='D102'&&yard(x,z)?1:deck)||x<a||x>c||z<b||z>d))return false;
    if(clipped&&!inBridge(x,z))return false;
    return exterior?!!value(i):indoor(value(i));
  }
  function sample(x,z){
    if(x<a||x>c||z<b||z>d)return -1;
    // At the very edge of a plan round to the closest *on-sheet*
    // sample. Ordinary clicks on walls keep their own coordinates.
    x=Math.min(right,Math.max(left,x));
    z=Math.min(bottom,Math.max(top,z));
    if(no==='D102'&&yard(x,z))z=Math.min(z,Math.floor((diningShell.z+diningShell.d/2)*metre)/metre);
    if(site){
      for(let l=1;l<=grid.last;l++){
        const i=index(x,z,l);
        if(indoor(value(i)))return i;
      }
    }
    const i=index(x,z,no==='D102'&&yard(x,z)?1:deck);
    return includes(i)?i:-1;
  }
  // Examples are *only* hints. A click on a wall must never silently pick
  // the opposite side. Only examples can search for a nearby free space.
  // A bounding-box centre can land flush against a column. End a sample
  // walk a few paces earlier if it would leave the camera facing a wall.
  // Never adjust a visitor's selected position or a shared target.
  function openView(i){
    const path=grid.path(i),last=path.length-1;
    for(let j=last;j>0&&j>=last-3*metre&&includes(path[j]);j--){
      const goal=path[j],dir=goal-path[j-1];
      if(Math.abs(dir)!==1&&Math.abs(dir)!==grid.width)continue;
      let n=1;
      while(n<=1.5*metre&&grid.value(goal+n*dir))n++;
      if(n>1.5*metre)return goal;
    }
    return i;
  }
  function example(){
    const [x,z]={
      G001:[-138.95,109.75],A601:[9.375,62],B101:[-138.95,109.75],
      B102:[-106.16,92.14],B103:[-122.125,109.875],B104:[-122.125,109.875],
      C101:[117.5,35],C201:[119,136],C302:[70.26,-70.6],
      D101:[-34.87,140.07],D102:[-170,20.88],D201:[-13,-147.44]
    }[no]??[(a+c)/2,(b+d)/2];
    for(let n=0;n<Math.max(c-a,d-b)*metre;n++){
      for(let j=-n;j<=n;j++)for(const sign of [-1,1]){
        const u=sign*n/metre,v=j/metre;
        const i=sample(x+u,z+v);
        if(i>=0)return openView(i);
        const k=sample(x+v,z+u);
        if(k>=0)return openView(k);
      }
    }
    return -1;
  }
  // Project every deck on the site plan. Other plans keep only their own
  // floor, even where a different room exists directly above it.
  function pixels(){
    const {row,depth,last,x0,z0}=grid;
    const u=Math.ceil((a-x0)*metre),v=Math.ceil((b-z0)*metre);
    const w=Math.floor((c-x0)*metre)-u+1,h=Math.floor((d-z0)*metre)-v+1;
    const data=new Uint8ClampedArray(w*h*4);
    const rgba=new Uint32Array(data.buffer);
    for(let j=0;j<h;j++){
      const z=z0+(v+j)/metre;
      const levels=site?last:1;
      for(let l=0;l<levels;l++){
        const line=row(v+j+(site?l:deck-1)*depth);
        const ground=no==='D102'?row(v+j):null;
        for(let k=0;k<w;k++){
          const code=(ground&&yard(x0+(u+k)/metre,z)?ground:line)[k+u];
          if(clipped&&code&&!inBridge(x0+(u+k)/metre,z))continue;
          if(indoor(code))rgba[j*w+k]=0x929edb24;
          else if(code&&exterior&&!rgba[j*w+k])rgba[j*w+k]=0x79c6e886;
        }
      }
    }
    return {x:x0+(u-.5)/metre,z:z0+(v-.5)/metre,w,h,data};
  }
  return {sample,includes,example,pixels,site,deck};
}

// Draw only continuous stretches on this floor. Do not connect an exit and
// re-entry through the wall or across a stairwell on another deck.
export function waypoints(grid,sheet,path){
  const parts=[];
  let previous,step;
  for(const i of path){
    if(!sheet.includes(i)){previous=undefined;continue}
    const [x,z]=grid.point(i);
    if(previous===undefined){
      parts.push([[x,z]]);
      step=0;
    }else{
      if(i-previous===step)parts.at(-1).pop();
      parts.at(-1).push([x,z]);
      step=i-previous;
    }
    previous=i;
  }
  return parts;
}

export function stopsAlong(sheets,path,goal){
  const stops=[];
  for(const [pl,sheet] of sheets){
    if(sheet.site||pl===goal||['A601','C301','C401','C501','D102'].includes(pl.no))continue;
    let entrance=-1,steps=0;
    for(let n=0;n<path.length;n++)if(sheet.includes(path[n])){
      if(entrance<0)entrance=n;
      steps++;
    }
    if(steps>=5)stops.push({entrance,pl});
  }
  const list=stops.sort((a,b)=>a.entrance-b.entrance).map(s=>s.pl);
  if(goal.id!=='site')list.push(goal);
  return list;
}
