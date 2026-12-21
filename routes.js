// Routes are on clear strips of pavement in the campus metre grid. The height
// is the top of the paving in the detailed model. Local forward is +Z.
const TAU=2*Math.PI;
const ease=t=>t*t*(3-2*t);
const chat=(x,z,yaw,y)=>()=>({x,z,yaw,y,speed:0});
function path(x,z,toX,toZ,start,y,speed=1.18){
  const dx=toX-x,dz=toZ-z,duration=Math.hypot(dx,dz)/speed;
  const segment=duration+1.8;
  return t=>{
    const phase=(t+start)%(2*segment);
    const back=phase>=segment,age=phase%segment;
    const u=Math.min(1,age/duration),f=back?1-u:u;
    const turn=ease(Math.max(0,Math.min(1,(age-duration-.3)/1.15)));
    return {x:x+dx*f,z:z+dz*f,y,yaw:Math.atan2(dx,dz)+Math.PI*(Number(back)+turn),
      speed:speed*Math.min(1,age*4,Math.max(0,duration-age)*4)};
  };
}

// Constant arc length across both bends, with independent starting positions.
function lap(radius,start,speed){
  const straight=84,bend=Math.PI*radius,half=straight+bend;
  return t=>{
    const d=(start+t*speed)%(2*half);
    const s=d<half?1:-1,leg=d%half;
    const a=Math.max(0,(leg-straight)/radius);
    return {x:120.8+s*radius*Math.cos(a),y:.036,
      z:-70.6+s*(42-Math.min(straight,leg)-radius*Math.sin(a)),
      yaw:Math.PI+a+(s<0?Math.PI:0),speed};
  };
}

export const routes=[
  // Schoolmates waiting by the south gate, and two pairs crossing the plaza.
  chat(-18.74,156.15,1.04,.009),chat(-17.68,156.45,-1.23,.009),
  path(-30,151,-4,151,12.5,.009),path(-30,152.1,-4,152.1,12.15,.009),
  path(-7,155,-33,155,1.65,.009),
  path(-34,112,8,112,6.8,.027),path(-34,113.1,8,113.1,7.07,.027),
  path(-9,89.2,-56,89.2,12,.027,1.07),
  chat(-21.6,94.4,1.55,.027),chat(-20.4,94.3,-1.2,.027),
  path(-46,45.2,-26,45.2,8,.002),
  path(-63,-16,25,-16,24,.033),path(-63,-17,25,-17,24.3,.033),
  chat(-43.2,-7,.65,.034),chat(-42.4,-6.3,-2.17,.034),
  // Runners, then students on the outdoor courts.
  lap(42.85,2*(84+Math.PI*42.85)-10,3.17),
  lap(41.55,2*(84+Math.PI*41.55)-15,3.08),
  lap(39.2,122,2.86),lap(44,212,3.32),
  chat(143.6,91.1,-1.38,.034),chat(142.4,91,1.21,.034),
  path(138.6,74.4,162.8,74.4,8,.034,1.58),
  // Library courtyard, north bike shelter and the path to the courts.
  path(-112.6,131,-99,131,9,.025,.94),
  chat(-110.2,124.6,1.35,.025),chat(-109,124.8,-1.83,.025),
  chat(-66.4,-142.8,.83,.047),chat(-65.3,-142.1,-2.22,.047),
  path(-40,-132.6,24,-132.6,14,.035),
  // The western campus road and the open court between the dormitories.
  path(-94.4,15,-94.4,-39,5,.018,1.14),
  path(-95.3,15,-95.3,-39,5.2,.018,1.14),
  path(-115,-86,-141,-86,12,.02,1.12),
  chat(-121.7,-112.1,1.32,.018),chat(-120.5,-112,-1.9,.018)
];
