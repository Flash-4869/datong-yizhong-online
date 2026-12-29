import {lanes,leafWidth} from './entry-layout.js?v=43';
import {surface,randomStream} from './classroom-kit.js?v=42';
import {sign} from './classroom-art.js?v=43';

export const half=Math.PI/2;
export const ivory=0xf0ece0,oak=0xb48053,walnut=0x724934,iron=0x374748,steel=0xb2bab6,
  gold=0xc09a60,pine=0x204d4a,grout=0xc5c5bb;

// Break a wall into solid lengths instead of putting a transparent plane in
// front of a collider. Openings and their lintels are specified in metres.
export function wall(kit,d,left,right,h,openings=[],finish=ivory,foot=pine){
  const {box}=kit;
  const piece=(a,b)=>{
    const n=b-a;
    if(n<.01)return;
    const v=(a+b)*.5;
    box(finish,-d,h/2,v,.144,h,n);
    box(foot,-d,.109,v,.187,.218,n);
    box(foot,-d,.991,v,.16,.029,n);
  };
  let start=left;
  for(const [v,w,height=2.51] of openings){
    piece(start,v-w/2);
    start=v+w/2;
    if(h>height)box(finish,-d,(height+h)/2,v,.144,h-height,w);
  }
  piece(start,right);
}

export function openFrame(kit,d,v,w,h=2.51,color=walnut){
  const {timber,box}=kit;
  for(const s of [-1,1]){
    timber(color,-d,h*.5,v+s*w*.5,.214,h,.092);
    box(gold,-d,h/2,v+s*(w/2-.055),.163,h,.021);
    for(const y of [.215,1.22,2.21])box(steel,-d-.117,y,v+s*w*.5,.019,.103,.042);
  }
  timber(color,-d,h+.01,v,.21,.135,w+.124);
  box(steel,-d,.008,v,.212,.016,w-.092);
}

// A transom above every pair, with all moving leaves folded inward.
// Only the fixed sidelights have a continuous bottom rail.
export function gateLeaves(kit,r){
  const {box,rod,glass,light,panel}=kit;
  const apartment=!r.pairs&&r.span<5,studio=r.id==='boshi',open=lanes(r);
  const width=leafWidth(r),n=Math.round(r.span/width);
  const top=r.top??(apartment?2.84:studio?3.297:3.56),h=r.end?2.21:Math.min(top-.421,apartment?2.477:2.596);
  const trim=apartment?0x747f7c:r.pairs?0x505a59:0x999e99;
  for(let j=0;j<=n;j++){
    const v=(j-n*.5)*width;
    if(open.some(a=>Math.abs(v-a)<.001))box(trim,0,(top+h)/2,v,.116,top-h,.043);
    else box(trim,0,top/2,v,.119,top,.058);
    if(j===n)continue;
    const c=v+.5*width;
    glass(0,(top+h)*.5,c,.014,top-h-.037,width-.024);
    if(open.some(a=>Math.abs(c-a)<width))continue;
    glass(0,h*.512,c,.013,h-.068,width-.024);
    box(trim,0,.09,c,.119,.162,width);
    box(studio?0x286ab6:trim,0,1.153,c,.059,.066,width);
  }
  for(const center of open)for(const s of [-1,1]){
    const u=center+s*(width-.06);
    for(const x of [-.04,.058-width])box(trim,x,h/2,u,.051,h,.059);
    for(const y of [.103,h-.055])box(trim,-width*.5,y,u,width-.035,.117,.05);
    glass(-width*.5,h*.514,u,width-.095,h-.249,.016);
    box(studio?0x286ab6:trim,-width*.5,1.145,u,width-.038,.057,.028);
    rod(steel,.02,[.17-width,.841,u-.112*s],[.17-width,1.643,u-.112*s]);
    for(const y of [.872,1.578])rod(steel,.017,[.17-width,y,u-.112*s],[.17-width,y,u]);
    rod(iron,.016,[-.021,h+.013,u-.22*s],[-.465,h-.034,u]);
  }
  for(const y of [h,top-.034])box(trim,0,y,0,.119,.084,r.span);
  box(steel,0,.007,0,.267,.014,r.span);
  if(r.end)return;
  if(r.pairs){
    const w=Math.min(2.66,r.span-.21),y=h+(top-h)/2,t=Math.min(.416,top-h-.066);
    box(iron,0,y,0,.176,t,w);
    panel(sign(r.label+' · 入口'),.092,y,0,w-.058,t-.031,half);
    panel(sign('出   口'),-.092,y,0,w-.058,t-.031,-half);
    light(.095,y+t*.5,0,.075,.021,w);
    return;
  }
  box(0x354942,-1.616,.006,0,1.044,.012,2.597);
  for(let j=-12;j<=12;j++)box(0x213632,-1.616+.039*j,.015,0,.012,.009,2.48);
  box(pine,-.204,h+.323,0,.084,.259,1.066);
  panel(sign('出   口','#215a4b'),-.252,h+.323,0,.99,.222,-half);
  light(-.256,h+.458,0,.089,.015,1.06);
}

