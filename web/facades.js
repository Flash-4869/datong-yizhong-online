import {library as lib,libraryStair,centre,rotunda} from './buildings/library.js?v=47';
// Measurements are offsets from the four exported walls, in metres.
// See docs/fieldwork.md for the photographs and the limits of each inference.
import * as T from './three.js';
import {diningShell as dining,southFront,westGate} from './dining-plan.js?v=47';
import {diningFaces} from './dining-shell.js?v=47';
import {stoneMaterial} from './stonework.js?v=37';
import {avenue as street} from './avenue.js?v=37';
import {avenueTrees,avenueLamps,streetObstacle} from './street-layout.js?v=30';
import {insideLining} from './ground-linings.js?v=47';
import {foyers} from './entry-layout.js?v=47';
import {commonsHeight,commonsPath} from './commons-layout.js?v=47';
import {separate} from './surfaces.js?v=47';
import {standBanks,standAisles,standPath,standHeight,inStands} from './field-plan.js?v=47';

const white=0xe0dfd6, zinc=0xbfc1ba, oxide=0x6a463b, ink=0x302e2c, iron=0x545454;
const jamb=0x5b5658, sill=0xc4bfb5, dark=0x262831;
const south={x:-127.75,z:-62.668,w:55.454,d:18.648,sign:-1};
const north={x:-127.55,z:-136.699,w:54.59,d:17.242,sign:1};

const residences=[south,north];
export {standBanks,standAisles};

// A continuous incline through the tread centres keeps the viewer's head level
// between steps. Saved views retain their usual eye height above the ground.
export function floorHeight(x,z){
  const floor=commonsHeight(x,z);
  if(floor!==undefined)return floor;
  if(inStands(x,z))return standHeight(x,z);
  if(x> -119&&x<libraryStair.foot&&Math.abs(z-lib.z)<libraryStair.half+.05){
    return Math.min(lib.y,(libraryStair.foot-x)*lib.y/libraryStair.run);
  }
  return 0;
}

// Merge contiguous rooms into roof spans instead of testing every partition
// in both the particle and snow shaders. Each row is x0, x1, z0, z1, top.
export const publicRoofs=[
  // Rear school and corridor, including both landing turns.
  [-23.11,-3.19,18.34,54.494,8.59],[-75.56,49.22,17.45,35.49,20.01],
  [-76.16,49.86,23.41,28.85,4.22],
  // Two science wings, their end approaches and the narrow glazed link.
  [-75.56,49.22,-63.28,-45.39,20.01],[-76.16,49.86,-56.78,-51.29,4.22],
  [-72.59,46.24,-98.59,-80.65,20.01],[-73.18,46.9,-92.67,-87.19,4.22],
  [-22.98,-3.32,-81.22,-63.94,4.22],[-24.76,-1.54,-64.1,-62.69,4.22],
  // The three library stairs surround a genuinely open court.
  [-155.96,-97.55,88.38,101.93,16.12],[-126.2,-118.6,101.44,125.9,16.12],
  [-155.96,-139.8,103.45,134.99,16.12],[-140.45,-126.056,117.58,134.99,16.12],
  [-147.81,-145.77,101.4,104.01,16.12],
  [-38,-31.84,136.96,143.04,4.15],[.14,6.29,136.96,143.04,4.15],
  // Residence foyers and their two returns.
  [-155.26,-100.24,-72.01,-53.29,18.01],[-154.63,-100.47,-145.44,-127.94,18.01],
  [-134.29,-121.21,-73.16,-71.92,4.1],[-134.09,-121.01,-128.11,-126.91,4.1],
  // Arena and southeast galleries. The courtyards stay exposed.
  [73.19,77.61,29.84,34.16,14.92],[119.19,123.61,29.84,34.16,14.92],
  [73.22,122.71,32.42,70.83,12.58],[80.09,85.04,66.28,73.34,4.1],
  [81.51,93.52,71.46,81.83,4.1],[87.45,93.52,77.09,84.71,4.1],
  [93.37,127.49,71.46,84.71,4.1],[87.44,127.49,84.57,102.07,4.1],
  [81.29,87.81,91.6,101.75,4.1],[95.412,125.61,133.81,139.28,4.1],
  [108.77,112.81,101.59,133.98,4.1],[101.54,125.42,103.05,130.87,4.1]
];

