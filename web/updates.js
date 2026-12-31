// Static release notes for GitHub Pages. No photo or reviewer API calls.
export const categories={model:'建模',feature:'功能',interaction:'交互',environment:'环境',fix:'问题修复'};
const source='https://github.com/Flash-4869/datong-yizhong-online';
const dateOf=entry=>entry.at.slice(0,10);
const dateText=day=>day.replaceAll('-',' / ');
const safe=str=>str.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const icon=path=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
const external=icon('M7 17 17 7M7 7h10v10');
const camera=icon('M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0');
const calendar=icon('M4 5h16v16H4zM4 10h16M8 3v4m8-4v4');

export function groupUpdates(entries,filter='',day=''){
  const groups=new Map();
  for(const entry of entries){
    const date=dateOf(entry);
    if(day&&day!==date||filter&&categories[filter]!==entry.kind)continue;
    if(!groups.has(date))groups.set(date,[]);
    groups.get(date).push(entry);
  }
  return groups;
}

const hasComparison=row=>row.community||row.fieldwork||row.lighting;
function item(row){
  const kind=Object.keys(categories).find(k=>categories[k]===row.kind);
  const link=row.commit?'<a class="log-code" href="'+source+'/commit/'+row.commit+'" target="_blank" rel="noopener noreferrer" aria-label="查看'+safe(row.title)+'的代码改动" title="在 GitHub 查看改动">'+external+'</a>':'';
  const walking=row.demo==='walking'?
    ' <a class="log-demo" href="./?drawings=library&amp;floor=4&amp;route=1">查路到图书馆四层 '+external+'</a>':'';
  const movie=row.lighting?.views.some(v=>v.image==='day-lesson')?
    ' <a class="log-demo" href="./updates/campus-day.mp4" target="_blank" rel="noopener">看校园一日短片 '+external+'</a>':'';
  const demo=row.demo==='studio'?' <a class="log-demo" href="./studio.html">查看试修对比 '+external+'</a>':
    row.demo==='navigation'?' <a class="log-demo" href="./?mode=real&amp;start=library&amp;via=court&amp;navigate=B104">从图书馆天井走到四层 '+external+'</a>':
    row.demo==='lower'?' <a class="log-demo" href="./?mode=real&amp;start=classroom&amp;entrance=lower">走进一层入口 '+external+'</a>':
    row.demo==='floors'?' <a class="log-demo" href="./?mode=real&amp;start=classroom&amp;floor=2&amp;stairs=center">从中央楼梯出发 '+external+'</a>':
    row.demo==='classroom'?' <a class="log-demo" href="./?mode=real&amp;start=classroom">走进教室 '+external+'</a>':
    hasComparison(row)?' <button class="log-demo" data-story="'+row.at+'">对比模型 '+icon('M4 12h16m-6-6 6 6-6 6')+'</button>':'';
  return '<li><time datetime="'+row.at.replace(' ','T')+'+08:00">'+row.at.slice(11)+'</time>'+
    '<div><h3><span class="log-kind '+kind+'">'+row.kind+'</span>'+safe(row.title)+link+'</h3>'+
    '<p>'+safe(row.detail)+demo+movie+walking+'</p></div></li>';
}
function timeline([date,rows]){
  const [year,month,day]=date.split('-');
  return '<section class="log-day"><h2><small>'+year+' 年</small>'+Number(month)+' 月 '+Number(day)+' 日</h2>'+
    '<ol>'+rows.map(item).join('')+'</ol></section>';
}

// Keep the campus clock live on normal visits. Only a replay link includes
// the fixed light, location and snow state used for the pair.
export function replay(view){
  const {place,camera,season,hour,weather,snowHour,moment}=view;
  const base='?mode=real&start='+place+(view.floor?'&floor='+view.floor:'')+'&v='+camera.join(',');
  if(!season)return base;
  const sky=new URLSearchParams({season,hour,weather});
  if(moment)sky.set('moment',moment);
  else if(view.school==='sample')sky.set('school','sample');
  if(view.angle)sky.set('angle',view.angle);
  if(snowHour!==undefined)sky.set('snowHour',snowHour);
  return base+'&'+sky;
}

