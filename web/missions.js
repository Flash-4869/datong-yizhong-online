import {landmarks,campusPlan} from './landmarks.js?v=11';
import {pilots} from './inspection.js';
import {glyph} from './icons.js';

// A personal shortlist on this device, not an exclusive reservation.
const storageKey='dt1:shots:v1';
function shortlist(){
  try{
    const a=JSON.parse(localStorage.getItem(storageKey)||'[]');
    return new Set(Array.isArray(a)?a.filter(k=>typeof k==='string'):[]);
  }catch{return new Set()}
}
function persist(set){
  try{localStorage.setItem(storageKey,JSON.stringify([...set]));return true}catch{return false}
}
export function completeMission(item){
  const saved=shortlist();
  if(item&&!item.local&&saved.delete(item.place+'/'+item.direction))persist(saved);
}
export function progress(group){
  const total=group.directions.length+group.missing.length;
  return {total,percent:total?Math.round(group.directions.length/total*100):0};
}

export function missionBoard(container,list,{angles,launchBench,openForm,online}){
  const saved=shortlist(),all=Object.fromEntries(list.map(g=>[g.place,g]));
  const sites=landmarks.filter(s=>!['badge','overview'].includes(s.id)&&all[s.id]);
  const positions=sites.map(({x,z,id})=>{
    const p=progress(all[id]);
    const label=pilots[id];
    return '<g class="site-node" data-site="'+id+'" role="button" tabindex="0" aria-label="'+all[id].label+'">'+
      '<circle cx="'+x+'" cy="'+z+'" r="11" fill="transparent"/>'+
      '<circle class="dot" cx="'+x+'" cy="'+z+'" r="6.8" fill="'+(p.percent===100?'#196d5f':p.percent?'#d49731':'#fff')+'"/>'+
      (label?'<text x="'+(x+11)+'" y="'+(z+4)+'">'+label+'</text>':'')+'</g>';
  }).join('');
  container.innerHTML='<div class="board"><div class="mission-map">'+
    '<div class="scan-title"><strong>补拍地图</strong><span>上北下南</span></div>'+
    campusPlan(positions).replace('role="img"','role="group"')+
    '<div class="legend"><span>待征集</span><span>补拍中</span><span>角度已齐</span></div></div>'+
    '<div class="mission-focus"><div class="mission-nav">'+
    Object.entries(pilots).map(([k,name])=>'<button data-site="'+k+'">'+name+'</button>').join('')+
    '<select aria-label="选择其他地点"><option value="">全部地点</option>'+list.map(g=>'<option value="'+g.place+'">'+g.label+'</option>').join('')+'</select>'+
    '</div><div class="mission-task"></div></div></div><div class="my-tasks"></div>';
  const panel=container.querySelector('.mission-task'),select=container.querySelector('select');
  let place='teaching',direction;
  const focus=(key,angle)=>{
    place=key;
    const group=all[key],stat=progress(group);
    const target=group.missing.length?group.missing:group.directions;
    direction=angle||target[0];
    const current=group.years.find(y=>y.year!=null);
    select.value=Object.hasOwn(pilots,key)?'':key;
    for(const b of container.querySelectorAll('[data-site]'))b.setAttribute('aria-pressed',String(b.dataset.site===place));
    panel.innerHTML='<div class="task-name"><h3>'+group.label+'</h3><small>'+group.priority+'</small></div>'+
      '<div class="task-meter"><span>'+ (online?(current?current.year+' 年 · ':'')+'角度覆盖 '+group.directions.length+' / '+stat.total:'待联网更新角度覆盖')+'</span>'+
      '<b>'+(online?stat.percent+'%':'—')+'</b></div><div class="meter"><i style="width:'+(online?stat.percent:0)+'%"></i></div>'+
      '<p>'+group.advice+'</p><div class="angle-picks">'+target.map(d=>'<button data-angle="'+d+'" aria-pressed="'+(d===direction)+'">'+angles[d]+'</button>').join('')+'</div>'+
      '<div class="task-actions"><button class="primary" data-take>'+glyph('up')+'上传'+angles[direction]+'</button>'+
      '<button class="minor" data-claim>'+(saved.has(key+'/'+direction)?'取消补拍':'加入我的补拍')+'</button>'+
      (Object.hasOwn(pilots,key)?'<button class="minor" data-lab>'+glyph('camera')+'照片校模</button>':'')+'</div>'+
      '<small>覆盖率按同年清晰视角统计，仅表示参考资料的收集进度。</small>';
    const mine=container.querySelector('.my-tasks');
    mine.innerHTML='<strong>我的补拍</strong><span>保存在本机，提交对应照片后移出。</span>';
    for(const item of saved){
      const [k,d]=item.split('/');
      if(!Object.hasOwn(all,k)||!Object.hasOwn(angles,d))continue;
      const button=document.createElement('button');
      button.textContent=all[k].label+' · '+angles[d];
      button.onclick=()=>{focus(k,d);panel.scrollIntoView({block:'nearest'})};
      mine.append(button);
    }
  };
  select.onchange=()=>{if(select.value)focus(select.value)};
  container.onclick=e=>{
    const b=e.target.closest('[data-site],button');
    if(!b)return;
    const {site,angle}=b.dataset;
    if(site)focus(site);
    if(angle)focus(place,angle);
    if(b.hasAttribute('data-lab'))launchBench(place);
    if(b.hasAttribute('data-take'))openForm(place,null,direction);
    if(b.hasAttribute('data-claim')){
      const name=place+'/'+direction;
      if(!saved.delete(name))saved.add(name);
      const stored=persist(saved);
      focus(place,direction);
      if(!stored)container.querySelector('.my-tasks span').textContent='浏览器禁用本地存储，刷新后会丢失。';
    }
  };
  container.onkeydown=e=>{
    if(e.target.tagName==='g'&&['Enter',' '].includes(e.key)){e.preventDefault();focus(e.target.dataset.site)}
  };
  focus(place);
}
