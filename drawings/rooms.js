import {benchX,benchZ,table,clearSouth,southTreads,southEntry,diningShell,southFront} from '../buildings/dining.js?v=47';
// Read the same floor cells, furniture envelopes, window axes, stair
// flights and thresholds as the first-person model. Do not use the
// walking clearance as a wall or infer a room from a roof rectangle.
import {staircases} from '../buildings/staircases.js?v=47';
import {wingAreas} from '../wing-plan.js?v=47';
import {passages} from '../passage-plan.js?v=47';
import {foyers,exits} from '../entry-layout.js?v=47';
import {campusPoint} from '../indoor-plan.js?v=47';
import {mid,paper} from './pen.js?v=45';

export function flight(p,c){
  const {axis,from,to,count}=c.flight;
  p.stair(axis,from,to,...(axis==='x'?[c.z0+.09,c.z1-.09]:[c.x0+.09,c.x1-.09]),count);
}
function stairPlan(p,t,level){
  const {center:x,width,line,dir,foot,turn,steps,bounds,opening}=t;
  const z=d=>line+dir*d;
  p.rect(bounds.x0,bounds.z0,bounds.x1,bounds.z1,'wall');
  const bay=t.bays[Math.max(0,level-t.level-1)];
  p.window('z',bay.wall,bay.u,bay.width,3);
  p.opening('z',line,x,opening,'open',dir);
  for(const s of [-1,1]){
    const left=x+(s<0?-width/2:0)+.066,right=x+(s<0?0:width/2)-.066;
    const up=s<0;
    if(up?level===t.last:level===t.level){
      p.rect(left,Math.min(z(foot),z(turn)),right,Math.max(z(foot),z(turn)),'edge','url(#@-hatch)');
    }else p.stair('z',z(up?foot:turn),z(up?turn:foot),left,right,steps);
  }
  p.label(x,z(.738),level===t.last?'下':level===t.level?'上':'上下',width-.34,'quiet');
}
export function wings(p,zone,level,accept=()=>true){
  const rooms=wingAreas.filter(r=>r.zone===zone&&(r.level===level||r.flight&&level===2)&&accept(r));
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
      const open=d.host!=='outside';
      p.opening(d.axis,d.line,d.at,d.width,open?'open':'door',-d.dir);
    }
    for(const {side,u,width,columns} of r.bays)p.window(side[0],r[side],u,width,columns);
    for(const {kind,x,z,w,d,style} of r.items){
      if(kind==='bunk'){
        p.box(x,z,w,d,'fit');
        p.box(x,z-.693,.772,.4,'fit',paper,.071);
        p.line(x-w/2,z+.264,x+w/2,z+.264,'fit');
        p.line(x+style*w/2,z+.406,x+style*w/2,z+.861,'rail');
      }else if(kind==='bed'){
        p.box(x,z,w,d,'rail');
        const n=Math.floor(Math.max(w,d)/1.032);
        for(let i=0;i<n;i++){
          const u=(i-(n-1)/2)*1.032;
          p.dot(x+(w>d?u:0),z+(w>d?0:u),.372,'fit');
        }
      }else if(kind==='table')p.study(x,z,w);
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
    if(r.booth){
      const {x,front,run,landing,steps}=r.booth;
      p.stair('z',front-landing-run,front-landing,x-1.422,x+1.422,steps);
      p.rect(x-1.422,front-landing,x+1.422,front,'edge');
      p.entrance('z',front,x,-1,'',landing+run+.16);
    }
    if(r.board)p.line(r[r.board],cz-1.7,r[r.board],cz+1.7,'rail');
    if(['连廊通道','楼梯侧廊','西翼连廊'].includes(name)||r.flight)continue;
    let z=cz,x=cx,angle=0,width=x1-x0-.38;
    if(zone==='corridor'||zone==='boshi'){
      width-=.86;
      if(!name.includes('走廊'))z=cz+(z1-z0)*.26*(r.doors[0].side==='z1'?-1:1);
      else x=cx+2;
    }else if(zone==='library'){
      if(name==='安静阅览区'||name==='期刊阅览区')z=116.99;
      if(name==='天井东廊'){angle=-90;width=z1-z0-.8}
      if(name==='专题阅览区'||name==='资料室')z=126.1;
      if(name==='天井花园')z=109.55;
      if(name==='天井步道')width-=.92;
      if(name==='展柜'){x-=.99;width-=2}
      if(name==='窗边书角'||name==='候读区')z-=.57;
      if(name==='专题书架'||name==='新书区')z=126;
    }else if(zone==='hall'){
      if(name==='东廊'){angle=-90;width=9;x-=1.2}
      if(['北廊','南廊'].includes(name))z+=name==='北廊'?.685:-.685;
      if(name==='西南廊')continue;
      if(name==='活动厅')z=78.1;
      if(name==='休息厅')z=91.62;
      if(name==='交流厅')z=116.9;
      if(name==='休息区'){z=cz+(cz<117?-2.06:2.06);width-=1}
    }else if(zone==='gate'){
      z=cz+.034;
    }else if(level===2){
      z=cz+(name==='休息区'?-1:1)*(zone==='dorm-north'?-1:1)*(name==='休息区'?1.42:2.25);
    }
    p.label(x,z,name,width,name.includes('走廊')?'path':'room',angle);
  }
  for(const t of staircases){
    if(t.zone===zone&&t.level<=level&&level<=t.last&&accept(t.bounds))stairPlan(p,t,level);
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
  const {x}=diningShell,{piers,offset}=southEntry;
  p.door('z',southFront,x,clearSouth,1,4);
  for(const {i,z,width,depth} of southTreads){
    const left=x-width/2,right=x+width/2,a=z-depth/2,b=z+depth/2;
    p.line(left,b,right,b,'stair');
    for(const side of [left,right])p.line(side,a,side,b,'rail');
    if(i){
      const prev=southTreads[i-1];
      p.line(left,a,x-prev.width/2,a,'rail');
      p.line(x+prev.width/2,a,right,a,'rail');
    }
  }
  for(const s of [-1,1])p.column(x+piers*s,southFront+offset,.51);
}
