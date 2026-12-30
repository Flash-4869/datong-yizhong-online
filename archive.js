import {photos,prepare} from './photos.js?v=16';
import {glyph} from './icons.js';
import {planEvidence,exportEvidence,currentPhoto} from './evidence.js?v=46';
import {pilots} from './inspection.js?v=22';
import {missionBoard,completeMission} from './missions.js?v=46';
import {campusPlan} from './landmarks.js?v=46';

const $=id=>document.getElementById(id), html=(id,value)=>$(id).innerHTML=value;
const places=Object.fromEntries(planEvidence([]).map(x=>[x.place,x.label]));
const reference=k=>'./'+k+(k==='gate'?'.jpg?v=22':'.jpg?v=11');
const referenceLabel=k=>k==='bike'?'北侧白棚 · 模型参考':'模型参考';
const angles={front:'正面',left:'左侧',right:'右侧',back:'背面',detail:'局部细节',other:'其他角度'};
const states={local:'本机草稿',pending:'待审核',approved:'已收录',published:'已公开',used:'已用于建模',rejected:'未收录'};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const opts=(map,chosen)=>Object.entries(map).map(([k,v])=>'<option value="'+esc(k)+'"'+(k===chosen?' selected':'')+'>'+esc(v)+'</option>').join('');
const when=s=>new Date(s).toLocaleString('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
const btn=(name,label,icon,kind='minor')=>'<button class="'+kind+'" data-do="'+name+'">'+(icon?glyph(icon):'')+label+'</button>';
const close='<button type="button" aria-label="关闭" data-close>'+glyph('x')+'</button>';
const library=$('library'),content=$('content'),submission=$('submission'),detail=$('detail');
let page='tour',tab='mine',records=[],seq=0,placeFilter='',stateFilter='',yearFilter='',loaded=0;
let prepared,sourcePose,pickUrl,version=0,saving=false,active,previewURL;
const galleryURLs=new Set();
let proposal=null,reviewSheet,detailBlob;
const supported=place=>Object.hasOwn(pilots,place);
async function workbench(params={}){
  pause();
  try{
    const {openBench}=await import('./workbench.js?v=22');
    openBench(params);
  }catch(error){message('校模工具未能加载，请刷新后重试。')}
}
function launchBench(place){
  workbench({place:supported(place)?place:'teaching',onApply:data=>openForm(data.place,data)});
}
$('openWorkbench').onclick=()=>launchBench(spotlight().place);
function attachPhoto(image,sheet=null){
  if(pickUrl)URL.revokeObjectURL(pickUrl);
  prepared=image;proposal=sheet;pickUrl=URL.createObjectURL(image.blob);
  $('picked').src=pickUrl;
  $('picked').hidden=$('replace').hidden=false;$('choose').hidden=true;
  $('replace').textContent=image.width+' × '+image.height+'　更换照片';
  showProposal();
}
function showProposal(){
  $('formCompare').hidden=!prepared||!supported($('location').value);
  $('sheetState').textContent=proposal?'已附校模记录 · '+proposal.issues.length+' 个标记，仅供建模':'可在提交前对齐机位并标注细节';
  $('compareFile').textContent=proposal?'编辑标记':'校模对照';
}
$('compareFile').onclick=()=>{
  if(!prepared)return;
  workbench({place:$('location').value,image:prepared,sheet:proposal,fromForm:true,onApply:data=>{
    if($('location').value!==data.place){
      $('location').value=data.place;$('location').onchange();
    }
    proposal=data.sheet;showProposal();
  }});
};
const message=msg=>window.campus?.say(msg,3800);
const spotlight=()=>window.campus?.spot()||{place:'gate',pose:null};
function pause(){window.campus?.pause()}
function visit(place,pose){
  detail.close();navigate('tour');window.campus?.visit(place,pose);
}
function clearPhotos(){
  observer.disconnect();
  for(const url of galleryURLs)URL.revokeObjectURL(url);
  galleryURLs.clear();
}
const readingPage=key=>key==='updates'||key==='drawings';
let closeDrawings;
function navigate(to,fromHistory=false){
  // Preserve the original tour link even when switching between reader pages.
  if(!fromHistory&&to!==page&&(readingPage(to)||readingPage(page))){
    const url=new URL(location.href);
    if(readingPage(to)){
      for(const key of ['plan','review','workbench','upload']){
        if(url.searchParams.has(key))url.searchParams.delete(key);
      }
      const tourUrl=readingPage(page)?history.state?.tourUrl:url.search;
      history.replaceState({...history.state,campusPage:page},'');
      history.pushState({campusPage:to,tourUrl},'','?'+to);
    }else{
      const saved=to==='tour'?history.state?.tourUrl:'';
      history.replaceState({campusPage:to},'',to==='plan'?'?plan':url.pathname+(saved||''));
    }
  }
  closeDrawings?.();closeDrawings=null;
  ++seq;page=to;clearPhotos();
  document.body.classList.toggle('reading',to!=='tour');
  library.classList.toggle('drawing-page',to==='drawings');
  library.hidden=to==='tour';
  library.setAttribute('aria-label',to==='updates'?'更新日志':to==='drawings'?'建筑图纸':'照片与共建');
  for(const el of document.querySelectorAll('[data-page]')){
    if(el.dataset.page===to)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');
  }
  for(const id of ['scene','dock','tools'])$(id).inert=to!=='tour';
  if(to!=='tour'){
    pause();if(readingPage(to))$('toast').hidden=true;
    library.scrollTop=0;refresh();
  }else{content.replaceChildren();window.campus?.draw()}
}
window.addEventListener('popstate',e=>{
  const args=new URLSearchParams(location.search);
  if(args.has('drawings'))navigate('drawings',true);
  else if(args.has('updates'))navigate('updates',true);
  else if(readingPage(page))navigate(e.state?.campusPage||'tour',true);
});
$('brand').onclick=()=>navigate('tour');
for(const b of document.querySelectorAll('[data-page]'))b.onclick=()=>navigate(b.dataset.page);
$('upload').onclick=()=>openForm();
for(const d of [submission,detail])d.addEventListener('click',e=>{
  if(e.target.closest('[data-close]')&&!saving)d.close();
});
function resetFilters(){placeFilter=yearFilter=stateFilter=''}
// Keep suggestions in the reviewable note, separate from the camera pose.
// The grid is internal to the model and never uses the device's location.
let mark=null;
html('markMap',campusPlan('<g id="proposal" visibility="hidden"><circle r="14" fill="#ffe3a3" opacity=".8"/><circle r="8" fill="#ac4f31" stroke="#fff" stroke-width="3"/></g>',true));
function setMark(x,z){
  const limit=(n,low,high)=>Math.min(high,Math.max(low,Math.round(n)));
  mark=x==null?null:[limit(x,-168,172),limit(z,-161,145)];
  $('clearMark').hidden=!mark;
  $('proposal').setAttribute('visibility',mark?'visible':'hidden');
  if(mark)$('proposal').setAttribute('transform','translate('+mark.join(' ')+')');
  const caption=mark?'建议位置 · 校园图 X '+mark[0]+'，Z '+mark[1]:'尚未标记';
  $('markText').textContent=caption;
  $('markLocation').querySelector('span').textContent=mark?'已标记':'选填';
  $('note').maxLength=300-(mark?caption.length+3:0);
}
$('markMap').onclick=e=>{
  const svg=$('markMap').firstChild;
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  setMark(p.x,p.y);
};
$('markMap').onkeydown=e=>{
  const delta={ArrowLeft:[-3,0],ArrowRight:[3,0],ArrowUp:[0,-3],ArrowDown:[0,3]}[e.key];
  if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();setMark();return}
  if(!delta)return;
  e.preventDefault();
  const [x,z]=mark||[0,0];setMark(x+delta[0],z+delta[1]);
};
$('clearMark').onclick=()=>setMark();
let connectionId=0;
async function checkUpload(){
  const id=++connectionId;
  const submit=$('submitPhoto'), status=$('destination'),recover=$('recoverUpload');
  submit.disabled=true;
  submit.textContent='正在连接…';
  recover.hidden=true;
  status.dataset.state='checking';
  status.textContent='正在连接照片服务，可以先选照片。';
  const {online}=await photos.connect(()=>{
    if(id===connectionId)status.textContent='正在重试，已选照片和填写内容会保留。';
  });
  if(id!==connectionId||!submission.open)return;
  status.dataset.state=online?'online':'offline';
  submit.dataset.action=online?'submit':'draft';
  submit.textContent=online?'提交照片':'保存本机草稿';
  submit.disabled=saving;
  if(online){
    status.textContent=(photos.relayed?'已直连云端':'已连接云端')+' · 照片会压缩并移除定位信息，可在上传记录中撤回。';
    return;
  }
  const reasons={local:'当前是离线页面。',timeout:'连接照片服务超时。',service:'照片服务暂时繁忙。',
    denied:'照片服务拒绝了连接。',response:'未收到有效的服务响应。',network:'连接照片服务失败。'};
  const reason=navigator.onLine===false?'当前设备未联网。':reasons[photos.failure];
  status.textContent=(reason||'未连接云端。')+'草稿仅保存在本机，联网后需手动提交。';
  recover.hidden=photos.failure==='local';
  $('directUpload').hidden=!photos.directUpload;
  if(photos.directUpload)$('directUpload').href=photos.directUpload;
}
$('retryUpload').onclick=()=>{if(!saving)checkUpload()};
window.addEventListener('online',()=>{
  if(submission.open&&!saving&&$('destination').dataset.state==='offline')checkUpload();
});
function openForm(place,data,angle){
  pause();sourcePose=spotlight();
  $('photoForm').reset();$('formMessage').textContent='';
  html('location',opts(places,place||sourcePose.place));
  html('angle','<option value="" disabled selected>请选择</option>'+opts(angles));
  if(angle)$('angle').value=angle;
  $('year').max=new Date().getFullYear();
  $('uploadSub').textContent='提供一个角度，帮助我们还原校园细节。';
  $('picked').hidden=$('replace').hidden=true;$('choose').hidden=false;
  $('location').onchange();
  if(data)attachPhoto(data.image,data.sheet);
  submission.showModal();submission.scrollTop=0;
  checkUpload();
}
$('location').onchange=()=>{
  proposal=null;showProposal();
  setMark();$('markLocation').open=false;
  const aligned=sourcePose?.pose&&sourcePose.place===$('location').value;
  $('linked').hidden=!aligned;
  $('linked').textContent=aligned?'会附上当前 3D 视角，方便建模时对照。':'';
};
submission.oncancel=e=>{if(saving)e.preventDefault()};
submission.onclose=()=>{
  connectionId++;
  version++;prepared=proposal=null;$('picked').removeAttribute('src');if(pickUrl)URL.revokeObjectURL(pickUrl);pickUrl=null;
};
async function loadFile(file){
  if(!file||saving)return;
  const stamp=++version;prepared=proposal=null;showProposal();
  $('picked').hidden=$('replace').hidden=true;$('choose').hidden=false;
  $('formMessage').textContent='正在处理照片…';
  try{
    const image=await prepare(file);
    if(stamp!==version)return;
    attachPhoto(image);
    $('formMessage').textContent='';
  }catch(e){if(stamp===version)$('formMessage').textContent=e.message}
}
$('file').onchange=e=>{loadFile(e.target.files[0]);e.target.value=''};
for(const type of ['dragover','dragleave','drop'])$('drop').addEventListener(type,e=>{
  e.preventDefault();$('drop').classList.toggle('over',type==='dragover');
  if(type==='drop')loadFile(e.dataTransfer.files[0]);
});
$('photoForm').onsubmit=async e=>{
  e.preventDefault();
  if(saving||$('submitPhoto').disabled)return;
  if(!prepared){$('formMessage').textContent='请先选择一张照片，等待预览完成。';return}
  const draftOnly=$('submitPhoto').dataset.action!=='submit';
  saving=true;$('submitPhoto').disabled=$('retryUpload').disabled=true;
  $('formMessage').textContent='正在保存…';
  const place=$('location').value;
  const note=(mark?'【'+$('markText').textContent+'】 ':'')+$('note').value;
  try{
    const item=await photos.add({blob:prepared.blob,place,proposal,draftOnly,year:$('year').value,direction:$('angle').value,note,allowPublic:$('publish').checked,consent:$('rights').checked,pose:place===sourcePose.place?sourcePose.pose:null});
    if(!item.local)completeMission(item);
    submission.close();tab='mine';resetFilters();navigate('album');
    message(item.local?'照片已存为本机草稿，尚未提交':'照片已提交，可在上传记录中查看审核进度');
  }catch(err){$('formMessage').textContent=err.message}
  finally{saving=false;$('submitPhoto').disabled=$('retryUpload').disabled=false}
};
function heading(title,sub){
  return '<div class="lead"><div><div class="eyebrow">'+glyph('pin')+'向阳街校本部</div><h2>'+title+'</h2><p class="soft">'+sub+'</p></div>'+
   '<span class="connection">'+(photos.online?glyph('cloud')+'已连接云端':glyph('clock')+'本机草稿模式')+'</span></div>';
}
async function refresh(){
  const job=++seq;
  clearPhotos();records=[];
  if(page==='drawings'){
    closeDrawings?.();closeDrawings=null;
    content.innerHTML='<div class="waiting" role="status">正在展开图纸…</div>';
    try{
      const {showDrawings}=await import('./drawings.js?v=46');
      if(job===seq)closeDrawings=showDrawings(content);
    }catch(error){
      console.error(error);
      if(job===seq)content.innerHTML='<div class="blank" role="alert"><h3>建筑图纸暂时无法加载</h3>'+btn('reload','重新加载')+'</div>';
    }
    return;
  }
  if(page==='updates'){
    content.innerHTML='<div class="waiting" role="status">正在读取更新日志…</div>';
    try{
      const [{showUpdates},response]=await Promise.all([
        import('./updates.js?v=36'),fetch('./updates.json',{cache:'no-cache'})
      ]);
      if(!response.ok)throw Error();
      const entries=await response.json();
      if(job===seq)showUpdates(content,entries);
    }catch{
      if(job===seq)content.innerHTML='<div class="blank" role="alert"><h3>更新日志暂时无法加载</h3>'+btn('reload','重新加载')+'</div>';
    }
    return;
  }
  content.innerHTML='<div class="waiting" role="status">正在翻阅影像档案…</div>';
  try{
    await photos.connect();if(job!==seq)return;
    if(tab==='review'&&!photos.admin){tab='mine';resetFilters()}
    if(page==='plan'){
      records=photos.online?await photos.list(photos.admin?'review':'public'):[];
      if(job===seq)plan();
    }else if(page==='album'){
      const items=tab==='model'||(tab==='public'&&!photos.online)?[]:await photos.list(tab);
      if(job!==seq)return;
      records=items.map(currentPhoto);album();
    }
  }catch(error){
    if(job!==seq)return;
    content.innerHTML='<div class="blank"><h3>暂时无法读取记录</h3><p>'+esc(error.message)+'</p>'+btn('reload','重新连接')+'</div>';
  }
}
function references(keys=Object.keys(places)){
  return '<div class="grid refs">'+keys.map(k=>'<button class="photo reference" data-view="'+k+'"><img loading="lazy" src="'+reference(k)+'" alt="'+places[k]+' · '+referenceLabel(k)+'"><span><strong>'+places[k]+'</strong>'+glyph('compass')+'</span></button>').join('')+'</div>';
}
function album(){
  const tabs={mine:'上传记录',public:'公开相册',model:'模型参考',...(photos.admin?{review:'照片审核'}:{})};
  const years=[...new Set(records.map(r=>r.year||'未知'))].sort().reverse();
  if(!years.some(y=>String(y)===yearFilter))yearFilter='';
  const intro=tab==='mine'?'这里记录本浏览器提交的照片和草稿。清除网站数据会丢失查阅凭证。':
    tab==='public'?'经投稿人授权、审核通过的校园影像。':tab==='review'?'审核后可收录为建模资料。请先检查隐私和授权，再决定是否公开。':'以下图片均由校园模型渲染。选择一处，回到对应的游览视角。';
  content.innerHTML=heading('影像档案',intro)+
    (tab==='review'&&photos.admin?'<a class="to-studio" href="./studio.html?queue">Blender 修模任务 · 配对与审核 ↗</a>':'')+
    '<div class="listbar"><div class="tabs">'+Object.entries(tabs).map(([k,v])=>'<button data-tab="'+k+'" aria-pressed="'+(tab===k)+'">'+v+'</button>').join('')+'</div>'+
    '<div class="filters"><select id="placefilter" aria-label="按地点筛选">'+opts({'':'全部地点',...places},placeFilter)+'</select>'+
    (tab!=='model'?'<select id="yearfilter" aria-label="按年份筛选"><option value="">所有年份</option>'+years.map(y=>'<option '+(String(y)===yearFilter?'selected':'')+'>'+y+'</option>').join('')+'</select>':'')+
    (tab==='mine'||tab==='review'?'<select id="statefilter" aria-label="按状态筛选">'+opts({'':'全部状态',...states},stateFilter)+'</select>':'')+
    '<button data-do="reload" class="round" aria-label="刷新记录" title="刷新记录">'+glyph('clock')+'</button></div></div><div id="entries"></div>';
  $('placefilter').onchange=e=>{placeFilter=e.target.value;renderList()};
  if($('yearfilter'))$('yearfilter').onchange=e=>{yearFilter=e.target.value;renderList()};
  if($('statefilter'))$('statefilter').onchange=e=>{stateFilter=e.target.value;renderList()};
  renderList();
  if(!photos.admin&&location.hostname.endsWith('.chatgpt.site')){
    const a=document.createElement('a');
    a.href='/signin-with-chatgpt?returnTo=%2F%3Freview';a.target='_top';
    a.className='moderator';a.textContent='管理员登录';
    if(new URLSearchParams(location.search).has('review')){
      a.textContent='用 ChatGPT 登录审核照片';a.classList.add('access');
      content.prepend(a);
    }else content.append(a);
  }
}
function filtered(){
  return records.filter(r=>(!placeFilter||placeFilter===r.place)&&(!stateFilter||stateFilter===r.status)&&(!yearFilter||yearFilter===String(r.year||'未知')));
}
function renderList(more=false){
  if(tab==='model'){html('entries',references(placeFilter?[placeFilter]:undefined));return}
  const items=filtered();
  if(!more){clearPhotos();loaded=0}
  if(!items.length){
    const filter=placeFilter||stateFilter||yearFilter;
    const info=filter?['没有匹配的记录','换个地点、年份或审核状态试试。']:
      !photos.online&&tab==='public'?['暂时无法显示公开相册','连接照片服务后可查看已公开的照片。']:
      tab==='mine'?['还没有上传记录','从一张校门、教学楼或操场的照片开始。']:
      tab==='review'?['还没有照片需要审核','收到的投稿会列在这里。']:['还没有公开照片','公开相册只收录已获得展示授权的照片。'];
    html('entries','<div class="blank">'+glyph('images')+'<h3>'+info[0]+'</h3><p>'+info[1]+'</p>'+
      (filter?btn('reset','清除筛选'):!photos.online&&tab==='public'?btn('reload','重新连接'):btn('submit','上传照片','up','primary'))+'</div>'+
      (filter?'':'<h3 class="caption">校园模型参考</h3>'+references(['gate','teaching','courtyard'])));
    return;
  }
  if(!more)html('entries','<div class="summary"><span>共 '+items.length+' 张 · 按提交时间倒序</span>'+(tab==='review'?btn('export','导出已收录照片','download'):'')+'</div><div class="grid" id="grid"></div><div class="controls">'+btn('more','加载更多')+'</div>');
  const end=Math.min(loaded+12,items.length);
  for(;loaded<end;loaded++){
    const r=items[loaded],b=document.createElement('button');b.className='photo';
    b.innerHTML='<img alt="'+places[r.place]+' · '+angles[r.direction]+'"><span class="badge">'+states[r.status]+'</span><div><strong>'+places[r.place]+'</strong><p>'+(r.year?r.year+' 年':'年份未填')+'　'+angles[r.direction]+'</p>'+
    (r.note?'<p class="cut">'+esc(r.note)+'</p>':'')+'<small>'+when(r.createdAt)+(r.local?' 保存':' 提交')+'</small></div>';
    b.onclick=()=>openDetail(r);b.record=r;$('grid').append(b);observer.observe(b);
  }
  content.querySelector('[data-do=more]').hidden=loaded===items.length;
}
const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(!entry.isIntersecting)continue;
    const target=entry.target;
    observer.unobserve(target);
    photos.image(target.record).then(blob=>{
      if(!target.isConnected)return;
      const url=URL.createObjectURL(blob);galleryURLs.add(url);target.querySelector('img').src=url;
    }).catch(()=>{target.querySelector('img').alt='照片暂不可用'});
  }
},{root:library,rootMargin:'240px'});
function plan(){
  const list=planEvidence(records);
  const desc=photos.online?(photos.admin?'按全部审核通过的照片统计，导出包仅供内部建模使用。':'以下进度仅统计已公开照片，私有的建模资料不展示。'):'云端暂不可用。以下为初始征集清单，联网后可刷新进度。';
  content.innerHTML=heading('共建计划',desc)+
    '<a class="to-studio" href="./studio.html">查看主楼横窗的 Blender 试修对比 ↗</a>'+
    '<section id="missions"></section>'+
    '<div class="summary"><h3>各地点补拍清单</h3>'+(photos.admin?btn('export','导出内部校对包','download'):btn('reload','刷新进度'))+'</div>'+
    '<div class="projects">'+list.map(r=>'<article><button data-view="'+r.place+'" aria-label="查看'+r.label+'"><img src="'+reference(r.place)+'" loading="lazy" alt=""></button><div><strong>'+r.label+'</strong><small>'+r.priority+(photos.online?' · 已收录 '+r.accepted+' 张':'')+'</small><p>'+r.advice+'</p></div><button class="round" title="补充'+r.label+'照片" aria-label="补充'+r.label+'照片" data-contribute="'+r.place+'">'+glyph('add')+'</button></article>').join('')+
    '</div><p class="soft">角度覆盖按最近有记录的年份统计。清晰度参考标准为长边至少 1280 像素、短边至少 640 像素。请只分享有权提供的照片。</p>';
  missionBoard($('missions'),list,{angles,launchBench,openForm,online:photos.online});
}
content.onclick=async e=>{
  const el=e.target.closest('button');if(!el)return;
  const {tab:next,view,contribute,do:act}=el.dataset;
  if(next){tab=next;resetFilters();refresh()}
  if(view)visit(view);
  if(contribute)openForm(contribute,null,el.dataset.direction);
  if(act==='submit')openForm();
  if(act==='reload')refresh();
  if(act==='reset'){resetFilters();album()}
  if(act==='more')renderList(true);
  if(act==='export'&&photos.admin){
    el.disabled=true;
    try{
      const zip=await exportEvidence(page==='plan'?records:filtered(),r=>photos.image(r));
      const link=document.createElement('a');link.href=URL.createObjectURL(zip);
      link.download='yizhong-review-'+new Date().toISOString().slice(0,10)+'.zip';
      link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000);
      message('校对包包含内部照片，请勿公开转发');
    }catch(err){message(err.message)}
    finally{el.disabled=false}
  }
};
detail.onclose=()=>{detailBlob=reviewSheet=undefined;active=null;if(previewURL)URL.revokeObjectURL(previewURL);previewURL=null};
async function openDetail(r){
  active=r;detailBlob=null;reviewSheet=r.reviewSheet;
  const mayReview=photos.admin&&tab==='review';
  const allowed={pending:'待审核',approved:'收录，仅供建模',...(r.allowPublic?{published:'收录并公开'}:{}),used:'已用于建模（保留可见范围）',rejected:'不收录'};
  detail.innerHTML='<div class="modalTitle"><h2>'+places[r.place]+'</h2>'+close+'</div><p class="soft">'+(r.year?r.year+' 年':'年份未填')+' · '+angles[r.direction]+' · '+r.width+' × '+r.height+' · '+states[r.status]+'</p>'+
    '<div class="comparison"><figure><img id="proof" alt="正在读取照片"><figcaption>投稿照片</figcaption></figure><figure><img src="'+reference(r.place)+'" alt="'+referenceLabel(r.place)+'"><figcaption>'+referenceLabel(r.place)+'</figcaption></figure></div>'+
    '<p class="long">'+esc(r.note||'未填写补充说明')+'</p><p class="soft">'+when(r.createdAt)+' '+(r.local?'本机保存':'提交')+' · '+(r.public?'已公开':r.allowPublic?'允许审核后公开':'仅供建模')+'</p>'+
    (supported(r.place)?'<div class="sheet-inspect"><span id="sheetInfo"></span>'+btn('inspect','打开照片校模','camera')+'</div>':'')+
    (mayReview&&r.place==='teaching'&&['approved','published','used'].includes(r.status)?
      '<div class="sheet-inspect"><span>主楼正面 · 校徽下方横窗</span>'+btn('enqueue','送交 Blender','box')+'</div>':'')+
    (mayReview?'<div class="review"><label>审核结果<select id="status">'+opts(allowed,r.status)+'</select></label><label>审核说明或模型版本号<input id="reason" maxlength="500" value="'+esc(r.reviewNote)+'" placeholder="请勿填写个人信息"></label>'+btn('review','保存结果',null,'primary')+'</div>':
     r.reviewNote?'<p class="long">审核说明　'+esc(r.reviewNote)+'</p>':'')+
    '<p role="status" class="formMessage" id="detailMessage"></p><div class="controls">'+
    btn('view',r.pose?'回到参考机位':'查看对应地点','compass')+
    (r.local?btn('sync','提交至云端','up','primary'):'')+
    (tab==='mine'||mayReview?btn('delete',r.local?'删除草稿':'撤回照片',null,'remove'):'')+'</div>';
  const compare=detail.querySelector('[data-do=inspect]');
  if(compare){
    compare.disabled=true;
    $('sheetInfo').textContent=reviewSheet?'审核标记 · '+reviewSheet.issues.length+' 处':
      r.proposal?'投稿标记 · '+r.proposal.issues.length+' 处':'比对模型，查看待核对的细节';
  }
  detail.showModal();detail.scrollTop=0;
  try{
    const blob=await photos.image(r);if(active!==r||!detail.open)return;
    detailBlob=blob;if(compare)compare.disabled=false;
    previewURL=URL.createObjectURL(blob);$('proof').src=previewURL;$('proof').alt=places[r.place]+' 投稿照片';
  }catch(error){if(active===r)$('detailMessage').textContent=error.message}
}
detail.addEventListener('click',async e=>{
  const button=e.target.closest('[data-do]');if(!button||!active||saving)return;
  const r=active,act=button.dataset.do;
  if(act==='inspect'&&detailBlob){
    const review=photos.admin&&tab==='review';
    return workbench({place:r.place,record:r,image:{blob:detailBlob,width:r.width,height:r.height},
      sheet:reviewSheet||r.proposal,review,onApply:review?({sheet})=>{
        reviewSheet=sheet;
        $('sheetInfo').textContent='待保存 · '+sheet.issues.length+' 个审核标记';
        $('detailMessage').textContent='点击“保存结果”同步校模记录。审核说明会反馈给投稿人。';
      }:null});
  }
  if(act==='enqueue'&&photos.admin&&tab==='review'){
    if(reviewSheet!==r.reviewSheet){$('detailMessage').textContent='请先保存审核标记，再打开照片送交 Blender。';return}
    if(!confirm('已配对的 Blender 处理机会下载这张照片，用于测量主楼横窗。试修结果需另行审核。确认送交？'))return;
    saving=true;button.disabled=true;
    try{
      const res=await fetch('/api/studio/enqueue',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:r.id})});
      const out=await res.json();
      if(!res.ok)throw Error(out.error||'提交失败');
      location.assign('./studio.html?queue='+encodeURIComponent(out.id));
    }catch(e){$('detailMessage').textContent=e.message}
    finally{saving=false;button.disabled=false}
    return;
  }
  if(act==='view')return visit(r.place,r.pose);
  if(act==='delete'){
    const dialog=$('confirm');dialog.returnValue='';
    $('deletion').textContent=r.local?'将从本机移除草稿，无法恢复。':'将从云端撤下照片并删除记录，之前导出的副本无法自动收回。';
    dialog.showModal();await new Promise(resolve=>dialog.addEventListener('close',resolve,{once:true}));
    if(dialog.returnValue!=='yes')return;
  }
  saving=true;button.disabled=true;detail.oncancel=ev=>ev.preventDefault();
  try{
    if(act==='delete')await photos.remove(r);
    if(act==='sync')completeMission(await photos.sync(r.id));
    if(act==='review')await photos.review(r,$('status').value,$('reason').value,reviewSheet);
    detail.close();refresh();message(act==='delete'?'照片已删除':act==='sync'?'照片已提交':'审核结果已保存');
  }catch(err){$('detailMessage').textContent=err.message}
  finally{saving=false;button.disabled=false;detail.oncancel=null}
});

const route=new URLSearchParams(location.search);
if(route.has('review')){tab='review';navigate('album')}
else if(route.has('upload'))openForm();
else if(route.has('workbench'))launchBench(route.get('workbench'));
else if(route.has('plan'))navigate('plan');
else if(route.has('drawings'))navigate('drawings',true);
else if(route.has('updates'))navigate('updates',true);
