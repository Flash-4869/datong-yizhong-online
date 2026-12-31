import {angle,ringPoint,outerRadius,openToGallery,rotunda} from './buildings/library.js?v=47';
// Close-range details for the high school campus. See docs/fieldwork.md
// for the distinction between photo features and inferred construction.
import {teachingBays} from './landmarks.js?v=47';
import {avenueEdges} from './avenue.js?v=37';
import {linkFaces} from './precincts.js?v=47';
import {facade} from './facades.js?v=47';

const axis=-13.15,turn=Math.PI/2;
const ivory=0xd6d0c0,ash=0xb5ad9f,slate=0x585858,shadow=0x252626;
const alloy=0xa5a9a6,metal=0x454849,bronze=0x795345;

// A flexible joint divides the sloping apron from the plinth.
function apron(kit,x,z,width,n,angle=0,depth=.67){
  const {block,pt}=facade(kit,null,x,z,angle);
  const stride=width/n;
  block(shadow,0,.043,.035,width,.041,.074);
  for(let i=0;i<n;i++){
    kit.slab(0x99938a,...pt((i-(n-1)/2)*stride,.042,depth*.5+.048),
      stride-.012,.062,depth,angle,.006,-.05);
  }
  block(slate,0,.033,depth+.074,width,.038,.058);
}

// A narrow heel-safe channel. The clear spaces between rods are backed by
// a recessed, dark bed. Separate end pieces make a continuous length.
function channel(kit,x,z,length,angle=0,lift=0){
  const frame=facade(kit,null,x,z,angle),n=Math.ceil(length/.063);
  const block=(color,u,y,...args)=>frame.block(color,u,y+lift,...args);
  block(0x212424,0,.024,0,length,.028,.238);
  for(const s of [-1,1]){
    block(metal,0,.039,.114*s,length,.024,.023);
    block(metal,s*(length-.022)/2,.039,0,.022,.024,.206);
  }
  for(let i=0;i<n;i++)block(0x777771,((i+.5)/n-.5)*length,.039,0,.024,.017,.201);
  block(metal,0,.044,0,length,.016,.017);
}

// Riser positions follow the exported stone edges, including the deep landing.
// Only the two flanking flights continue past the centre flower bed.
function teaching(kit){
  const {box,slab,tube}=kit;
  for(let i=0;i<30;i++){
    const lip=79.047-.31635*i-(i>=15?1.003:0),top=.2217+i*.1542;
    for(const side of [-1,0,1]){
      if(!side&&i>=15)continue;
      const x=axis+side*7.436,w=side?5.83:7.85;
      // The two recessed non-slip strips stop short of the balustrades.
      for(const d of [.05,.092])box(0x635f56,x,top+.001,lip-d,w,.009,.018);
      box(0x46423d,x,top-.083,lip-.027,w,.016,.019);
    }
  }
  for(let i=-3;i<=3;i++){
    channel(kit,axis+i*3.041,79.392,2.997);
    for(const s of [-1,1])slab(ash,axis+i*3.041,.024,79.392+s*.192,3.03,.046,.14);
  }
  // Recessed panels either side of the tall entrance. The wordmark and
  // medallion stay completely exposed.
  for(const s of [-1,1]){
    const x=axis+s*7.483;
    box(shadow,x,10.344,67.312,.136,10.9,.191);
    box(0x968a74,x,10.344,67.421,.041,10.9,.039);
    for(let i=0;i<9;i++){
      const y=4.876+i*1.219;
      slab(0x69635d,x-s*.077,y+.598,62.866,.133,1.206,8.804);
      box(metal,x-s*.142,y,62.87,.031,.026,8.779);
    }
  }
  for(const [x,mid] of teachingBays){
    const z=mid+8.23,s=Math.sign(x-axis),pipe=x+s*4.36;
    // The pipe elbow is below the masonry projection. Bring the foot
    // forwards, fit a collar and a small splash tray in the planted strip.
    tube(slate,.081,[pipe,.47,z+.205],[pipe,.233,z+.466]);
    tube(metal,.083,[pipe,.235,z+.466],[pipe,.185,z+.466]);
    for(let j=0;j<6;j++){
      const u=x+(j-2.5)*1.537;
      slab(0x686561,u,.294,z+.318,1.523,.458,.098);
      slab(0x928b7e,u,.537,z+.289,1.528,.066,.209);
    }
    apron(kit,x,z+.351,9.23,6,0,.498);
    channel(kit,pipe-s*.055,z+.645,.524,0,.053);
    for(let i=-4;i<=4;i++){
      const u=x+i*1.02;
      slab(ash,u,.221,z+2.764,1.011,.049,.176);
      slab(0x9e9587,u,.106,z+2.833,1.009,.179,.051);
    }
    for(let level=0;level<5;level++){
      const base=level===0?1.28:1.4+3.9*level;
      const h=level===0||level===4?2.36:2.12,head=base+h;
      box(0x6f685d,x,head+.137,z+.204,8.009,.092,.115);
      slab(ivory,x,head+.205,z+.19,8.184,.099,.256,0,.012,-.082);
      box(shadow,x,base-.162,z+.326,7.942,.026,.062);
      for(const dir of [-1,1]){
        const u=x+dir*3.886;
        box(ash,u,base+h/2,z+.227,.103,h+.204,.079);
        box(0xeee8d8,u,base+h/2,z+.274,.061,h+.214,.023);
        if(level>0&&level<4){
          // Folded bronze edges and reveals around the red spandrel.
          box(bronze,x+dir*.558,base+h/2,z+.161,.045,h,.102);
          box(0xa27659,x+dir*.548,base+h/2,z+.216,.016,h,.022);
        }
      }
      if(level<4){
        // Rainwater string course wrapping the stepped returns of the wings.
        const y=level?head+.69:4.47;
        box(0x3f4042,x,y,z+.102,9.377,.041,.083);
        for(let j=-2;j<=2;j++)slab(0x8b8984,x+j*1.875,y+.048,z+.104,1.868,.067,.122);
        box(alloy,x-s*4.689,y+.047,z-.868,.125,.069,1.94);
      }
    }
  }
}

