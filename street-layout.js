// Clear the kerbs and the original pedestrian and athlete routes.
export const avenueTrees=[24,31.9,39.8,47.7,55.6,63.5,71.4,79.3];
export const avenueLamps=[-66,-41,-18,7,32,57,82];
export const benchStops=[27.93,59.531,75.36];
export const binStops=[-67.728,-19.731,30.265,55.222,80.317];
export const basketCarts=[[136.042,36.769],[163.652,53.059],[136.042,85.717],[163.652,118.472]];

export function streetObstacle(x,z){
  if(x>131&&z>25){
    if(basketCarts.some(([u,v])=>Math.abs(x-u)<.46&&Math.abs(z-v)<.83))return true;
    if(Math.abs(Math.abs(x-150)-15.16)<1.287&&z<125){
      return Math.abs((z-26.025)%16.35-8.175)<.916;
    }
  }
  if(x< -89&&x> -99){
    if(Math.abs(x+90.117)<.573&&binStops.some(v=>Math.abs(z-v)<.941))return true;
    if(Math.abs(x+97.458)<.668&&benchStops.some(v=>Math.abs(z-v)<1.486))return true;
  }
  return false;
}
