import {build} from '../drawings/atlas.js?v=47';
import {definitions} from '../drawings/sheet.js?v=48';
import {esc} from '../drawings/pen.js?v=45';
import {pick} from '../drawings/catalog.js?v=47';
import {location,plateAt,compactName} from './location.js?v=48';

// The same drawing in campus metres, without the rotated A3 frame.
export function floorArt(plate,mini=false){
  const p=build(plate),unit=4000/p.scale;
  const prefix=(mini?'radar-':'nav-')+plate.no+'-';
  const base=(definitions(p,unit)+p.body(unit)).replaceAll('@-',prefix);
  const labels=p.labels.map(({x,z,name,kind,span,rotate})=>{
    if(!span||mini&&kind!=='room'&&kind!=='mark'||!p.site&&kind==='street')return '';
    const size=Math.min(p.site?9:1.12,span/(name.length+.25));
    if(size<(p.site?4.6:.42))return '';
    return '<text transform="translate('+x+' '+z+') rotate('+rotate+')" font-size="'+size+
      '" stroke-width="'+size*.32+'">'+esc(name)+'</text>';
  }).join('');
  const art='<g fill="none" stroke="none" stroke-linecap="butt" stroke-linejoin="round">'+base+'</g>';
  const text='<g text-anchor="middle" dominant-baseline="central" font-family="system-ui,sans-serif" '+
    'font-weight="600" fill="#193c4c" stroke="#fffefa" paint-order="stroke" stroke-linejoin="round">'+labels+'</g>';
  return {art,text,bounds:p.bounds};
}

// Render a floor once instead of adding thousands of desk symbols to the
// live HUD. Keep the campus and the most recent indoor floor only.
export function radar(root,redraw){
  const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d');
  const name=root.querySelector('.nav-here'),pointer=root.querySelector('.nav-pointer');
  const size=canvas.width,mid=size/2;
  let tile,site,last={},active,previous;
  function image(plate){
    const {art,text,bounds:[x,z,r,b]}=floorArt(plate,true);
    const width=r-x+10,height=b-z+10;
    const scale=Math.min(24,1800/Math.max(width,height));
    const img=new Image();
    const layer={frame:[x-5,z-5,width,height],plate};
    img.onload=()=>{
      if(layer!==site&&layer!==tile)return;
      const bitmap=document.createElement('canvas');
      bitmap.width=img.naturalWidth;bitmap.height=img.naturalHeight;
      bitmap.getContext('2d').drawImage(img,0,0);
      layer.bitmap=bitmap;
      last={};redraw();
    };
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="'+Math.round(width*scale)+'" height="'+Math.round(height*scale)+
      '" viewBox="'+layer.frame.join(' ')+'">'+art+text+'</svg>');
    return layer;
  }
  function paint(layer,opacity=1){
    if(!layer?.bitmap)return;
    ctx.globalAlpha=opacity;
    ctx.drawImage(layer.bitmap,...layer.frame);
    ctx.globalAlpha=1;
  }
  function track(guide,pose,span){
    const {path,grid,index}=guide,k=size/span;
    const level=pose.level??2;
    // Stop at the first change of deck. A later floor must not appear
    // through the ceiling, even when its corridor has identical x and z.
    let started=false;
    ctx.beginPath();
    for(let i=index;i<path.length;i++){
      const [x,z,l]=grid.point(path[i]);
      if(l!==level)break;
      if(!started)ctx.moveTo(x,z);
      else ctx.lineTo(x,z);
      started=true;
      if(Math.abs(x-pose.x)>span*.6||Math.abs(z-pose.z)>span*.6)break;
      if(i===path.length-1){
        ctx.lineCap='round';
        ctx.strokeStyle='#fff';ctx.lineWidth=14/k;ctx.stroke();
        ctx.strokeStyle='#1764c3';ctx.lineWidth=8/k;ctx.stroke();
        ctx.beginPath();ctx.arc(x,z,11/k,0,Math.PI*2);
        ctx.fillStyle='#df561e';ctx.fill();
        ctx.strokeStyle='#fff';ctx.lineWidth=4/k;ctx.stroke();
        return;
      }
    }
    ctx.lineCap='round';
    ctx.strokeStyle='#fff';ctx.lineWidth=14/k;ctx.stroke();
    ctx.strokeStyle='#1764c3';ctx.lineWidth=8/k;ctx.stroke();
  }
  function update(pose,guide){
    if(root.hidden)return;
    if(previous!==pose.yaw){
      pointer.style.transform='rotate('+pose.yaw+'rad)';
      previous=pose.yaw;
    }
    if(root.classList.contains('nav-folded'))return;
    if(last.level===pose.level&&Math.hypot(last.x-pose.x,last.z-pose.z)<.055&&
      active===guide?.path&&last.index===guide?.index)return;
    last={x:pose.x,z:pose.z,level:pose.level,index:guide?.index};
    active=guide?.path;
    const plate=plateAt(pose),here=compactName(location(pose,plate));
    if(name.textContent!==here)name.textContent=here;
    root.dataset.sheet=plate.no;
    site??=image(pick('site'));
    const outdoor=plate.id==='site';
    if(!outdoor&&tile?.plate!==plate)tile=image(plate);
    const span=outdoor?104:plate.id==='gate'?51:plate.id==='track'?39:32;
    const k=size/span;
    ctx.setTransform(1,0,0,1,0,0);
    ctx.fillStyle=outdoor?'#f8f6eb':'#fffef7';
    ctx.fillRect(0,0,size,size);
    ctx.setTransform(k,0,0,k,mid-k*pose.x,mid-k*pose.z);
    if(outdoor)paint(site);
    else{
      paint(site,.2);
      if(tile.bitmap){
        const [x,z,w,h]=tile.frame;
        ctx.fillRect(x+5,z+5,w-10,h-10);
        paint(tile);
      }
    }
    if(guide)track(guide,pose,span);
  }
  const fold=root.querySelector('.nav-fold');
  fold.onclick=e=>{
    if(e.detail)fold.blur();
    const closed=root.classList.toggle('nav-folded');
    fold.setAttribute('aria-expanded',String(!closed));
    fold.title=closed?'展开小地图':'收起小地图';
    fold.setAttribute('aria-label',fold.title);
    last={};redraw();
  };
  return {update,release(){site=tile=active=previous=null;last={}}};
}