// The baked exposure texture predates these roofs.
export const entranceCover=`
  bool underNewRoof(vec3 p){
    ${publicRoofs.map(row=>{
      const [a,b,c,d,y]=row.map(n=>n.toFixed(3));
      return 'if(p.y<'+y+' && p.x>'+a+' && p.x<'+b+' && p.z>'+c+' && p.z<'+d+')return true;';
    }).join('\n')}
    if(p.y<11.6 && abs(p.x+130.)<25.79 && abs(p.z+13.098)<29.2)return true;
    if(p.y<4.26 && abs(p.x+130.)<5.04 && p.z>16.10 && p.z<18.85)return true;
    if(p.y<8.9&&distance(p.xz,vec2(${centre.x.toFixed(4)},${centre.z.toFixed(4)}))<${(rotunda.r+.38).toFixed(4)})return true;
    if(p.y<5.51 && p.x> -125.21 && p.x< -103.26 && abs(p.z+13.098)<12.4)return true;
    if(p.y<9.81 && abs(p.x+13.15)<7.38 && p.z> -46.52 && p.z< -42.53)return true;
    if(p.y<8.38 && abs(p.z-110.2)<5.7 && p.x> -119. && p.x< -114.71)return true;
    float u=p.z-51.65;
    if(p.x>67.78 && p.x<74.2 && abs(u)<10.5 && p.y<12.14-.0108*u*u)return true;
    if(p.x> -104.22 && p.x< -99.45 && abs(p.z+13.098)<5.26 && p.y<11.51)return true;
    if(p.y>=4.22)return false;
    ${foyers.map(r=>{
      const a=r.c?r.depth:r.width,b=r.c?r.width:r.depth;
      const x=r.x-r.c*r.depth/2+r.s*r.offset,z=r.z+r.s*r.depth/2+r.c*r.offset;
      return 'if(abs(p.x-('+x.toFixed(3)+'))<'+(a/2).toFixed(3)+' && abs(p.z-('+z.toFixed(3)+'))<'+(b/2).toFixed(3)+')return true;';
    }).join('\n')}
    return (abs(p.x+127.75)<5.96 && p.z> -76.08 && p.z< -71.99)
        || (abs(p.x+127.55)<5.96 && p.z> -128.08 && p.z< -123.99);
  }
`;
export const libraryTrees=[[-104.63,117.76],[-100.94,103.94]];
const flowerTiers=[[72.15,2.98],[71.21,3.44],[70.26,3.90],[69.32,4.37]];
export const extraPlants=[
  ...libraryTrees.map(([x,z])=>['broad',x,.078,z,7.38,10.32]),
  ...avenueTrees.map((z,i)=>[i%3?'broad':'tree',-97.54,.075,z,7.66+i%3*.41,9.41+i%2*.75]),
  ...flowerTiers.flatMap(([z,y],r)=>Array.from({length:11},(_,i)=>[
    (i+r)%4?'shrub':'red',-13.15+.61*(i-5),y+.225,z,.784,.49+.11*(i%2)
  ]))
];

