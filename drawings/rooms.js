import {benchX,benchZ,table,clearSouth,southRun,southEntry,diningShell,southFront} from '../buildings/dining.js?v=46';
// Read the same floor cells, furniture envelopes, window axes, stair
// flights and thresholds as the first-person model. Do not use the
// walking clearance as a wall or infer a room from a roof rectangle.
import {wingAreas} from '../wing-plan.js?v=46';
import {passages} from '../passage-plan.js?v=46';
import {foyers,exits} from '../entry-layout.js?v=46';
import {campusPoint} from '../indoor-plan.js?v=46';
import {mid,paper} from './pen.js?v=45';

export function flight(p,c){
  const {axis,from,to,count}=c.flight;
  p.stair(axis,from,to,...(axis==='x'?[c.z0+.09,c.z1-.09]:[c.x0+.09,c.x1-.09]),count);
}
export function wings(p,zone,level,accept=()=>true){
  const rooms=wingAreas.filter(r=>r.zone===zone&&(r.level===level||r.flight)&&accept(r));
  const seen=new Set();
  for(const r of rooms){
    const {name,x0,x1,z0,z1}=r;
    const cx=mid(x0,x1),cz=mid(z0,z1);
    p.rect(x0,z0,x1,z1);
    if(r.flight)flight(p,r);
    for(const d of r.doors){
      const key=[d.axis,d.line,d.at].join('/');
      if(seen.has(key)||d.level!==level)continue;
      seen.add(key);
      const open=['twin','room','passage','old'].includes(d.host);
      p.opening(d.axis,d.line,d.at,d.width,open?'open':'door',-d.dir);
    }
    for(const {side,u,width,columns} of r.bays)p.window(side[0],r[side],u,width,columns);
    for(const {kind,x,z,w,d,style} of r.items){
      if(kind==='table')p.study(x,z,w);
      else if(kind==='bench')p.bench(x,z,w,style);
      else if(kind==='ping'){
        p.box(x,z,w,d,'fit');
        p.box(x,z,w-.12,d-.12,'fit');
        p.line(x-w/2,z,x+w/2,z,'fit');
        p.line(x,z-d/2-.1,x,z+d/2+.1,'fit');
      }else if(kind==='shelf')p.case(x,z,w,d,false);
      else if(kind==='book'||kind==='print')p.case(x,z,w,d);
      else{
        p.box(x,z,w,d,'fit');
        if(style===1)p.box(x,z,w*.7,d*.59,'fit');
        else p.dot(x,z,d*.28,'fit');
      }
    }
    if(['连廊通道','楼梯侧廊','西翼连廊'].includes(name)||r.flight)continue;
    let z=cz,x=cx,angle=0,width=x1-x0-.38;
    if(zone==='corridor'||zone==='boshi'){
      if(!name.includes('走廊'))z=cz+(z1-z0)*.26*(r.doors[0].side==='z1'?-1:1);
      else x=cx+2;
    }else if(zone==='library'){
      if(name.includes('阅览'))z=116.99;
      if(name==='专题书架'||name==='新书区')z=126;
    }else if(zone==='hall'){
      if(name==='活动厅')z=78.1;
      if(name==='休息厅')z=91.62;
      if(name==='交流厅')z=116.9;
      if(name==='休息区'){z=cz+(cz<117?-2.06:2.06);width-=1}
    }else {
      z=cz+(name==='休息区'?-1:1)*(zone==='dorm-north'?-1:1)*(name==='休息区'?1.42:2.25);
    }
    p.label(x,z,name,width,name.includes('走廊')?'path':'room',angle);
  }
  return rooms;
}

