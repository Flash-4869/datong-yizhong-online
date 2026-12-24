// World coordinates in metres. The east bay of 博学楼（1） shares the
// landing elevation. No saved view needs a special absolute Y coordinate.
export const landing=4.819;
export const frontDoor=-8.692;
export const classDoors=[2.08,9.38];
export const roomStart={x:9.43,y:1.65,z:61.45,yaw:-2.02,pitch:-.171,fov:67};
export const desks=Array.from({length:36},(_,i)=>{
  const row=Math.floor(i/6),col=i%6;
  return {x:3.52+row*.95,z:64.5+(Math.floor(col/2)-1)*2.28+(col%2-.5)*.65};
});
export const inRoom=(x,z)=>x>1.1&&x<10.34&&z>60.55&&z<68.5;
export const inHall=(x,z)=>x> -10.65&&x<10.34&&z>54.1&&z<=60.55&&(x>1.1||z<57.91);

// Walking space is eroded by the camera radius. Return undefined beyond
// the building to delegate to the original ground mask.
export function schoolPath(x,z){
  if(z<53.8||z>79.64||x< -24.34||x>10.5)return;
  if(z>79.36)return x< -1.95?true:undefined;
  if(z>=67.55&&x< -1.95){
    if(z<67.78)return x> -20.21&&x< -6.29&&
      (z<67.68||Math.abs(x+8.87)>.42&&Math.abs(x+17.43)>.42);
    if(z<68.02)return x> -23.53&&x< -2.75&&Math.abs(x+8.87)>.42&&Math.abs(x+17.43)>.42;
    if(x<=-23.54||x>=-2.75||Math.abs(x+8.87)<.42||Math.abs(x+17.43)<.42)return false;
    return z>74.9||Math.abs(x+13.15)>3.89;
  }
  if(z>69.46)return;
  if(x< -20.46)return;
  if(x< -10.65)return z>58.21&&z<67.55&&x> -20.02;
  if(z>58.21&&z<67.55&&x< -6.3)return true;
  if(Math.abs(x-frontDoor)<.435&&z>=56.99&&z<=58.25)return true;
  if(x< -10.24||x>9.99||z<54.59)return false;
  if(z<=57.01)return true;
  if(x<1.5)return false;
  if(z<60.18)return z<59.11||x>1.735&&x<9.702;
  if(z<60.91)return classDoors.some(door=>Math.abs(x-door)<.38);
  if(z>67.95)return false;
  if(z>61.66&&z<67.35&&x<1.575)return false;
  if(x>1.746&&x<2.73&&Math.abs(z-64.5)<1.11)return false;
  if(x>9.61&&Math.abs(z-64.5)<2.29)return false;
  if(x>9.42&&z>67.26)return false;
  return !desks.some(d=>x>d.x-.4&&x<d.x+.81&&Math.abs(z-d.z)<.495);
}

export function schoolFloor(x,z){
  if(!inRoom(x,z)&&schoolPath(x,z)!==true)return;
  if(z>67.55&&x< -1.95){
    // 15 + 16 risers, with a deeper tread at the mid landing.
    if(z>=74.54)return Math.min(2.38,Math.max(0,(79.24-z)*2.38/4.70));
    return Math.min(landing,2.38+Math.max(0,73.43-z)*(landing-2.38)/5.03);
  }
  return landing+(inRoom(x,z)&&x<2.8&&Math.abs(z-64.5)<2.77?.135:0);
}

// Either side of every pair is accessible. The ray of sight is independent
// of the seat choice so a touch user can also sit while facing the board.
export function nearbySeat(x,z){
  if(!inRoom(x,z))return;
  let best=.985,seat;
  desks.forEach((d,i)=>{
    const distance=Math.hypot(x-d.x-.39,z-d.z);
    if(distance<best){best=distance;seat=i}
  });
  return seat;
}

// Share an occupied seat through the normal camera format. Only these exact
// eye positions are restorable inside furniture. Standing always uses an aisle.
export function seatedAt(i){
  const {x,z}=desks[i];
  return {x:x+.38,y:1.19,z};
}

export function savedSeat(view){
  if(!view||Math.abs(view.y-1.19)>.001)return;
  const i=nearbySeat(view.x,view.z);
  if(i===undefined)return;
  const {x,z}=seatedAt(i);
  if(Math.hypot(view.x-x,view.z-z)>.001)return;
  return {x,z:z+(i%2?.65:-.65)};
}
