import {existing,layout} from './panel.js';
import {API_BASE} from './config.js';

const $=id=>document.getElementById(id);
const set=(id,value)=>{$(id).textContent=value};
const params=new URLSearchParams(location.search);
const admin=params.has('queue');
const tabs=[...document.querySelectorAll('[data-view]')];
let current,old=existing,proposed,runner={},jobs=[],picked=params.get('queue'),generation=0;
const fov=window.innerWidth<window.innerHeight*.8?36:23;
const readURL='./?mode=real&start=teaching&v=0,0.44,'+fov+',-13.15,1.65,103&panel=';
$('base').href=readURL+'base';
const labels={queued:'排队中',running:'Blender 处理中',ready:'等待审核',uncertain:'需补拍',failed:'处理失败',unchanged:'分格一致'};
function slide(percent){
  $('slider').value=percent;
  $('slider').setAttribute('aria-valuetext','试修版占 '+Math.round(percent)+'%');
  $('stage').style.setProperty('--boundary',(100-percent)+'%');
  $('split').hidden=percent<=0||percent>=100;
  $('oldTag').hidden=percent>82;
  $('newTag').hidden=percent<18;
  for(const b of tabs)b.setAttribute('aria-pressed',String(+b.dataset.view===(percent===0||percent===100?percent:50)));
}
// A rightward gesture moves the divider right, revealing more of the original.
$('slider').style.direction='rtl';
$('slider').oninput=e=>slide(+e.target.value);
for(const b of tabs)b.onclick=()=>slide(+b.dataset.view);
function zoom(yes){
  $('stage').classList.toggle('zoom',yes);
  $('zoom').setAttribute('aria-pressed',String(yes));
  $('zoom').querySelector('span').textContent=yes?'完整画面':'放大细节';
}
$('zoom').onclick=()=>zoom(!$('stage').classList.contains('zoom'));
function select(i,n){
  const describe=spec=>i>spec.columns?'无该列':spec.dark.includes(i)?'深色':'常规';
  const text='第 '+i+' 列　'+describe(old)+' → '+describe(proposed);
  set('selection',text);
  for(const b of document.querySelectorAll('.grid button'))b.setAttribute('aria-pressed',String(+b.dataset.i===i));
  for(const el of [$('old'),$('new')])el.style.transformOrigin=(14+72*(i-.5)/n)+'% 52%';
}
function grid(prefix,spec){
  const list=spec.dark.map(n=>String(n).padStart(2,'0')).join('　');
  set(prefix+'List',list||'未见深色窗格');
  const row=$(prefix+'Grid');
  row.replaceChildren();
  for(let i=1;i<=spec.columns;i++){
    const b=document.createElement('button');
    b.dataset.i=i;
    if(spec.dark.includes(i))b.className='dark';
    b.title=(prefix==='old'?'原模型':'试修版')+'第 '+i+' 列 · '+(b.className?'深色':'常规');
    b.setAttribute('aria-label',b.title);
    b.onclick=()=>select(i,spec.columns);
    row.append(b);
  }
}
async function display(report,id){
  proposed=layout(report);
  if(!proposed)throw Error('窗体参数无效');
  const n=++generation;
  const diff=(a,b)=>a===b?a+' 列':a+' → '+b;
  $('report').hidden=false;
  $('loading').hidden=false;
  set('loading','载入同机位渲染图…');
  $('visit').href=readURL+(id?'job&job='+encodeURIComponent(id):'study');
  $('evidence').hidden=!!id;
  set('badge',id?(id===runner.active?'已应用':'等待审核'):'仅供预览');
  set('cols',diff(old.columns,proposed.columns));
  set('rows',old.cuts.length+' → '+proposed.cuts.length);
  set('count',old.dark.length+' → '+proposed.dark.length);
  set('selection','点选上方任一列，查看这一列的变化。');
  grid('old',old);grid('new',proposed);
  set('provenance',id?'本次任务只读取已审核的主教学楼投稿，公开校园不会展示这张参考照片。':'样例取材于 2020 年发布的主楼正面照片。公开页面仅展示三维渲染和测量结果。');
  set('area','机位匹配后，以校徽为参照，从实拍图中定位到 '+report.width+' × '+report.height+' 像素的窗带。');
  set('pattern','按窗高的 '+proposed.cuts.map(v=>Math.round(v*100)+'%').join('、')+' 定位横框，独立建模并从同一机位渲染。');
  if(id)set('explain','比对原图和试修件后再决定是否应用。应用只更新实景中的窗体，随时可以撤回。');
  slide(50);zoom(false);
  for(const el of [$('old'),$('new')])el.style.transformOrigin='';
  const url=side=>id?'/api/studio/'+id+'/'+side:'./studio/'+side+'.jpg?v=14';
  $('old').src=url('before');$('new').src=url('after');
  try{
    await Promise.all([$('old').decode(),$('new').decode()]);
    if(n===generation)$('loading').hidden=true;
  }catch{if(n===generation)set('loading','图像未能加载，请刷新或检查任务状态。')}
}
async function api(route,body){
  const opts={credentials:'same-origin',redirect:'error',cache:'no-store'};
  if(body)Object.assign(opts,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const res=await fetch('/api/studio/'+route,opts);
  if(!res.headers.get('content-type')?.includes('application/json'))throw Error('请登录审核站点后再访问。');
  const v=await res.json();
  if(res.status===403&&!API_BASE&&location.hostname.endsWith('.chatgpt.site')){
    $('return').href='/signin-with-chatgpt?returnTo=%2Fstudio.html%3Fqueue';
    set('return','登录审核站点 ↗');
  }
  if(!res.ok)throw Error(v.error||'请求失败，请重新连接。');
  return v;
}
const stamp=n=>new Date(n).toLocaleString('zh-CN',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
function drawQueue(){
  const paired=runner.expires>Date.now(),online=paired&&Date.now()-runner.seen<115000;
  set('connection',!paired?'处理机未配对':online?'处理机已连接':'已配对，等待处理机联系');
  $('pair').hidden=false;
  $('revoke').hidden=!paired;
  $('job').replaceChildren();
  for(const j of jobs){
    const label=j.id===runner.active?'已应用':labels[j.state];
    $('job').append(new Option(stamp(j.created)+' · 主楼 '+(j.year||'年份未知')+' · '+label+' · '+j.id.slice(0,6),j.id));
  }
  $('job').hidden=!jobs.length;
  const item=jobs.find(j=>j.id===picked)||jobs[0];
  const ready=item?.state==='ready',live=!!item&&item.id===runner.active;
  $('report').hidden=!ready;
  $('decisions').hidden=!item;
  $('discard').hidden=live;
  $('publish').hidden=!ready||live;
  $('retract').hidden=!live;
  const info={
    queued:paired?'等待处理机领取。任务开始后会自动刷新。':'任务已排队，请先配对并启动本地 Blender 处理机。',
    running:'正在测量窗格和渲染前后对比。关闭页面不会中断处理。',
    uncertain:'未能可靠测量，请补拍主楼正面，完整保留校徽与窗带。已有模型保持不变。',
    failed:'处理机未能完成构建，请核对本机日志。可以删除任务后重新送交。',
    unchanged:'没有测到需调整的窗框和深色窗格，保留已有模型。',
    ready:live?'已应用到实景，新进入的访问者可见。':'请先核对原图。通过后只公开这组窗格参数。'
  };
  set('status',item?info[item.state]:'暂时没有任务。在照片审核中打开已收录的主楼正面照片，选择「送交 Blender」。');
  if(item){
    picked=item.id;$('job').value=picked;
    history.replaceState(null,'','?queue='+picked);
    if(ready&&(current?.id!==item.id||current?.state!=='ready'))display(item.report,item.id);
    if(ready)set('badge',live?'已应用':'等待审核');
  }
  current=item;
}
let busy=false;
async function refresh(action){
  if(busy)return;
  busy=true;$('decisions').inert=true;
  try{
    set('notice','');
    if(action)await action();
    const result=await api('queue');
    jobs=result.jobs;runner=result.runner;drawQueue();
  }catch(err){set('notice',err.message);set('connection','未能更新任务');for(const k of ['pair','revoke','job','decisions'])$(k).hidden=true}
  finally{busy=false;$('decisions').inert=false}
}
if(admin){
  $('report').hidden=true;$('jobs').hidden=false;$('decisions').hidden=true;
  $('return').href='./?review';set('return','照片审核 ↗');
  $('reload').onclick=()=>refresh();
  $('job').onchange=e=>{picked=e.target.value;drawQueue()};
  $('pair').onclick=()=>{
    if(runner.expires>Date.now()&&!confirm('更换配对码会断开当前处理机并重新排队。继续吗？'))return;
    refresh(async()=>{
      const {secret}=await api('pair',{});
      $('secret').value=secret;set('copy','复制配对码');$('pairing').showModal();
    });
  };
  $('done').onclick=()=>$('pairing').close();
  $('pairing').onclose=()=>{$('secret').value=''};
  $('copy').onclick=async()=>{
    try{await navigator.clipboard.writeText($('secret').value);set('copy','已复制')}
    catch{$('secret').select();set('copy','请手动复制')}
  };
  $('revoke').onclick=()=>{if(confirm('断开处理机并让配对码立即失效？'))refresh(()=>api('revoke',{}))};
  $('source').onclick=()=>{$('reference').src='/api/photos/'+current.photo+'/image';$('original').showModal()};
  $('dismiss').onclick=()=>$('original').close();
  $('original').onclose=()=>$('reference').removeAttribute('src');
  const checks={publish:'已核对原图、年份及横窗位置，确认替换实景中当前的横窗修订？',retract:'确认撤回线上窗体，恢复原模型？',discard:'删除这项修模任务和渲染图？已收录的照片仍会保留。'};
  for(const [action,warning] of Object.entries(checks))$(action).onclick=()=>{
    if(!current||!confirm(warning))return;
    const data={action,id:current.id,previous:runner.active||''};
    refresh(()=>api('decide',data));
  };
  if(API_BASE){
    set('connection','请在审核站点管理任务');
    $('return').href=API_BASE+'/studio.html?queue';set('return','前往审核站点 ↗');
    for(const k of ['revoke','pair','reload','job'])$(k).hidden=true;
  }else{
    refresh();
    setInterval(()=>{if(!document.hidden&&!document.querySelector('dialog[open]'))refresh()},16000);
  }
}else{
  fetch('./studio/measurement.json?v=14').then(res=>res.json()).then(v=>display(v)).catch(()=>set('loading','测量报告未能加载，请刷新重试。'));
}