// Remove the generic bands of classroom windows, leaving the textured brick
// shells, steps, plinths, drains and roof plant in place. Only index buffers
// change. The AO values in vertex-light.png still address the same vertices.
export function prepareFacades(root){
  const fittings=new Set(['frame','concrete','window','ivory','cladding','steelblue','blackstone',
    '#7a8587','#687780','#7e8f94','silver']);
  let glass,road,brick;
  root.traverse(mesh=>{
    // The two old rectangular seat parts have materials shared by other
    // equipment. Keep their fixings and only replace the three banks of seats.
    if(mesh.isMesh&&['#467e95','#3f7293'].includes(mesh.material.name)){
      separate(mesh,({x,y,z})=>x>67.7&&x<72&&z> -84.4&&z< -56.8&&y>.5&&y<2.45);
      return;
    }
    if(mesh.isMesh&&mesh.material.name==='road')road=mesh.material;
    // The old lawn edge cuts through the new pavement and tree grates.
    // Preserve the shared vertices so the baked occlusion stream stays aligned.
    if(mesh.isMesh&&mesh.material.name==='stone'){
      separate(mesh,({x,y,z})=>x> -96.61&&x< -96.39&&y<.16&&z>25.87&&z<81.13);
    }
    if(mesh.isMesh&&mesh.material.name==='schoolbrick')brick=mesh.material;
    if(!mesh.isMesh||!(fittings.has(mesh.material.name)||
      ['metal','stone','darkstone','lightstone','window2','window3'].includes(mesh.material.name)))return;
    const name=mesh.material.name;
    if(name==='window')glass=mesh.material;
    separate(mesh,({x,y,z})=>{
      // Remove the old drum, ground-level canopy, and the east glazing of the
      // link. Keep the original solid walls of the north and west wings.
      if(x< -112.8&&x> -133&&z>101.77&&z<140.61&&y<16.98){
        if(name==='silver'&&x> -116.3&&z>128&&z<134&&y<3.6)return true;
        if(Math.hypot(x-centre.x,z-centre.z)<rotunda.r+2.59)return true;
        if(x> -125.1&&x< -118.31&&z<127.14&&y<13)return true;
      }
      if(!fittings.has(name))return false;
      if(name==='silver'&&Math.abs(x+13.15)<6.79&&z> -47.73&&z< -43.35&&y<4.16)return true;
      // The old sloping handrails cross the middle of the stair runs.
      // Preserve only the original seat pedestals inside the three blocks.
      if(name==='silver'&&inStands(x,z)&&y<3.01){
        return x<67.85||!standBanks.some(mid=>Math.abs(z-mid)<3.8);
      }
      if(x>70.35&&x<74.29&&z>32.27&&z<71.14&&y>=0&&y<12.65){
        // The tower on the NW corner and the return wall face north.
        if(name==='silver')return Math.abs(z-51.65)<5.78&&y<6;
        if(name==='blackstone')return y>3;
        return true;
      }
      if(x< -156.4||x> -98.9||z>16.72||z< -146||y<-.03)return false;
      const hall=z>=-42.93;
      if(!hall&&!(z>=-76.3&&z<=-52.72||z<=-123.7))return false;
      // Move the single downpipe crossing the centre of the new doorway.
      if(name==='silver'&&Math.abs(x-dining.x)<4.46&&Math.abs(z-southFront)<.5)return true;
      if(y>(hall?11.9:17.7))return false;
      if(name==='blackstone')return y>2.95;
      // Silver drain pipes have feet at ground level. Only the canopy grid
      // and door furniture at the three entrances need to be removed.
      if(name==='silver')return hall?x>-104.3&&Math.abs(z-dining.z)<5.6:
        Math.abs(x-south.x)<5.8&&(z>-76.3&&z<-71.86||z< -123.7&&z>-128.22);
      return name!=='concrete'||y>.51||x>-105&&hall||!hall&&Math.abs(x-south.x)<6;
    });
  });
  return {window:glass,road,brick,stone:stoneMaterial()};
}

