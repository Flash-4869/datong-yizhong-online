// Shared overlays in the same metre grid as the campus. The bike shelter is a
// provisional reconstruction, separate from the white table-tennis pavilion.
import * as T from './three.js';
import {shelter,pavilion,tennisCourts} from './landmarks.js?v=6';

const {x:cx,z:cz,w,d}=shelter;
const steel=0x405766,aluminium=0xbacace,teal=0x246975,ink=0x253540;
const signs=[
  ['自行车棚',-54,-144.6,-.42],
  ['图书馆',-113.5,135.4,1.27],
  ['学生食堂',-99.85,-6.25,1.66],
  ['宿舍南楼',-121.65,-77.24,2.89],
  ['宿舍北楼',-134,-122.65,-.28]
];
export function inShelter(x,z){
  return Math.abs(x-cx)<w/2+1&&Math.abs(z-cz)<d/2+1.2;
}
export function onCourt(x,z){
  return Math.abs(z+141)<16&&tennisCourts.some(mid=>Math.abs(x-mid)<7.9);
}
export function occupied(x,z){
  if(Math.abs(z+141)<.37&&tennisCourts.some(mid=>Math.abs(x-mid)<6.57))return true;
  if(inShelter(x,z)){
    const dx=Math.abs(x-cx),dz=Math.abs(z-cz);
    // Keep the central aisle and the two entrances clear.
    if(dx<15.25&&dz>1.04&&dz<3.6)return true;
  }
  if(Math.hypot(x+129,z+102)<6.26)return true;
  for(const [,sx,sz,yaw] of signs){
    const dx=x-sx,dz=z-sz;
    if(Math.abs(dx)>2||Math.abs(dz)>2)continue;
    const s=Math.sin(yaw),c=Math.cos(yaw);
    if(Math.abs(dx*c-dz*s)<1.7&&Math.abs(dx*s+dz*c)<.39)return true;
  }
  if(Math.abs(x-pavilion.x)<33.1&&Math.abs(z-pavilion.z)<11.3){
    const bay=Math.abs((x-pavilion.x+33.1)%6.62-3.31);
    const row=Math.abs((z-pavilion.z+10.44)%5.22-2.61);
    return bay<1.1&&row<1.72||bay>2.95&&Math.abs((z-pavilion.z+15)%10-5)<.38;
  }
  return false;
}

// Reuse one mesh per shape. Everything is static, including wheels and spokes.
function kit(root,simple){
  const items=new Map(),node=new T.Object3D();
  const box=new T.BoxGeometry(),tyre=new T.TorusGeometry(.32,.029,5,simple?14:24);
  const rim=new T.TorusGeometry(.288,.012,4,24);
  function part(color,x,y,z,w,h,d,rx=0,ry=0,rz=0,shape=box){
    node.position.set(x,y,z);node.scale.set(w,h,d);node.rotation.set(rx,ry,rz,'YXZ');
    node.updateMatrix();
    if(!items.has(shape))items.set(shape,[]);
    items.get(shape).push([node.matrix.clone(),color]);
  }
  function bike(x,z,facing,color,basket){
    // The frame lies in a vertical plane. Rear axle at -0.52, front at +0.52.
    const add=(c,y,t,w,h,d,a=0)=>part(c,x,.12+y,z+facing*t,w,h,d,a*facing);
    function tube(c,a,b,r=.044){
      const dy=b[0]-a[0],dt=b[1]-a[1];
      add(c,(a[0]+b[0])/2,(a[1]+b[1])/2,r,Math.hypot(dy,dt)+.02,r,Math.atan2(dt,dy));
    }
    const rear=[.35,-.52],crank=[.33,-.06],seat=[.82,-.19],stem=[.84,.38];
    for(const t of [-.52,.52]){
      part(ink,x,.47,z+facing*t,1,1,1,0,Math.PI/2,0,tyre);
      if(!simple){
        part(aluminium,x,.47,z+facing*t,1,1,1,0,Math.PI/2,0,rim);
        for(let j=0;j<7;j++)add(aluminium,.35,t,.012,.58,.012,j*Math.PI/7);
      }
    }
    for(const [a,b] of [[rear,crank],[rear,seat],[crank,seat],[crank,stem],
      [basket?[.55,-.12]:seat,stem],[stem,[.35,.52]]])tube(color,a,b);
    add(steel,.92,.37,.043,.25,.04);
    add(ink,1.04,.36,.54,.035,.045);
    add(ink,.91,-.21,.16,.08,.29);
    if(!simple){
      add(steel,.73,-.57,.16,.025,.42);
      add(ink,.32,-.06,.27,.067,.08);
      add(aluminium,.51,-.51,.032,.47,.032);
      add(0xeb7550,.74,-.78,.1,.065,.03);
    }
    if(basket){
      add(steel,.81,.57,.34,.04,.27);
      for(const y of [.87,.98])add(steel,y,.57,.35,.025,.29);
      for(const i of [-1,1])part(steel,x+i*.15,1.02,z+facing*.7,.025,.17,.028);
    }
  }
  function finish(){
    for(const [shape,list]of items){
      const mesh=new T.InstancedMesh(shape,new T.MeshLambertMaterial(),list.length);
      list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c))});
      mesh.receiveShadow=mesh.castShadow=true;
      root.add(mesh);
    }
  }
  return {part,bike,finish};
}

