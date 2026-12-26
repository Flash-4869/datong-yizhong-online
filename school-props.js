// Hand-held props and hand targets are calculated in the same local frame.
// No canvas sprites or photographs are used for the moving parts.
import {frame,point,vec,lerp} from './people-kit.js?v=31';
import {ramp} from './campus-scenes.js?v=32';

const half=Math.PI/2;
const paper=0xfff4d7,ink=0x766b55,steel=0xb3c4ca,teal=0x166256;
const covers=[teal,0xa94239,0x355577,0xd19743,0x78403d];

export function textbook(kit,b,color,flip,near){
  const {add}=kit;
  for(const s of [-1,1]){
    const page=frame(b,0,0,0,0,0,s*.095);
    add('box',color,page,s*.072,0,0,.145,.009,.208);
    add('box',paper,page,s*.07,.013,0,.139,.018,.203);
    if(!near)continue;
    for(let j=0;j<7;j++)add('box',j?ink:color,page,s*.069,.0227,.071-j*.022,
      j?.095-.016*(j%3):.061,j===0?.0018:.001,.003);
    add('box',color,page,s*.107,.0229,-.086,.016,.0015,.005);
  }
  add('tube',color,b,0,.001,0,.022,.208,.022,half);
  // A leaf rolls up from the outer edge, crosses the spine, then settles.
  if(flip>0&&flip<1){
    let x=0,y=.023;
    for(let j=0;j<5;j++){
      const a=.095+flip*(Math.PI-.19)+.38*Math.sin(flip*Math.PI)*(2-j)/2;
      const dx=.0277*Math.cos(a),dy=.0277*Math.sin(a);
      const slice=frame(b,x+dx*.5,y+dy*.5,0,0,0,a);
      add('box',0xfff7e4,slice,0,0,0,.0285,.0016,.202);
      if(near&&j>0&&j<4)for(let i=0;i<5;i++)
        add('box',0x97816a,slice,0,0,-.052+i*.023,.026,.002,.002);
      x+=dx;y+=dy;
    }
  }
}
export function closedBook({add},b,color,near){
  add('box',paper,b,0,0,0,.154,.025,.216);
  for(const s of [-1,1])add('box',color,b,0,.014*s,0,.158,.005,.22);
  add('box',color,b,.077,0,0,.005,.029,.22);
  if(near){
    add('box',0xeed191,b,0,.0168,.034,.12,.002,.044);
    add('box',ink,b,0,.018,.034,.076,.002,.009);
    add('box',paper,b,0,.017,-.073,.052,.002,.009);
  }
}
function mealTray({add},b,near,leftovers){
  add('box',steel,b,0,.007,0,.384,.014,.256);
  add('box',0x74898b,b,0,.017,0,.364,.012,.237);
  for(const s of [-1,1]){
    add('box',steel,b,.184*s,.018,0,.01,.019,.255);
    add('box',steel,b,0,.018,.12*s,.364,.019,.009);
  }
  add('box',steel,b,.004,.027,0,.007,.016,.236);
  add('box',steel,b,.093,.027,0,.181,.016,.008);
  if(leftovers)return;
  for(let j=0;j<5;j++){
    const a=j*2.4;
    add('dot',0xf7ecd2,b,-.09+.041*Math.cos(a),.04,.052*Math.sin(a),.082,.056,.082);
  }
  for(const s of [-1,1]){
    const fresh=s>0?[0x83a93a,0xb4c551,0x4e833c]:[0xdb9a37,0xca5427,0x9a5029];
    for(let j=0;j<(near?11:4);j++){
      const a=j*2.39;
      add('box',fresh[j%3],b,.095+.053*Math.sin(a),.039+.007*Math.sin(3*a),
        s*.064+.023*Math.cos(2*a),.038,.029,.038,.3,a,.2);
    }
  }
}
export function gameBall({add},b,basket){
  const d=basket?.238:.222;
  add('ball',basket?0xe97123:0xfff6e2,b,0,0,0,d,d,d);
  if(basket){
    for(const a of [0,half])add('torus',0x492921,b,0,0,0,d*1.059,d*1.059,.075,0,a);
    for(const s of [-1,1])add('torus',0x492921,b,0,s*.066,0,d*.884,d*.884,.076,half);
  }else{
    for(let i=0;i<12;i++){
      const y=1-2*(i+.5)/12,a=Math.acos(y),ring=frame(b,0,0,0,a,i*2.4);
      add('tube',0x253549,ring,0,.106,0,.067,.012,.067);
    }
  }
}

