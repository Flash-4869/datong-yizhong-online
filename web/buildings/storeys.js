// Additional illustrated rooms follow the existing brick shells, stepped
// window lines and slab heights. These are not measured room assignments.
import {library,archive} from './library.js?v=47';
import {northHome,southHome} from '../indoor-plan.js?v=47';
import {schoolBlocks,mirror,homeEdge,homeLanding,libraryEast,staircases,deckOf,shaftCuts} from './staircases.js?v=47';

const normal=[3.56,7.85,12.97,17.26,22.38,26.67,31.79,36.08];
const narrow=[3.337,7.329,12.006,15.999,20.677,24.67,29.347,33.34];
const tower=(id,sign)=>staircases.find(t=>t.block===id&&t.sign===sign);
const side=direction=>direction>0?'z1':'z0';
const other=k=>k[0]+(k[1]==='1'?'0':'1');
const flat=(room,group,title,x,x1,z,z1)=>room(group,title,Math.min(x,x1),Math.max(x,x1),Math.min(z,z1),Math.max(z,z1));

function academic({room,wing,link,door,bay,item,table,foyers,areas}){
  for(const b of schoolBlocks){
    const {zone,id,dir,a,b:end,edge,heights,far}=b;
    const north=id==='north',rear=id==='rear';
    const office=rear?'后楼':north?'北楼':'南楼';
    const title=(part,floor)=>(rear?'':office+' ')+floor+'F '+part;
    const through=(end+a)/2;
    const depth=(north?46.83:49.79)-3.39;
    for(const sign of [-1,1]){
      const stair=tower(id,sign);
      const X=x=>mirror(sign,x),endWall=sign>0?'x1':'x0',prefix=sign>0?'东':'西';
      const tail=sign>0?stair.bounds.x1:-26.3-stair.bounds.x0;
      const foyer=foyers.find(r=>r.end&&r.c===sign&&Math.abs(r.z-through)<.01);
      // First-floor side spaces meet the high threshold of the entry hall.
      // The return flight meets the low corridor behind it.
      const ground=wing(zone,title(prefix+'门两侧',1),foyer.y,4.096,deckOf(zone,1));
      function ends(group,aisle,floor){
        for(const outward of [-1,1]){
          const behind=outward===dir;
          const start=behind?tail:edge,outer=far[outward>0?1:0];
          const line=aisle?(outward>0?end:a):foyer.z+outward*foyer.width/2;
          const mid=(line+outer)/2;
          const n=behind?'休息室':'交流室';
          const space=flat(room,group,n,X(start),X(b.end),line,outer);
          if(aisle){
            link(space,side(-outward),aisle,X(depth),2.133);
          }else{
            door(space,side(-outward),X(depth),2.133,'twin');
          }
          const height=heights[floor-1];
          const lo=height+(floor===1?.95:.826),hi=height+(floor===1?3.056:2.835);
          const delta=north?-2.96:0;
          const face=outer+outward*.641;
          bay(space,side(outward),X(46.59+delta),2.186,face,lo,hi,2);
          if(!behind){
            bay(space,side(outward),X(40.587+delta),3.239,face,lo,hi,4);
            bay(space,endWall,mid,3.143,X(b.end+.581),lo,hi);
            table(space,X(edge+2.876),mid,(floor+1)%3);
            item(space,'print',X(b.end-2.021),mid,1.62,.854,floor%3);
          }else{
            item(space,'bench',X(b.end-3.217),outer-outward*.966,2.581,1.27,-outward);
          }
        }
      }
      ends(ground,null,1);
      for(let f=2;f<=5;f++){
        const y=heights[f-1],deck=deckOf(zone,f);
        const roof=f===5?stair.roof:rear&&f===2?8.239:y+3.443;
        const group=wing(zone,title(prefix+'翼与梯厅',f),y,roof,deck);
        const extension=f===2&&rear;
        const hall=flat(room,group,prefix+'翼走廊',X(extension?edge:-13.15),X(b.end),a,end);
        if(extension){
          const inner=areas.find(r=>r!==hall&&r.zone===zone&&r.name===hall.name&&r.level===deck);
          link(inner,endWall,hall,through,2.637,'楼梯','二层连廊');
        }else{
          // Both halves share one open passage, including at the centre.
          const inner=other(endWall);
          door(hall,inner,through,end-a,'twin');
          hall.shared.push(inner);
        }
        door(hall,side(dir),stair.center,stair.opening,'stair');
        ends(group,hall,f);
        if(extension)continue;
        const edges=north?[-13.15,1.49,9.673,18.31,26.96,edge]:[-13.15,1.39,10.409,19.83,29.24,edge];
        for(const s of [-1,1])for(let i=0;i<edges.length-1;i++){
          const u=edges[i],v=edges[i+1],line=s===1?end:a;
          const off=(s>0?2:0)+(i>=3?1:0);
          const outer=b.walls[off],mid=(line+outer)/2;
          const type=(f+i+(s>0?1:0)+(sign>0?0:2)+(north?1:0))%4;
          const name=(rear?['自习室','作品展室','讨论室','研习室']:['研习室','科学展室','实验讨论室','研讨室'])[type];
          const r=flat(room,group,name,X(u),X(v),line,outer);
          for(const x of [u+1.57,v-1.57])link(r,side(-s),hall,X(x),1.982);
          if(i>0||sign===1)r.shared.push(other(endWall));
          // Where the stepped facade projects beyond its neighbour, the
          // projecting strip still needs a return lining.
          if(i===3&&s*(outer-b.walls[off-1])>0){
            r.reveal=[other(endWall),Math.min(outer,b.walls[off-1]),Math.max(outer,b.walls[off-1])];
          }
          if(i){
            for(const x of (north?narrow:normal).slice(2*(i-1),2*i)){
              const w=north?2.868:3.179;
              bay(r,side(s),X(x),w,b.faces[off],y+(rear?.525:.897),y+(rear?2.57:2.893));
            }
          }else{
            // The original bridge-facing bays are closed above the
            // one open gallery. Glaze only the short outer return.
            bay(r,side(s),X(-1.214),2.403,b.faces[off],y+.817,y+2.704,2);
          }
          const count=i?2:3;
          for(let j=0;j<count;j++){
            const x=X(u+(j+.5)*(v-u)/count);
            if(type===1)item(r,rear?'print':'model',x,mid,1.62,.854,(f+j+(s>0?1:0))%3);
            else table(r,x,mid,(type+f)%3);
          }
          r.board=sign>0?'x0':'x1';
          r.topic=(f+i+(s>0?1:0))%3;
        }
      }
    }
  }
}

