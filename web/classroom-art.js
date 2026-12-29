import {surface,randomStream} from './classroom-kit.js?v=42';
import {desks} from './classroom-layout.js?v=40';

function text(c,str,x,y,size,color,align='left',face='"Noto Serif CJK SC", "Songti SC", serif'){
  c.font='600 '+size+'px '+face;c.fillStyle=color;
  c.textAlign=align;c.textBaseline='middle';c.fillText(str,x,y);
}
function rect(c,color,x,y,w,h){
  c.fillStyle=color;c.fillRect(x,y,w,h);
}
function path(c,color,width,points){
  c.beginPath();
  points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}

// Reuse identical public lettering and the three teaching exhibits. Only
// the image is shared: the light, glass and time of day belong to each room.
const signs=new Map(),exhibits=[];
export function sign(title,bg='#164942',ink='#fff7da'){
  const key=JSON.stringify([title,bg,ink]);
  if(!signs.has(key))signs.set(key,surface(768,160,c=>{
    rect(c,bg,0,0,768,160);
    text(c,title,384,80,Math.min(93,663/title.length),ink,'center');
  }));
  return signs.get(key);
}

const topics=[
  ['数学','曲线与方程','试着改变焦点与准线的距离。'],
  ['物理','直线运动','重画速度随时间变化的图。'],
  ['语文','古诗研读','读一首边塞诗，标出远景和近景。'],
  ['地理','等高线与地形','在图上找出山脊和鞍部。'],
  ['英语','A walk after class','Write three sentences about your walk.'],
  ['历史','北魏与平城','画出北魏都城变迁时间线。'],
  ['化学','元素周期表','从周期表找出同一族的元素。'],
  ['生物','植物细胞','标注细胞壁和液泡的位置。']
];
export const subjects=topics.map(([n])=>n[0]+' '+n[1]);
const chalkColors=['#cb7350','#557b8f','#998347','#5b7964','#875870','#567596','#896942','#46726f'];
const studyNotes=[
  ['一、曲线与方程','P (x, y)     F (1, 0)','| PF |  =  x + 1','(x − 1)² + y²  =  (x + 1)²','∴  y²  =  4x'],
  ['一、匀加速直线运动','v₀ = 2 m/s     a = 3 m/s²','t = 4 s','v = v₀ + at = 14 m/s','x = v₀t + at²/2 = 32 m'],
  ['《使至塞上》    王维','大漠孤烟直，长河落日圆。','近景    孤烟落日','远景    大漠长河','直与圆    线条和形状'],
  ['在地图上看山地','等高线上的点海拔相同。','等高距相同时，疏缓密陡。','相对高度 = 两地海拔之差','500 m − 300 m = 200 m'],
  ['Past tense','I went for a walk yesterday.','I saw the sun through the trees.','go  →  went     see  →  saw','Write about your own day.'],
  ['平城与洛阳','398 年    北魏迁都平城','平城即今山西大同。','494 年    北魏迁都洛阳','想一想，迁都与交通有何关系？'],
  ['从原子序数看周期','第二周期    Li  Be  B  C  N  O  F  Ne','第三周期    Na  Mg  Al  Si  P  S  Cl  Ar','同一横行组成一个周期。','氟与氯的位置有什么共同点？'],
  ['叶肉细胞的结构','细胞壁    支持和保护','细胞膜    控制物质进出','叶绿体    光合作用的场所','中央液泡中含有细胞液。']
];

// Fictional work cards use the room's navigation code. No real class names,
// actual lesson schedule, or personally identifiable schoolwork are used.
export function classCard({label,level,code},{subject,stamp}){
  return surface(336,456,(c,w,h)=>{
    const ink=chalkColors[subject];
    rect(c,'#fbf3db',0,0,w,h);
    rect(c,ink,0,0,w,93);
    text(c,level+'层 · '+label+'    '+code,168,49,33,'#fffbea','center');
    text(c,topics[subject][1],168,147,Math.min(33,271/topics[subject][1].length),'#293e43','center');
    const next=randomStream(stamp*829+9183);
    for(let i=0;i<5;i++){
      const x=33+i*57,y=176+next()*115;
      rect(c,i===stamp%5?ink:'#d6cdb4',x,y,40,313-y);
      rect(c,'#756e61',x+8,324,21,2);
    }
    rect(c,ink,29,355,276,2);
    text(c,'学 习 小 组   /   本 周 计 划',168,397,22,'#435451','center');
  });
}

