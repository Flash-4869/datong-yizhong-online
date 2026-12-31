import {axis,plazaDoors} from './classroom-layout.js?v=47';
import {centre,angle as drumAngle,rotunda,ringPoint,outerRadius} from './buildings/library.js?v=47';
// Fit details to the exported surfaces in world metres. These are interpretive
// fittings, separate from the original mesh, the AO stream and the photo overlay.
import * as T from './three.js';
import {teachingBays} from './landmarks.js?v=47';
import {facadeBuilders} from './facades.js?v=47';
import {precinctBuilders} from './precincts.js?v=47';

import {stonework} from './stonework.js?v=37';
import {exteriorBuilders} from './exterior.js?v=47';

const steel=0x59636a,aluminium=0xbec6c7,shadow=0x28353a,stone=0xc5c0b1,brass=0xcda667;
const up=new T.Vector3(0,1,0);
function fittings(root,light){
  const shapes={box:new T.BoxGeometry(),tube:new T.CylinderGeometry(1,1,1,12),lamp:new T.BoxGeometry()};
  const lists={box:[],tube:[],lamp:[]},joint=new T.Object3D();
  function part(type,c,x,y,z,w,h,d,rotation){
    joint.position.set(x,y,z);
    joint.scale.set(w,h,d);
    if(rotation?.isQuaternion)joint.quaternion.copy(rotation);
    else joint.rotation.set(0,rotation||0,0);
    joint.updateMatrix();
    lists[type].push([joint.matrix.clone(),c]);
  }
  const box=(...args)=>part('box',...args);
  const strip=(...args)=>part('lamp',0xfff3d9,...args);
  function tube(c,r,a,b){
    const delta=new T.Vector3().subVectors(new T.Vector3(...b),new T.Vector3(...a));
    const mid=a.map((v,i)=>(v+b[i])/2),length=delta.length();
    part('tube',c,...mid,r,length,r,new T.Quaternion().setFromUnitVectors(up,delta.normalize()));
  }
  function finish(){
    for(const [key,items] of Object.entries(lists)){
      if(!items.length)continue;
      const metal=key==='tube';
      const material=key==='lamp'?light:new T.MeshStandardMaterial({
        roughness:metal?.28:.48,metalness:metal?.56:.23
      });
      const mesh=new T.InstancedMesh(shapes[key],material,items.length);
      items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c))});
      mesh.name=root.name+' · '+key;
      mesh.receiveShadow=mesh.castShadow=key!=='lamp';
      root.add(mesh);
    }
  }
  return {box,tube,strip,finish};
}

