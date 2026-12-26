// Shared equipment and signs in the same metre grid as the campus.
import {bicycleBuilder} from './cycles.js?v=30';
import * as T from './three.js';
import {shelter,inShelter,tennisCourts} from './landmarks.js?v=11';
import {benches,gardenObstacle} from './layout.js?v=11';

const {x:cx,z:cz,w,d}=shelter;
const bays=10,span=w/bays;
const rows=[-8,-4,4,8];
const steel=0x405766,aluminium=0xbacace,ink=0x253540;
const signs=[
  ['自行车棚',cx-2*span,cz+d/2+.25,-.5],
  ['图书馆',-113.5,135.4,1.27],
  ['学生食堂',-99.85,-6.25,1.66],
  ['宿舍南楼',-121.65,-77.24,2.89],
  ['宿舍北楼',-134,-122.65,-.28]
];
export function onCourt(x,z){
  return Math.abs(z+141)<16&&tennisCourts.some(mid=>Math.abs(x-mid)<7.9);
}
export function occupied(x,z,simple=true){
  if(gardenObstacle(x,z))return true;
  if(Math.abs(z+141)<.37&&tennisCourts.some(mid=>Math.abs(x-mid)<6.57))return true;
  if(inShelter(x,z)){
    // Each arch has a group of racks. Leave aisles between them and
    // across the middle of the shelter, except for the roof supports.
    const dx=Math.abs(x-cx),dz=Math.abs(z-cz);
    const post=Math.abs(dx-Math.round(dx/span)*span);
    if(post<.4&&(dz<.4||Math.abs(dz-d/2)<.4))return true;
    if(dx<w/2&&post>span/2-2.62&&rows.some(offset=>Math.abs(z-cz-offset)<1.3))return true;
  }
  if(Math.hypot(x+129,z+102)<6.26)return true;
  for(const [name,sx,sz,yaw] of signs){
    if(!simple&&name==='图书馆')continue;
    const dx=x-sx,dz=z-sz;
    if(Math.abs(dx)>2||Math.abs(dz)>2)continue;
    const s=Math.sin(yaw),c=Math.cos(yaw);
    if(Math.abs(dx*c-dz*s)<1.7&&Math.abs(dx*s+dz*c)<.39)return true;
  }
  return false;
}