function library(kit){
  const {box,tube,slab}=kit,da=angle;
  const drum=ringPoint;
  // Each cap spans one chord. Raking pressure plates lean with the glass
  // and stop at the open gallery on the north side of the drum.
  for(let i=-rotunda.segments/2;i<rotunda.segments/2;i++){
    const a=i*da,mid=a+da*.5,ang=turn-mid;
    const r=outerRadius;
    const width=radius=>2*radius*Math.sin(da*.5)-.012;
    const chord=(y,radius)=>drum(mid,y,radius*Math.cos(da*.5));
    for(const y of [.258,.708]){
      slab(y<.5?0x575555:0x646261,...chord(y,7.029),width(7.08),.438,.139,ang);
    }
    slab(0x83807a,...chord(.991,7.036),width(7.147),.102,.22,ang,.014);
    // Shadow joints above the brickwork and a folded drip below the sill.
    box(metal,...chord(3.969,7.142),width(7.36),.133,.458,ang);
    box(alloy,...chord(4.023,7.519),width(7.671),.066,.337,ang);
    for(const y of [4.417,13.696]){
      box(shadow,...chord(y,r(y)+.376),width(r(y)+.39),.041,.066,ang);
      slab(0xd4d3cc,...chord(y-.155,r(y)+.35),width(r(y)+.412),.221,.115,ang);
    }
    const passage=openToGallery(i);
    const edge=(y,d)=>drum(a,y,r(y)+d);
    tube(alloy,.024,edge(passage?8.735:4.491,.107),edge(13.421,.107));
    for(const y of [5.614,7.873,9.045,10.112,12.337]){
      if(passage&&y<8.7)continue;
      box(metal,...edge(y,.105),.114,.156,.079,turn-a);
      tube(alloy,.023,edge(y,.14),edge(y,.175));
    }
    if(i< -4||i>=13)continue;
    slab(0x8f8981,...chord(.035,7.416),width(7.066),.059,.599,ang,.005,-.041);
  }
  const pier=facade(kit,null,-115.208,122.61,turn);
  for(const s of [-1,1]){
    pier.block(0x464443,3.487*s,7.401,.018,.136,12.493,.168);
    pier.block(0x908477,3.477*s,7.401,.109,.03,12.525,.039);
  }
  for(let j=-3;j<=3;j++){
    const z=122.61+j*1.02;
    for(let row=0;row<3;row++)slab(0x555455,-115.127,.188+row*.357,z,1.009,.343,.083,turn);
    slab(0x8c877d,-115.137,1.117,z,1.01,.095,.237,turn,.012);
  }
  apron(kit,-115.071,122.61,7.145,7,turn);
  for(let row=0;row<3;row++){
    slab(0x595756,-116.511,.188+row*.357,126.217,2.837,.343,.132);
  }
  slab(0x8c877d,-116.497,1.117,126.229,2.883,.094,.191);
  // Frame the head of the staircase with a built-up fascia, keep both
  // open door leaves and the handrails on the original walking line.
  for(const y of [4.238,8.495,12.397]){
    box(shadow,-117.324,y-.094,110.398,.117,.071,17.39);
    for(let i=-5;i<=5;i++){
      slab(ivory,-117.344,y+.045,110.398+i*1.578,1.564,.174,.159,turn);
    }
  }
  for(const s of [-1,1]){
    const z=110.2+s*4.142;
    for(const [x,y] of [[-117.72,9.837],[-114.762,8.319]]){
      box(metal,x,y,z,.169,.307,.195);
      for(const dir of [-1,1])tube(alloy,.024,[x,y+dir*.107,z],[x+.114,y+dir*.107,z]);
    }
    for(const offset of [1.112,5.407]){
      const u=110.2+s*offset;
      for(let j=0;j<=7;j++){
        const x=-105.3-10*j/7,y=4.4*j/7+.074;
        slab(ash,x,y+.108,u,.357,.185,.356);
        slab(0xb6a692,x,y+1.137,u,.299,.066,.3);
        slab(0xeee3d0,x,y+1.321,u,.315,.045,.317);
      }
    }
    for(let i=0;i<28;i++){
      const x=-105.3-10*i/28,y=(i+1)*4.4/28,z=110.2+s*3.231;
      box(0x706554,x-.088,y+.003,z,.024,.014,4.049);
      box(0x887d72,x+.016,y-.058,z,.018,.019,4.048);
      for(const j of [-1,0,1])box(0x8d8275,x-.168,y+.002,z+1.026*j,.327,.008,.011);
    }
    channel(kit,-104.887,110.2+s*3.226,4.023,turn);
    for(const x of [-111.29,-115.42]){
      const u=110.2+s*4.893;
      slab(slate,x,.118,u,.523,.223,.542);
      slab(ash,x,.274,u,.485,.086,.489);
    }
  }
}