function teaching({box,tube,strip}){
  for(const [x,midZ] of teachingBays){
    const z=midZ+8.23,sign=Math.sign(x+13.15);
    for(let floor=0;floor<5;floor++){
      const y=floor===0?1.28:1.4+3.9*floor;
      const h=floor===0||floor===4?2.36:2.12;
      // The three middle storeys have three casements on each side of a
      // rust-red spandrel. Match the thin bronze sightlines in the side view.
      if(floor>0&&floor<4){
        for(const side of [-1,1]){
          const center=x+side*2.144;
          for(const j of [-1.5,-.5,.5,1.5]){
            box(0x704638,center+j*1.067,y+h/2,z+.088,.043,h-.065,.044);
          }
          for(const dh of [.491,1.592])box(0x72483a,center,y+dh,z+.089,3.178,.051,.038);
          // Small latch plates sit between the fixed light and the opening leaf.
          for(const dx of [-1,1])box(0xab9988,center+dx*.592,y+1.013,z+.122,.036,.154,.045);
        }
      }
      // Drip cap, shadow line and separate stone pieces beneath each window.
      box(shadow,x,y-.167,z+.224,7.93,.045,.19);
      box(aluminium,x,y-.089,z+.287,7.95,.03,.106);
      box(steel,x,y-.114,z+.333,7.95,.038,.015);
      for(let i=-2;i<=2;i++){
        box(i%2?0xccc8bd:0xd5d0c6,x+i*1.58,y-.043,z+.183,1.573,.063,.278);
      }
      for(const side of [-1,1]){
        const dx=x+side*3.717;
        box(steel,dx,y+h/2,z+.033,.053,h,.087);
        box(0x918a7d,x+side*3.78,y+h/2,z+.159,.041,h,.145);
        const half=floor===0||floor===4?1.972:2.15;
        const length=floor===0||floor===4?3.56:3.2;
        box(shadow,x+side*half,y+h-.047,z+.098,length,.047,.12);
        box(aluminium,x+side*half,y+h-.086,z+.16,length,.031,.025);
      }
    }
    // Pipes are attached to the brick return, not the glass.
    const pipe=x+sign*4.36;
    tube(0x899295,.058,[pipe,.47,z+.205],[pipe,19.6,z+.205]);
    tube(0x48545a,.078,[pipe,.41,z+.205],[pipe,1.52,z+.205]);
    for(let i=0;i<10;i++){
      const y=1.22+i*1.946;
      tube(steel,.078,[pipe,y,z+.205],[pipe,y+.053,z+.205]);
      box(steel,pipe,y,z+.11,.14,.06,.16);
    }
  }
  // The portal ceiling begins at 15.834 m. Keep the removable cross-window
  // and the 博 medallion above it completely free of new geometry.
  for(let i=0;i<=16;i++)box(0x847b6e,-13.15,15.82,58.9+i*.51,14.98,.027,.038);
  for(let i=-4;i<=4;i++)box(0x726b60,-13.15+i*1.65,15.812,62.91,.042,.042,8.27);
  for(const x of [-18.1,-14.8,-11.5,-8.2]){
    for(const z of [60.22,63.31,66.27]){
      box(steel,x,15.76,z,1.37,.119,.23);
      strip(x,15.696,z,1.26,.032,.14);
    }
  }
  // The three open pairs already carry their handles on the swung
  // leaves in school-halls.js. Only closed pairs need front-facing pulls.
  for(let pair=-3;pair<=3;pair++){
    const middle=axis+pair*1.486;
    if(plazaDoors.some(x=>Math.abs(x-middle)<.001))continue;
    for(const s of [-1,1]){
      const x=middle+s*.105;
      tube(aluminium,.026,[x,5.58,58.015],[x,6.45,58.015]);
      for(const y of [5.66,6.37])tube(steel,.025,[x,y,57.862],[x,y,58.015]);
    }
  }
  // Picked from the risers in campus.glb, including the deep landing
  // between flights. Values are the front faces of every fourth riser.
  const risers=[79.016,77.758,76.492,75.227,72.953,71.688,70.422,69.164];
  for(const x of [-23.37,-2.93]){
    for(const [i,z] of risers.entries()){
      const y=.118+i*4*.15412;
      box(shadow,x,y,z,.32,.09,.048);
      strip(x,y,z+.027,.252,.031,.018);
    }
  }
  // Match the real-mode lamppost casings at the foot of the stairs.
  for(const x of [-26.3,0]){
    tube(brass,.269,[x,5.842,78.8],[x,5.875,78.8]);
    strip(x,5.817,78.8,.324,.068,.324);
  }
}

