// Model metres (x east, z south) in this file. The page composer owns
// all paper-space annotation, scales and projection to A3.
export const n=v=>+v.toFixed(4);
export const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export const ink='#142f43',blue='#315775',faint='#7893a1',accent='#126865',red='#a4402b',paper='#fffefa';
export const path=(d,attrs='')=>'<path d="'+d+'" '+attrs+'/>';
export const rect=(x,y,w,h,attrs='')=>'<rect x="'+n(x)+'" y="'+n(y)+'" width="'+n(w)+'" height="'+n(h)+'" '+attrs+'/>';
export const circle=(x,y,r,attrs='')=>'<circle cx="'+n(x)+'" cy="'+n(y)+'" r="'+n(r)+'" '+attrs+'/>';
export const poly=(points,close=false)=>'M'+points.map(([x,y])=>n(x)+' '+n(y)).join('L')+(close?'Z':'');
export const mid=(a,b)=>(a+b)/2;
export const seq=(a,b,count)=>Array.from({length:count+1},(_,i)=>a+(b-a)*i/count);
export const south=(x,z,w,d)=>[x-w/2,z-d/2,x+w/2,z+d/2];
const style={
  survey:[faint,.95],edge:[blue,1.35],glass:[blue,1.32],seat:[blue,.92],
  fit:[blue,1.15],wall:[ink,3.6],shell:[ink,5.1],arch:[blue,1.1],
  stair:[blue,1.32],rail:[ink,2.05],way:[accent,1.8],hot:[red,1.85],
  shade:[faint,.9],door:[ink,1.6]
};
const order=['shade','survey','edge','fit','seat','stair','rail','wall','shell','clear','glass','arch','door','way','hot'];
const fittings=['fit','seat'];
export class Drawing{
  constructor(){
    this.layers={};
    this.labels=[];
    this.symbols=new Map();
    this.entry=[];
    this.scale=1;
    this.notes=[];
    this.details=[];
  }
  add(k,s){(this.layers[k]??=[]).push(s)}
  path(d,k='edge',fill='none',attrs=''){
    this.add(k,path(d,'fill="'+fill+'" '+attrs));
  }
  line(a,b,c,d,k='edge'){this.path(poly([[a,b],[c,d]]),k)}
  chain(points,k='edge',closed=false,fill='none'){
    this.path(poly(points,closed),k,fill);
  }
  dash(points,k='survey',spacing=.42){
    this.path(poly(points),k,'none','stroke-dasharray="'+spacing+' '+n(spacing*.55)+'"');
  }
  rect(x0,z0,x1,z1,k='wall',fill='none',r=0){
    this.add(k,rect(Math.min(x0,x1),Math.min(z0,z1),Math.abs(x1-x0),Math.abs(z1-z0),
      'fill="'+fill+'"'+(r?' rx="'+r+'"':'')));
  }
  box(x,z,w,d,k='fit',fill=paper,r=0){
    this.rect(...south(x,z,w,d),k,fill,r);
  }
  dot(x,z,r,k='fit',fill=paper){this.add(k,circle(x,z,r,'fill="'+fill+'"'))}
  symbol(id,x,z,k,make,rotation=0,scale=1){
    if(!this.symbols.has(id))this.symbols.set(id,make());
    const t='translate('+n(x)+' '+n(z)+')'+(rotation?' rotate('+rotation+')':'')+(scale===1?'':' scale('+scale+')');
    this.add(k,'<use href="#@-'+id+'" transform="'+t+'"/>');
  }
  column(x,z,w=.48,h=w){this.box(x,z,w,h,'rail',ink)}
  label(x,z,name,span=0,kind='room',rotate=0){
    this.labels.push({x,z,name,span,kind,rotate});
  }
  // The axis is constant along an opening. A positive side swings south
  // for a horizontal wall or east for a vertical wall.
  opening(axis,line,at,width,kind='door',side=1,leaves=2){
    const pt=(u,v=0)=>axis==='x'?[line+v,at+u]:[at+u,line+v];
    const a=width/2;
    this.line(...pt(-a),...pt(a),'clear');
    if(kind==='gap')return;
    if(kind==='glass'){
      for(const d of [-.105,0,.105])this.line(...pt(-a,d),...pt(a,d),'glass');
      for(const u of seq(-a,a,leaves))this.line(...pt(u,-.16),...pt(u,.16),'door');
      return;
    }
    const hinge=leaves<0?-1:1;
    leaves=Math.abs(leaves);
    const w=width/leaves;
    for(let i=0;i<leaves;i++){
      const s=hinge*(i%2?-1:1),b=-a+w*(s===1?i:i+1);
      if(kind==='open'){
        this.line(...pt(b,-.16),...pt(b,.16),'door');
        continue;
      }
      this.line(...pt(b),...pt(b,w*side),'door');
      const arc=Array.from({length:13},(_,j)=>pt(b+s*w*Math.cos(j*Math.PI/24),w*side*Math.sin(j*Math.PI/24)));
      this.chain(arc,'arch');
    }
  }
  door(axis,line,at,width,side=1,leaves=2){this.opening(axis,line,at,width,'door',side,leaves)}
  window(axis,line,at,width,bays=3){this.opening(axis,line,at,width,'glass',1,bays)}
  // Cut the individual openings out of a continuous glazed curtain wall.
  glazedDoors(axis,line,at,span,centres,width,leaves=2){
    let edge=at-span/2;
    const pane=end=>{
      const w=end-edge;
      if(w>.16)this.window(axis,line,mid(edge,end),w,Math.max(1,Math.round(w/1.22)));
    };
    for(const u of centres){
      pane(u-width/2);
      this.door(axis,line,u,width,1,leaves);
      edge=u+width/2;
    }
    pane(at+span/2);
  }
  gap(axis,line,at,width){this.opening(axis,line,at,width,'gap')}
  entrance(axis,line,at,side,name='',offset=2){
    const [x,z]=axis==='x'?[line,at]:[at,line];
    this.entry.push({x,z,axis,side,name,offset});
  }
  // Straight flight, with a directional arrow from start to end.
  stair(axis,start,end,left,right,count,sign=true){
    const pt=(u,v)=>axis==='x'?[u,v]:[v,u];
    const c=mid(left,right),d=Math.sign(end-start),a=Math.min(.46,Math.abs(right-left)*.2,Math.abs(end-start)*.22);
    const t=end-d*a*.46;
    for(const u of seq(start,end,count))this.line(...pt(u,left),...pt(u,right),'stair');
    for(const v of [left,right])this.line(...pt(start,v),...pt(end,v),'rail');
    if(!sign)return;
    this.line(...pt(start,c),...pt(t,c),'way');
    this.chain([pt(t-d*a,c-a*.48),pt(t,c),pt(t-d*a,c+a*.48)],'way');
    this.dot(...pt(start,c),a*.21,'way',paper);
  }
  chair(x,z,angle=0){
    this.symbol('chair',x,z,'seat',()=>rect(-.218,-.202,.436,.404,'rx=".062" fill="'+paper+'"')+
      path('M-.22 .075v.14q.22 .065 .44 0v-.14M-.195 .163h.39'),angle);
  }
  study(x,z,w=2.096){
    this.box(x,z,w,1.12,'fit',paper,.035);
    this.line(x-w/2,z,x+w/2,z,'fit');
    for(const s of [-1,1])for(const dx of [-w/4,w/4])this.chair(x+dx,z+s*.877,s<0?180:0);
  }
  bench(x,z,w=2.58,side=1){
    this.box(x,z,w,.61,'fit',paper,.055);
    for(const delta of [-1,1])this.line(x+w*delta/6,z-.3,x+w*delta/6,z+.3,'fit');
    this.line(x-w/2,z-.215*side,x+w/2,z-.215*side,'fit');
  }
  case(x,z,w,d,split=true){
    this.box(x,z,w,d,'fit');
    if(split){
      this.line(x-w/2,z-d/2,x+w/2,z+d/2,'fit');
      this.line(x-w/2,z+d/2,x+w/2,z-d/2,'fit');
    }else{
      const parts=Math.max(2,Math.round(Math.max(w,d)/.7));
      for(let j=1;j<parts;j++){
        const delta=j/parts-.5;
        if(w>d)this.line(x+delta*w,z-d/2,x+delta*w,z+d/2,'fit');
        else this.line(x-w/2,z+delta*d,x+w/2,z+delta*d,'fit');
      }
    }
  }
  definitions(){
    return Object.entries(this.layers).map(([k,items])=>
      '<g id="@-layer-'+k+'">'+items.join('')+'</g>'
    ).join('');
  }
  body(unit){
    // Give each projection its own paper weight, without copying geometry.
    return order.filter(k=>this.layers[k]).map(k=>{
      const [colour,weight]=k==='clear'?[paper,5.8]:style[k];
      const w=weight/unit;
      return '<use href="#@-layer-'+k+'" stroke="'+colour+'" stroke-width="'+n(w)+'"'+
        (fittings.includes(k)?' data-part="fixtures"':'')+'/>';
    }).join('');
  }
}