// The entrance uses the existing five pairs of doors, including the open
// centre. Glazing bars and bearings are fixed to the frame above the doors.
function boshi(kit){
  const {box,tube,slab}=kit,z=-46.52;
  for(const s of [-1,1]){
    const x=axis+s*6.56;
    for(const d of [2.79,3.647]){
      const v=z+d;
      slab(0x736e68,x,.094,v,.758,.169,.761,0,.022);
      slab(ash,x,.225,v,.677,.108,.679,0,.015);
      slab(0xb3ada0,x,.486,v,.566,.408,.556);
      slab(ivory,x,.735,v,.608,.094,.598,0,.013);
      for(let i=0;i<6;i++){
        const y=.801+i*1.432;
        box(0x857f76,x,y,v,.498,.032,.492);
        for(const dir of [-1,1])box(0xd5d6cf,x+dir*.218,y+.716,v+.236,.033,1.402,.024);
      }
      box(metal,x,9.314,v,.541,.189,.536);
      box(alloy,x,9.428,v,.606,.057,.598);
      for(const dx of [-1,1]){
        const u=x+dx*.179;
        tube(alloy,.027,[u,9.32,v+.243],[u,9.32,v+.301]);
      }
    }
    // Folded flanges form an I section beneath the glass canopy.
    for(const y of [9.562,9.919])box(metal,x,y,z+2.222,.412,.057,3.538);
    box(0x696e6c,x,9.754,z+3.994,.433,.476,.065);
    for(const u of [-.143,.143])for(const y of [9.62,9.893]){
      tube(alloy,.023,[x+u,y,z+4.018],[x+u,y,z+4.057]);
    }
    for(const d of [2.285,3.218]){
      tube(metal,.055,[x,8.904,z+2.79],[x,9.549,z+d]);
    }
    // The dark glazed joint is inset between the brick return and curtain wall.
    box(shadow,axis+s*5.23,10.227,z+.222,.094,12.066,.139);
    box(0xa49277,axis+s*5.207,10.227,z+.3,.025,12.066,.02);
    box(metal,axis+s*5.148,2.137,z+.118,.166,3.286,.218);
    for(let j=0;j<3;j++){
      slab(0x585652,axis+6.45*s,.497+j*.331,z+.69,2.392,.321,.081);
    }
    slab(0x807c74,axis+6.45*s,1.372,z+.679,2.406,.081,.16);
  }
  for(let i=-6;i<=6;i++){
    const x=axis+i*1.182;
    box(0x737876,x,9.835,z+4.045,.178,.354,.092);
    for(const y of [9.731,9.934])tube(alloy,.019,[x,y,z+4.08],[x,y,z+4.117]);
    for(const d of [.425,2.164,3.702]){
      box(0x7a7c74,x,9.67,z+d,.186,.077,.178);
      tube(alloy,.031,[x,9.603,z+d],[x,9.671,z+d]);
    }
  }
  box(alloy,axis,10.021,z+4.068,14.592,.051,.115);
  // Folded glazing beads, transom shadows and recessed soffit panels.
  for(let j=-5;j<=5;j++){
    const x=axis+.88*j;
    box(shadow,x,10.298,z+.209,.086,11.857,.044);
    box(0x906d54,x,10.298,z+.243,.044,11.86,.04);
    slab(0xc6c2b8,axis+.957*j,4.043,z+.389,.944,.372,.074);
    box(0x887f70,axis+.957*j,3.772,z+.206,.943,.041,.389);
  }
  for(let j=0;j<8;j++){
    const y=5.75+1.38*j;
    box(bronze,axis,y,z+.22,10.481,.075,.044);
    box(alloy,axis,y+.042,z+.221,10.42,.014,.058);
  }
  box(shadow,axis,3.819,z+.404,10.583,.037,.05);
  for(const x of [axis-3.835,axis,axis+3.835])channel(kit,x,z+1.461,3.797);
  for(let j=0;j<3;j++){
    const v=z+1.106-j*.39,y=.18+j*.155;
    for(let k=-4;k<=4;k++){
      slab(j===0?0xab9f8c:0xbcb4a6,axis+k*1.174,y-.049,v-.095,1.161,.106,.34);
    }
    for(const offset of [.012,.048])box(0x5c564f,axis,y+.006,v-offset,10.449,.009,.015);
  }
}

