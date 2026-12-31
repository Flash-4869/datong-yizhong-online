// Upper storeys are visible through their windows long before the visitor
// reaches a stair. Keep simple partitions, clear panes and window divisions
// in two instanced draws per wing. Full furniture is built on approach.
import * as T from './three.js';

let cube,solid,glass;
export function distantWing(group){
  cube??=new T.BoxGeometry();
  solid??=new T.MeshLambertMaterial();
  glass??=new T.MeshStandardMaterial({color:0x8eabb6,metalness:.19,roughness:.22,
    transparent:true,opacity:.28,depthWrite:false,side:T.DoubleSide});
  const shell=new T.Group();
  shell.name=group.name+' · 外窗远景';
  shell.position.y=group.y;
  const walls=[],panes=[];
  for(const r of group.rooms){
    const {x0,x1,z0,z1,items,bays}=r,h=r.roof-r.y;
    const x=(x0+x1)/2,z=(z0+z1)/2;
    walls.push([0xb8b4ab,x,-.078,z,x1-x0,.156,z1-z0],[0xc5c1b9,x,h,z,x1-x0,.1,z1-z0]);
    for(const side of ['x0','x1','z0','z1']){
      const along=side[0]==='x',line=r[side],u=along?'z':'x';
      const block=(color,a,b,y,height,v=line,d=.105)=>{
        if(b-a<.003||height<.003)return;
        const shape=along?[v,y,(a+b)/2,d,height,b-a]:[(a+b)/2,y,v,b-a,height,d];
        (color===null?panes:walls).push([color,...shape]);
      };
      const openings=bays.filter(b=>b.side===side).concat(r.doors.filter(d=>d.side===side)
        .map(d=>({u:d.at,width:d.width,hi:2.46,lo:0})));
      let left=r[u+0];
      for(const {u:mid,width,face,lo,hi,columns,grille} of openings.sort((a,b)=>a.u-b.u)){
        const a=mid-width/2,b=mid+width/2;
        block(0xded8c9,left,a,h/2,h);
        block(0xb9b5a6,a,b,lo/2,lo);
        block(0xf0e9da,a,b,(hi+h)/2,h-hi);
        left=b;
        if(face==null)continue;
        block(null,a,b,(lo+hi)/2,hi-lo,face,.011);
        if(grille)continue;
        for(let j=0;j<=columns;j++){
          const pos=a+width*j/columns;
          block(0x465659,pos-.03,pos+.03,(lo+hi)/2,hi-lo,face,.08);
        }
        block(0x465659,a,b,hi-.57,.051,face,.08);
      }
      block(0xded8c9,left,r[u+1],h/2,h);
    }
    for(const {x,z,kind,w,d} of items){
      const tall=kind==='shelf'||kind==='bunk';
      walls.push([tall?0x805c46:0xb3926b,x,tall?.919:.592,z,w,tall?1.838:.393,d]);
    }
  }
  const color=new T.Color(),matrix=new T.Matrix4();
  for(const parts of [walls,panes])if(parts.length){
    const mesh=new T.InstancedMesh(cube,parts===walls?solid:glass,parts.length);
    parts.forEach(([tint,x,y,z,w,h,d],i)=>{
      mesh.setMatrixAt(i,matrix.makeScale(w,h,d).setPosition(x,y,z));
      if(tint!==null)mesh.setColorAt(i,color.setHex(tint));
    });
    shell.add(mesh);
  }
  return shell;
}
