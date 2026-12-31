import {library as lib,libraryStair,angle,centre,outerRadius,rotunda,ringPoint,openToGallery} from './buildings/library.js?v=47';
import {wingAreas} from './wing-plan.js?v=47';
import {staircases} from './buildings/staircases.js?v=47';
import {librarySide} from './entry-layout.js?v=47';
// The two signed entrances in the 2026 registration album. See docs/fieldwork.md.
// Projecting letters and handrails are solids. No photography is used as a map.
import * as T from './three.js';
import {facade,glazingBatch,skylight,libraryTrees} from './facades.js?v=47';
import {letters} from './letters.js?v=25';

const chalk=0xe2e0da, stone=0xcebfaa, trim=0xb6bbb8, dark=0x373b3c;
const bronze=0x756051, iron=0x414346, shadow=0x262628, brick=0x474548;

function plaque(root,text,x,y,z,angle,size,spacing){
  const gold=new T.MeshStandardMaterial({color:0xeabb67,metalness:.32,roughness:.33,emissive:0x4a2904});
  for(const [i,char] of [...text].entries()){
    const path=new T.ShapePath();
    for(const [a,b,...strokes] of letters[char]){
      path.moveTo(a,b);
      for(const p of strokes){
        if(p.length===2)path.lineTo(...p);
        else path.bezierCurveTo(...p);
      }
      path.currentPath.closePath();
    }
    const geometry=new T.ExtrudeGeometry(path.toShapes(true),{
      depth:62,bevelThickness:5,bevelSize:4,bevelSegments:1,curveSegments:4
    });
    geometry.center();
    geometry.scale(size/1000,size/1000,size/1000);
    const letter=new T.Mesh(geometry,gold);
    letter.position.set(x,y+(1-i)*spacing,z);
    letter.name=text+' · '+char;
    letter.rotation.y=angle;
    letter.receiveShadow=letter.castShadow=true;
    root.add(letter);
  }
}

export function boshi(kit,group,materials){
  const glass=glazingBatch(group,materials.window),wall=glazingBatch(group,materials.brick);
  const roof=skylight(group);
  const x=-13.15,z=-46.52;
  const w=facade(kit,glass,x,z),masonry=facade(kit,wall,x,z);
  const {block,strip,rod,pt}=w;
  // The five glazed leaves and the inset reveal belong to the interior.
  block(shadow,0,10.242,-.37,14.87,12.426,.48);
  block(chalk,0,4.028,.093,10.62,.52,.58);
  block(trim,0,4.325,.13,10.64,.081,.686);
  w.grid(0,4.37,16.23,.12,10.56,12,[5.75,7.13,8.51,9.89,11.27,12.65,14.03,15.41],bronze,.069);
  for(const s of [-1,1]){
    block(brick,s*6.446,8.343,.18,2.398,16.248,.919);
    masonry.pane(s*6.44,.456,16.454,.647,2.422);
    block(iron,s*6.44,.246,.267,2.43,.443,.838);
    for(const y of [.67,.902,1.134])block(iron,s*6.44,y,.659,2.403,.026,.048);
    // Paired white piers carry the longitudinal steel beams.
    for(const v of [2.79,3.647]){
      block(chalk,s*6.56,4.918,v,.48,9.53,.47);
      block(stone,s*6.56,.163,v,.546,.302,.537);
      block(dark,s*6.56,9.542,v,.55,.25,.555);
    }
    block(iron,s*6.56,9.74,2.221,.227,.362,3.532);
  }
  plaque(group,'博士楼',x+6.432,5.03,z+.745,0,.825,1.678);
  // Top glazing, secondary bronze bars, cable bracing and a front gutter.
  for(let j=-6;j<=6;j++){
    const u=j*1.182;
    block(iron,u,9.776,2.096,.132,.255,3.88);
    if(j%2===0)strip(u,9.634,2.096,.06,.029,2.66);
    if(j===6)continue;
    for(const v of [.42,2.168]){
      rod(trim,.012,[u,9.918,v],[u+1.18,9.918,v+1.746]);
      rod(trim,.012,[u+1.18,9.918,v],[u,9.918,v+1.746]);
    }
  }
  for(let j=0;j<=4;j++)block(bronze,0,9.948,.408+j*.874,14.38,.106,.08);
  block(iron,0,9.658,3.715,14.6,.323,.244);
  block(dark,0,9.936,4,14.619,.178,.128);
  roof.quad(pt(-7.257,9.998,.272),pt(-7.257,9.998,4.02),pt(7.257,9.998,4.02),pt(7.257,9.998,.272));
  wall.finish();glass.finish();roof.finish();
}