function classFigure(c,index,chalk){
  const cream='#ebe6c8',blue='#99ddeb',gold='#ffd180';
  const ring=(x,y,w,h,theta=0,color=gold)=>{
    c.strokeStyle=color;c.lineWidth=4;
    c.beginPath();c.ellipse(x,y,w,h,theta,0,Math.PI*2);c.stroke();
  };
  if(index===3){
    for(let i=0;i<4;i++){
      const contour=Array.from({length:121},(_,j)=>{
        const a=Math.PI*j/60;
        return [456+Math.cos(a)*(317-62*i+18*Math.sin(a*4)),298+Math.sin(a)*(167-29*i+18*Math.cos(a*3))];
      });
      path(c,i===2?gold:cream,3,contour);
      chalk(String(200+100*i),805-i*42,214+i*62,31,blue);
    }
    path(c,blue,4,[[112,416],[310,336],[452,287],[773,255]]);
  }else if(index===4){
    const line=[[115,356],[309,267],[514,343],[803,230]];
    path(c,cream,3,line);
    ['school','library','garden','gate'].forEach((w,i)=>{
      const [x,y]=line[i];ring(x,y,11,11,0,blue);chalk(w,x-59,y+(i%2?-59:56),38,gold);
    });
  }else if(index===5){
    for(let i=0;i<3;i++){
      const x=263+i*263,base=381;
      path(c,cream,4,[[x-88,base],[x-88,286],[x+88,286],[x+88,base],[x-88,base]]);
      path(c,gold,4,[[x-122,292],[x-65,231],[x+65,231],[x+122,292],[x-122,292]]);
      for(const j of [-1,0,1])path(c,blue,4,[[x+j*57,297],[x+j*57,380]]);
    }
    chalk('398',171,433,38);chalk('494',757,433,38);
    path(c,cream,3,[[226,473],[813,473],[793,458]]);
  }else if(index===6){
    for(const [r,line] of [['Li','Be','B','C','N','O','F','Ne'],['Na','Mg','Al','Si','P','S','Cl','Ar']].entries()){
      line.forEach((s,i)=>{
        const x=88+104*i,y=185+r*109;
        c.strokeStyle=i===6?gold:cream;c.lineWidth=3;c.strokeRect(x,y,101,106);
        chalk(s,x+(s.length===1?36:22),y+54,40,i===6?gold:blue);
      });
    }
    chalk('F   与   Cl    同属第 17 族',132,457,38,blue);
  }else{
    c.strokeStyle=blue;c.lineWidth=6;
    c.beginPath();c.roundRect(136,172,716,280,77);c.stroke();
    c.lineWidth=3;c.strokeStyle=cream;c.beginPath();c.roundRect(150,185,687,253,68);c.stroke();
    ring(550,304,188,81,.02,blue);chalk('液泡',505,307,38,blue);
    ring(259,328,44,44);ring(268,331,12,14);
    for(const [x,y,a] of [[233,241,.21],[327,397,.13],[426,213,.19],[671,395,-.16],[784,277,1.44]]){
      ring(x,y,40,16,a,'#a2d392');
    }
    chalk('细胞核',177,489,32,gold);
  }
}

