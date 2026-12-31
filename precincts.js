// Ground-level details for the detailed campus only. Locations and dimensions
// come from the base mesh. The photo evidence is recorded in docs/fieldwork.md.
import * as T from './three.js';
import {facade,glazingBatch,skylight,standBanks,standAisles} from './facades.js?v=47';
import {readingRoom,boshi} from './halls.js?v=47';
import {standRows,standSeats} from './field-plan.js?v=47';

const ivory=0xe2ded0, silver=0xb4b8b5, zinc=0x899394, graphite=0x38373a;
const bronze=0x604139,seal=0x2b2a28,limestone=0xc1baab;
const axis=-13.15;

// Two sets of teaching blocks. The bay width changes between the two courts.
// Each pair of recessed lights sits inside a single projecting pale surround.
export const linkFaces=[[43.402,14.4],[-71.98,15.74]];
function links(kit,group,materials){
  const glass=glazingBatch(group,materials.window),clear=skylight(group,true);
  for(const [z,width] of linkFaces){
    for(const side of [-1,1]){
      const {block,grid,strip,rod}=facade(kit,glass,axis+side*9.77,z,side*Math.PI/2);
      const clearGrid=facade(kit,clear,axis+side*9.77,z,side*Math.PI/2).grid;
      const span=width/4;
      block(graphite,0,.49,.018,width,.96,.27);
      block(zinc,0,.935,.121,width,.085,.36);
      for(let i=-2;i<=2;i++){
        const u=i*span;
        block(ivory,u,10.34,.129,.395,19.32,.464);
        block(limestone,u,.529,.135,.422,.766,.493);
        block(zinc,u,.924,.155,.426,.045,.49);
        // Narrow dark expansion joints at the ends next to the grey brick.
        if(Math.abs(i)===2)block(seal,u-Math.sign(i)*.203,10.4,.071,.064,18.81,.26);
      }
      for(let level=0;level<5;level++){
        const base=.57+level*3.9,lo=base+.72,hi=base+3.74;
        block(ivory,0,base+.302,.086,width,.622,.392);
        block(0x877f74,0,base+.614,.077,width,.043,.396);
        for(let i=-2;i<2;i++){
          const u=(i+.5)*span;
          ((z>0?level===1||level===4:level===0)?clearGrid:grid)(u,lo,hi,0,span-.38,4,[lo+.634,lo+1.431,hi-.625],bronze,.052);
          block(limestone,u,(lo+hi)/2,.117,.204,hi-lo+.08,.28);
          block(silver,u,lo-.056,.085,span-.31,.118,.488);
          block(seal,u,hi+.033,.093,span-.35,.09,.342);
          block(0x928a7a,u,hi+.106,.137,span-.364,.076,.382);
          if(!level)strip(u,hi+.018,.222,span*.6,.024,.048);
          if(level)rod(zinc,.022,[u-span/2+.18,lo+.49,.087],[u+span/2-.18,lo+.49,.087]);
        }
      }
      block(ivory,0,20.182,.119,width+.36,.384,.595);
      block(zinc,0,20.398,.146,width+.43,.075,.671);
    }
  }
  glass.finish();clear.finish();
}

