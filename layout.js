// Metres in the Blender grid, north = -z. The two route diagrams show the
// shape of the walks. Widths and curvature are fitted to the existing doors.
export const axis=-13.15;
const distance=x=>Math.abs(x-axis);
export const gardenArc=x=>-33+22*Math.pow(distance(x)/61,2.45);
export const plazaArc=x=>79.4+8.8*Math.pow(distance(x)/64,2.4);

function strip(left,right,north,south){
  return {left,right,north,south};
}
const rect=(l,r,n,s)=>strip(l,r,()=>n,()=>s);
const wing=(side,a,b,n,s)=>strip(axis+(side<0?-b:a),axis+(side<0?-a:b),n,s);

export const beds=[];
export const paths=[];
export const planting=[];
export const benches=[];
for(const side of [-1,1]){
  // 两道绿地之间的弧形小径，中央留出楼门前的直道。
  beds.push(wing(side,10,61,()=>-42,x=>gardenArc(x)-2),
            wing(side,10,61,x=>gardenArc(x)+2,x=>gardenArc(x)+11));
  paths.push(wing(side,10,61,x=>gardenArc(x)-2,x=>gardenArc(x)+2));
  for(let i=0;i<7;i++){
    const x=axis+side*(13.4+i*7.3),z=gardenArc(x);
    planting.push([i===1?'autumn':'broad',x,.11,-38,6.2,8.4+i%3*.68],
                  [i===5?'autumn':'tree',x,.11,z+6.3,5.6+i%2*.8,7.4+i%3*.59]);
    if(i>=4)planting.push(['tree',x,.11,z-5.4,6.1,8.5]);
  }
  for(let i=0;i<24;i++){
    const x=axis+side*(11.3+2.1*i),z=gardenArc(x);
    planting.push(['shrub',x,.11,z-3.4,2.2,1.03],
                  [i%7===2?'red':'shrub',x,.11,z+9.4,2.3,1.12]);
  }
  for(const d of [19,38]){
    const x=axis+side*d;
    benches.push([x,gardenArc(x)+12.2,-Math.atan((gardenArc(x+1)-gardenArc(x-1))/2)]);
  }

  // 博学楼两翼的绿化和台阶前的弧形铺装。
  beds.push(wing(side,15,59,x=>plazaArc(x)-2.55,x=>plazaArc(x)-.48));
  for(let i=0;i<22;i++){
    const x=axis+side*(16+2*i);
    planting.push(['shrub',x,.11,plazaArc(x)-1.5,2.16,1.18]);
  }
}
beds.push(rect(-73.4,-67.4,93,116),rect(39.4,45.4,93,116),
          rect(-67.3,-40.3,117.5,130.5),rect(12.3,39.3,117.5,130.5),
          rect(53.93,57.07,104,130.5),rect(53.93,57.07,136.4,139));
paths.push(rect(axis-10,axis+10,-44.8,-21.4),
           strip(axis-64,axis+64,plazaArc,x=>plazaArc(x)+4.35),
           rect(-77,62,131.7,135.7),rect(57.8,62,49.6,131.7),rect(62,72.6,49.6,53.8));

export function contains({left,right,north,south},x,z){
  return x>=left&&x<=right&&z>=north(x)&&z<=south(x);
}
// Replace only the old garden beds and their static objects, never the
// flag base, gates, stairs, or the classroom walls in the same GLB meshes.
export const inYard=(x,z)=>x>-77&&x<51&&z>-43&&z<11;
const flank=(x,z)=>z>82&&z<116.3&&((x>-76.5&&x<-67)||(x>39&&x<46));
export function replaceBed(x,z){
  return inYard(x,z)||flank(x,z)||
    (z>117.2&&z<138&&((x>-68&&x<-40)||(x>12&&x<40)))||
    (x>53.6&&x<57.4&&z>103.6&&z<139.4);
}
export function removePlant(x,z){
  return inYard(x,z)||(flank(x,z)&&z<93.5)||
    (z>129.9&&z<136.9&&replaceBed(x,z));
}
export const renewedGround=(x,z)=>inYard(x,z)||(flank(x,z)&&z<93);
export function gardenObstacle(x,z){
  if(x< -78||x>58||z< -43||z>140)return false;
  return beds.some(b=>contains(b,x,z))||benches.some(([bx,bz,a])=>
    Math.abs(x-bx)<1.45&&Math.abs(z-bz+Math.tan(a)*(x-bx))<.63);
}

// Sampling the same borders for the 3D mesh and the navigation/photo map
// avoids independent hand-drawn outlines drifting across a building.
export function outline(b,spacing){
  const count=Math.ceil((b.right-b.left)/spacing);
  const xs=Array.from({length:count+1},(_,i)=>b.left+(b.right-b.left)*i/count);
  return [...xs.map(x=>[x,b.north(x)]),...xs.reverse().map(x=>[x,b.south(x)])];
}