export function passage(p,zone,level,accept=()=>true){
  const data=passages.find(r=>r.zone===zone);
  for(const w of data.walls){
    if(!accept(w.cell)||w.cell.level!==level&&!w.cell.shaft)continue;
    if(w.axis==='x')p.line(w.line,w.lo,w.line,w.hi,'wall');
    else p.line(w.lo,w.line,w.hi,w.line,'wall');
  }
  for(const c of data.cells){
    if(c.flight&&accept(c))flight(p,c);
  }
  for(const d of data.doors){
    const z=d.axis==='x'?d.at:d.line;
    if(!accept({z0:z,z1:z})||d.level!==level)continue;
    p.opening(d.axis,d.line,d.at,d.width,'open');
  }
  for(const {x,z} of data.displays)if(accept({z0:z,z1:z}))p.case(x,z,1.45,3.17);
}
export function foyer(p,r,title='',entrance=true){
  // Origin and basis match entry-layout, including the library offset.
  const uv=(d,v)=>{
    const {x,z}=campusPoint(r,d,v);
    return [x,z];
  };
  const l=r.offset-r.width/2,h=r.offset+r.width/2;
  p.chain([uv(0,l),uv(r.depth,l),uv(r.depth,h),uv(0,h)],'wall',true);
  const axis=r.s?'z':'x',line=r.s?r.z:r.x,at=r.s?r.x:r.z,side=r.s||-r.c;
  p.door(axis,line,at,r.span,side,r.pairs*2);
  for(const d of exits(r)){
    const [x,z]=uv(d.side?d.at:r.depth,d.side?r.offset+d.side*r.width/2:d.at);
    const across=d.side?!!r.s:!!r.c;
    p.opening(across?'x':'z',across?x:z,across?z:x,d.width,'open');
  }
  if(!r.link&&r.steps<7&&r.steps>1.3){
    const w=r.span/2+.32;
    const a=line-side*r.steps,b=line-side*r.landing;
    p.stair(axis,a,b,at-w,at+w,r.end?5:3,false);
  }
  if(entrance)p.entrance(axis,line,at,-side,'',r.steps>8?.72:r.steps+.38);
  if(title)p.label(...uv(r.depth*.54,r.offset),title,Math.min(r.depth,r.width)-.5,'quiet');
}
export function lobbies(p,zone,accept=()=>true){
  for(const r of foyers.filter(v=>v.zone===zone&&!v.link&&accept(v)))foyer(p,r,r.end?'':r.label.includes('侧门')?'侧厅':'门厅');
}

export function stadium(p,x,z,w=28,d=15,type='edge'){
  p.box(x,z,w,d,type,'none');
  p.line(x,z-d/2,x,z+d/2,type);
  p.dot(x,z,1.8,type,'none');
  for(const s of [-1,1]){
    const a=x+s*w/2;
    p.box(a-s*2.9,z,5.8,4.9,type,'none');
    p.dot(a-s*5.8,z,1.8,type,'none');
    p.line(a-s*1.2,z-.9,a-s*1.2,z+.9,type);
    p.dot(a-s*1.575,z,.226,type,'none');
    const r=6.75;
    p.path('M'+(a-s*1.575)+' '+(z-r)+'a'+r+' '+r+' 0 0 '+(s>0?0:1)+' 0 '+r*2,type);
    for(const b of [-r,r])p.line(a,z+b,a-s*1.575,z+b,type);
  }
}
export function tableSet(p,d,v){
  p.box(d,v,table.w,table.d,'fit',paper,.04);
  p.box(d,v,.72,1.46,'fit');
  for(const s of [-1,1])for(const t of [-1,1]){
    p.line(d+s*.36,v+t*benchZ,d+s*benchX,v+t*benchZ,'seat');
    p.dot(d+s*benchX,v+t*benchZ,table.r,'seat');
  }
}

export function canteenEntrance(p){
  const {x}=diningShell,{landing,half,steps,piers,offset}=southEntry;
  p.door('z',southFront,x,clearSouth,1,4);
  p.stair('z',southFront+southRun,southFront+landing,x-half,x+half,steps,false);
  for(const s of [-1,1])p.column(x+piers*s,southFront+offset,.51);
}