function residences({room,wing,link,door,bay,item,table}){
  for(const r of [southHome,northHome]){
    const {id:zone,s}=r,Z=d=>r.z+s*d,south=r===southHome;
    const front=side(-s),back=side(s),end=homeEdge(r),step=2*(end+.294)/15;
    const rear=r.length-.215;
    for(let f=2;f<=5;f++){
      const deck=deckOf(zone,f),y=tower(zone,1).heights[f-1],top=y+3.18;
      const group=wing(zone,f+'F 寝室与公共空间',y,top,deck);
      const hall=flat(room,group,'楼层走廊',r.x-end,r.x+end,Z(homeLanding),Z(11.066));
      for(const sign of [-1,1]){
        const t=tower(zone,sign),X=d=>r.x+sign*d;
        door(hall,front,t.center,t.opening,'stair');
        const flank=sign>0?'x1':'x0';
        for(const face of [front,back]){
          const near=face===front;
          const start=near?homeLanding:11.066,finish=near?1.366:rear;
          const limit=near?end-t.width:end;
          const edges=[0,2.5*step,4.5*step,limit];
          for(let i=0;i<3;i++){
            const a=edges[i],b=edges[i+1],d=(start+finish)/2;
            const type=i===0&&near?(sign===1?'自习室':'休息室'):'寝室';
            const q=flat(room,group,type,X(a),X(b),Z(start),Z(finish));
            const x=X((a+b)/2),z=Z(d);
            link(q,other(face),hall,x,1.926);
            if(i||sign===1)q.shared.push(other(flank));
            const wall=near?(south?-72.093:-127.977):(south?-53.242:-145.421);
            for(let j=0;j<=7;j++){
              const p=j*step,w=[2,3,6,7].includes(j)?step-.624:step/2;
              const low=Math.max(a+.114,p-w/2),high=Math.min(b-.114,p+w/2);
              if(high-low>.437)bay(q,face,X((low+high)/2),high-low,wall,y+(w>2?.629:.702),y+(w>2?3.084:2.823),Math.round((high-low)/1.025)||1,true);
            }
            if(!near&&i===2)endWindows(q);
            if(type==='寝室'){
              const dz=Math.abs(finish-start)/2-1.788;
              for(const u of [a+1.054,b-1.054]){
                for(const v of [-1,1])item(q,'bunk',X(u),Z(d+v*dz),1.117,2.124,sign*(u<a+2?1:-1));
              }
              if(b-a>7.8&&!near)table(q,x,Z(finish-2.365),f%3);
            }else if(type==='自习室'){
              for(const u of [2.313,b-2.313])table(q,X(u),z,f%3);
            }else{
              for(const u of [2.313,b-2.313]){
                item(q,'bench',X(u),Z(finish+1.11),2.581,1.27,s);
                item(q,'print',X(u),Z(start-1.345),1.62,.854,f%3);
              }
            }
          }
        }
        function endWindows(q){
          const spacing=(south?18.648:17.242)/5;
          for(let k=0;k<5;k++){
            const mid=(south?-62.668:-136.699)+s*(k-2)*spacing,broad=k===0||k===4;
            const w=broad?spacing-.62:spacing/2;
            const lo=Math.max(q.z0+.156,mid-w/2),hi=Math.min(q.z1-.156,mid+w/2);
            if(hi-lo>.56)bay(q,flank,(lo+hi)/2,hi-lo,X(end+.395),y+(broad?.629:.702),y+(broad?3.084:2.823),broad?3:2,true);
          }
        }
        endWindows(hall);
      }
    }
  }
}