// Reuse one mesh per shape. Everything is static, including wheels and spokes.
function kit(root,simple){
  const items=new Map(),node=new T.Object3D();
  const box=new T.BoxGeometry(),tyre=new T.TorusGeometry(.32,.029,5,simple?14:24);
  const detailed=simple?null:bicycleBuilder(part,tyre);
  function part(color,x,y,z,w,h,d,rx=0,ry=0,rz=0,shape=box){
    node.position.set(x,y,z);node.scale.set(w,h,d);
    if(rx?.isQuaternion)node.quaternion.copy(rx);else node.rotation.set(rx,ry,rz,'YXZ');
    node.updateMatrix();
    if(!items.has(shape))items.set(shape,[]);
    items.get(shape).push([node.matrix.clone(),color]);
  }
  function bike(x,z,facing,color,basket,n){
    if(detailed)return detailed(x,z,facing,color,basket,n);
    // The frame lies in a vertical plane. Rear axle at -0.52, front at +0.52.
    const add=(c,y,t,w,h,d,a=0)=>part(c,x,.12+y,z+facing*t,w,h,d,a*facing);
    function tube(c,a,b,r=.044){
      const dy=b[0]-a[0],dt=b[1]-a[1];
      add(c,(a[0]+b[0])/2,(a[1]+b[1])/2,r,Math.hypot(dy,dt)+.02,r,Math.atan2(dt,dy));
    }
    const rear=[.35,-.52],crank=[.33,-.06],seat=[.82,-.19],stem=[.84,.38];
    for(const t of [-.52,.52]){
      part(ink,x,.47,z+facing*t,1,1,1,0,Math.PI/2,0,tyre);

    }
    for(const [a,b] of [[rear,crank],[rear,seat],[crank,seat],[crank,stem],
      [basket?[.55,-.12]:seat,stem],[stem,[.35,.52]]])tube(color,a,b);
    add(steel,.92,.37,.043,.25,.04);
    add(ink,1.04,.36,.54,.035,.045);
    add(ink,.91,-.21,.16,.08,.29);

    if(basket){
      add(steel,.81,.57,.34,.04,.27);
      for(const y of [.87,.98])add(steel,y,.57,.35,.025,.29);
      for(const i of [-1,1])part(steel,x+i*.15,1.02,z+facing*.7,.025,.17,.028);
    }
  }
  function finish(){
    for(const [shape,list]of items){
      const paint=simple?new T.MeshLambertMaterial():new T.MeshStandardMaterial({roughness:.61,metalness:.16});
      const mesh=new T.InstancedMesh(shape,paint,list.length);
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
  for(const [x,z,a] of benches){
    const add=(color,dx,y,dz,w,h,d)=>part(color,x+dx*Math.cos(a)+dz*Math.sin(a),y,
      z-dx*Math.sin(a)+dz*Math.cos(a),w,h,d,0,a);
    for(const dx of [-.9,.9]){
      add(steel,dx,.25,0,.13,.49,.51);
      add(steel,dx,.65,-.29,.08,.64,.08);
    }
    for(const dz of [-.2,0,.2])add(0xae7044,0,.51,dz,2.38,.09,.18);
    for(const y of [.72,.905])add(0xa4643d,0,y,-.23,2.38,.15,.065);
  }
  // Short rows of painted bays on the east side of the canteen and library.
  for(const [left,z,count] of [[-102.7,-39,7],[-102.7,-3,7],[-115.6,105,6],[-103.2,105,10]]){
    if(!simple&&left===-115.6)continue;
    const paint=(x,y,w,d)=>part(0xfff9e4,x,.03,y,w,.019,d);
    for(let i=0;i<=count;i++)paint(left+2.44,z+2.5*i,4.88,.12);
    paint(left,z+1.25*count,.12,2.5*count);
  }
  // The white roof already exists in both models. Only fit out its bays.
  const tones=[0xd5744e,0x257f91,0x426ac4,0xf2c052,0x678691,0xa4404e,0xe8ddbd,0x4c7166];
  for(let bay=0;bay<bays;bay++){
    const mid=cx-w/2+(bay+.5)*span;
    for(const [row,offset] of rows.entries()){
      const side=Math.sign(offset),z=cz+offset;
      part(0x8e9d9b,mid,.08,z,4.65,.08,2.1);
      part(0xf3e6b1,mid,.13,z-side*1.01,4.65,.02,.08);
      const rail=z+side*(simple?.78:1.011);
      part(aluminium,mid,.4,rail,4.6,.065,.08);
      for(let i=0;i<5;i++){
        const x=mid+(i-2)*.91;
        part(aluminium,x,.27,simple?z+side*.77:rail,.047,.3,.05);
        if(!simple){
          for(const s of [-1,1]){
            const u=x+s*.103;
            part(steel,u,.254,z+side*.663,.024,.296,.024);
            part(steel,u,.4,z+side*.835,.023,.024,.351);
            part(ink,u,.138,z+side*.686,.085,.029,.123);
          }
          part(0xe4d194,x,.126,z-side*.876,.334,.01,.028);
          part(ink,x,.13,z+side*.99,.13,.02,.118);
        }
        const n=bay*17+row*7+i*13;
        if(n%11<6)continue;
        bike(x,z+n%3*.055,-side,tones[n%tones.length],n%3===1,n);
      }
    }
  }
  for(const sign of signs)if(simple||sign[0]!=='图书馆')wayfinding(root,part,...sign);
  finish();
}
