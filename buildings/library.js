// Metres. The gallery, archive and round reading room use local x/z
// measured from the east doors. Exterior meshes and drawings use campus x/z.
export const library={id:'library',x:-118.834,y:4.4,z:110.2,depth:7.32,height:3.86};
export const rotunda={x:-123-library.x,z:131-library.z,r:7.24,segments:40,
  flare:.1375,datum:4.236,first:-7,missing:6};
export const centre={x:library.x+rotunda.x,z:library.z+rotunda.z};
export const angle=2*Math.PI/rotunda.segments;
export const openToGallery=i=>i>=rotunda.first-rotunda.missing&&i<rotunda.first;
export const outerRadius=y=>rotunda.r+.12+rotunda.flare*(y-rotunda.datum);
export const ringPoint=(a,y,r)=>[centre.x+Math.cos(a)*r,y,centre.z+Math.sin(a)*r];
export const libraryStair={foot:-105.3,run:10,steps:28,half:5.52,divider:1.112,pier:1.12,offset:4.1};
export const link={
  east:-1.506,west:-library.depth+.072,north:-7.284,
  sideLights:[[-5.586,3.474,3],[6.335,5.088,5]],westLight:{z:-.295,span:13.91},
  entry:{step:7.457/4,count:4,open:[1,2]},stool:-2.765
};
export const readingTable={w:1.517,d:6.342};
export const readingSeats=[-2.4,-1.2,0,1.2,2.4];
export const stacks=[-4.18,-6.06];
export const chairOffset=i=>1.013+i%3*.038;
export const windowStools=Array.from({length:5},(_,i)=>5.715+i*1.315);
export const archive={
  west:-17.571,east:-.451,north:-21.0285,south:-8.7495,
  side:{z:-10.27,w:2.18},eastDoor:{z:-18.647,w:2.241},westDoor:{z:-14.233,w:2.283},
  door:{x:-2.764,w:2.5},
  shelf:{z:-14.61,d:5.903,w:.828},table:{x:-15.336,w:.926,d:3.132,chair:-14.682,pitch:.987}
};
export const bookRows=[6.172,8.382,10.592,12.802];
export const archiveTables=[-11.18,-17.17];
export const throughArchive=x=>Math.abs(x-archive.door.x)<archive.door.w/2-.32;
export const eastDoors=link.entry.open.map(i=>(i-(link.entry.count-1)/2)*link.entry.step);