// East side of the library. The round reading room projects above a solid
// plinth. Floor edges, railings and mullions follow the same tapered chords.
function drum(kit,wall,glass){
  const {box,tube,strip}=kit;
  const da=angle;
  const r=outerRadius;
  const pt=(a,y,extra=0)=>ringPoint(a,y,r(y)+extra);
  for(let i=-rotunda.segments/2;i<rotunda.segments/2;i++){
    const a=i*da,b=a+da,t=(a+b)/2,turn=Math.PI/2-t;
    const band=(color,y,h,d,extra)=>{
      const radius=r(y)+extra;
      box(color,...pt(t,y,radius*Math.cos(da/2)-r(y)),2*radius*Math.sin(da/2)-.006,h,d,turn);
    };
    const base=(a,y)=>ringPoint(a,y,rotunda.r-.266);
    wall.quad(base(b,.005),base(a,.005),base(a,4.39),base(b,4.39));
    for(const y of [.18,.411,.642,.873]){
      const p=base(t,y);
      box(0x494644,...p,1.107,.218,.097,turn);
    }
    // Replace only the lower ring with clear reading-room glazing. The
    // northern three bays on each side open directly into the link.
    const passage=openToGallery(i);
    glass.quad(pt(b,8.69),pt(a,8.69),pt(a,13.424),pt(b,13.424));
    for(const y of [4.278,13.55]){
      band(chalk,y,.503,.476,.13);
      band(trim,y+.234,.061,.484,.18);
    }
    for(const y of [5.603,6.74,7.872,8.982,10.1,11.214,12.342]){
      if(!passage||y>8.69)band(iron,y,.057,.139,.032);
    }
    for(const y of [4.54,9.04]){
      if(y===4.54&&passage)continue;
      band(0x8e948f,y+.058,.217,.098,.036);
      for(let j=0;j<8;j++){
        const ang=a+j*da/8;
        tube(trim,.011,pt(ang,y+.154,.053),pt(ang,y+1.07,.057));
      }
      tube(trim,.031,pt(a,y+1.07,.073),pt(b,y+1.07,.073));
      if(i%2===0)strip(...pt(t,y+.189,.036),.975,.026,.044,turn);
    }
    tube(dark,.044,pt(a,passage?8.68:4.43,.058),pt(a,13.501,.058));
  }
  tube(dark,rotunda.r+.188,[centre.x,4.046,centre.z],[centre.x,4.19,centre.z]);
  tube(trim,rotunda.r+1.57,[centre.x,13.49,centre.z],[centre.x,13.804,centre.z]);
}

// Two flights flank a sloping centre panel. Ten metres of run leaves a level
// landing in front of the upper entrance. The relief itself is not legible.
function staircase({box,tube},z){
  const {foot:first,run,steps,half}=libraryStair;
  const last=first-run,rise=lib.y/steps,tread=run/steps;
  const slope=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-Math.atan(lib.y/run));
  for(let i=0;i<steps;i++){
    const x=first-tread*(i+.5),y=(i+1)*rise;
    const slab=Math.min(y,.449);
    box(0xab9b89,x,y-slab/2,z,tread+.004,slab,2*half);
    box(stone,x,y-.042,z,tread+.023,.088,11.094);
    for(const s of [-1,1])box(0x887b70,x+.138,y+.003,z+3.23*s,.034,.012,4.12);
  }
  box(0xdac6aa,-110.3,2.352,z,10.913,.222,2.038,slope);
  for(let j=-5;j<=5;j++)box(0xc8b79e,-110.3,2.47,z+j*.169,10.96,.032,.034,slope);
  for(const s of [-1,1])for(const offset of [1.112,5.407]){
    const u=z+offset*s;
    for(const [h,d] of [[.193,.233],[.419,.122],[.906,.144],[1.149,.21]]){
      box(0xe4d4bb,-110.3,2.2+h,u,11.024,d,.205,slope);
    }
    for(let j=0;j<=7;j++){
      const x=first-run*j/7,y=lib.y*j/7+.074;
      box(stone,x,y+.601,u,.259,1.246,.252);
      box(0xe7d7be,x,y+1.237,u,.31,.162,.298);
      tube(stone,.104,[x,y+1.308,u],[x,y+1.473,u]);
      if(j===7)continue;
      for(let k=1;k<=3;k++){
        const a=j+k/4;
        box(chalk,first-run*a/7,lib.y*a/7+.652,u,.085,.531,.117);
      }
    }
  }
  box(stone,-117.146,4.26,z,3.715,.28,11.214);
  for(const s of [-1,1]){
    const u=z+5.402*s;
    for(const x of [-111.29,-115.42]){
      const h=(first-x)*lib.y/run-.226;
      box(chalk,x,h*.5,u-s*.509,.355,h,.352);
    }
    box(stone,-110.61,2.254,u,10.296,.473,.282,slope);
    for(const y of [4.63,5.243,5.547])box(chalk,-117.136,y,u,3.72,.147,.199);
    for(let j=0;j<=10;j++)box(stone,-115.35-j*.342,4.961,u,.142,1.078,.158);
  }
}

