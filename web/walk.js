// Campus lengths are metres. Camera bob and roll are render offsets only,
// never part of the saved camera or of the walkability test.
export const eyeHeight=1.65;
const walk=1.85,brisk=3.85,gravity=11.6,launch=3.54;
export const paces=[
  {name:'快走',speed:brisk},
  {name:'跑步',speed:5.8},
  {name:'冲刺',speed:8}
];
const prepare=.082,absorb=.24;
const approach=(from,to,dt,rate)=>to+(from-to)*Math.exp(-rate*dt);
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const PI=Math.PI;

// Angles in radians measured from a hanging arm, positive towards the front.
// Drive the shoulder opposite the foot. A small phase lag lets the elbow
// finish its swing after the shoulder has already changed direction.
export function armPose(s,m){
  const cross=Math.sin(2*PI*m.phase)*m.amount;
  const swing=-s*(m.swing*m.forward+.62*cross*m.side);
  const lag=-s*(cross*m.forward-.62*m.swing*m.side);
  const air=m.lift,ground=1-air;
  const upper=-.09+m.amount*(.11+.12*m.quick)+swing*(.47+.13*m.quick);
  const bend=.25+m.amount*(.38+.35*m.quick)+.2*swing+.1*lag;
  const shoulder=upper*ground+(.96-.07*s)*air-2.3*m.bend;
  const forearm=shoulder+bend*ground+(.96+.04*s)*air;
  return {
    shoulder,forearm,
    wrist:forearm-.12-(.07*lag+.08*m.quick)*ground-.21*air,
    open:(.67-.18*m.amount-.29*m.quick)*ground+.94*air,
    reach:Math.max(0,swing)*ground+air
  };
}

export class Walker{
  constructor(){this.pace=0;this.reset()}
  reset(){
    this.vx=this.vz=this.speed=this.quick=this.phase=0;
    this.height=this.vy=this.bend=this.lift=0;
    this.windup=this.landing=this.sway=this.nod=0;
    this.forward=1;this.side=0;
  }
  get active(){
    return this.windup>0||this.landing>0||this.height>0||
      this.vx!==0||this.vz!==0||this.speed>0||this.sway!==0||this.nod!==0;
  }
  jump(){
    if(this.height||this.windup||this.landing>absorb*.5)return false;
    this.windup=prepare;
    this.landing=0;
    return true;
  }
  look(yaw,pitch){
    this.sway=clamp(this.sway+yaw,-.32,.32);
    this.nod=clamp(this.nod+pitch,-.23,.23);
  }
  // At a guided corner the normal idle cutoff can leave a fraction of a
  // millimetre on the wrong side of a mask pixel. Finish only that last
  // braking step, through the same axis and storey checks as advance().
  finishStep(pose,x,z,free){
    if(this.vx||this.vz||Math.hypot(pose.x-x,pose.z-z)>=.001)return false;
    if(x!==pose.x){
      if(!free(x,pose.z))return false;
      pose.x=x;
    }
    if(z!==pose.z){
      if(!free(pose.x,z))return false;
      pose.z=z;
    }
    return true;
  }
  vertical(dt){
    if(this.windup){
      this.windup=Math.max(0,this.windup-dt);
      this.bend=.073*Math.sin(PI*(1-this.windup/prepare));
      if(!this.windup)this.vy=launch;
    }
    if(this.vy||this.height){
      this.height+=this.vy*dt-gravity*dt*dt/2;
      this.vy-=gravity*dt;
      if(this.height<=0){
        this.height=this.vy=0;
        this.landing=absorb;
      }
    }
    if(this.landing){
      this.landing=Math.max(0,this.landing-dt);
      const t=1-this.landing/absorb;
      this.bend=.106*Math.sin(PI*t)*(1-t)**1.8;
    }
    this.lift=clamp(this.height/(launch*launch/(2*gravity)),0,1);
  }
  advance(dt,pose,side,ahead,fast,free,goal){
    const size=Math.max(1,Math.hypot(side,ahead));
    const target=fast?paces[this.pace].speed:walk;
    const speed=target/size;
    const sin=Math.sin(pose.yaw),cos=Math.cos(pose.yaw);
    const dx=speed*(cos*side+sin*ahead),dz=speed*(sin*side-cos*ahead);
    // Small physics steps keep diagonal movement, braking and landings
    // consistent even when the renderer takes longer than one display frame.
    // Keep the original maximum step (~3.2 cm), also when downshifting.
    const peak=Math.max(brisk,target,Math.hypot(this.vx,this.vz));
    const count=Math.max(1,Math.ceil(dt*120*(peak/brisk))),step=dt/count;
    for(let i=0;i<count;i++){
      this.vertical(step);
      const rate=this.height?3.4:side||ahead?10:15;
      this.vx=approach(this.vx,dx,step,rate);
      this.vz=approach(this.vz,dz,step,rate);
      const x=pose.x+this.vx*step,z=pose.z+this.vz*step;
      // On a short approach from an arbitrary camera, one component can
      // start below the normal idle cutoff. Let that axis accelerate until
      // both components are within the final millimetre together.
      if(Math.abs(this.vx)<.005&&(!goal||Math.abs(goal[0]-pose.x)<.00065)||!free(x,pose.z))this.vx=0;
      else pose.x=x;
      if(Math.abs(this.vz)<.005&&(!goal||Math.abs(goal[1]-pose.z)<.00065)||!free(pose.x,z))this.vz=0;
      else pose.z=z;
      const actual=Math.hypot(this.vx,this.vz);
      this.speed=approach(this.speed,actual,step,18);
      if(this.speed<.006)this.speed=0;
      this.quick=clamp((this.speed-walk)/(brisk-walk),0,1);
      if(actual>.01){
        this.forward=(sin*this.vx-cos*this.vz)/actual;
        this.side=(cos*this.vx+sin*this.vz)/actual;
      }
      // Track distance travelled, not the held key. Feet stop at a wall.
      const stride=1.59+.64*this.quick+.39*Math.max(0,actual-brisk);
      if(!this.height)this.phase=(this.phase+actual*step/stride)%1;
    }
    pose.y=eyeHeight+this.height;
    for(const key of ['sway','nod']){
      this[key]*=Math.exp(-dt*10);
      if(Math.abs(this[key])<.001)this[key]=0;
    }
  }
  sample(now,reduced=false){
    const time=reduced?0:now*.001;
    const amount=Math.min(1,this.speed/walk);
    const stride=this.phase*2*PI;
    const swing=Math.cos(stride)*amount;
    const support=amount*(1-this.lift);
    const bob=reduced?0:(.014+.008*this.quick)*support*-Math.cos(2*stride)+.0025*Math.sin(time*2.24);
    return {
      phase:this.phase,amount,quick:this.quick,swing,time,
      forward:this.forward,side:this.side,lift:this.lift,bend:this.bend,height:this.height,
      sway:reduced?0:this.sway,nod:reduced?0:this.nod,
      up:bob-(reduced?0:this.bend),
      lean:reduced?0:Math.sin(stride)*support*.017,
      roll:reduced?0:-.006*swing-.012*amount*this.side,
      fov:reduced?0:this.quick*3.8
    };
  }
}