// Four faces, with a clear second storey on the southern link. Work only
// outside the glass so the walkthrough and its sight line remain open.
function links(kit){
  const {slab}=kit;
  for(const [z,width] of linkFaces)for(const side of [-1,1]){
    const x=axis+side*9.77,a=side*turn,span=width/4;
    const {block,pt}=facade(kit,null,x,z,a);
    const ashlar=(c,u,y,v,w,h,d,b,g)=>slab(c,...pt(u,y,v),w,h,d,a,b,g);
    apron(kit,x+side*.221,z,width,12,a,.664);
    for(let j=-2;j<=2;j++){
      // Step the pier down to the apron. The old posts ended above grade.
      const u=j*span;
      ashlar(slate,u,.131,.233,.549,.197,.502,.014);
      ashlar(ash,u,.261,.211,.493,.079,.484);
      ashlar(ivory,u,.945,.196,.501,.063,.473);
      for(let i=1;i<=4;i++)block(0x908b80,u,.918+i*3.9,.368,.393,.021,.026);
    }
    for(let j=0;j<4;j++){
      const mid=(j-1.5)*span;
      for(let i=-1;i<=1;i++){
        const w=(span-.512)/3;
        ashlar(0x555456,mid+i*w,.314,.173,w-.011,.461,.116);
      }
      ashlar(0x8b867c,mid,.579,.205,span-.451,.088,.184);
      for(let level=0;level<5;level++){
        const lo=1.29+level*3.9,hi=lo+3.02;
        const width=span-.407;
        block(0x453c37,mid,lo-.134,.304,width,.038,.104);
        ashlar(0xc1bdb1,mid,lo-.04,.313,width,.087,.248,.011,-.091);
        block(shadow,mid,hi+.012,.258,width,.062,.138);
        ashlar(0xe1ded5,mid,hi+.106,.278,width,.143,.388,.011);
        block(0x7b7368,mid,hi+.056,.47,width,.037,.036);
        block(ivory,mid,lo+1.513,.227,.144,3.031,.141);
        for(const s of [-1,1]){
          const jamb=mid+s*(width/2-.035);
          block(0x948a79,jamb,lo+1.509,.218,.075,3.038,.22);
          block(ivory,jamb,lo+1.509,.351,.065,3.026,.078);
          const u=mid+s*(span-.38)/4;
          block(shadow,u,lo+1.509,.084,.082,3.01,.034);
          block(bronze,u,lo+1.509,.105,.044,3.015,.036);
          // A small pivot at either end of the top opening light.
          for(const d of [-1,1])block(alloy,u+d*(width*.25-.136),hi-.608,.104,.135,.058,.068);
        }
      }
      channel(kit,x+side*1.139,z-side*mid,span-.071,a);
    }
  }
}

export const exteriorBuilders=[
  ['教学连廊 · 窗套与散水',links],
  ['博士楼 · 柱脚与雨棚节点',boshi],
  ['图书馆 · 弧窗与外阶',library],
  ['博学楼 · 窗楣与台阶',teaching],
  ['西侧校道 · 红灰铺砖与边沟',avenueEdges]
];
