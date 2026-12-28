// The outside shell and indoor walls have different offsets. Use the same
// measured cuts for the GLB, the glazed panels and the reveals. u runs along
// a wall, face and wall are the two coordinates normal to it.
export const bookBays=[[-134.847,3.179],[-130.556,3.179],[-125.995,2.097]];
export const lobbyCenter=12.064;
export const towerOffset=3.535;
export const towerSide=(east,n)=>[
  [64.137,1.124,.536,2.574,1],
  ...(n===1?[[66.827,3.07,.302,2.359,4]]:[]),
  ...(east?[[71.633,2.423,.525,2.593,3]]:[])
];

// Preserve the frame faces and the stone spandrels above and below each
// storey. A pane without a brick backing may still have an opaque shade.
export function windowCuts({axis,elevation,stairs,wings,panes,hallWindows}){
  const cuts=[],materials=['brick','schoolbrick',...panes];
  function cut(u,w,lo,hi,p,q,side=false,types=materials){
    const a=u-w/2,b=u+w/2;
    cuts.push({box:side?[p,q,lo,hi,a,b]:[a,b,lo,hi,p,q],materials:types});
  }
  for(let n=1;n<=5;n++){
    const y=elevation(n);
    for(const {x,dz} of wings)cut(x,3.002,y+.46,y+2.62,52.51+dz,54.31+dz);
    for(const d of [-1,1]){
      const x=axis+d*lobbyCenter;
      cut(x,2.91,y+.455,y+2.622,50.55,54.31);
      cut(x,2.91,y+.455,y+2.622,57.21,67.15);
    }
    for(const stair of stairs){
      if(stair.id==='center')continue;
      const east=stair.id==='east',d=east?1:-1,x=stair.x-d*towerOffset;
      cut(x,3.27,y+.418,y+2.791,57.5,63.61);
      cut(x,3.27,y+.418,y+2.791,74.81,75.81);
      cut(62.344,2.287,y+.514,y+2.594,east?49.23:-76.23,east?49.94:-75.55,true);
      for(const [z,w,lo,hi] of towerSide(east,n))
        cut(z,w+.02,y+lo-.022,y+hi+.022,east?49.23:-76.23,east?49.94:-75.55,true);
    }
  }
  // Closed landing doors at 2F have two superimposed layers of glass.
  // Keep their handles, the open eastern leaf and the 3F display outside.
  cut(axis,hallWindows[4].half*2,4.833,7.72,57.444,57.86,false,panes);
  cut(axis,hallWindows[4].half*2,9.008,11.763,57.444,57.68,false,panes);
  cut(axis,18.221,17.052,19.49,50.32,50.89);
  // The upper bridge is visible through the closed north transom.
  for(const s of [-1,1])cut(43.402,14.012,16.9,19.85,axis+s*9.77-.81,axis+s*9.77+.81,true,
    [...materials,'ivory','silver']);
  for(const [x,w] of bookBays)cut(x,w+.018,5.312,7.41,101.36,101.976);
  cut(109.9,14.12,4.736,8.251,-126.415,-125.994,true);
  // Narrow returns where the first and last rooms overlap neighbouring
  // facade modules. Stop at the room partitions on both sides.
  for(const [x,front,rear] of [[-127.75,-71.992,-53.344],[-127.55,-128.078,-145.32]]){
    for(const s of [-1,1]){
      cut(x+s*6.155,.537,.99,3.49,front-.36,front+.36);
      cut(x+s*2.907,.267,1.071,3.195,rear-.34,rear+.34);
    }
  }
  // Stair landing looking east. Do not cut the floor between the two rows.
  for(const [lo,hi] of [[.996,4.653],[6.668,10.983]])cut(-27.527,4.08,lo,hi,-106.15,-104.005,true);
  // West transom and the two side recesses of the auditorium.
  cut(51.65,9.72,4.692,11.59,73.49,79.56,true);
  cut(63.41,3.935,1.01,11.541,72.24,79.56,true);
  for(const z of arenaSlits)for(const y of slitRows)cut(z,.71,y-.31,y+.31,73.945,79.56,true);
  return cuts;
}
export const arenaSlits=[38.09,39.57,41.05];
export const slitRows=[3.41,4.97,6.53];

// A bay comprises a sill, head, both jambs, real glass and metal glazing
// beads. Long returns include an enclosed daylight recess behind the sill.
// Only the planes at the outer face carry exterior window divisions.
export function glazedBay(kit,{u,wall,face,width,lo,hi,height=3.066,y=0,side=false,
  columns=1,bars=[],paint=0xede9dc,frame=0x4c585b,rail=false,outerGrid=false}){
  const {box,metal,glass,light}=kit;
  const dir=Math.sign(face-wall),span=Math.abs(face-wall),mid=(wall+face)/2,h=hi-lo;
  const at=(a,b,c,w,t,d)=>side?[c,y+b,a,d,t,w]:[a,y+b,c,w,t,d];
  const center=(lo+hi)/2;
  if(lo>0)box(paint,...at(u,lo/2,wall,width,lo,.158));
  if(height>hi)box(paint,...at(u,(height+hi)/2,wall,width,height-hi,.158));
  const deep=span>2.3;
  const bottom=deep?0:lo,top=deep?height:hi;
  for(const s of [-1,1]){
    box(paint,...at(u+s*(width/2-.024),(top+bottom)/2,mid,.048,top-bottom,span+.125));
    if(deep)box(0x5d5852,...at(u+s*(width/2-.036),.08,mid,.061,.16,span));
  }
  box(paint,...at(u,top+.036,mid,width,.072,span+.081));
  box(0xc1b9a5,...at(u,bottom-.036,mid,width,.072,span+.081));
  if(deep){
    if(lo>0)box(paint,...at(u,lo/2,face-dir*.063,width,lo,.121));
    if(height>hi)box(paint,...at(u,(height+hi)/2,face-dir*.063,width,height-hi,.121));
    for(let t=1.84;t<span-.59;t+=3.1){
      const z=wall+t*dir;
      box(0xb1b9b5,...at(u,height-.034,z,1.342,.071,.246));
      light(...at(u,height-.081,z,1.12,.024,.162));
      box(0x8e8675,...at(u,.002,z,width,.003,.025));
    }
  }
  box(0xcebea0,...at(u,lo,wall-dir*.018,width+.081,.045,.284));
  box(0x605548,...at(u,lo-.029,wall-dir*.145,width+.069,.016,.025));
  // Some exterior kits already draw a clear grid across the whole opening.
  if(outerGrid)return;
  for(let i=0;i<=columns;i++){
    const a=u-width/2+width*i/columns;
    if(i<columns)glass(...at(a+width/(2*columns),center,face,width/columns,h,.009));
    metal(frame,...at(a,center,face-dir*.014,.056,h+.04,.097));
  }
  for(const b of [lo,...bars,hi])metal(frame,...at(u,b,face-dir*.013,width,.053,.098));
  if(rail){
    metal(0x899697,...at(u,1.034,wall-dir*.108,width,.047,.052));
    for(const s of [-1,1])metal(frame,...at(u+s*width*.34,(1.034+lo)/2,wall-dir*.108,.024,1.034-lo,.032));
  }
}