export function handProps(kit,pose){
  const {add,link}=kit;
  const {p,root,head,phase,near,t,look,hip,sit,scale}=pose;
  const {kind,id,desk}=p;
  const color=covers[id%covers.length];
  const hands=[null,null];
  const grip=(side,where,amount=1)=>{hands[side<0?0:1]={where,amount}};
  const swing=Math.sin(phase),sway=Math.sin(phase*.64);
  const item=(x,y,z,rx=0,ry=0,rz=0)=>frame(root,x,y,z,rx,ry,rz);
  const pen=(a,b,c=0x1b3757,d=.009)=>link('tube',c,root,a,b,d);
  if(kind==='write'){
    const k=phase%10.8;
    const raised=look*.026;
    const tip=vec(-.029-.086*(k%2.16)/2.16+.006*Math.cos(phase*15),
      desk+.026+raised+.002*Math.cos(phase*19),.41-.023*Math.floor(k/2.16)+.007*Math.sin(phase*12));
    const end=tip.clone().add(vec(-.08,.115,-.033));
    pen(tip,end,0x385080,.009);
    pen(end,end.clone().lerp(tip,.23),0xebb246,.011);
    grip(-1,tip.clone().lerp(end,.392));
    grip(1,vec(.053,desk+.064,.241+raised));
  }
  if(kind==='read'){
    const u=(t*.889+id*1.79)%7.2;
    const flip=ramp(u,4.68,5.86),lift=Math.sin(flip*Math.PI);
    const amount=sit?.206:.266;
    const height=(desk??hip)+amount+.009*sway-.068*look;
    const book=item(.008*sway,height,.313+.019*look,-.93+.18*look+.026*sway,.069*swing,-.051*sway);
    textbook(kit,book,color,flip,near);
    const pinch=ramp(u,4.37,4.78)*(1-ramp(u,5.76,6.38));
    const hand=point(book,lerp(.124,.135*Math.cos(flip*Math.PI),pinch),
      .016+.135*lift,-.048+.057*pinch);
    const inv=root.clone().invert();
    grip(1,hand.applyMatrix4(inv));
    grip(-1,point(book,-.126,.006,-.071).applyMatrix4(inv));
  }
  if(kind==='teach'){
    const a=vec(-.285-.104*sway,1.33+.173*swing,.348+.043*sway);
    a.lerp(vec(-.11+.087*swing,1.458+.062*Math.sin(t*5),.448),p.point);
    grip(-1,a);
    pen(a,a.clone().add(vec(-.034,.081,.091)),paper,.011);
    closedBook(kit,item(.14,1.088,.236,-1.26,.34,.2),0x83432f,near);
    grip(1,vec(.193,1.055,.239));
  }
  if(kind==='wipe'){
    const a=t*4+id;
    const x=-.096+.222*Math.sin(a),y=1.343+.215*Math.sin(a*.51);
    add('box',0x315568,root,x,y,.453,.145,.069,.059,0,0,-.22*Math.cos(a));
    add('box',0xe6e3c6,root,x,y,.499,.151,.077,.034,0,0,-.22*Math.cos(a));
    grip(-1,vec(x,y,.408));
    // A faint trail of falling chalk follows the actual eraser stroke.
    if(near)for(let i=0;i<12;i++){
      const age=(t*1.42+.618*i)%1,previous=a-2.817*age;
      const dx=-.096+.222*Math.sin(previous)+.061*Math.sin(i*2.41);
      const dy=1.343+.215*Math.sin(previous*.51)-.432*age*age;
      const d=.006*(1-age);
      add('dot',0xe3dabf,root,dx,dy,.501-.083*age,d,d*1.53,d);
    }
  }
  if(kind==='talk'){
    const speak=.5-.5*Math.cos(phase*1.41);
    const s=id%2?-1:1;
    grip(s,vec(s*(.239+.08*sway),hip+.246+(.13+.04*swing)*speak,.295+.067*swing),.81);
    if(sit)grip(-s,vec(-s*.134,desk+.064,.235));
  }
  if(kind==='shelve'){
    const take=.5-.5*Math.cos(t*1.21);
    const y=1.34+.19*sway,z=.36+take*.199;
    closedBook(kit,item(.016,y,z,-half,half),0xa9413b,near);
    grip(-1,vec(-.019,y-.027,z-.057));
    grip(1,vec(.11,y+.035,.414),take);
  }
  if(kind==='borrow'){
    const rack=Math.max(p.take,p.replace),give=p.handover;
    const y=1.108+.267*rack+.028*give+.055*Math.sin(give*Math.PI);
    const z=.239+.318*rack+.383*give;
    const b=item(-.012,y,z+.315*p.slide,-half*rack-.28*(1-rack)*(1-give),half*rack,.125*(1-give)*(1-rack));
    if(p.carry>.00)closedBook(kit,b,teal,near);
    grip(-1,vec(-.086+.032*rack,y-.009,z-.018-.035*rack),Math.max(rack,p.carry));
    grip(1,vec(.078,y-.007,z+.008),p.carry*(1-rack*.86));
  }
  if(kind==='librarian'){
    const a=vec(.165-.155*p.slide,1.286+.081*p.slide-.129*p.stamp+.026*sway*(1-p.slide),.482+.139*p.slide);
    grip(1,a);
    grip(-1,vec(-.172+.082*p.slide,1.167,.522+.092*p.slide));
    add('tube',0x6b181d,root,a.x,a.y-.017,a.z,.049,.122,.049);
    add('box',0x292832,root,a.x,a.y-.077,a.z,.068,.016,.056);
  }
  if(kind==='eat'||kind==='serve'){
    const serve=kind==='serve',eat=serve?p.eat:1,stand=1-sit;
    const z=.548-.224*stand+(p.reach||0)*.279;
    const y=desk+stand*(.274+.007*sway);
    if(!p.plate)mealTray(kit,item(0,y,z),near,serve&&t%38>26.37);
    const u=phase%5.75,raise=ramp(u,1,2.24)*(1-ramp(u,2.91,4.17));
    const bite=raise*eat;
    const plate=vec(p.bowl?-.002:-.064,desk+(p.bowl?.111:.063),.511+.036*sway);
    const lips=point(head,0,-.056,.113).applyMatrix4(root.clone().invert());
    const tip=plate.lerp(lips,bite);
    const hand=tip.clone().add(vec(-.118-.018*bite,.086-.104*bite,-.068+.16*bite));
    if(eat>.05){
      for(const s of [-1,1]){
        const start=tip.clone().add(vec(s*.005,0,0));
        const end=tip.clone().lerp(hand,1.33).add(vec(s*.009,.012*s,0));
        pen(start,end,0x815136,.007);
      }
      if(u>1&&u<2.51)add('dot',0xfce9be,root,tip.x,tip.y,tip.z,.026,.021,.024);
    }
    grip(-1,vec(-.193,y+.025,z-.061).lerp(hand,eat));
    grip(1,vec(.195,y+.028,z-.071).lerp(vec(.145,desk+.066,.452),eat));
  }
  if(kind==='cook'){
    const ladle=.5+.5*Math.sin(phase*1.53);
    const h=vec(-.153+.113*sway,1.344+.15*ladle,.425+.07*ladle);
    const end=vec(-.187+.146*sway,1.134+.21*ladle,.733+.049*swing);
    pen(h,end,steel,.017);
    add('ball',steel,root,end.x,end.y,end.z,.123,.064,.129);
    add('dot',0xe69942,root,end.x,end.y+.031,end.z,.107,.036,.108);
    grip(-1,h);
    grip(1,vec(.191,1.241,.422));
  }
  if(kind==='order'){
    const h=vec(-.154+.044*sway,1.136+.056*swing,.48+.062*sway);
    grip(-1,h);
    add('box',0x247377,root,h.x,h.y+.024,h.z+.027,.082,.005,.056,.27,.24);
  }
  if(kind==='dribble'){
    const u=(t*1.59)%1;
    const height=.119+.85*(4*u*(1-u));
    const z=.353+.036*sway;
    gameBall(kit,item(.389,height,z,phase*1.23,.3,phase*.73),true);
    grip(1,vec(.385,Math.max(.704,height+.14),z-.02));
    grip(-1,vec(-.342,1.086,.239+.102*sway));
  }
  if(kind==='defend'){
    for(const s of [-1,1])grip(s,vec(.627*s,1.07+s*.113*sway,.27+.097*swing));
  }
  if(kind==='pass'){
    grip(1,vec(.379,hip+.012+.19*p.kick,-.055));
    grip(-1,vec(-.328,hip+.057,.194));
  }
  if(p.umbrella){
    const x=-.158,y=1.887*scale;
    const c=[0x25517d,0xab4040,0x358783,0xd19032][id%4];
    add('tube',0x4d565b,root,x,y-.332,.153,.015,1.123,.015);
    add('canopy',c,root,x,y-.053,.153,1.034,.256,1.034);
    add('dot',0x223237,root,x,y+.206,.153,.039,.061,.039);
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6;
      pen(vec(x,y-.041,.153),vec(x+Math.cos(a)*.491,y-.04,.153+Math.sin(a)*.491),0x253144,.005);
    }
    grip(-1,vec(x,1.139*scale,.153));
  }
  return hands;
}