export function chalkboard(right,lesson=0,mode='writing'){
  return surface(1024,640,function*(c,w,h){
    const next=randomStream(right?455:314);
    const cream='#f9f7df',yellow='#ffdd82',blue='#a1e3ea';
    rect(c,'#204844',0,0,w,h);
    for(let i=0;i<590;i++){
      const x=next()*w,y=next()*h;
      path(c,next()>.5?'#89b2a308':'#0727230a',next()*44,[[x,y],[x+136,y+next()*24-12]]);
    }
    const chalk=(v,x,y,size=39,ink=cream)=>{
      c.save();c.translate(x,y);c.rotate(next()*.024-.012);
      text(c,v,0,0,size,ink,'left','"Kaiti SC", KaiTi, "Noto Serif CJK SC", serif');
      c.restore();
    };
    if(mode==='wiped'||mode==='erasing'){
      const active=mode==='erasing'&&right;
      c.save();
      c.globalAlpha=active?.64:.061;
      chalk(right?'课堂练习':'随堂笔记',84,83,45);
      for(let j=0;j<4;j++){
        chalk((j+1)+' .',78,168+105*j);
        for(let k=0;k<12;k++){
          const x=156+k*44,y=165+105*j;
          path(c,j%2?blue:cream,4,[[x,y],[x+9,y-next()*21],[x+21,y+next()*9],[x+19,y-20]]);
        }
      }
      path(c,yellow,4,[[67,126],[706,123]]);
      c.restore();
      if(active){
        c.save();c.lineCap='round';
        for(let j=0;j<29;j++){
          const y=44+19*j;
          path(c,'#1f4945cf',43+next()*19,[[1017,y-17],[644,y+12],[207+next()*215,y-9]]);
        }
        c.restore();
      }
      for(let j=0;j<16;j++){
        const y=57+next()*510;
        c.lineCap='round';
        const x=45+next()*220;
        path(c,j%3?'#e0f5dc0b':'#142f304b',28+next()*71,[[x,y],[456,y+next()*26],[822+next()*135,y-19]]);
      }
    }else if(mode==='review'){
      const lines=right?['温馨提示','请保持安静，轻声翻书。','离开前收好文具，摆正座椅。']:
        ['自习    /    今日回顾','整理课堂笔记，再做一道错题。','合上书，写出今天记住的三个要点。'];
      lines.forEach((line,i)=>chalk(line,69,87+124*i,i?39:51,i===1?blue:cream));
      path(c,yellow,4,[[67,143],[689,140]]);
      if(right){
        c.strokeStyle=blue;c.lineWidth=4;
        c.beginPath();c.arc(742,446,77,.51,Math.PI*1.64);c.stroke();
        c.beginPath();c.arc(794,418,90,1.32,Math.PI*1.38);c.stroke();
        for(const [x,y] of [[563,477],[795,286],[882,425]]){path(c,yellow,4,[[x-13,y],[x+13,y]]);path(c,yellow,4,[[x,y-13],[x,y+13]])}
      }
    }else if(lesson>=3){
      if(right){
        chalk(topics[lesson][1],72,76,52);
        classFigure(c,lesson,chalk);
        chalk(topics[lesson][2],73,565,lesson===4?34:39,yellow);
      }else{
        chalk(topics[lesson][0]+'    /    课堂笔记',55,80,51);
        path(c,yellow,4,[[52,132],[653,129]]);
        studyNotes[lesson].forEach((line,i)=>chalk(line,65,196+i*88,i?40:47,i===0?blue:i===4?yellow:cream));
      }
    }else if(lesson===1){
      if(!right){
        chalk('物理    /    匀变速直线运动',59,83,52);
        path(c,yellow,4,[[57,132],[735,129]]);
        chalk('加速度不变，速度随时间均匀变化。',65,217);
        chalk('速度关系      v = v₀ + at',67,314,46,blue);
        chalk('位移关系      x = v₀t + at²/2',69,408,46,blue);
        chalk('思考    图线的斜率表示什么？',68,526,42,yellow);
      }else{
        chalk('速度与时间的关系',68,86,51);
        path(c,cream,4,[[178,154],[178,505],[849,505]]);
        path(c,yellow,6,[[178,413],[759,174]]);
        path(c,blue,3,[[178,413],[759,413],[759,174]]);
        chalk('v',134,150);chalk('t',867,505);chalk('v₀',119,411);chalk('O',130,525);
        chalk('Δv',782,282,42,blue);chalk('Δt',420,454,41,blue);
        chalk('a = Δv / Δt',432,565,44,yellow);
      }
    }else if(lesson===2){
      const lines=right?['从诗句看边塞的空间','近处   /   孤烟与落日','远处   /   大漠与长河','直    烟柱的纵向线条','圆    暮色中的太阳轮廓','试着用几笔画出这幅图景。']:
        ['古诗研读    /    使至塞上','王维    唐','单车欲问边，属国过居延。','征蓬出汉塞，归雁入胡天。','大漠孤烟直，长河落日圆。','萧关逢候骑，都护在燕然。'];
      lines.forEach((v,i)=>chalk(v,77,76+i*91,i?45:53,i===4?yellow:i===1?blue:cream));
      path(c,yellow,3,[[76,122],[705,120]]);
    }else if(!right){
      chalk('§ 2.3    抛物线的标准方程',56,80,53);
      path(c,yellow,4,[[52,129],[333,125],[688,130]]);
      chalk('平面内到定点 F 与定直线 l 距离相等的点',61,192,39);
      chalk('的轨迹，叫做抛物线。',65,257);
      chalk('设  P (x, y)， 焦点  F (p/2, 0)',65,352,40,blue);
      chalk('准线   l  :  x = −p/2      ( p > 0 )',66,421,42,blue);
      chalk('由定义得     | PF | = | PM |',71,531,46,yellow);
    }else{
      const x=349,y=324;
      path(c,cream,3,[[58,y],[655,y],[639,y-8]]);
      path(c,cream,3,[[x,564],[x,65],[x-8,83]]);
      const curve=Array.from({length:110},(_,i)=>{
        const t=(i-54)*4.4;return [x+t*t/272,y+t];
      });
      path(c,yellow,5,curve);
      path(c,blue,3,[[281,71],[281,558]]);
      path(c,cream,3,[[281,188],[417,188],[417,y]]);
      path(c,blue,3,[[281,203],[296,203],[296,188]]);
      for(const [s,u,v] of [['x',660,342],['y',363,58],['O',309,357],['F',419,353],
        ['P',436,163],['M',233,165],['l',247,82]])chalk(s,u,v,35);
      for(const [a,b] of [[281,188],[417,188],[417,y]])rect(c,'#ffbba8',a-6,b-6,12,12);
      chalk('化简得',699,189,43);
      chalk('y² = 2px',694,278,53,yellow);
      chalk('开口向右',712,405,38,blue);
      chalk('关于 x 轴对称',709,470,36,blue);
    }
    for(let i=0;i<12000;i++){
      if(i%3000===0)yield;
      rect(c,next()>.75?'#c1d6c514':'#16373154',next()*w,next()*h,next()*3,1.5);
    }
  });
}

