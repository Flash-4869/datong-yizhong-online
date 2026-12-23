import {prepare} from './photos.js?v=16';
import {glyph} from './icons.js';
import {gray,appearance,recognize,fit,inspect,views,pilots,identity,clamp,bounds,W,H} from './inspection.js?v=22';
import {checkSheet,exportSheet} from './worksheet.js?v=22';

const el=id=>document.getElementById(id);
const percent=n=>Math.round(n*100)+'%';
const source=id=>'./survey/'+id+(['gate','facade','sign','sample-gate'].includes(id)?'.jpg?v=22':'.jpg?v=13');
const exampleView={teaching:'plaza',gate:'gate',library:'library'};
const viewList=place=>Object.keys(views).filter(id=>views[id][0]===place);
let weights;
async function classify(pixels){
  weights??=await fetch('./survey/views.json?v=22').then(res=>{
    if(!res.ok)throw Error('识别模型加载失败');
    return res.json();
  });
  return recognize(pixels,weights);
}
async function decode(src){
  const image=new Image();
  image.src=src;
  await image.decode();
  return image;
}
async function readPhoto(blob){
  const url=URL.createObjectURL(blob);
  try{return await decode(url)}finally{URL.revokeObjectURL(url)}
}
function sample(image){
  const c=document.createElement('canvas');
  c.width=W;c.height=H;
  const g=c.getContext('2d',{willReadFrequently:true});
  g.imageSmoothingQuality='high';
  g.drawImage(image,0,0,W,H);
  return gray(g.getImageData(0,0,W,H).data);
}

const dialog=el('workbench');
const names={wipe:'滑动',blend:'叠加',heat:'差异',pair:'并排'};
const markup=`
  <div class="bench-head">
    <div><h2 id="benchTitle">照片校模</h2><span>本机分析</span></div>
    <div>
      <select id="benchPlace" aria-label="对照建筑">${Object.entries(pilots).map(([k,title])=>'<option value="'+k+'">'+title+'</option>').join('')}</select>
      <button id="chooseFile" class="primary">${glyph('imagePlus')}选择照片</button>
      <input id="benchFile" type="file" hidden accept="image/jpeg,image/png,image/webp">
      <button id="benchClose" class="round" aria-label="关闭校模工作台">${glyph('x')}</button>
    </div>
  </div>
  <div class="bench-body">
    <section class="bench-left">
      <div class="bench-tools">
        <div id="benchTabs" role="group" aria-label="对照方式">${Object.entries(names).map(([k,n])=>'<button data-mode="'+k+'">'+n+'</button>').join('')}</div>
        <button id="drawBox" aria-pressed="false"><svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2" stroke-dasharray="5 3"/><path d="M9 12h6m-3-3v6"/></svg>框选</button>
      </div>
      <div id="benchFrame">
        <canvas id="benchCanvas" width="1280" height="800" tabindex="0" aria-label="照片与参考模型对照，方向键调整分界或照片位置"></canvas>
        <span id="leftTag"></span><span id="rightTag">参考模型</span>
        <div id="splitter"><i><svg viewBox="0 0 24 24"><path d="M9 8l-4 4 4 4m6-8 4 4-4 4"/></svg></i></div>
        <div id="benchLoading" role="status">正在读取影像…</div>
      </div>
      <div class="bench-tip"><span id="benchHint"></span><button id="fineTune" aria-expanded="false">微调对齐</button></div>
      <div id="tuner" hidden>
        <label>缩放<input id="scalePhoto" type="range" min=".4" max="3" step=".005"><output id="scaleRead"></output></label>
        <label>旋转<input id="rotatePhoto" type="range" min="-15" max="15" step=".1"><output id="rotateRead"></output></label>
        <div><button id="benchReset">还原</button><button id="autoFit">自动对齐</button></div>
      </div>
      <div id="viewStrip" role="group" aria-label="选择模型参考机位"></div>
    </section>
    <section class="bench-right">
      <div id="scanInfo">
        <div class="scan-title"><strong>机位建议</strong><span id="scanSource"></span></div>
        <div id="recommend"></div>
        <div id="scanStats"></div>
        <p id="scanWarning"></p>
      </div>
      <div class="picklist">
        <div class="scan-title"><strong>待核对区域</strong><span id="issueCount"></span></div>
        <div id="candidates"></div>
        <div id="draftMark" hidden>
          <label>标记说明<textarea id="issueText" rows="2" maxlength="120" placeholder="例如，第三层左起第二扇窗为三格"></textarea></label>
          <div><button id="cancelBox">取消</button><button id="saveBox">保存标记</button></div>
        </div>
        <div id="marked"></div>
      </div>
      <div class="bench-foot">
        <div id="benchMessage" role="status"></div>
        <div><button id="getReport" class="minor">${glyph('download')}导出报告</button><button id="applySheet" class="primary"></button></div>
        <p id="benchPrivacy"></p><a id="studyLink" class="to-studio" href="./studio.html">查看主楼横窗的 Blender 试修对比 ↗</a>
      </div>
    </section>
  </div>`;