// The broad square in the foreground suggests the north face of 博学楼（2）.
// Keep the opposite entrance independent of this unlabelled courtyard view.
function courtyard(kit,group,materials){
  const glass=glazingBatch(group,materials.window),clear=skylight(group);
  for(const [z,angle] of [[-46.52,0],[18.61,Math.PI]]){
    const {block,grid,strip,rod}=facade(kit,glass,axis,z,angle);
    const span=8.16;
    for(const s of [-1,1]){
      // The intermediate levels have individual pale window surrounds in the
      // courtyard view. Keep the bands facing the south entrance independent.
      for(let bay=0;bay<4;bay++){
        const u=s*(18.854+9.41*bay);
        const offset=(bay>=2?1.312:0)+(angle?.055:.05);
        for(const y of [6.36,10.26,14.16]){
          block(0x312e32,u,y,offset+.057,.954,2.52,.331);
          for(const side of [-1,1]){
            block(ivory,u+side*.503,y,offset+.1,.157,2.44,.232);
            block(zinc,u+side*2.146,y-1.206,offset+.153,3.245,.062,.221);
          }
        }
      }
      if(!angle)continue;
      const x=6.56*s;
      block(ivory,x,2.239,.37,.886,3.79,.9);
      block(limestone,x,.534,.362,.94,.34,.951);
      block(zinc,x,.736,.362,.928,.066,.935);
      block(graphite,x,3.934,.371,.963,.168,.977);
      // Stretcher courses on the deep side panels and a folded edge to each reveal.
      block(seal,5.72*s,10.19,.23,3.34,12.45,1.05);
      for(let j=0;j<19;j++){
        block(j%3?0x514844:0x4e4744,5.73*s,4.293+.654*j,.786,3.25,.635,.16);
      }
      block(0x70625a,s*4.133,10.25,.576,.148,12.23,.668);
      block(bronze,s*7.321,10.201,.838,.076,12.39,.12);
      strip(s*4.239,3.88,-2.98,.063,.051,4.92);
    }
    if(!angle)continue;
    // Ground-floor soffit and the front and back faces of the projecting bay.
    block(0x605952,0,4.015,-5.215,14.42,.164,11.92);
    for(let i=-14;i<=14;i++){
      block(i%2?0x90816e:0x958873,i*.46,3.914,-4.94,.431,.061,11.31);
    }
    for(const v of [-1.11,-4.5,-8.2]){
      for(const x of [-5.36,-2.65,0,2.65,5.36]){
        block(graphite,x,3.86,v,.425,.075,.425);
        strip(x,3.813,v,.309,.025,.309);
      }
    }
    // The underside must be closed even when looking up from inside the passage.
    block(graphite,0,12.403,-.124,8.24,7.944,.254);
    block(0x47403c,0,4.416,.546,8.29,.906,.627);
    block(0x47403c,0,16.13,.532,8.27,.632,.629);
    for(let level=0;level<3;level++){
      const lo=4.917+level*3.67,hi=lo+3.56;
      (level===0?facade(kit,clear,axis,z,angle).grid:grid)(0,lo,hi,.25,span,6,[lo+1.141,hi-.604],seal,.076);
      // Pale edge of the floor visible through the centre section in the photo.
      block(0x857e6d,0,lo+.31,.328,span,.56,.043);
      block(0xc1baa4,0,lo+.622,.355,span,.052,.132);
      for(let j=-3;j<=3;j++)block(graphite,j*span/6,lo+.321,.366,.066,.657,.094);
      block(graphite,0,hi+.052,.293,span,.126,.261);
      const rail=lo+1.49;
      for(const y of [rail-.711,rail])rod(silver,.028,[-4.06,y,.5],[4.06,y,.5]);
      for(let j=-18;j<=18;j++)rod(zinc,j%6===0?.03:.013,[j*.221,rail-.725,.5],[j*.221,rail,.5]);
    }
    for(let j=0;j<3;j++){
      block(0x968875,0,.181+j*.16,1.127-j*.39,13.41,.015,.062);
    }
  }
  glass.finish();clear.finish();
}

