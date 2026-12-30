// Metres in the east first bay. Only the room transform (dx, floor y, dz)
// changes between the forty classrooms. Diagrams use the same local grid.
import {axis} from '../layout.js?v=11';
export {axis};
export const landing=4.819,rise=3.9;
export const room={
  front:60.54,back:68.5,middle:64.5,centre:5.705,
  doors:[2.08,9.38],clear:1.16,
  windows:[3.56,7.85],glass:68.871,
  hallWindow:2.992,
  lectern:{x:2.164,w:.702,d:1.74},
  stage:{x:1.977,w:1.62,d:5.55},
  cabinet:{x:10,w:.397,d:4.02}
};
export const tallSash=level=>level===1||level===5;
export const paneWidth=tall=>tall?3.89:3.185;
export const deskGrid={first:3.52,rows:6,pitch:.95,pairs:3,aisle:2.28,chair:.382,jitter:.046};
export const fanCentres=[4.47,7.25].flatMap((x,row)=>[-1,1].map(side=>({
  x,z:room.middle+side*1.57,row,side,name:(row?'后':'前')+(side===-1?'北':'南')
})));
export const portal={offset:4.514,width:2.406,depth:3.674};
export const bridgeDoors=[-portal.offset,portal.offset];
// d grows north from the teaching hall. Side openings meet the west/east
// aisles on either side of the rear stair shafts.
export const gallery={start:54.24,length:35.85,width:19.54,half:6.516,
  south:{d:17.975,w:4.823},partition:{d:24.78,w:6.394},
  sides:[{d:20.11,w:2.04},{d:29.25,w:1.96},{d:33.9,w:1.896}]
};
export const gallerySides=gallery.sides.map(({d,w})=>({d,w,z:gallery.start-d,lo:d-w/2,hi:d+w/2}));