// Only pairs of model renders from the same viewpoint are packaged here.
function comparison({community,fieldwork,lighting,at}){
  const {title,views}=lighting??fieldwork??community;
  const feature=document.createElement('article');
  feature.className=lighting?'log-story log-fieldwork log-light':fieldwork?'log-story log-fieldwork':'log-story';
  const credit=lighting?'实景模式 · 同机位对比':fieldwork?'公开影像考证':'照片共建成果';
  const notes=lighting?'<button class="log-zoom" aria-haspopup="dialog">'+icon('M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5')+'放大对比</button>':fieldwork?'<a href="'+source+'/blob/main/docs/fieldwork.md" target="_blank" rel="noopener noreferrer">调研出处 '+external+'</a>':'';
  feature.innerHTML='<figure><div class="log-split">'+
    '<img class="log-after" alt=""><img class="log-before" alt="">'+
    '<span class="log-old">更新前</span><span class="log-new">更新后</span>'+
    '<span class="log-handle">'+icon('m9 7-5 5 5 5m6-10 5 5-5 5')+'</span>'+
    '<input type="range" min="0" max="100" value="50" aria-label="左右拖动对比更新前后"></div>'+
    '<figcaption>拖动分隔线对比 · 两侧均为模型渲染</figcaption></figure>'+
    '<div class="log-story-copy"><div class="log-credit">'+camera+credit+'<span>'+at.slice(0,10).replaceAll('-','.')+'</span></div>'+
    '<h2>'+safe(title)+'</h2><p aria-live="polite"></p>'+
    '<div class="log-links"><a class="log-start">进入实景 '+icon('M4 12h16m-6-6 6 6-6 6')+'</a>'+notes+
    '<div role="group" aria-label="切换对比机位" class="log-views">'+views.map(v=>'<button>'+safe(v.name)+'</button>').join('')+'</div></div></div>';
  const split=feature.querySelector('.log-split'),range=split.querySelector('input');
  const oldLabel=split.querySelector('.log-old'),newLabel=split.querySelector('.log-new');
  const tabs=feature.querySelectorAll('.log-views button');
  function balance(){
    const value=range.valueAsNumber;
    split.style.setProperty('--split',value+'%');
    oldLabel.hidden=value<22;
    newLabel.hidden=value>78;
    range.setAttribute('aria-valuetext','更新前 '+value+'%，更新后 '+(100-value)+'%');
  }
  function choose(index){
    const view=views[index];
    feature.querySelector('p').textContent=community?community.text:view.text;
    feature.querySelector('.log-start').href=community?'?mode=real&start='+community.place:replay(view);
    tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
    for(const version of ['before','after']){
      const image=split.querySelector('img.log-'+version);
      image.alt=title+view.name+(version==='before'?'更新前':'更新后')+'的模型渲染';
      image.src='./updates/'+view.image+'-'+version+'.jpg';
    }
    range.value=50;
    balance();
  }
  if(lighting){
    const figure=feature.querySelector('figure');
    const dialog=document.createElement('dialog');
    dialog.className='log-loupe';
    dialog.setAttribute('aria-label','放大查看同机位对比');
    dialog.innerHTML='<button aria-label="关闭放大对比">'+icon('M6 6l12 12M6 18 18 6')+'</button>';
    feature.append(dialog);
    feature.querySelector('.log-zoom').onclick=()=>{
      dialog.prepend(figure);
      dialog.showModal();
      range.focus({preventScroll:true});
    };
    dialog.querySelector('button').onclick=()=>dialog.close();
    dialog.onclose=()=>feature.prepend(figure);
    dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
  }
  tabs.forEach((b,i)=>b.onclick=()=>{
    choose(i);
    if(lighting){
      const url=new URL(location.href);
      url.searchParams.set('view',views[i].image);
      history.replaceState(history.state,'',url);
    }
  });
  range.oninput=balance;
  const preset=new URLSearchParams(location.search).get('view');
  choose(lighting?Math.max(0,views.findIndex(v=>v.image===preset)):0);
  return feature;
}

export function showUpdates(content,entries){
  const days=[...groupUpdates(entries).keys()];
  const query=new URLSearchParams(location.search);
  let filter=Object.hasOwn(categories,query.get('updates'))?query.get('updates'):'';
  content.innerHTML='<div class="logbook">'+
    '<div class="log-title"><h1 tabindex="-1">更新日志</h1><span role="status" class="log-count"></span>'+
    '<label>'+calendar+'<select aria-label="按更新日期筛选"><option value="">全部日期</option>'+
    days.map(d=>'<option value="'+d+'">'+dateText(d)+'</option>').join('')+'</select></label></div>'+
    '<div class="log-bar"><div role="group" aria-label="按类别筛选">'+
    Object.entries({'':'全部',...categories}).map(([key,name])=>'<button data-kind="'+key+'">'+name+'</button>').join('')+
    '</div><span>北京时间</span></div><div class="log-results"></div>'+
    '<div class="log-foot"><a href="'+source+'/commits/main/" target="_blank" rel="noopener noreferrer">GitHub 提交记录 '+external+'</a>'+
    '<button>回到顶部 '+icon('M12 20V4m-7 7 7-7 7 7')+'</button></div></div>';
  const book=content.querySelector('.logbook'),day=book.querySelector('select');
  const list=book.querySelector('.log-results'),buttons=book.querySelectorAll('[data-kind]');
  const top=()=>{content.parentElement.scrollTop=0};
  if(days.includes(query.get('day')))day.value=query.get('day');
  function render(){
    const grouped=groupUpdates(entries,filter,day.value),rows=[...grouped.values()].flat();
    book.querySelector('.log-count').textContent='共 '+rows.length+' 条';
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(filter===b.dataset.kind)));
    list.innerHTML=[...grouped].map(timeline).join('');
    const stories=rows.filter(hasComparison);
    if(stories.length){
      const preset=new URLSearchParams(location.search).get('view');
      const story=stories.find(s=>s.lighting?.views.some(v=>v.image===preset));
      list.prepend(comparison(story??stories[0]));
      list.querySelectorAll('[data-story]').forEach((button,i)=>{
        button.onclick=()=>{
          list.querySelector('.log-story').replaceWith(comparison(stories[i]));
          top();
          list.querySelector('.log-split input').focus({preventScroll:true});
        };
      });
    }
    if(!rows.length){
      list.innerHTML='<div class="blank"><h3>这一天没有此类更新</h3><button class="minor">清除筛选</button></div>';
      list.querySelector('button').onclick=()=>{filter='';day.value='';change();buttons[0].focus()};
    }
  }
  function change(){
    const url='?updates'+(filter?'='+filter:'')+(day.value?'&day='+day.value:'');
    history.replaceState(history.state,'',url);
    render();
    top();
  }
  for(const b of buttons)b.onclick=()=>{filter=b.dataset.kind;change()};
  day.onchange=change;
  book.querySelector('.log-foot button').onclick=()=>{top();book.querySelector('h1').focus({preventScroll:true})};
  render();
}