// A continuous moulded shell. The path follows the lip, seat, back and the
// underside. Bow each section across its width, then close the two side edges.
function seatShape(){
  const sections=[
    // longitudinal offset, height above the step, half-width, curvature
    [.214,.29,.175,0],[.21,.33,.194,.011],[.16,.344,.209,.018],[.028,.323,.212,.041],
    [-.098,.315,.21,.039],[-.147,.342,.21,.039],[-.169,.398,.205,.036],
    [-.186,.547,.207,.048],[-.218,.609,.199,.038],[-.235,.626,.177,.019],
    [-.259,.614,.182,.017],[-.255,.571,.2,.025],[-.223,.406,.209,.035],
    [-.199,.315,.207,.017],[-.156,.286,.2,.016],[.129,.279,.192,.013],[.195,.269,.163,0]
  ];
  const vertices=[],index=[],segments=8,stride=segments+1;
  for(const [x,y,r,bow] of sections){
    for(let j=0;j<=segments;j++){
      const f=2*j/segments-1,curve=f*f*bow;
      vertices.push(x+(y>.38?curve:0),y+(y>.38?-curve*.63:curve),f*r);
    }
  }
  const quad=(a,b,c,d)=>index.push(a,b,c,a,c,d);
  for(let i=0;i<sections.length;i++){
    const a=i*stride,b=(i+1)%sections.length*stride;
    for(let j=0;j<segments;j++)quad(a+j,b+j,b+j+1,a+j+1);
  }
  // Edge strips connect corresponding parts of the front and the rear.
  for(const j of [0,segments]){
    const a=i=>i*stride+j;
    if(j)index.push(a(16),a(0),a(1));
    else index.push(a(1),a(0),a(16));
    for(let i=1;i<=7;i++){
      const face=[a(17-i),a(i),a(i+1),a(16-i)];
      quad(...(j?face:face.reverse()));
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

function stands({box,tube},group){
  // Preserve 3 x 6 x 15 positions and the original support pedestals.
  const seats=new T.InstancedMesh(seatShape(),new T.MeshStandardMaterial({
    roughness:.405,metalness:.025
  }),standSeats.length);
  seats.name='田径场 · 座椅';
  seats.receiveShadow=seats.castShadow=true;
  const matrix=new T.Matrix4(),blues=[0x336e92,0x347599,0x437fa1,0x367498,0x317294];
  let n=0;
  for(const z of standBanks){
    for(const [row,{x,lip,y}] of standRows.entries()){
      box(0x555c60,x,y+.188,z,.099,.07,7.593);
      for(let j=-7;j<=7;j++){
        const u=standSeats[n].eye.z;
        seats.setMatrixAt(n,matrix.makeTranslation(x,y,u));
        seats.setColorAt(n,new T.Color(blues[(n*13+row*3+Math.floor(n/7))%blues.length]));
        n++;
        box(0x294657,x-.186,y+.514,u,.026,.046,.147);
        box(0x97b7c7,x-.173,y+.511,u,.016,.023,.109);
        box(graphite,x,y+.055,u,.24,.062,.176);
        box(0x283640,x,y+.232,u,.178,.079,.124);
      }
      box(0x927f65,lip,y-.036,z,.025,.07,7.72);
      box(0xe1ca81,lip-.046,y+.006,z,.046,.012,7.71);
      for(const s of [-1,1])box(0xf3df9b,lip-.105,y+.007,z+3.737*s,.183,.014,.077);
    }
    // Inset drainage strip along the edge of the track apron.
    box(0x474944,72.834,.058,z,.234,.018,9.795);
    for(let i=-49;i<=49;i++)box(0x98988b,72.834,.072,z+i*.098,.203,.017,.041);
  }
  for(const [z,half] of standAisles){
    box(limestone,67.856,.898,z,.41,1.796,half*2-.016);
    // Span the construction gap between the adjacent banks. The existing
    // concrete core remains below this continuous run of half-steps.
    for(let j=0;j<12;j++){
      const lip=72.56-j*.375,y=.14+j*.1525;
      box(limestone,lip-.188,y/2,z,.376,y,2*half-.016);
      for(const offset of [.04,.087])box(0x474944,lip-offset,y+.007,z,.024,.015,2*half-.038);
      box(0xd9ad55,lip-.009,y-.017,z,.035,.049,2*half-.03);
    }
    for(const s of [-1,1]){
      // Do not fence off the six lateral entrances into each bank.
      if(z+s*half> -85.3&&z+s*half< -55.9)continue;
      const edge=z+s*(half-.066);
      for(const h of [.52,.81,1.04]){
        tube(silver,h>1?.038:.022,[72.37,h+.14,edge],[68.245,h+1.8175,edge]);
        tube(silver,h>1?.038:.022,[68.245,h+1.8175,edge],[67.782,h+1.8175,edge]);
      }
      for(let j=0;j<=11;j++){
        const x=72.37-j*.375,y=.14+j*.1525;
        box(zinc,x,y+.019,edge,.113,.048,.107);
        tube(silver,.026,[x,y,edge],[x,y+1.04,edge]);
      }
    }
  }
  for(const y of [2.3375,2.6275,2.8575]){
    tube(silver,y>2.8?.038:.023,[67.782,y,-85.29],[67.782,y,-55.91]);
  }
  for(let j=0;j<=90;j++){
    const u=-85.29+j*29.38/90;
    tube(silver,j%5===0?.033:.016,[67.782,1.788,u],[67.782,2.8575,u]);
  }
  group.add(seats);
}

export const precinctBuilders=[
  ['图书馆圆厅',readingRoom],['博士楼',boshi],['庭院门厅',courtyard],['教学连廊',links],['操场看台',stands]
];