export function railCeiling(kit,start,end,left,right,h,n,m,pendant=false){
  const {box,light,rod}=kit;
  const dx=(end-start)/n,dz=(right-left)/m;
  box(0xedece4,-(start+end)/2,h+.08,(left+right)/2,end-start,.158,right-left);
  for(let j=0;j<n;j++){
    const d=start+dx*(j+.5);
    box(grout,-d,h-.012,(left+right)/2,.024,.028,right-left);
    for(let i=0;i<m;i++){
      const v=left+dz*(i+.5),gap=pendant?.256:.034;
      for(const s of [-1,1]){
        if(pendant)rod(iron,.007,[-d,h,v+s*.561],[-d,h-gap,v+s*.561]);
        light(-d+.062*s,h-gap-.069,v,.054,.035,1.269);
      }
      box(0x909795,-d,h-gap-.019,v,.23,.062,1.348);
      for(const s of [-1,1])box(ivory,-d,h-gap-.055,v+s*.653,.234,.056,.04);
    }
  }
  for(let j=0;j<=m;j++)box(grout,-(start+end)/2,h-.013,left+j*dz,end-start,.029,.027);
}

// Original line drawings for notice boards. Nothing from the reference
// photographs or the private photo archive is embedded.
export function poster(title,kicker,rows,theme=0){
  const dark=['#184345','#1b3758','#83462e','#37464a'][theme%4];
  const accent=['#be8854','#49779d','#aa573d','#547c72'][theme%4];
  return surface(512,704,(c,w,h)=>{
    c.fillStyle='#f6efdc';c.fillRect(0,0,w,h);
    c.fillStyle=dark;c.fillRect(0,0,w,143);
    c.fillStyle='#f4d195';c.font='bold 22px "Noto Sans CJK SC",sans-serif';c.fillText(kicker,31,44);
    c.fillStyle='#fff9eb';c.font='bold 52px "Noto Serif CJK SC",serif';c.fillText(title,28,109,456);
    c.lineWidth=3;
    c.fillStyle=accent;c.beginPath();c.arc(377,238,53,0,Math.PI*2);c.fill();
    const rnd=randomStream(title.charCodeAt(0));
    for(let layer=0;layer<3;layer++){
      c.beginPath();c.moveTo(0,427);
      for(let j=0;j<16;j++)c.lineTo(j*35,207+57*layer+42*Math.sin(.61*j+layer*.58)+rnd()*37);
      c.lineTo(w,427);c.closePath();c.fillStyle=[accent,'#8c9a8c',dark][layer];c.fill();
    }
    c.textAlign='center';c.lineJoin='round';
    c.strokeStyle='#ffe6ae';c.fillStyle=dark;
    for(let k=0;k<3;k++){
      const y=259+42*k,w=66+k*18;
      c.fillRect(154-w*.68,y,2*w*.68,45);
      c.strokeRect(154-w*.68,y,2*w*.68,45);
      c.beginPath();c.moveTo(154-w,y-9);c.lineTo(154,y-28);
      c.lineTo(154+w,y-9);c.lineTo(154+w*.6,y+2);c.lineTo(154-w*.6,y+2);c.closePath();c.fill();c.stroke();
      for(let i=-1;i<=1;i++)c.strokeRect(148+i*19,y+10,12,20);
    }
    c.textAlign='left';c.fillStyle=dark;c.font='bold 29px "Noto Sans CJK SC",sans-serif';
    rows.forEach((t,i)=>c.fillText(t,32,484+i*54,449));
    c.fillStyle=accent;c.fillRect(32,638,448,4);
    c.font='22px "Noto Sans CJK SC",sans-serif';c.fillText('向 阳 街     ·     校 园 记 忆',32,678);
  });
}
export function picture({box,panel},x,y,z,angle,map,w=.83,h=1.14,color=walnut){
  const c=Math.cos(angle),s=Math.sin(angle);
  box(color,x,y,z,w+.105,h+.105,.072,0,angle);
  box(0xe1c79c,x+s*.032,y,z+c*.032,w+.047,h+.047,.024,0,angle);
  panel(map,x+s*.046,y,z+c*.046,w,h,angle);
}
export function seatChair(kit,x,z,yaw,seat=0x42655c){
  const {round,rod,box,contact}=kit;
  const co=Math.cos(yaw),si=Math.sin(yaw);
  const pt=(u,y,v)=>[x+u*co+v*si,y,z-u*si+v*co];
  contact(x,0,z,.684,.706);
  for(const k of [-1,1]){
    rod(iron,.017,pt(.177*k,.019,-.195),pt(.177*k,.416,-.171));
    rod(iron,.018,pt(.177*k,.019,.211),pt(.177*k,.838,.226));
    for(const s of [-1,1])box(0x152225,...pt(.177*k,.018,.199*s),.043,.028,.047);
  }
  round(seat,x,.422,z,.451,.058,.438,0,yaw);
  round(seat,...pt(0,.697,.229),.456,.281,.05,-.078,yaw);
}
export function notebook({board,box},x,y,z,angle=0,tint=pine){
  board(tint,x,y+.015,z,.185,.029,.259,0,angle);
  box(0xf4e9d0,x,y+.016,z,.183,.021,.263,0,angle);
  box(0xf6dba5,x+.026*Math.sin(angle),y+.031,z+.026*Math.cos(angle),.098,.002,.028,0,angle);
}

