import {n,esc,rect,circle,path,poly,mid,ink,blue,paper,accent,red,faint} from './pen.js?v=45';

// An A3 page has four user units per printed millimetre. World dimensions
// remain in metres. Zoom changes only the on-screen page transform.
export const page=[1680,1188];
const serif="'Songti SC','STSong','Noto Serif CJK SC',serif";
const sans="'PingFang SC','Microsoft YaHei','Noto Sans CJK SC',sans-serif";
const mono="'SFMono-Regular',Consolas,'Liberation Mono',monospace";
export const label=(x,y,name,size=18,align='middle',fill=ink,face=sans,weight=400,extra='')=>
  '<text x="'+n(x)+'" y="'+n(y)+'" font-family="'+face+'" font-size="'+size+'" text-anchor="'+align+'" fill="'+fill+'" font-weight="'+weight+'" stroke="none" '+extra+'>'+esc(name)+'</text>';
export const line=(x,y,a,b,weight=1.4,color=blue,extra='')=>path(poly([[x,y],[a,b]]),'fill="none" stroke="'+color+'" stroke-width="'+weight+'" '+extra);
const box=(x,y,w,h,fill='none',sw=1.4,c=ink)=>rect(x,y,w,h,'stroke="'+c+'" stroke-width="'+sw+'" fill="'+fill+'"');
const halo='style="paint-order:stroke;stroke:'+paper+';stroke-width:5px;stroke-linejoin:round"';
const turn=(x,y,r,s)=>'<g transform="translate('+n(x)+' '+n(y)+') rotate('+r+')">'+s+'</g>';
const rp=(w,h,s)=>'<g transform="translate('+n(w)+' '+n(h)+')">'+s+'</g>';
const axisNames='ABCDEFGHJKLMNPQRSTUVWXY';
const dashed='stroke-dasharray="23 5 4 5"';
const ticks=(x,y)=>line(x-4,y+5,x+4,y-5,2.4,blue);
function trim(a,b,divs){
  return [a,...(divs||[]).filter(v=>v>a+.005&&v<b-.005),b].sort((a,b)=>a-b);
}
export function project(p){
  const [x0,z0,x1,z1]=p.bounds;
  const cx=mid(x0,x1),cz=mid(z0,z1),angle=p.turn?-90:0;
  const dx=trim(x0,x1,p.x),dz=trim(z0,z1,p.z);
  const u=p.turn?dz:dx,v=p.turn?dx.map(a=>-a).reverse():dz;
  const s=4000/p.scale;
  const w=(u.at(-1)-u[0])*s,h=(v.at(-1)-v[0])*s;
  const wide=p.wide??(w/h>2.62);
  const px=p.site?536:wide?852:568,py=p.site?554:wide?403:557;
  const pos=(x,z)=>p.turn?[px+(z-cz)*s,py-(x-cx)*s]:[px+(x-cx)*s,py+(z-cz)*s];
  const bounds=[px-w/2,py-h/2,px+w/2,py+h/2];
  return {cx,cz,px,py,angle,u,v,s,w,h,pos,bounds,wide};
}
function measure(values,span,across,vertical){
  const s=span/(values.at(-1)-values[0]);
  const xs=values.map(v=>n((v-values[0])*s));
  // Round stations from the same local datum. In particular, half-mm
  // coordinates on opposite sides of zero must add up to the full span.
  const mm=values.map(v=>Math.round((v-values[0])*1000));
  let g='';
  for(const offset of [-64,-33])g+=line(-9,offset,span+9,offset,1.25,blue);
  for(const [i,x] of xs.entries()){
    const edge=!i||i===xs.length-1;
    g+=line(x,-(edge?71:40),x,across+16,1.02,faint,dashed);
    g+=line(x,-(edge?71:41),x,-11,1.2)+ticks(x,-33)+(edge?ticks(x,-64):'');
    const tag=vertical?axisNames[values.length-1-i]:i+1;
    if(!vertical||i===0||i===xs.length-1||xs[i]-xs[i-1]>31){
      g+=line(x,across+13,x,across+31,1.15);
      g+=circle(x,across+45,14.5,'stroke="'+blue+'" stroke-width="1.45" fill="'+paper+'"');
      g+=turn(x,across+45,vertical?90:0,label(0,5.8,tag,17,'middle',blue,mono,600));
    }
    if(i){
      const dist=mm[i]-mm[i-1];
      const width=x-xs[i-1];
      if(width>=34)g+=label(mid(x,xs[i-1]),-39,dist,Math.min(17,n((width-3)/(String(dist).length*.59))),'middle',blue,mono,500,halo);
    }
  }
  const overall=mm.at(-1);
  g+=label(span/2,-70,overall,18,'middle',ink,mono,600,halo);
  return g;
}
function dimensions(v){
  const [x,y,,b]=v.bounds;
  return '<g data-part="dimensions">'+rp(x,y,measure(v.u,v.w,v.h,false))+
    turn(x,b,-90,measure(v.v.map(c=>-c).reverse(),v.h,v.w,true))+'</g>';
}
function roomText(p,v){
  let g='';
  for(const {x,z,name,span,kind,rotate} of p.labels){
    const [a,b]=v.pos(x,z);
    const [max,col,weight,face]=({
      room:[21,ink,600,sans],quiet:[17,blue,500,sans],code:[18,accent,600,mono],
      major:[25,ink,600,serif],path:[18,accent,600,sans],street:[20,blue,500,serif],
      note:[16,blue,500,sans],mark:[21,red,700,sans],tiny:[14,blue,500,sans]
    })[kind];
    const length=Array.from(name).reduce((c,a)=>c+(a.charCodeAt(0)<128 ? .58 : 1),0);
    const size=span?n(Math.min(max,span*v.s/Math.max(1,length))):max;
    g+=turn(a,b,rotate,label(0,.35*size,name,size,'middle',col,face,weight,halo));
  }
  for(const {x,z,axis,side,offset,name} of p.entry){
    const [a,b]=v.pos(x,z);
    const deg=(axis==='x'?(side>0?-90:90):(side<0?180:0))+v.angle;
    const offsetY=Math.max(6,offset*v.s);
    g+=turn(a,b,deg,path('M-8 '+(offsetY+13)+'l8 -13 8 13Z','fill="'+red+'" stroke="'+paper+'" stroke-width="1.4"'));
    if(name){
      const dx=Math.round(-Math.sin(deg*Math.PI/180)),dy=Math.round(Math.cos(deg*Math.PI/180));
      g+=label(a+dx*(offsetY+20),b+dy*(offsetY+26)+6,name,17,dx===1?'start':dx===-1?'end':'middle',red,sans,600,halo);
    }
  }
  return '<g data-part="names">'+g+'</g>';
}
function north(turnPlot){
  const arrow=path('M0 -38L-10 22L0 14L10 22Z','stroke="'+ink+'" stroke-width="2" fill="none"')+
    path('M0 -38V14L-10 22Z','fill="'+ink+'"')+
    circle(0,0,24,'stroke="'+blue+'" stroke-width="1.15" fill="none"')+line(-34,0,34,0,1)+line(0,13,0,34,1);
  return rp(1558,87,(turnPlot?turn(0,0,-90,arrow):arrow)+label(turnPlot?-58:48,7,'北',19,'middle',ink,serif,700));
}
function bar(ratio){
  const amount=[.2,.5,1,2,5,10,20,25,50,100,200,500].filter(x=>x*4000/ratio<=311).at(-1);
  const l=amount*4000/ratio;
  let str='';
  for(let i=0;i<6;i++){
    const unit=l/5;
    const x=i<2?i*unit/2:(i-1)*unit;
    str+=box(x,0,i<2?unit/2:unit,9,i%2?paper:ink,1.4);
  }
  for(const f of [0,.2,.6,1])str+=label(f*l,-8,n(f*amount),16,'middle',ink,mono);
  return str+label(l+15,8,'m',17,'start',ink,mono);
}
function seal(){
  return circle(0,0,33,'stroke="'+accent+'" stroke-width="2.2" fill="none"')+
    circle(0,0,28,'stroke="'+accent+'" stroke-width=".9" fill="none"')+
    label(0,11,'博',34,'middle',accent,serif,700);
}
function symbols(p,{id,index}){
  const boundary=title=>[line(0,0,36,0,3.5,ink),title];
  const fine=title=>[line(0,0,36,0,1.6),title];
  const dashed=title=>[line(0,0,36,0,1.7,blue,'stroke-dasharray="5 4"'),title];
  const post=title=>[box(9,-9,18,18,ink),title];
  const glazing=[line(0,-3,35,-3)+line(0,3,35,3)+line(0,0,35,0)+line(0,-5,0,5)+line(35,-5,35,5),'窗 / 玻璃'];
  const stair=[path('M0 0H34L26 -6M34 0L26 6','stroke="'+accent+'" stroke-width="2"')+
    circle(0,0,3,'stroke="'+accent+'" fill="'+paper+'" stroke-width="1.5"'),'楼梯方向'];
  const entry=[path('M0 -8l-8 13h16Z','fill="'+red+'"'),'主要出入口'];
  const seat=[box(6,-8,20,16,paper,1.5,blue)+line(6,5,26,5),'座席'];
  const gate=[line(0,-3,36,-3)+line(0,3,36,3),'活动门'];
  const opening=[line(1,-10,1,10,2)+path('M1 -10A20 20 0 0 1 21 10','stroke="'+blue+'" stroke-width="1.3" fill="none"'),'门扇示意'];
  const linework=[line(0,0,36,0,6,ink),'墙体'];
  if(p.site)return [[box(0,-9,35,18,'url(#@-land)',2),'建筑轮廓'],[line(0,-4,35,-4)+line(0,4,35,4),'校园道路'],
    [box(0,-9,35,18,'#e7f0e9',1.3,accent),'绿地'],entry];
  if(id==='bike')return [post('棚柱'),boundary('车架'),[box(0,-9,35,18,paper,1.5,blue),'停车区'],dashed('开间分界')];
  if(id==='gate')return index===1?[post('门柱'),glazing,dashed('雨棚投影'),entry]:[post('门柱'),gate,opening,entry];
  if(id==='track')return index===1?[boundary('跑道边线'),fine('分道线'),[box(0,-7,36,14),'球门'],seat]:
    [boundary('看台边界'),fine('排间踏面'),seat,stair];
  if(id==='court'||id==='tennis')return [boundary('场地边界'),fine('场线'),id==='court'?
    [circle(17,0,7,'stroke="'+blue+'" stroke-width="1.8"')+line(6,-10,28,-10,2),'球架']:
    [line(0,0,36,0,2,ink)+box(0,-3,6,6,ink)+box(30,-3,6,6,ink),'球网'],dashed('定位轴线')];
  const fan=[circle(5,0,11,'stroke="'+blue+'" stroke-width="1.6" stroke-dasharray="5 3"'),'吊扇投影'];
  const passage=[line(0,-6,0,6,2.4)+line(32,-6,32,6,2.4),'通道开口'];
  return [linework,glazing,p.layers.arch?opening:passage,id==='classroom'?fan:p.entry.length?entry:stair];
}
function legend(p,plate){
  let g=label(62,1020,'图 例',20,'start',ink,serif,700)+line(128,1014,654,1014,1,faint);
  for(const [i,[icon,title]] of symbols(p,plate).entries())
    g+=rp(67+197*Math.min(2,i),i===3?1115:1056,icon+label(49,6,title,17,'start',blue));
  g+=rp(72,1121,bar(p.scale));
  return g;
}
function frame(p,plate){
  const {no,caption}=plate;
  let g=box(32,32,1616,1124,'none',3)+line(32,981,1648,981,2.5,ink);
  for(const [x,y] of [[32,32],[1648,32],[32,1156],[1648,1156]]){
    const dx=x<100?1:-1,dy=y<100?1:-1;
    g+=line(x-dx*17,y,x-dx*6,y,1)+line(x,y-dy*17,x,y-dy*6,1);
  }
  g+=label(66,99,no,34,'start',accent,mono,600)+line(171,62,171,108,1.5,blue)+
    label(198,99,caption,37,'start',ink,serif,700)+north(p.turn)+
    label(1444,95,'向阳街校本部   /   建筑平面图集',21,'end',blue,serif,600)+line(65,130,1615,130,1.2);
  g+=legend(p,plate);
  g+=line(681,981,681,1156,1.6,ink)+line(920,981,920,1156,2,ink);
  g+=label(699,1011,'位置索引',15,'start',blue)+p.locator;
  g+=rp(981,1046,seal())+line(920,1104,1648,1104,1.5,ink)+line(1402,981,1402,1104,1.5,ink);
  g+=label(1035,1020,'大同一中  /  向阳街校本部',21,'start',blue,serif,600)+
    label(1035,1073,caption,caption.length>15?22:24,'start',ink,sans,600);
  g+=label(1424,1014,'图 号',16,'start',blue)+label(1617,1084,no,51,'end',ink,mono,600);
  g+=label(942,1137,'比例',16,'start',blue)+label(994,1138,'1:'+p.scale,20,'start',ink,mono,600)+
    label(1112,1137,'单位',16,'start',blue)+label(1163,1137,'mm',19,'start',ink,mono,600)+
    label(1228,1137,'图幅',16,'start',blue)+label(1280,1138,'A3',19,'start',ink,mono,600)+
    label(1619,1137,'模型示意 · 不作施工依据',18,'end',red,sans,600);
  return g;
}
function detail(p,coord,x,y,w,h,id,angle){
  const [caption,cx,cz,ratio,rotation=angle]=coord,unit=4000/ratio;
  const labelHeight=49;
  const inner=box(x,y,w,h,paper,1.25,blue)+box(x,y,w,labelHeight,'#eff4f3',1.25,blue)+
    label(x+18,y+32,'0'+id,19,'start',accent,mono,600)+label(x+60,y+33,caption,20,'start',ink,sans,600)+
    label(x+w-15,y+32,'1:'+ratio,18,'end',blue,mono,500);
  const tx=x+w/2,tz=y+(h+labelHeight)/2;
  const clip='@-detail'+id;
  return '<g data-part="detail" data-zoom="'+id+'"><clipPath id="'+clip+'">'+rect(x+5,y+labelHeight+5,w-10,h-labelHeight-10)+'</clipPath>'+
    inner+'<g clip-path="url(#'+clip+')"><g transform="translate('+n(tx)+' '+n(tz)+') rotate('+rotation+') scale('+unit+') translate('+n(-cx)+' '+n(-cz)+')">'+
    p.body(unit)+'</g></g></g>';
}
function notes(p,x,y,w,h){
  let g=line(x,y,x+w,y,2.3,ink)+label(x,y+35,'图面说明',23,'start',ink,serif,700)+
    label(x+w,y+33,'NOTES',16,'end',blue,mono)+line(x,y+51,x+w,y+51,1.2,faint);
  p.notes.forEach((item,i)=>{
    const yy=y+51+(i+.5)*(h-51)/p.notes.length;
    const [a,b]=item;
    g+=label(x+1,yy-5,a,17,'start',accent,sans,600)+
       label(x+1,yy+21,b,Math.min(18,n((w-4)/b.length)),'start',ink);
  });
  return g;
}
function panels(p,v){
  if(v.wide){
    return detail(p,p.details[0],66,672,492,277,1,v.angle)+
      detail(p,p.details[1],582,672,492,277,2,v.angle)+notes(p,1105,672,507,277);
  }
  const two=p.details.length===2;
  let g=detail(p,p.details[0],1113,175,498,two?227:372,1,v.angle);
  if(two)g+=detail(p,p.details[1],1113,425,498,227,2,v.angle);
  return g+notes(p,1113,two?677:602,498,two?275:332);
}
function patterns(s){
  const hatch=(key,width,fill,color,weight)=>'<pattern id="@-'+key+'" width="'+width+'" height="'+width+'" patternUnits="userSpaceOnUse" patternTransform="rotate(36)">'+
    rect(0,0,width,width,'fill="'+fill+'"')+line(0,0,0,width,weight,color)+'</pattern>';
  return hatch('hatch',n(8/s),'#edf2f2','#a5b8c3',n(1.2/s))+hatch('land',6.5,'#e1ebe9','#91a9ae',1.6);
}
export function definitions(p,s){
  return '<defs>'+patterns(s)+[...p.symbols].map(([id,str])=>'<g id="@-'+id+'">'+str+'</g>').join('')+
    p.definitions()+'</defs>';
}
export function sheet(p,plate,extra=''){
  const v=project(p),{cx,cz,px,py,angle,s}=v;
  const defs=definitions(p,s);
  const part='<g data-plan="" transform="translate('+px+' '+py+') rotate('+angle+') scale('+s+') translate('+n(-cx)+' '+n(-cz)+')">'+p.body(s)+'</g>';
  const art='<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 1680 1188" stroke="none" stroke-width="1" stroke-linecap="butt" stroke-linejoin="miter" fill="none" role="img" aria-labelledby="@-title @-desc" lang="zh-CN">'+
    '<title id="@-title">大同一中 · '+esc(plate.caption)+'</title><desc id="@-desc">按校园漫游模型绘制，尺寸为毫米，非实测。'+esc(p.notes.map(v=>v.join(' ')).join('。'))+'</desc>'+
    defs+rect(0,0,...page,'fill="'+paper+'"')+frame(p,plate)+(p.site?'':dimensions(v))+part+roomText(p,v)+
    (p.site?'':panels(p,v))+extra+'</svg>';
  return art.replaceAll('@-',plate.no+'-');
}