function reading({room,wing,door,link,bay,item,table}){
  const t=tower('library',0);
  const {edge,line,end}=libraryEast,west=library.x+archive.east;
  // Ground-floor pockets beside the original east stair. Keep the headroom
  // over its two flights and the landing free.
  const lobby=wing('library','一层东门两侧',.499,3.91,1);
  const seat=room(lobby,'候读区',-111.52,-106.12,97.14,101.27);
  door(seat,'z0',-108.772,2.203);
  item(seat,'bench',-108.681,100.259,2.581,1.27,-1);
  bay(seat,'z1',-110.303,1.977,102.36,1.29,3.52);
  const alcove=room(lobby,'展柜',-120.672,-114.2,95.51,98.59);
  door(alcove,'z0',-117.538,2.204);
  door(alcove,'x0',97.036,1.955);
  item(alcove,'book',-115.899,97.448,2.115,.9);
  for(let level=2;level<=4;level++){
    const y=t.heights[level-2],top=[7.988,11.839,15.623][level-2];
    const group=wing('library',level+'F 东翼',y,top,level);
    const east=room(group,'东翼长廊',west,edge,89.15,line);
    door(east,'z1',t.center,t.opening,'stair');
    for(const x of [-113.921,-104.543])bay(east,'z0',x,2.956,88.493,y+.819,y+2.903);
    bay(east,'x1',92.215,4.16,-97.905,y+.765,y+2.965,3);
    const nook=room(group,'窗边书角',t.bounds.x1,edge,line,end);
    link(nook,'z0',east,(nook.x0+edge)/2,2.201);
    bay(nook,'z1',-102.566,2.041,102.36,y+.796,y+2.929);
    bay(nook,'x1',98.616,3.947,-97.905,y+.856,y+2.93);
    item(nook,'bench',(nook.x0+edge)/2,100.248,2.581,1.27,-1);
    const extra=room(group,level===2?'书架区':'研读区',level===2?-111.52:west,t.bounds.x0,line,end);
    link(extra,'z0',east,(extra.x0+extra.x1)/2,2.019);
    if(level>2)for(const x of [-116.586,-113.686,-110.776]){
      bay(extra,'z1',x,2.041,102.36,y+.796,y+2.929);
    }
    if(level===2){
      door(east,'x0',library.z+archive.eastDoor.z,archive.eastDoor.w,'old','开架书库');
      item(extra,'shelf',(extra.x0+extra.x1)/2,100.443,2.386,.548);
      continue;
    }
    for(const x of [-116.721,-111.257])table(extra,x,98.781,level%3);
    const stacks=wing('library',level+'F 书库与西翼',y,top,level);
    const north=room(stacks,'开架书库',-155.32,west,89.15,101.46);
    link(north,'x1',east,92.316,2.527);
    link(north,'x1',extra,99.028,2.17);
    for(const x of [-151.48,-142.086,-132.702,-123.306])bay(north,'z0',x,2.961,88.492,y+.809,y+2.9);
    for(const x of [-134.656,-130.72])bay(north,'z1',x,3.47,101.831,y+.809,y+2.9);
    for(const x of [-152.029,-147.1,-142.171,-137.242,-132.313,-127.384,-122.455])
      for(const z of [91.684,98.021])if(x!==-147.1||z<96)item(north,'shelf',x,z,3.31,.558);
    const passage=room(stacks,'西翼连廊',-147.725,-145.852,101.46,103.951);
    link(north,'z1',passage,-146.789,1.818,'西翼阅览区');
    const westWing=room(stacks,'安静阅览区',-155.32,-140.39,103.951,134.325);
    link(westWing,'z0',passage,-146.789,1.818,'开架书库');
    for(const z of [106.212,110.147,115.601,119.433,123.396,128.597])
      bay(westWing,'x0',z,3.054,-155.862,y+.76,y+2.911);
    for(const z of [108.181,113.383])bay(westWing,'x1',z,2.936,-139.79,y+.798,y+2.867);
    for(const x of [-152.679,-148.058,-143.12])for(const z of [107.671,113.989,120.294,126.606,131.82])
      table(westWing,x,z,level%3);
    const south=room(stacks,level===3?'资料室':'专题阅览区',-140.39,-131.108,117.642,134.325);
    for(const z of [119.927,128.615])link(westWing,'x1',south,z,2.32);
    for(const z of [119.96,123.944,127.928,131.912]){
      if(level===3)item(south,'shelf',-135.779,z,3.834,.565);
      else table(south,-135.779,z,1);
    }
    // The south rotunda is a high volume. The return stops at its north
    // tangent rather than spanning the curved glass with a fictitious floor.
    const gallery=room(stacks,'天井东廊',-126.134,-119.285,101.46,122.185);
    link(north,'z1',gallery,-121.978,2.303);
    for(const z of [105.826,112.317]){
      bay(gallery,'x0',z,4.942,-126.649,y+.852,y+2.925,4);
      bay(gallery,'x1',z,4.63,-118.812,y+.902,y+2.903,4);
    }
    const returnRoom=room(stacks,'南廊',-131.108,-126.134,117.642,122.185);
    link(south,'x1',returnRoom,119.811,2.173);
    link(returnRoom,'x1',gallery,119.811,2.173);
  }
}

export function addStoreys(api){
  api.cuts.push(...shaftCuts);
  academic(api);
  residences(api);
  reading(api);
}