// One batch of outward-facing panes per building. Vertices are in campus
// coordinates so the existing reflection, blind and night shaders still work.
export function glazingBatch(group,material){
  const positions=[],indices=[],uv=[];
  function quad(a,b,c,d){
    const i=positions.length/3;
    positions.push(...a,...b,...c,...d);
    if(material.name==='schoolbrick'){
      const w=Math.hypot(b[0]-a[0],b[2]-a[2])/3;
      uv.push(0,-a[1]/3,w,-b[1]/3,w,-c[1]/3,0,-d[1]/3);
    }
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  function finish(){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    if(uv.length)geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geometry.setAttribute('siteCavity',new T.Uint8BufferAttribute(new Uint8Array(positions.length/3).fill(190),1,true));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const mesh=new T.Mesh(geometry,material);
    mesh.receiveShadow=true;
    mesh.name=group.name+(uv.length?' · 砖墙':' · 玻璃');
    if(uv.length)mesh.castShadow=true;
    group.add(mesh);
  }
  return {quad,finish};
}

export function skylight(group,linkPane=false){
  const material=new T.MeshStandardMaterial({
    color:0x94b6bd,roughness:.26,metalness:.16,side:T.DoubleSide,
    transparent:true,opacity:.32,depthWrite:false
  });
  material.userData.linkPane=linkPane;
  return glazingBatch(group,material);
}

// Local coordinates are left to right as seen from outside, height and
// projection out of the wall. Rotating these axes keeps opposite faces mirrored.
export function facade(kit,glass,x,z,angle=0){
  const s=Math.sin(angle),c=Math.cos(angle);
  const pt=(u,y,v)=>[x+c*u+s*v,y,z-s*u+c*v];
  const block=(colour,u,y,v,w,h,d)=>kit.box(colour,...pt(u,y,v),w,h,d,angle);
  const strip=(u,y,v,w,h,d)=>kit.strip(...pt(u,y,v),w,h,d,angle);
  const rod=(colour,r,a,b)=>kit.tube(colour,r,pt(...a),pt(...b));
  function pane(u,lo,hi,v,w){
    glass.quad(pt(u-w/2,lo,v),pt(u+w/2,lo,v),pt(u+w/2,hi,v),pt(u-w/2,hi,v));
  }
  function grid(u,lo,hi,v,w,n,bars,colour=oxide,t=.064){
    pane(u,lo,hi,v,w);
    grille(u,lo,hi,v,w,n,bars,colour,t);
  }
  function grille(u,lo,hi,v,w,n,bars,colour,t=.064){
    for(let i=0;i<=n;i++)block(colour,u+w*(i/n-.5),(lo+hi)/2,v+.036,t,hi-lo+.06,.108);
    for(const y of [lo,...bars,hi])block(colour,u,y,v+.032,w+t,t,.097);
  }
  return {pt,block,strip,rod,pane,grid,grille};
}

// Two levels in the dining hall report. The door photograph gives us the
// canopy section and proportions, but does not show the rear of the hall.
function canteen(kit,group,materials){
  const roof=skylight(group),glass=skylight(group,true);
  const {x,z,w}=dining;
  for(const {x:px,z:pz,angle,width,bays,name} of diningFaces){
    const face=facade(kit,glass,px,pz,angle);
    for(const {center:u,width:opening,lo,hi,kind} of bays){
      if(kind==='curtain'){
        face.grid(0,lo,hi,.64,opening,8,[7.58,9.87],oxide,.088);
        for(const s of [-1,1])face.block(white,s*5.59,8.62,-.151,1.04,5.62,.206);
        face.block(iron,0,5.87,.21,10.42,.22,1.08);
        continue;
      }
      face.grid(u,lo,hi,.145,opening,4,[lo+.93,hi-.9]);
      face.block(sill,u,lo-.12,.21,opening+.36,.17,.54);
      face.block(zinc,u,hi+.112,.14,opening+.31,.139,.41);
      for(const side of [-1,1]){
        face.block(white,u+side*(opening/2+.092),(lo+hi)/2,.155,.135,hi-lo+.11,.31);
      }
      if(kind==='stair')continue;
      // A lined return, sill and skirting, leaving the full opening clear.
      const base=lo>6?5.97:.35,top=lo>6?11.29:5.52,span=width/10;
      face.block(0xabbdb2,u,(base+lo)/2,-.137,span,lo-base,.211);
      face.block(0x4a5a54,u,base+.103,-.244,span,.184,.057);
      face.block(0xd8d8ca,u,lo-.038,-.148,opening+.194,.083,.456);
      face.block(white,u,(hi+top)/2,-.139,span,top-hi,.211);
      for(const side of [-1,1]){
        face.block(white,u+side*(opening/2+.27),(lo+hi)/2,-.141,.54,hi-lo,.223);
      }
    }
    if(name==='south'){
      for(const s of [-1,1])face.block(white,s*4.798,2.52,-.157,.72,4.43,.248);
      face.block(white,0,5.09,-.142,10.34,.88,.201);
    }
    face.block(iron,0,5.64,.125,width,.27,.3);
    face.block(sill,0,5.77,.18,width+.34,.16,.46);
    face.block(white,0,11.87,.18,width+.36,.24,.43);
  }
  // Tall central curtain wall, deep reveal and a row of glazed swing doors.
  const wall=facade(kit,glass,x+w/2,z,Math.PI/2);
  wall.block(white,0,5.36,.45,10.59,.78,1.14);
  wall.block(iron,0,4.94,.56,10.6,.09,1.21);
  // The commons kit supplies operable-width doorways and clear sidelights.
  wall.block(iron,0,2.96,.987,9.43,.105,.135);
  for(const side of [-1,1]){
    wall.block(sill,side*4.975,2.68,.522,.59,4.58,1.12);
    wall.block(jamb,side*5.29,8.51,.41,.358,6.52,.916);
    wall.block(white,side*4.21,5.64,3.29,.464,10.53,.464);
    wall.block(zinc,side*4.21,.584,3.29,.58,.44,.58);
    wall.block(iron,side*4.21,10.95,3.29,.62,.31,.61);
    wall.strip(side*3.5,4.828,1,.9,.06,.14);
  }
  for(let j=-5;j<=5;j++){
    wall.block(iron,1.052*j,11.25,2.506,.123,.316,4.93);
    if(j%2===0)wall.strip(1.052*j,11.077,2.77,.072,.044,2.85);
  }
  for(let j=0;j<=6;j++){
    wall.block(oxide,0,11.47,.81+j*.66,11.18,.186,.121);
    if(j<6)roof.quad(wall.pt(-5.26,11.518,.81+j*.66),wall.pt(-5.26,11.518,1.47+j*.66),
      wall.pt(5.26,11.518,1.47+j*.66),wall.pt(5.26,11.518,.81+j*.66));
  }
  for(const v of [1.06,3.29,4.78])wall.block(iron,0,11.026,v,11.01,.21,.21);
  roof.finish();
  glass.finish();
}

// A projecting screen is built from individual lintels and piers. Looking
// obliquely through the gaps reveals the wall in the shade behind them.
function screen(w,center,v){
  const pitch=.56,voidWidth=.307;
  w.block(0x201f23,center,2.058,v-.174,2.77,2.5,.035);
  w.block(0x585256,center,.66,v,2.8,.616,.38);
  for(let row=0;row<4;row++){
    const y=1.12+row*pitch;
    w.block(0x787477,center,y,v,2.8,pitch-voidWidth,.285);
    for(let i=-2;i<=2;i++){
      w.block(0x787477,center+i*pitch,y+pitch/2,v,pitch-voidWidth,voidWidth,.285);
    }
    for(const s of [-1,1])w.block(0x787477,center+s*1.337,y+pitch/2,v,.126,voidWidth,.285);
  }
  w.block(jamb,center,3.461,v,2.8,.58,.38);
}

function apartmentSign(group,wall,sign){
  if(typeof document==='undefined')return;
  const canvas=document.createElement('canvas');
  canvas.width=896;canvas.height=136;
  const g=canvas.getContext('2d');
  if(!g?.strokeText||!g.fillText)return;
  g.font='bold 107px "Noto Sans CJK SC",sans-serif';
  g.textAlign='center';g.lineWidth=8;g.strokeStyle='#dddcd5';g.fillStyle='#3f6ba3';
  [...'学生公寓'].forEach((c,i)=>{
    const u=144+i*202;
    g.strokeText(c,u,105);g.fillText(c,u,105);
  });
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const panel=new T.Mesh(new T.PlaneGeometry(3.75,.575),new T.MeshBasicMaterial({map,transparent:true}));
  panel.position.set(...wall.pt(0,3.245,1.317));
  if(sign<0)panel.rotation.y=Math.PI;
  group.add(panel);
}

function residence(b,kit,group,materials){
  const glass=glazingBatch(group,materials.window),{x,z,w,d,sign}=b;
  const front=facade(kit,glass,x,z+sign*d/2,sign<0?Math.PI:0);
  const back=facade(kit,glass,x,z-sign*d/2,sign>0?Math.PI:0);
  for(const [face,width,count] of [[front,w,15],[back,w,15],
    [facade(kit,glass,x-w/2,z,-Math.PI/2),d,5],[facade(kit,glass,x+w/2,z,Math.PI/2),d,5]]){
    const step=width/count;
    face.block(white,0,17.84,.18,width+.52,.252,.64);
    for(let j=-(count-1)/2;j<=(count-1)/2;j++){
      const u=j*step;
      const broad=Math.abs(j)%4===2||Math.abs(j)%4===3;
      const opening=broad?step-.62:step*.5;
      const landing=j===0&&face===front;
      const first=face===front&&Math.abs(j)<=1?1:0;
      const lower=first*3.6+.825;
      if(broad||landing){
        const top=17.77;
        for(const side of [-1,1]){
          face.block(landing?sill:white,u+side*(opening/2+.119),(top+lower)/2,.217,.28,top-lower,.453);
        }
      }
      // The outermost bay of the front elevation lights a stair, so
      // its four half-landing windows have their own sills and frames.
      if(face===front&&Math.abs(j)===7)continue;
      for(let i=first;i<5;i++){
        const y=3.6*i;
        const lo=y+(broad?.99:1.07),hi=y+(broad?3.49:3.2);
        if(face===back&&j===0&&i===0)continue; // glazed opening in the occupied apartment bay
        // All five decks supply their own clear panes from the inside.
        // Retain the original divisions and rails on the outdoor face.
        face.grille(u,lo,hi,.101,opening,broad?3:2,[hi-.64],0x654439);
        if(broad||landing){
          face.block(white,u,lo-.343,.222,opening+.47,.61,.467);
          face.block(zinc,u,lo-.043,.314,opening+.55,.104,.582);
          face.block(iron,u,lo-.704,.245,opening+.467,.091,.45);
          // Low guard rails with individual anchor plates at the jambs.
          face.rod(iron,.026,[u-opening/2,lo+.33,.357],[u+opening/2,lo+.33,.357]);
          for(const side of [-1,1])face.block(iron,u+side*(opening/2-.063),lo+.151,.346,.039,.395,.041);
        }else{
          face.block(jamb,u,lo-.165,.092,opening+.22,.31,.221);
          face.block(0xaaa69f,u,lo-.052,.169,opening+.26,.088,.289);
          face.block(ink,u,hi+.051,.088,opening+.24,.114,.199);
        }
      }
    }
  }
  for(const side of [-1,1])front.block(dark,side*3.52,2.013,.28,2.721,3.35,.582);
  front.block(iron,0,3.716,1.99,11.79,.192,4.07);
  front.block(white,0,3.987,1.971,11.93,.478,4.218);
  front.block(zinc,0,4.26,1.988,12.04,.095,4.253);
  for(const s of [-1,1]){
    screen(front,s*3.885,2.73);
    front.block(jamb,s*2.376,1.994,1.99,.353,3.277,1.88);
    front.block(sill,s*2.182,1.949,1.09,.07,3.159,.182);
    front.block(iron,s*5.243,2.041,1.46,.4,3.383,2.84);
    front.strip(s*1.35,3.591,2.21,1.665,.042,.11);
  }
  front.block(0x837970,0,3.243,1.22,4.293,.612,.151);
  apartmentSign(group,front,sign);
  glass.finish();
}

export function facadeObstacle(x,z){
  if(streetObstacle(x,z))return true;
  const inside=commonsPath(x,z);
  if(inside!==undefined)return !inside;
  if(insideLining(x,z))return true;
  if(z>102&&z<120&&libraryTrees.some(([u,v])=>Math.hypot(x-u,z-v)<.52))return true;
  if(z>102&&z<102.84&&x> -119.2&&x< -99.77)return true;
  if(inStands(x,z))return !standPath(x,z);
  if(x< -104.97&&x> -119.5&&z>101.9&&z<140.5){
    const dz=Math.abs(z-lib.z);
    if(dz<5.79)return dz>libraryStair.half-.35||dz<libraryStair.divider+.268||x< -118.24;
    // The folded return of the east pier meets the parapet here.
    if(x< -118.03&&z<120||x< -117.145&&z>115.934&&z<120)return true;
    if((x< -114.78&&z>118.63&&z<126.74)||Math.hypot(x-centre.x,z-centre.z)<rotunda.r+.38)return true;
  }
  if(Math.abs(x+13.15)<7.64&&z> -58.6&&z< -45.94)return true;
  if(Math.abs(Math.abs(x+13.15)-6.56)<.65&&z> -44.43&&z< -42.48)return true;
  // Projection of the two walls in the teaching courts, including the reveals.
  if(Math.abs(x+13.15)<10.44&&(Math.abs(z-43.4)<7.25||Math.abs(z+71.98)<7.91))return true;
  if(Math.abs(Math.abs(x+13.15)-6.56)<.68&&(Math.abs(z+46.15)<.76||Math.abs(z-18.24)<.76))return true;
  if(x< -89&&x> -99){
    if(Math.abs(x+97.54)<.54&&avenueTrees.some(p=>Math.abs(z-p)<.54))return true;
    if(Math.abs(x+90.48)<.46&&avenueLamps.some(p=>Math.abs(z-p)<.46))return true;
  }
  if(Math.abs(x-69.32)<.633&&Math.abs(Math.abs(z-51.65)-7.63)<.633)return true;
  if(x>71.94&&x<74.3&&Math.abs(z-51.65-11.76)<2.38)return true;
  if(x>72.65&&x<73.4&&Math.abs(Math.abs(z-51.65)-5.12)<.608)return true;
  if(x<-99.65&&x>-104.4&&Math.abs(z-dining.z)<5.82){
    return x<-102.84||Math.abs(x+100.93)<.565&&Math.abs(Math.abs(z-dining.z)-4.21)<.565;
  }
  return residences.some(b=>{
    const dx=Math.abs(x-b.x),v=(z-b.z)*b.sign-b.d/2;
    return dx<5.7&&v>=0&&v<(dx<1.89?1.55:3.36);
  });
}

export const facadeBuilders=[
  ['西侧校道',avenue],
  ['博学楼台阶',portico],
  ['演运中心',hall],
  ['食堂',canteen],
  ['宿舍南楼',residence.bind(null,south)],
  ['宿舍北楼',residence.bind(null,north)]
];

// The covered entrance in the school album has a shallow, curved leading
// edge, a grid of roof lights and a glazed corner. Its exact bay is uncertain.
// Keep the exported west steps and centreline from the registration plan.
function hall(kit,group,materials){
  const glass=glazingBatch(group,materials.window),roof=skylight(group);
  const wall=facade(kit,glass,74.199,51.65,-Math.PI/2);
  const clear=facade(kit,roof,74.199,51.65,-Math.PI/2);
  for(let row=0;row<3;row++){
    for(let col=0;col<4;col++){
      const u=-15.04+col*1.48,y=3.41+row*1.56;
      // The first column lies outside the playable hall, behind the pier.
      if(!col)wall.block(ink,u,y,.077,.858,.755,.155);
      (col?clear:wall).pane(u,y-.306,y+.302,.16,.706);
    }
  }
  // Turn the corner with real glazing on both returns.
  const center=11.76,depth=1.83;
  wall.block(jamb,center,.552,depth/2,4.025,.91,depth);
  for(let i=0;i<3;i++){
    const lo=1.01+3.78*i,hi=lo+3.44;
    clear.grid(center,lo,hi,depth,3.933,3,[lo+1.94],0x564841,.085);
    wall.block(white,center,hi+.171,depth/2,4.214,.34,depth+.38);
    wall.grid(16.48,lo,hi,.21,2.91,3,[lo+1.94]);
    wall.block(sill,16.48,hi+.16,.188,3.148,.32,.545);
    for(const s of [-1,1]){
      const side=facade(kit,roof,74.199-depth/2,51.65+center+s*1.961,s<0?Math.PI:0);
      side.grid(0,lo,hi,0,depth,2,[lo+1.94]);
    }
  }
  wall.block(white,center,12.475,.94,4.398,.301,2.354);
  clear.grid(0,4.294,11.598,.62,9.71,7,[5.88,7.21,8.77,10.37],iron);
  wall.block(zinc,0,4.071,.5,10.507,.38,1.15);
  for(const s of [-1,1]){
    wall.block(white,s*4.95,2.1,.662,.612,3.67,1.325);
    wall.block(jamb,s*5.213,7.933,.427,.519,7.45,.93);
    wall.strip(3*s,3.837,1.083,2.32,.047,.121);
  }
  // Curved steel girder with an alternating web between the chords.
  const y=u=>12.08-1.19*(u/10.5)**2;
  for(const v of [1.08,4.88,6.32]){
    for(let i=-10;i<10;i++){
      const u=i*1.05,next=u+1.05;
      for(const h of [0,-.64]){
        wall.rod(white,.111,[u,y(u)+h,v],[next,y(next)+h,v]);
      }
      wall.rod(zinc,.052,[u,y(u)-(i%2?.64:0),v],[next,y(next)-(i%2?0:.64),v]);
    }
  }
  for(let i=-10;i<=10;i++){
    const u=i*1.05,next=u+1.05;
    wall.block(white,u,y(u)+.044,3.25,.139,.202,6.52);
    if(i===10)break;
    roof.quad(wall.pt(u,y(u)+.11,0),wall.pt(u,y(u)+.11,6.42),
      wall.pt(next,y(next)+.11,6.42),wall.pt(next,y(next)+.11,0));
    for(const v of [1.92,3.39,5.52])wall.rod(zinc,.046,[u,y(u)+.121,v],[next,y(next)+.121,v]);
  }
  for(const u of [-7.63,7.63]){
    wall.rod(white,.25,[u,0,4.88],[u,y(u)-.55,4.88]);
    wall.rod(sill,.31,[u,.012,4.88],[u,.378,4.88]);
    wall.block(iron,u,y(u)-.774,4.88,.56,.098,.626);
    wall.strip(u,10.18,3.35,.103,.05,2.71);
  }
  glass.finish();
  roof.finish();
}

// The grey carriageway between the two tree rows. Share the campus asphalt
// material to retain its snow, runoff, reflected sky and time of day.
function avenue({box,tube,strip},group,{road}){
  const {west:l,east:r,from:start,to:end}=street;
  function lane(x,z,w,d,name){
    const geom=new T.PlaneGeometry(w,d,w>d?16:1,w>d?1:28);
    geom.rotateX(-Math.PI/2).translate(x,.033,z);
    const {position,uv}=geom.attributes;
    for(let i=0;i<position.count;i++)uv.setXY(i,position.getX(i)/5,position.getZ(i)/5);
    geom.setAttribute('siteCavity',new T.Uint8BufferAttribute(new Uint8Array(position.count).fill(247),1,true));
    const path=new T.Mesh(geom,road);path.name=name;path.receiveShadow=true;
    group.add(path);
  }
  lane((l+r)/2,(start+end)/2,r-l,end-start,'西侧校道 · 路面');
  lane((l-172)/2,westGate.z,l+172,4.46,'食堂南路 · 通往西门');
  for(const z of avenueTrees){
    // A metal tree grate with an open centre.
    for(const s of [-1,1]){
      box(iron,-97.54,.117,z+s*.809,1.662,.06,.053);
      box(iron,-97.54+s*.805,.117,z,.053,.06,1.665);
    }
    for(let i=-8;i<=8;i++){
      const x=-97.54+i*.09;
      if(Math.abs(i)>3)box(0x64615b,x,.103,z,.056,.05,1.567);
      else for(const s of [-1,1])box(0x64615b,x,.103,z+.578*s,.056,.05,.417);
    }
  }
  for(const z of avenueLamps){
    const x=-90.48;
    box(iron,x,.412,z,.33,.777,.33);
    box(zinc,x,.815,z,.359,.098,.359);
    tube(0x838684,.074,[x,.817,z],[x,6.04,z]);
    for(const side of [-1,1]){
      const end=z+side*.432;
      tube(iron,.053,[x,5.88,z],[x,5.88,end]);
      box(iron,x-.07,5.929,end,.585,.159,.36);
      strip(x-.07,5.835,end,.487,.038,.292);
    }
  }
}

function portico({box,tube,strip}){
  for(const [z,y] of flowerTiers){
    box(0x69473a,-13.15,y-.014,z,6.782,.066,.398);
    for(let i=-5;i<=5;i++){
      const x=-13.15+.61*i;
      box(0x98553c,x,y+.126,z,.528,.238,.323);
      box(0xb87758,x,y+.252,z,.554,.061,.365);
    }
  }
  // The permanent screen stays blank between events. A metal casing surrounds
  // the display with its service vents and a narrow row of edge fasteners.
  for(const y of [7.829,11.58]){
    box(iron,-13.15,y,58.312,10.83,.119,.263);
    for(let i=-28;i<=28;i++)box(dark,-13.15+.178*i,y,58.454,.123,.047,.031);
  }
  for(const s of [-1,1]){
    box(iron,-13.15+s*5.373,9.7,58.31,.108,3.75,.266);
    for(let j=0;j<7;j++){
      const y=8.16+.514*j,x=-13.15+s*5.373;
      tube(zinc,.027,[x,y,58.428],[x,y,58.482]);
    }
    // Paired flank lights face the steps. Keep the badge and the approved
    // horizontal-window overlay independent of the new pieces.
    for(const dx of [5.83,6.745]){
      const x=-13.15+s*dx;
      box(iron,x,15.802,66.895,.217,.068,.211);
      tube(iron,.035,[x,15.437,66.895],[x,15.78,66.895]);
      box(iron,x,15.315,66.895,.395,.25,.48);
      strip(x,15.296,67.152,.331,.166,.032);
    }
  }
}