// A two-sided, leafless portal. Leave the sill and the lintel visible in
// both directions, including where a flat landing joins another room.
export function wayThrough({box,timber,panel,light},axis,line,at,w,face,to,back,color,y=0,reveal=.175){
  const x=axis==='x',height=2.46;
  function block(draw,d,u,v,a,b,c){
    const pos=x?[line+d,y+u,at+v,a,b,c]:[at+v,y+u,line+d,c,b,a];
    draw(...pos);
  }
  for(const side of [-1,1]){
    block(timber.bind(null,walnut),0,height/2,side*w/2,.24,height,.102);
    block(box.bind(null,gold),0,height/2,side*(w/2-.048),.257,height,.02);
    block(box.bind(null,iron),0,.141,side*w/2,.265,.282,.118);
  }
  block(timber.bind(null,walnut),0,height,0,.265,.141,w+.111);
  block(box.bind(null,steel),0,.008,0,.24,.016,w-.089);
  const band=Math.min(2.193,w-.022);
  for(const dir of [face,-face]){
    block(box.bind(null,iron),dir*(reveal-.077),2.775,0,.145,.399,band+.059);
    const d=line+dir*reveal;
    panel(sign(dir===face?to:back,color),x?d:at,y+2.775,x?at:d,band,.359,
      x?dir*half:dir>0?0:Math.PI);
    block(light,dir*(reveal-.007),2.982,0,.073,.022,band-.097);
  }
}