function wayfinding(root,part,title,x,z,yaw){
  const canvas=document.createElement('canvas');
  canvas.width=896;canvas.height=352;
  const c=canvas.getContext('2d');
  c.fillStyle='#19445a';c.fillRect(0,0,896,352);
  c.fillStyle='#ffda8c';c.fillRect(0,0,12,352);
  c.font='bold 122px "Noto Serif CJK SC",serif';c.fillText(title,286,182);
  c.font='46px "Noto Sans CJK SC",sans-serif';c.fillText('大同一中　校园导览',292,273);
  c.lineWidth=10;c.lineJoin='round';c.lineCap='round';c.strokeStyle='#ffda8c';
  const pictogram={
    图书馆:'M64 103Q118 88 155 121Q196 88 246 103V236Q192 224 155 255Q114 222 64 236ZM155 122V254M90 138L127 148M90 168L127 178',
    自行车棚:'M139 205a41 41 0 1 0-82 0a41 41 0 1 0 82 0M259 205a41 41 0 1 0-82 0a41 41 0 1 0 82 0M98 205L135 146H202L157 205H98M157 205L126 121H106M218 205L192 99H222',
    学生食堂:'M63 158H246Q225 239 155 239Q85 239 63 158ZM115 249H195M108 129Q124 112 108 96M154 129Q170 112 154 88M200 129Q216 112 200 96',
    宿舍:'M60 246H248M82 246V86H226V246M134 245V199H174V245M112 120H132M176 120H196M112 160H132M176 160H196'
  };
  c.stroke(new Path2D(pictogram[title]||pictogram.宿舍));
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const board=new T.Mesh(new T.PlaneGeometry(2.8,1.1),new T.MeshBasicMaterial({map}));
  board.position.set(x+.07*Math.sin(yaw),1.46,z+.07*Math.cos(yaw));board.rotation.y=yaw;
  root.add(board);
  part(steel,x,1.46,z,2.85,1.15,.125,0,yaw);
  for(const s of [-1,1])part(steel,x+s*Math.cos(yaw),.48,z-s*Math.sin(yaw),.08,.96,.08,0,yaw);
}

export function addFacilities(root,simple){
  const {part,bike,finish}=kit(root,simple);
  part(0xbfc3b8,cx,.04,cz,w+1,.16,d+1.1);
  const tones=[0xd5744e,0x257f91,0x426ac4,0xf2c052,0x678691,0xa4404e,0xe8ddbd,0x4c7166];
  for(const side of [-1,1]){
    const z=cz+side*2.32;
    part(0x8e9d9b,cx,.13,z,w-.2,.025,2.26);
    part(0xf3e6b1,cx,.14,z-side*1.15,w,.02,.08);
    part(aluminium,cx,.4,z+side*.78,w,.065,.08);
    for(let i=0;i<32;i++){
      const x=cx+(i-15.5)*.9;
      part(aluminium,x,.27,z+side*.77,.047,.3,.05);
      if((i*13+side*3+7)%9<3||Math.abs(x+54)<1.5)continue;
      bike(x,z+(i%3)*.068,-side,tones[(i*5+side+4)%tones.length],i%3===1);
    }
    part(steel,cx,2.66,cz+side*3.32,w+.2,.19,.12);
    part(teal,cx,2.76,cz+side*3.51,w+.3,.18,.12);
  }
  // Sectional barrel roof with light purlins. Different profile and colour
  // from the ten much taller, white north-south vaults next door.
  const segments=simple?8:18;
  for(let i=0;i<segments;i++){
    const a=(i+.5-segments/2)*.78/segments;
    const z=cz+9.2*Math.sin(a),y=2.79+9.2*(Math.cos(a)-Math.cos(.39));
    part(i%2?0x80b7ba:0x74aeb7,cx,y,z,w+.24,.09,7.2/segments+.035,a);
    for(let j=-3;j<=3;j++)part(0xc0d5d2,cx+j*5,y,z,.093,.18,7.2/segments+.035,a);
  }
  for(let j=-3;j<=3;j++){
    const x=cx+5*j;
    for(const s of [-1,1]){
      part(steel,x,1.45,cz+s*3.27,.13,2.72,.13);
      part(0x879496,x,.29,cz+s*3.27,.31,.44,.31);
      part(steel,x,2.53,cz+s*2.87,.085,1.18,.09,-s*.81);
    }
    part(steel,x,2.71,cz,.14,.13,6.77);
  }
  for(const sign of signs)wayfinding(root,part,...sign);
  finish();
}