// Each open dialog owns one photo. Closing drops decoded pixels and
// invalidates async work, including a slow previous file or reference.
export function openBench({place='teaching',image,record,sheet,onApply,review=false,fromForm=false}={}){
  if(dialog.open)return;
  if(!Object.hasOwn(pilots,place))place='teaching';
  let uploaded=image,photo,model,aspect,p,m,transform=identity(),result,rank=[],ref='',version=1;
  let preview=true,mode='wipe',split=.5,alpha=.5,marking=false,draft,hover,drag,issues=[],job=0,ready=false,manualView=false;
  const fixed=!!record;
  const direct=!fixed&&!fromForm;
  const stored=checkSheet(sheet,place);
  dialog.innerHTML=markup;
  const canvas=el('benchCanvas'),ctx=canvas.getContext('2d');
  const surface=document.createElement('canvas');
  surface.width=W;surface.height=H;
  const overlay=surface.getContext('2d'),tint=overlay.createImageData(W,H);
  const listeners=new AbortController();
  const on=(target,type,fn)=>target.addEventListener(type,fn,{signal:listeners.signal});
  const message=t=>{el('benchMessage').textContent=t};
  const setText=(id,t)=>{el(id).textContent=t};
  const hidden=(id,v)=>{el(id).hidden=v};
  hidden('chooseFile',!direct);
  el('benchPlace').disabled=fixed;
  el('benchPlace').value=place;
  el('benchClose').onclick=()=>dialog.close();
  dialog.showModal();dialog.scrollTop=0;
  on(dialog,'close',()=>{
    job++;listeners.abort();
    photo=model=uploaded=p=m=result=null;
    dialog.replaceChildren();
  });
  function busy(text){
    ready=false;message('');
    hidden('benchLoading',false);setText('benchLoading',text);
    for(const b of dialog.querySelectorAll('.bench-body button,.bench-body input'))b.disabled=true;
  }
  function failed(n,err){
    if(n!==job||!dialog.open)return;
    setText('benchLoading',err?.message||'无法读取图片，请换一张重试。');
    for(const btn of el('viewStrip').children)btn.disabled=false;
  }
  function allowChange(){
    return !issues.length&&!draft||confirm('切换照片或机位会清除当前标记，确定继续？');
  }
  function strip(){
    const row=el('viewStrip');
    row.replaceChildren();
    for(const id of viewList(place)){
      const b=document.createElement('button');
      b.innerHTML='<img src="'+source(id)+'" alt=""><span>'+views[id][1]+'</span>';
      const current=ref===id&&!(place==='gate'&&version===1);
      b.setAttribute('aria-pressed',String(current));
      b.onclick=()=>{
        if(current){manualView=true;analyze()}
        else if(allowChange())changeReference(id,null,true);
      };
      row.append(b);
    }
  }
  async function load(input,initial=false){
    const n=++job;
    busy('正在识别建筑与拍摄角度…');
    try{
      const data=input instanceof Blob?await prepare(input):input;
      const next=data?await readPhoto(data.blob):await decode(source('sample-'+place));
      if(n!==job)return;
      const pixels=sample(next);
      const ranked=await classify(pixels).catch(()=>[]);
      if(n!==job)return;
      preview=!data;uploaded=data;photo=next;rank=ranked;
      p=appearance(pixels);aspect=photo.width/photo.height;
      const best=rank[0];
      if(direct&&!preview&&suggestion(best))place=views[best.id][0];
      el('benchPlace').value=place;
      const saved=initial&&stored;
      const choice=rank.find(v=>views[v.id]?.[0]===place)?.id;
      await changeReference(preview?exampleView[place]:saved?.view||choice||viewList(place)[0],saved,preview);
    }catch(err){failed(n,err)}
  }
  function suggestion(best){
    return !!views[best?.id]&&best.score>.5&&best.score-(rank[1]?.score??0)>.18&&!p.warning;
  }
  async function changeReference(id,saved,chosen=false){
    const n=++job;
    busy('正在匹配建筑轮廓…');
    ref=id;
    version=saved?.v??(place==='gate'?2:1);
    const previous=place==='gate'&&version===1;
    strip();
    try{
      const view=await decode(source(previous?id+'-v1':id));
      if(n!==job)return;
      model=view;m=appearance(sample(view));
      manualView=chosen||!!saved;
      transform=saved?{...saved.transform}:fit(p,m,aspect);
      issues=saved?[...saved.issues]:[];
      draft=hover=drag=null;marking=false;split=alpha=.5;
      el('issueText').value='';fade.querySelector('input').value=50;setTune(false);
      ready=true;
      for(const b of dialog.querySelectorAll('.bench-body button,.bench-body input'))b.disabled=false;
      hidden('benchLoading',true);
      const candidate=rank[0];
      const confident=suggestion(candidate);
      setText('scanSource',preview?'示例机位':previous?'旧版机位':saved?'已存记录':confident?'AI 推荐':'手动核对');
      setText('recommend',preview?pilots[place]+' · '+views[exampleView[place]][1]:confident?
        pilots[views[candidate.id][0]]+' · '+views[candidate.id][1]:
        rank.length?'没有可靠匹配，请手选相近的模型机位。':'识别模型暂不可用，请手选机位。');
      hidden('studyLink',!preview||place!=='teaching');
      setText('leftTag',preview?'模型示例':record?'投稿照片':'本机照片');
      setText('applySheet',preview?'用自己的照片':review?'带回审核':fromForm?'附到表单':'带标记投稿');
      hidden('applySheet',!onApply&&!preview);
      setText('benchPrivacy',preview?'示例使用模型渲染图。选取本机照片可试校，不会自动上传。':
        review?'带回后需保存审核结果。校模记录仅供审核和建模。':
        fixed?'报告只含标记与机位，不含原图。请妥善保存。':'只有在投稿表单确认提交后才会上传。请先遮挡人脸、车牌等信息。');
      analyze();setMode('wipe');
    }catch(err){failed(n,err)}
  }
  el('benchPlace').onchange=e=>{
    if(!allowChange()){e.target.value=place;return}
    place=e.target.value;
    if(preview||!photo)load(null);
    else changeReference(rank.find(v=>views[v.id]?.[0]===place)?.id||viewList(place)[0]);
  };
  el('chooseFile').onclick=()=>{if(allowChange())el('benchFile').click()};
  el('benchFile').onchange=e=>{
    const file=e.target.files[0];
    if(file)load(file);
    e.target.value='';
  };
  on(dialog,'dragover',e=>e.preventDefault());
  on(dialog,'drop',e=>{
    e.preventDefault();
    if(direct&&e.dataTransfer.files.length&&allowChange())load(e.dataTransfer.files[0]);
  });
  function setTune(value){
    hidden('tuner',!value);
    el('fineTune').setAttribute('aria-expanded',String(value));
    setText('fineTune',value?'收起微调':'微调对齐');
  }
  function setMode(value){
    mode=value;
    for(const b of el('benchTabs').children)b.setAttribute('aria-pressed',String(b.dataset.mode===value));
    hidden('splitter',mode!=='wipe'||marking);
    hidden('leftTag',mode==='heat'||mode==='blend');
    hidden('rightTag',mode==='heat'||mode==='blend');
    el('drawBox').setAttribute('aria-pressed',String(marking));
    canvas.style.cursor=marking?'crosshair':mode==='wipe'?'ew-resize':mode==='blend'?'move':'default';
    setText('benchHint',marking?'在画面上拖出矩形，标出要核对的位置。':
      ({wipe:'左右拖动分界线，对照同一处细节。',blend:'拖动照片调整位置，方向键可微调。',heat:'橙色为轮廓差异，光影、遮挡也会影响结果。',pair:'左侧为输入图，右侧为参考模型。'})[mode]);
    hidden('blendControl',mode!=='blend');
    paint();
  }
  const fade=document.createElement('label');
  fade.id='blendControl';fade.innerHTML='照片透明度<input type="range" min="5" max="95" value="50" aria-label="照片透明度">';
  el('tuner').before(fade);
  fade.querySelector('input').oninput=e=>{alpha=+e.target.value/100;paint()};
  el('benchTabs').onclick=e=>{
    const b=e.target.closest('[data-mode]');
    if(b){marking=false;setMode(b.dataset.mode)}
  };
  function paint(){
    if(!ready)return;
    const {w,h,cx,cy}=bounds(aspect,transform);
    ctx.setTransform(10,0,0,10,0,0);
    ctx.fillStyle='#172a34';ctx.fillRect(0,0,W,H);
    function drawPhoto(){
      ctx.save();ctx.translate(cx,cy);
      ctx.rotate(transform.angle*Math.PI/180);
      ctx.drawImage(photo,-w/2,-h/2,w,h);
      ctx.restore();
    }
    if(mode==='pair'){
      ctx.save();
      ctx.beginPath();ctx.rect(0,0,W/2,H);ctx.clip();
      ctx.translate(0,H/4);ctx.scale(.5,.5);drawPhoto();ctx.restore();
      ctx.drawImage(model,W/2,H/4,W/2,H/2);
      return;
    }
    ctx.drawImage(model,0,0,W,H);
    if(mode==='heat'){
      ctx.fillStyle='#0b202d66';ctx.fillRect(0,0,W,H);
      ctx.drawImage(surface,0,0,W,H);
    }else{
      ctx.save();
      if(mode==='wipe'){
        ctx.beginPath();ctx.rect(0,0,W*split,H);ctx.clip();
        ctx.fillStyle='#172a34';ctx.fillRect(0,0,W,H);
        el('splitter').style.left=percent(split);
      }else ctx.globalAlpha=alpha;
      drawPhoto();ctx.restore();
    }
    function rectangle(box,color,label){
      const [x,y,r,b]=box;
      ctx.lineWidth=.4;ctx.strokeStyle=color;
      ctx.strokeRect(x*W,y*H,(r-x)*W,(b-y)*H);
      if(label){
        const ax=Math.min(x*W,W-5),ay=Math.max(y*H,0);
        ctx.fillStyle=color;ctx.fillRect(ax,ay,4.2,4.2);
        ctx.fillStyle='#0b2532';ctx.font='bold 3px sans-serif';
        ctx.fillText(label,ax+1.22,ay+3.15);
      }
    }
    issues.forEach((v,i)=>rectangle(v.box,'#6af0c6',String(i+1)));
    if(hover)rectangle(hover,'#ffe295');
    if(draft)rectangle(draft,'#ffb149');
  }
  function analyze(){
    if(!ready)return;
    result=inspect(p,m,aspect,transform,ref);
    if(!manualView&&(!suggestion(rank[0])||rank[0].id!==ref)&&!result.obstacles){
      result.findings=[];
      result.obstacles='机位不确定，请点选下方参考图';
    }
    const {coverage,correlation,obstacles,delta}=result;
    for(let i=0;i<delta.length;i++){
      const k=i*4;
      tint.data[k]=255;tint.data[k+1]=147;tint.data[k+2]=49;
      tint.data[k+3]=clamp((delta[i]-.10)*490,0,237);
    }
    overlay.putImageData(tint,0,0);
    const imageSize=photo.width+' × '+photo.height;
    setText('scanStats',imageSize+'　·　重叠 '+percent(coverage)+'　·　轮廓相关 '+correlation.toFixed(2));
    const sizeWarning=!preview&&(Math.max(photo.width,photo.height)<1280||Math.min(photo.width,photo.height)<640);
    const warning=obstacles?obstacles+'，也可手动框选。':
      sizeWarning?'分辨率偏低，建议补拍清晰原图。':'自动标记仅作线索，请结合其他角度核实。';
    setText('scanWarning',warning);
    el('scanWarning').classList.toggle('caution',!!obstacles||sizeWarning);
    hover=null;syncTune();renderIssues();paint();
  }
  function push(item){
    if(issues.length>=8){message('最多保留 8 个标记，请先删除不需要的标记。');return false}
    issues.push(item);message('');hover=null;renderIssues();paint();return true;
  }
  function renderIssues(){
    const picks=el('candidates'),list=el('marked');
    picks.replaceChildren();list.replaceChildren();
    setText('issueCount','已选 '+issues.length+' / 8');
    hidden('draftMark',!draft);
    const pending=result.findings.filter(o=>!issues.some(i=>i.kind==='candidate'&&i.text===o.title+' · '+o.action));
    if(!pending.length){
      const text=document.createElement('p');
      text.textContent=result.obstacles?'暂不推断差异，可框选并附上说明。':
        result.findings.length?'候选区域已加入清单。':'没有明显的轮廓差异，仍可手动框选。';
      picks.append(text);
    }
    for(const item of pending){
      const row=document.createElement('div'),focus=document.createElement('button'),add=document.createElement('button');
      const strong=document.createElement('strong'),small=document.createElement('span');
      strong.textContent=item.title;small.textContent=item.action;
      focus.append(strong,small);focus.title='在图上查看这一区域';
      focus.onclick=()=>{marking=false;hover=item.box;setMode('heat')};
      add.textContent='加入';add.setAttribute('aria-label','加入'+item.title);
      add.onclick=()=>{if(push({kind:'candidate',box:item.box,text:item.title+' · '+item.action}))setMode('heat')};
      row.append(focus,add);picks.append(row);
    }
    issues.forEach((item,i)=>{
      const row=document.createElement('div'),focus=document.createElement('button'),remove=document.createElement('button');
      focus.textContent=(i+1)+'　'+item.text;
      focus.onclick=()=>{marking=false;hover=item.box;setMode('blend')};
      remove.innerHTML=glyph('x');remove.setAttribute('aria-label','移除标记 '+(i+1));
      remove.onclick=()=>{issues.splice(i,1);hover=null;renderIssues();paint()};
      row.append(focus,remove);list.append(row);
    });
  }
  function syncTune(){
    el('scalePhoto').value=transform.zoom;el('rotatePhoto').value=transform.angle;
    setText('scaleRead',percent(transform.zoom));setText('rotateRead',transform.angle.toFixed(1)+'°');
  }
  el('fineTune').onclick=()=>{
    const show=el('tuner').hidden;setTune(show);
    if(show){marking=false;setMode('blend')}
  };
  for(const [id,field] of [['scalePhoto','zoom'],['rotatePhoto','angle']]){
    el(id).oninput=e=>{transform[field]=+e.target.value;syncTune();paint()};
    el(id).onchange=analyze;
  }
  el('benchReset').onclick=()=>{transform=identity();analyze()};
  el('autoFit').onclick=()=>{transform=fit(p,m,aspect);analyze()};
  el('drawBox').onclick=()=>{
    if(draft){el('issueText').focus();return}
    marking=!marking;hover=null;
    setMode(mode==='pair'?'blend':mode);
    canvas.focus({preventScroll:true});
  };
  function editBox(){
    marking=false;setMode(mode);renderIssues();el('issueText').focus();
  }
  el('cancelBox').onclick=()=>{draft=null;el('issueText').value='';renderIssues();paint()};
  el('saveBox').onclick=()=>{
    const text=el('issueText').value.trim();
    if(!text){el('issueText').focus();message('请为选中的区域写一句说明。');return}
    if(draft&&push({kind:'manual',box:draft,text}))el('cancelBox').click();
  };
  function point(e){
    const b=canvas.getBoundingClientRect();
    return [clamp((e.clientX-b.left)/b.width,0,1),clamp((e.clientY-b.top)/b.height,0,1)];
  }
  function dragTo(e){
    if(!drag||!ready||e.pointerId!==drag.id)return;
    const [x,y]=point(e);
    if(marking)draft=[Math.min(drag.x,x),Math.min(drag.y,y),Math.max(drag.x,x),Math.max(drag.y,y)];
    else if(mode==='wipe')split=clamp(x,.02,.98);
    else if(mode==='blend'){
      transform.x=clamp(drag.tx+(x-drag.x)*W,-W,W);
      transform.y=clamp(drag.ty+(y-drag.y)*H,-H,H);
    }
    paint();
  }
  canvas.onpointerdown=e=>{
    if(!ready||drag||e.button!==0)return;
    const [x,y]=point(e);
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x,y,tx:transform.x,ty:transform.y};
    hover=null;dragTo(e);
  };
  canvas.onpointermove=dragTo;
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if(!drag||e.pointerId!==drag.id)return;
    drag=null;
    if(marking&&draft){
      if(draft[2]-draft[0]<.015||draft[3]-draft[1]<.015){
        draft=null;paint();message('请拖动框出一个区域。');
      }else editBox();
    }else if(mode==='blend')analyze();
  };
  canvas.onkeydown=e=>{
    if(!ready)return;
    if(marking&&e.key==='Enter'){draft=[.36,.36,.64,.64];editBox();return}
    const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(!d)return;
    e.preventDefault();
    if(mode==='wipe'){split=clamp(split+(d[0]+d[1])*.025,.02,.98);paint()}
    if(mode==='blend'){
      transform.x=clamp(transform.x+d[0]*.5,-W,W);
      transform.y=clamp(transform.y+d[1]*.5,-H,H);
      analyze();
    }
  };
  function selected(){
    if(!ready)return;
    if(draft){message('请先保存标记或取消框选。');el('issueText').focus();return}
    const {correlation,coverage}=result;
    const checked=checkSheet({v:version,view:ref,transform,issues,coverage,correlation:clamp(correlation,-1,1)},place);
    if(!checked)message('请检查参考机位和标记。');
    return checked;
  }
  el('applySheet').onclick=()=>{
    if(preview){el('chooseFile').click();return}
    const value=selected();
    if(!value||!onApply)return;
    const payload={image:uploaded,place,sheet:value};
    dialog.close();onApply(payload);
  };
  el('getReport').onclick=()=>{
    const sheet=selected();if(!sheet)return;
    const report={project:'大同一中 · 照片校模',sample:preview,place,building:pilots[place],
      year:record?.year||null,direction:record?.direction||null,viewLabel:views[ref][1],
      imageSize:[photo.width,photo.height],warning:el('scanWarning').textContent,
      candidates:result.findings,worksheet:exportSheet({place,[review?'reviewSheet':'proposal']:sheet}),
      next:'核实同年、不同角度的第二张照片，校准透视。仅在人工确认后修改 Blender 工作副本。'};
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
    link.download='yizhong-'+place+(preview?'-demo':'')+'-review.json';
    link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    message('已导出机位、候选区域和选中的标记，不含照片。');
  };
  load(image,true);
}
