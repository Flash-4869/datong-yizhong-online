// Campus metres. A deck is the value stored by the original walking engine.
// In buildings reached at ground deck 2 the public storey number starts at 1.
// Keep this translation here so old shared views retain their meaning.
import {northHome,southHome} from '../indoor-plan.js?v=47';
import {landing} from './teaching.js?v=46';

const offset=zone=>zone==='boshi'||zone?.startsWith('dorm-')?1:0;
export const deckOf=(zone,floor)=>floor+offset(zone);
export const floorOf=(zone,deck=2)=>deck-offset(zone);
export const schoolBlocks=[
  {id:'rear',zone:'corridor',name:'博学楼后楼',a:24.4,b:27.85,dir:-1,edge:38.186,end:49.128,
    walls:[19.253,18.067,35.428,34.092],far:[17.536,35.08],
    faces:[18.71,17.391,35.982,34.686],heights:[.508,landing,8.719,12.619,16.519]},
  {id:'south',zone:'boshi',name:'博士楼南楼',a:-55.76,b:-52.31,dir:-1,edge:38.186,end:49.128,
    walls:[-63.225,-61.91,-47.261,-45.977],far:[-62.976,-45.466],
    faces:[-63.927,-62.615,-46.65,-45.341],heights:[.508,4.42,8.32,12.22,16.12]},
  {id:'north',zone:'boshi',name:'博士楼北楼',a:-91.68,b:-88.172,dir:1,edge:35.17,end:46.17,
    walls:[-96.72,-97.97,-80.704,-82.018],far:[-98.514,-80.944],
    faces:[-97.29,-98.58,-80.05,-81.337],heights:[.508,4.42,8.32,12.22,16.12]}
];
export const mirror=(sign,x)=>sign>0?x:-26.3-x;
export const homeEdge=r=>(r===southHome?27.727:27.295)-.294;
export const homeLanding=8.01;
export const libraryEast={line:95.51,center:-106.156,width:4.832,edge:-99.846,end:101.376};
export const staircases=[];
const tiles=new Map();
function shaft(zone,block,title,line,dir,center,width,length,heights,roof,first=1,sign=0){
  const level=deckOf(zone,first),last=level+heights.length-1;
  const end=line+dir*length;
  const bounds={x0:center-width/2,x1:center+width/2,z0:Math.min(line,end),z1:Math.max(line,end)};
  const name=title+'（示意）';
  const t={zone,block,name,sign,line,center,dir,width,length,heights,roof,level,last,bounds,
    opening:2.35,foot:length<6?1.338:1.552,turn:length-(length<6?1.287:1.474),steps:12};
  const reveal=zone==='library'?.984:zone.startsWith('dorm-')?.431:.668;
  t.bays=heights.slice(1).map((h,i)=>{
    const mid=(h+heights[i])/2;
    return {u:center,wall:end,face:end+dir*reveal,width:width-.768,lo:mid+.86,hi:mid+2.714};
  });
  if(zone.startsWith('dorm-')){
    const r=zone===southHome.id?southHome:northHome;
    const spacing=(homeEdge(r)+.294)*2/15;
    for(const bay of t.bays){
      bay.u=r.x+sign*spacing*7;
      bay.width=spacing-.743;
    }
  }
  staircases.push(t);
  for(let i=Math.floor(bounds.x0/8);i<=Math.floor(bounds.x1/8);i++){
    for(let j=Math.floor(bounds.z0/8);j<=Math.floor(bounds.z1/8);j++)tiles.set(i*1000+j,t);
  }
}
// The lower floors at these six ends already contain raised door halls.
// Put the new stairs on the low, corridor side of those short steps.
for(const b of schoolBlocks)for(const s of [-1,1]){
  const line=b.dir>0?b.b:b.a,outer=b.far[b.dir>0?1:0];
  const center=(b.edge+(b.id==='north'?38.97:41.93))/2;
  shaft(b.zone,b.id,b.name+' · '+(s>0?'东梯':'西梯'),line,b.dir,mirror(s,center),2*(center-b.edge),
    Math.abs(outer-line),b.heights,19.523,1,s);
}
for(const r of [southHome,northHome])for(const s of [-1,1]){
  const width=4.214;
  const title=(r===southHome?'公寓南楼':'公寓北楼')+' · '+(s>0?'东梯':'西梯');
  shaft(r.id,r.id,title,r.z+r.s*homeLanding,-r.s,r.x+s*(homeEdge(r)-width/2),width,
    homeLanding-1.366,Array.from({length:5},(_,i)=>r.y+3.6*i),17.951,1,s);
}
{
  const {line,center,width,end}=libraryEast;
  shaft('library','library','图书馆 · 东翼楼梯',line,1,center,width,end-line,[4.4,8.452,12.22],15.623,2);
}
export const shaftCuts=staircases.map(({bounds:{x0,x1,z0,z1},heights,roof})=>({
  box:[x0-.036,x1+.036,heights[0]-.024,roof+.034,z0-.036,z1+.036]
}));

for(const t of staircases)for(const {u,wall,face,width,lo,hi} of t.bays){
  shaftCuts.push({box:[u-width/2-.01,u+width/2+.01,lo-.013,hi+.013,
    Math.min(wall,face)-.617,Math.max(wall,face)+.617]});
}

function match(x,z,deck){
  const t=tiles.get(Math.floor(x/8)*1000+Math.floor(z/8));
  if(!t||deck<t.level||deck>t.last)return;
  const {x0,x1,z0,z1}=t.bounds;
  if(x>=x0&&x<=x1&&z>=z0&&z<=z1)return t;
}
// Two equal flights share a half landing. The two halves of a landing
// have identical height under adjacent deck numbers. The centre line is
// crossable only behind the last handrail post or on the level floor.
export function changeDeck(pose,x,z){
  if(x===pose.x)return;
  const level=pose.level??2,t=match(x,z,level);
  if(!t||t.dir*(z-t.line)<t.turn+.255)return;
  if(t.dir*(pose.z-t.line)<t.turn+.255||match(pose.x,pose.z,level)!==t)return;
  if((x<t.center)!==(pose.x<t.center))return level+(x<t.center?-1:1);
}
export function stairAt(x,z,level){
  const t=match(x,z,level);
  if(!t)return;
  const {zone,name,heights,dir,center,line,width,length,foot,turn}=t;
  const u=x-center,d=(z-line)*dir,n=level-t.level;
  const point={zone,name,stair:true,shaft:t,path:false,height:heights[n]};
  if(Math.abs(u)>width/2-.345||d>length-.354)return point;
  if(d<foot-.226){
    point.path=d>=.355||Math.abs(u)<t.opening/2-.355;
    return point;
  }
  if(Math.abs(u)<.266&&d<turn+.255)return point;
  const other=heights[n+(u<0?1:-1)];
  if(other===undefined)return point;
  const progress=Math.min(1,Math.max(0,(d-foot)/(turn-foot)));
  point.height+=.5*progress*(other-heights[n]);
  point.path=true;
  return point;
}