export function readingRoom(kit,group,materials){
  const {box,tube,strip}=kit,angle=Math.PI/2;
  const glass=glazingBatch(group,materials.window),wall=glazingBatch(group,materials.brick);
  const roof=skylight(group);
  drum(kit,wall,glass);
  // Fold the east face back to the bridge. The gold name is on the flat
  // brick pier to the right of the curved glass in the photograph.
  // Open the second floor of the pier in line with the new reading hall.
  // Its occupied strip is behind the lettering, outside the glazed drum.
  box(brick,-121.052,2.188,122.61,11.603,4.376,7.085);
  // Retain the signed corner outside the new gallery and the backing
  // beside the drum. The north arm now turns west at both upper levels.
  box(brick,-117.075,11.283,122.61,3.65,4.898,7.085);
  box(brick,-122.916,11.283,124.362,8.032,4.898,3.582);
  box(brick,-117.497,6.589,121.381,4.482,4.516,4.627);
  box(brick,-115.44,6.589,124.771,.41,4.516,2.751);
  const pier=facade(kit,wall,-115.208,122.61,angle);
  pier.pane(0,.019,13.735,0,7.139);
  // Carry the grey brick around the exposed corner beside the round room.
  facade(kit,wall,-116.647,126.166).pane(0,.015,13.728,0,2.836);
  const returnWall=facade(kit,wall,-120.99,119.031,Math.PI);
  returnWall.pane(0,.018,4.371,0,11.684);
  returnWall.pane(-3.948,8.329,13.713,0,3.716);
  returnWall.pane(-3.38,4.371,8.329,0,4.929);
  for(const y of [.116,.339,.562,.785,1.008])pier.block(iron,0,y,0,7.14,.207,.118);
  pier.block(trim,0,13.813,-.114,7.14,.145,.494);
  plaque(group,'图书馆',-115.11,8.197,121.91,angle,1.034,1.987);
  const z=lib.z;
  // South face of the north wing, seen on the right of the library photograph.
  const face=facade(kit,glass,-109.456,102.36);
  // Preserve the projection and the facade fittings, but split both
  // solid backings at every actual window, including the half landings.
  const apertures=wingAreas.filter(r=>r.zone==='library').flatMap(r=>
    r.bays.filter(b=>b.side==='z1'&&Math.abs(b.face-102.36)<.01)
      .map(b=>({...b,lo:b.lo+r.y,hi:b.hi+r.y})))
    .concat(staircases.find(t=>t.zone==='library').bays);
  const relief=facade(kit,wall,-109.456,102.332);
  const breaks=[.012,16.129,...apertures.flatMap(b=>[b.lo,b.hi])].sort((a,b)=>a-b);
  for(let i=1;i<breaks.length;i++){
    const a=breaks[i-1],b=breaks[i];
    if(b-a<.001)continue;
    function span(l,r){
      const u=(l+r)/2+109.456;
      if(r-l<.001)return;
      relief.pane(u,a,b,0,r-l);
      face.block(brick,u,(a+b)/2,-.348,r-l,b-a,.626);
    }
    let start=-119.134;
    for(const hole of apertures.filter(v=>v.lo<b&&v.hi>a).sort((p,q)=>p.u-q.u)){
      span(start,hole.u-hole.width/2);
      start=hole.u+hole.width/2;
    }
    span(start,-99.778);
  }
  face.block(trim,0,16.198,-.098,19.453,.186,.604);
  face.block(iron,0,.283,.024,19.367,.549,.209);
  for(let row=0;row<4;row++){
    const y=1.29+3.896*row;
    for(const u of [-7.13,-4.23,-1.32,2.87,6.89]){
      if(apertures.some(v=>Math.abs(v.u+109.456-u)<1.25&&v.lo<y+2.23&&v.hi>y))continue;
      face.grid(u,y,y+2.23,.016,2.041,3,[y+1.72],dark,.054);
      face.block(trim,u,y-.169,.069,2.1,.34,.148);
      face.block(chalk,u,y+2.313,.069,2.14,.136,.195);
      if(row)face.rod(iron,.03,[u-1.04,y+.718,.193],[u+1.04,y+.718,.193]);
    }
  }
  face.block(chalk,5.018,.523,.401,1.119,.792,.607);
  face.rod(iron,.31,[4.923,.54,.683],[4.923,.54,.732]);
  for(let j=-3;j<=3;j++)face.block(trim,4.923,.54+j*.073,.748,.598,.019,.029);
  for(const [x,v] of libraryTrees){
    box(0x635a46,x,.057,v,1.71,.06,1.71);
    for(const s of [-1,1]){
      box(stone,x+.87*s,.116,v,.133,.172,1.844);
      box(stone,x,.116,v+.87*s,1.647,.17,.134);
    }
  }
  staircase(kit,z);
  // A recessed door below the terrace, a high gallery with open stonework,
  // and the glazed doors at the head of the stairs.
  const w=facade(kit,glass,lib.x,z,angle);
  const side=facade(kit,wall,-118.865,110.525,angle);
  const {z:door,span,top,y}=librarySide;
  for(const [lo,hi,base] of [[101.865,door-span/2,0],[door+span/2,119.185,0],[door-span/2,door+span/2,y+top]]){
    const v=(lo+hi)/2;
    box(brick,-118.972,(4.26+base)/2,v,.184,4.26-base,hi-lo);
    side.pane(110.525-v,base+.006,4.292,0,hi-lo);
  }
  // Leave a northbound aisle beneath the original library terrace.
  for(const [a,b] of [[-126.314,-124.112],[-120.614,-119.064]])
    box(brick,(a+b)/2,2.13,107.66,b-a,4.26,11.57);
  box(brick,-122.363,4.133,107.66,3.542,.254,11.57);
  for(let i=0;i<3;i++)box(stone,-117.78-.378*i,.086*(i+1),117.455,.404,.172*(i+1),2.71);
  for(const s of [-1,1]){
    const u=117.455+s*1.277;
    tube(iron,.033,[-117.64,1.013,u],[-118.8,1.526,u]);
    for(let j=0;j<=3;j++)tube(iron,.022,[-117.68-.343*j,.16,u],[-117.68-.343*j,1.048+.151*j,u]);
  }
  // The upper bays and their interior reveals now come from the wing plan.
  for(const y of [4.254,8.529,12.438]){
    w.block(chalk,-.196,y,y<6?-.38:.575,17.41,.363,y<6?3.721:1.811);
    w.block(trim,-.196,y+.198,1.41,17.454,.08,.248);
  }
  for(let i=-2;i<=2;i++){
    const u=i*4.098;
    w.block(chalk,u,8.49,1.12,.286,8.157,.332);
    if(Math.abs(i)===2)w.block(chalk,u,2.053,1.12,.402,4.124,.416);
  }
  // Clear doors, borrowed light and their room-side reveals use the same
  // dimensions as the walking mask in commons-layout.js.
  for(const s of [-1,1]){
    w.block(iron,s*3.842,6.394,.055,.22,4.03,.355);
    for(const y of [4.535,4.927,5.312])w.block(stone,s*6.595,y,1.296,3.501,.126,.189);
    for(let j=0;j<=8;j++)w.block(stone,s*(4.89+.437*j),4.877,1.292,.104,.931,.134);
  }
  for(let j=-5;j<=5;j++){
    w.block(iron,j*1.044,8.313,2.027,.104,.153,4.26);
    if(j%2===0)strip(-116.939,8.216,z+j*1.044,2.969,.02,.044);
  }
  for(const d of [.42,1.617,2.814,4.022])w.block(trim,0,8.416,d,11.126,.102,.094);
  w.block(dark,0,8.295,4.116,11.187,.196,.142);
  for(const s of [-1,1])w.rod(trim,.038,[s*4.142,9.837,1.1],[s*4.142,8.319,4.072]);
  roof.quad(w.pt(-5.534,8.456,0),w.pt(-5.534,8.456,4.164),w.pt(5.534,8.456,4.164),w.pt(5.534,8.456,0));
  wall.finish();glass.finish();roof.finish();
}