function library({box,tube,strip}){
  // The exported curtain wall is a 40-sided flared drum, not a cylinder.
  const point=(angle,y,extra=0)=>{
    return ringPoint(angle,y,outerRadius(y)+extra);
  };
  for(let i=-6;i<=12;i++){
    const a=i*drumAngle;
    tube(aluminium,.023,point(a,4.23,.082),point(a,15.98,.082));
    for(const y of [4.23,8.15,12.07,15.93]){
      const p=point(a,y,.09);
      box(steel,...p,.105,.174,.058,Math.PI/2-a);
      tube(aluminium,.022,p,point(a,y,.142));
    }
    if(i===12)continue;
    for(const y of [4.23,8.15,12.07]){
      const p=point(a,y,.098),q=point(a+drumAngle,y,.098);
      tube(steel,.031,p,q);
      if(i%2===0){
        const b=a+drumAngle/2;
        strip(...point(b,y-.061,.056),1.04,.028,.044,Math.PI/2-b);
      }
    }
  }
  // Return the canopy edge over the existing steps, with a slatted soffit,
  // a suspended outer beam and two pairs of wall tie rods.
  for(let i=-9;i<=9;i++)box(i%2?0xa79d88:0xc3bba9,-114.868,3.405,centre.z+i*.296,2.69,.064,.264);
  box(shadow,-113.494,3.462,centre.z,.082,.17,5.85);
  box(aluminium,-113.452,3.543,centre.z,.058,.075,5.89);
  strip(-113.599,3.355,centre.z,.076,.037,5.67);
  for(const s of [-1,1]){
    for(const dz of [1.42,2.57]){
      const z=centre.z+s*dz;
      const top=centre.x+Math.sqrt((rotunda.r+.49)**2-dz**2);
      box(steel,top,6.36,z,.24,.296,.165);
      tube(aluminium,.031,[top+.08,6.38,z],[-113.77,3.57,z]);
      tube(steel,.052,[-113.774,3.58,z],[-113.774+(top+113.85)*.11,3.89,z]);
      box(steel,-113.77,3.586,z,.21,.063,.19);
    }
    box(steel,-114.87,3.477,centre.z+s*2.905,2.86,.16,.049);
    box(steel,-116.01,1.89,centre.z+s*2.14,.33,2.842,.148);
    box(aluminium,-115.829,1.89,centre.z+s*2.14,.064,2.84,.055);
    strip(-115.853,1.94,centre.z+s*2.096,.035,2.55,.019);
  }
  for(let i=-3;i<=3;i++)box(aluminium,-115.891,1.901,centre.z+i*.693,.142,2.808,.054);
  for(const y of [.523,1.519,2.754,3.245])box(steel,-115.889,y,centre.z,.166,.058,4.26);
  for(let i=-1;i<=1;i++)for(const s of [-1,1]){
    const z=centre.z+1.386*i+s*.109;
    tube(aluminium,.023,[-115.714,1.129,z],[-115.714,2.144,z]);
    for(const y of [1.213,2.067]){
      tube(steel,.024,[-115.996,y,z],[-115.714,y,z]);
      tube(brass,.031,[-115.714,y-.047,z],[-115.714,y+.047,z]);
    }
  }
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
    box(steel,-114.867-i*.49-j*.039,.186+i*.15,centre.z,.015,.012,4.27);
  }
}

function gate({box,tube,strip}){
  // Steel truss below the existing blue nameboard. Leave the sign face clear.
  const mid=-15.85;
  for(const side of [-1,1]){
    const x=mid+side*2.931;
    box(0x775b34,x,9.436,144.509,.089,1.82,.083);
    box(brass,x,9.436,144.562,.021,1.81,.018);
    for(const y of [8.588,9.436,10.283])tube(brass,.032,[x,y,144.548],[x,y,144.595]);
    for(const dx of [3.7,5.8,10.1,13.5,16.3]){
      const cx=mid+dx*side;
      for(const z of [137.25,140.14,143.035]){
        box(shadow,cx,10.623,z,1.38,.2,.308);
        for(const s of [-1,1])box(aluminium,cx+s*.61,10.752,z,.05,.324,.339);
        strip(cx,10.505,z,1.17,.048,.22);
      }
    }
  }
  // Small hood with a warm grazing light above the plaque.
  box(0x84683f,mid,10.406,144.503,6.179,.098,.39);
  strip(mid,10.346,144.637,5.78,.029,.048);
}

export function addArchitecture(root,originalGate=true,facadeMaterials){
  const light=new T.MeshStandardMaterial({color:0xf5f0dc,roughness:.28,emissive:0xffc779,emissiveIntensity:0});
  const builders=[['博学楼',teaching]];
  if(!facadeMaterials)builders.push(['图书馆',library]);
  if(originalGate)builders.push(['向阳街南门',gate]);
  // Build the new fronts only on a campus prepared by prepareFacades.
  if(facadeMaterials)builders.push(...facadeBuilders,...precinctBuilders);
  for(const [name,build] of builders){
    const group=new T.Group();
    group.name=name+' · 近景构件';
    const kit=fittings(group,light);
    build(kit,group,facadeMaterials);
    kit.finish();
    root.add(group);
  }
  if(facadeMaterials)for(const [name,build] of exteriorBuilders){
    const group=new T.Group();
    group.name=name;
    const kit=fittings(group,light),stone=stonework(group,facadeMaterials.stone);
    build({...kit,slab:stone.slab});
    stone.finish();
    kit.finish();
    root.add(group);
  }
  return lamps=>{light.emissiveIntensity=3.1*lamps};
}
