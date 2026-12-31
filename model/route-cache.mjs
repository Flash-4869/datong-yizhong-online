// Store a shortest (four-neighbour) route to the single origin for every
// reachable sample. Each row is independently compressed so a visitor can
// read one floor without expanding the grid of the entire campus.
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {plates} from '../web/drawings/catalog.js';
import {build} from '../web/drawings/atlas.js';
import {checkRoutes} from './reachability.mjs';

const url=new URL('../web/drawings/paths.json',import.meta.url);
export function encodeRoutes({width,depth,metre,plane,last,x0,z0,start,flags,parent}){
  const jumps=new Map();
  for(const shift of [-1,0,1])for(const step of [-1,1,-width,width])
    jumps.set(shift*plane+step,jumps.size+1);
  const rows=[];
  for(let a=0;a<parent.length;a+=width){
    const bytes=[];
    let old=0,count=0;
    function run(){
      if(!count)return;
      let value=(count-1)*32+old;
      while(value>=128){bytes.push(128+(value&127));value>>>=7}
      bytes.push(value);
    }
    for(let i=a;i<a+width;i++){
      let code=0;
      if(parent[i]){
        if(i===start)code=25;
        else{
          code=jumps.get(parent[i]-1-i);
          if(!code)throw Error('Invalid step at '+i);
          if(flags[i]===2)code+=12;
        }
      }
      if(old!==code){run();old=code;count=0}
      count++;
    }
    if(old)run(); // omit trailing zeros
    if(bytes.length)rows.push(JSON.stringify([a/width,Buffer.from(bytes).toString('base64')]));
  }
  const bounds=Object.fromEntries(plates.map(p=>[p.no,build(p).bounds]));
  const info={version:1,width,depth,metre,last,x0,z0,start,bounds};
  return '{"info":'+JSON.stringify(info)+',"rows":[\n'+rows.join(',\n')+'\n]}\n';
}

export function verifyRoutes(write=false){
  let data;
  const result=checkRoutes(undefined,grid=>{data=encodeRoutes(grid)});
  if(write)writeFileSync(url,data);
  else if(!existsSync(url)||readFileSync(url,'utf8')!==data)
    throw Error('平面图步行路线已过期。请执行 npm run build:routes 后重新检查。');
  return result;
}