export function exercise(lesson=0){
  return surface(512,640,(c,w,h)=>{
    rect(c,'#fffbee',0,0,w,h);
    text(c,subjects[lesson]+'  /  课堂练习',36,53,22,'#355775');
    for(let i=0;i<17;i++)rect(c,'#98b5c6',35,87+30*i,442,1);
    const notes=studyNotes;
    for(const [i,v] of notes[lesson].entries()){
      text(c,v,54,132+i*60,23,'#374462');
    }
    rect(c,'#c7baa4',0,0,5,h);
    if(lesson>2){
      text(c,topics[lesson][2],42,446,lesson===4?17:20,'#ab543f');
      for(let j=0;j<4;j++)rect(c,'#a35b48',51+j*41,531,28,3);
      return;
    }
    if(lesson===2){
      path(c,'#b46746',3,[[55,203],[240,203]]);
      path(c,'#34477a',2,[[67,485],[178,462],[328,483],[439,478]]);
      path(c,'#34477a',2,[[158,466],[158,399]]);
      c.beginPath();c.arc(348,446,34,0,Math.PI*2);c.stroke();
      return;
    }
    if(lesson===1){
      path(c,'#34477a',2,[[158,392],[158,532],[382,532]]);
      path(c,'#34477a',3,[[158,513],[366,398]]);
      text(c,'v',135,403,20,'#374462');text(c,'t',396,531,20,'#374462');
      return;
    }
    path(c,'#34477a',2,[[239,518],[239,392],[232,400]]);
    path(c,'#34477a',2,[[152,454],[382,454],[372,448]]);
    path(c,'#34477a',3,Array.from({length:60},(_,i)=>[239+(i-30)**2/11,394+i*2]));
  });
}

// The bulletin board and the framed prints are original drawings. No names,
// faces or real class rosters are placed in the room.
export function exhibit(n){
  return exhibits[n]??=surface(720,512,(c,w,h)=>{
    const color=['#145963','#b16336','#375f82'][n];
    rect(c,'#f8f2de',0,0,w,h);
    text(c,['大同  ·  古城印象','读书札记','校园  ·  光影'][n],37,70,48,color);
    rect(c,color,36,119,648,3);
    rect(c,['#b7d7ce','#fadf97','#bad8e2'][n],40,156,315,310);
    c.fillStyle='#fff2ca';c.beginPath();c.arc(260,233,42,0,Math.PI*2);c.fill();
    for(let i=0;i<3;i++){
      c.beginPath();c.moveTo(40,466);
      for(let j=0;j<=9;j++)c.lineTo(40+j*35,315+39*i+Math.cos(j*1.2+i*2)*30);
      c.lineTo(355,466);c.fillStyle=['#8ba9a0','#547c7c',color][i];c.fill();
    }
    if(n===0){
      for(let i=0;i<3;i++){
        const y=383-47*i,l=106-i*18;
        rect(c,'#994d34',181-l*.7,y,l*1.4,46);
        path(c,'#243f43',13,[[181-l,y+2],[181,y-26],[181+l,y+2]]);
        for(let j=-1;j<=1;j++)rect(c,'#ffdc96',176+j*21,y+6,10,14);
      }
    }else if(n===1){
      for(let i=0;i<4;i++){
        rect(c,'#f1dec1',107,394-42*i,193,41);
        rect(c,['#873526','#17695c'][i%2],107,394-42*i,164,41);
        rect(c,'#f3be63',125,404-42*i,72,20);
        rect(c,'#673727',107,430-42*i,193,5);
      }
    }else{
      rect(c,'#464954',62,270,270,152);rect(c,'#2a3537',163,250,67,172);
      rect(c,'#d9d1ad',159,399,75,24);
      for(let j=0;j<4;j++)for(let k=0;k<6;k++){
        if(k===2||k===3)continue;
        rect(c,'#f7ebcc',67+k*45,285+j*33,32,22);
        rect(c,'#869ca4',69+k*45,287+j*33,28,18);
      }
      text(c,'博',198,285,32,'#e9b86f','center');
    }
    const notes=[
      ['城楼的屋檐向两侧舒展，','像一双刚刚张开的翅膀。','沿着青砖一直走，远处的','山脊慢慢露了出来。','','傍晚，楼上的灯亮起来。','从高处往下看，街巷之间','有了细细的金色线条。'],
      ['合上书，窗外的风把夹在','页间的书签吹到了地上。','我捡起来，发现背面还有','上学期写下的一行小字。','','再读同一篇文章，留意到','的却是上一次匆匆翻过的','那一段。'],
      ['我最喜欢午后的教室。','阳光把窗框的影子印在','桌面上，一格一格，像','一本摊开的方格本。','','再抬头的时候，影子已经','慢慢移过了过道。']
    ];
    notes[n].forEach((line,i)=>text(c,line,383,173+i*35,23,'#304847'));
    rect(c,color,384,462,250,3);
  });
}

export function textbooks(){
  return subjects.map((name,i)=>surface(256,352,c=>{
    const color=['#20665f','#394a72','#9b4a3d','#2c636e','#85475f','#865c3c','#326478','#405b4a'][i];
    rect(c,color,0,0,256,352);
    rect(c,'#fff3cc',0,38,256,120);
    text(c,'高中 · 课堂笔记',27,66,14,color);
    text(c,name,27,114,41,color);
    for(let j=0;j<6;j++){
      c.beginPath();c.ellipse(128,253,85,29+j*5,j*.41,0,Math.PI*2);
      c.strokeStyle='#ffecc2aa';c.lineWidth=1.7;c.stroke();
    }
    rect(c,'#fff4d777',10,0,3,352);
  }));
}

export function tiles(width,depth,classroom=false){
  const next=randomStream(841),scale=classroom?162:74;
  const floor=surface(Math.ceil(width*scale),Math.ceil(depth*scale),function*(c,w,h){
    const tile=.61*scale;
    rect(c,'#a39c90',0,0,w,h);
    for(let y=0;y<h;y+=tile)for(let x=0;x<w;x+=tile){
      rect(c,['#d4cdc0','#d8d3c7','#d5d0c4','#d6cfc1'][Math.floor(next()*4)],x,y,tile-1.2,tile-1.2);
    }
    for(let i=0;i<w*h/22;i++){
      if(i&&i%2304===0)yield;
      rect(c,next()>.5?'#8877642e':'#fff7e85c',next()*w,next()*h,1+next()*2,1+next()*1.5);
    }
    if(!classroom)return;
    c.scale(scale,scale);c.translate(-1.15,-60.5);
    const contact=(x,z,rx,rz,opacity)=>{
      c.save();c.translate(x,z);c.scale(rx,rz);
      const g=c.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,'rgba(43,28,17,'+opacity+')');g.addColorStop(1,'rgba(43,28,17,0)');
      c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
    };
    for(const {x,z} of desks){
      contact(x+.18,z,.82,.625,.55);
      for(const s of [-1,1]){
        contact(x,z+s*.266,.337,.068,.77);
        contact(x+.417,z+s*.167,.28,.06,.62);
      }
    }
    contact(9.98,64.5,.55,2.85,.6);
    contact(2.33,64.5,.83,1.66,.57);
    contact(9.94,67.72,.56,.47,.72);
  });
  floor.userData.floor=true;
  return floor;
}
