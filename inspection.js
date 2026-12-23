// Local, fixed-view retrieval. The trainer imports this exact descriptor.
// Positions below are in the 128 x 80 analysis grid, never GPS or metres.
export const W=128,H=80;
export const views={
  gate:['gate','向阳街全景',[-16,1.65,164.5,0,.103,63]],
  facade:['gate','门柱正面',[-15.85,1.65,168,0,.213,39]],
  sign:['gate','校牌特写',[-15.85,1.65,166,0,.352,18]],
  plaza:['teaching','楼前广场',[-28.9567,1.65,120.9838,.24,.14,63]],
  front:['teaching','主楼入口',[-13,2.3,103,0,.22,58]],
  steps:['teaching','台阶近景',[-15,1.65,82,0,.11,65]],
  window:['teaching','西翼窗框',[-51,1.65,85,.35,.14,63]],
  library:['library','圆厅全貌',[-104,2.05,139,-1.15,.22,57]],
  door:['library','圆厅入口',[-104,2.05,139,-1.285,.12,39]],
  annex:['library','侧翼连廊',[-104,2.05,139,-.705,.18,53]]
};
export const pilots={teaching:'主教学楼',gate:'向阳街南门',library:'图书馆'};
// A saved markup belongs to the exact image and camera used when drawn.
const previousGateViews={
  facade:[-21.3788,2.85,167.6736,-.048,.199,50],
  sign:[-21.3788,2.85,167.6736,-.049,.443,25]
};
export function viewPose(key,version){
  const a=version===1&&Object.hasOwn(previousGateViews,key)?previousGateViews[key]:views[key]?.[2];
  if(!a)return null;
  const [x,y,z,yaw,pitch,fov]=a;
  return {x,y,z,yaw,pitch,fov};
}
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const count=W*H;
export function gray(rgba){
  const image=new Uint8Array(count);
  for(let k=0;k<count;k++)image[k]=Math.round((77*rgba[4*k]+150*rgba[4*k+1]+29*rgba[4*k+2])/256);
  return image;
}
function gradients(image,visit){
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    const k=y*W+x;
    const dx=image[k+1]-image[k-1],dy=image[k+W]-image[k-W];
    visit(x,y,k,dx,dy,Math.sqrt(dx*dx+dy*dy));
  }
}
export function descriptor(image){
  const f=new Float32Array(8*5*6);
  gradients(image,(x,y,k,dx,dy,m)=>{
    const i=6*((y>>4)*8+(x>>4));
    const v=(Math.atan2(dy,dx)*6/Math.PI+6)%6,j=Math.floor(v);
    const w=Math.min(95,m);
    f[i+j]+=w*(1-(v-j));
    f[i+(j+1)%6]+=w*(v-j);
  });
  for(let i=0;i<f.length;i+=6){
    let sum=850*850;
    for(let j=i;j<i+6;j++)sum+=f[j]*f[j];
    for(let j=i;j<i+6;j++)f[j]/=Math.sqrt(sum);
  }
  return f;
}
export function recognize(image,weights){
  const f=descriptor(image);
  return Object.entries(weights).map(([id,row])=>{
    let score=row[f.length];
    for(let j=0;j<f.length;j++)score+=row[j]*f[j];
    return {id,score};
  }).sort((a,b)=>b.score-a.score);
}

export function appearance(image){
  const edge=new Float32Array(count);
  let mass=0,mean=0,squared=0;
  gradients(image,(x,y,k,dx,dy,m)=>{
    mass+=m;mean+=image[k];squared+=image[k]**2;
    edge[k]=clamp((m-6)/113,0,1);
  });
  const n=(W-2)*(H-2);
  mean/=n;
  const contrast=Math.sqrt(Math.max(0,squared/n-mean*mean));
  const warning=mean<32?'照片过暗':mean>233?'高光过多':contrast<18||mass/n<7?'轮廓不清晰':'';
  return {edge,warning,contrast,mean};
}

export const identity=()=>({x:0,y:0,zoom:1,angle:0});
export function bounds(aspect,pose){
  const width=Math.min(W,H*aspect)*pose.zoom;
  return {w:width,h:width/aspect,cx:W*.5+pose.x,cy:H*.5+pose.y};
}
// Normalized correlation, restricted to the actual intersection of the
// images. Penalize small overlaps so a tiny repeated window cannot win.
function match(a,b,aspect,t,step,delta){
  const {w,h,cx,cy}=bounds(aspect,t);
  const r=t.angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const sx=W/w,sy=H/h;
  let n=0,l=0,m=0,ll=0,mm=0,lm=0;
  for(let y=1;y<H-1;y+=step){
    let u=((1-cx)*c+(y-cy)*s)*sx+W/2,v=((cx-1)*s+(y-cy)*c)*sy+H/2;
    for(let x=1;x<W-1;x+=step,u+=step*c*sx,v-=step*s*sy){
      if(u<1||u>=W-1||v<1||v>=H-1)continue;
      const k=y*W+x,h0=(v|0)*W+(u|0),p=a[k],q=b[h0];
      n++;l+=p;m+=q;ll+=p*p;mm+=q*q;lm+=p*q;
      if(delta){
        let miss=Math.abs(p-q);
        // Tolerate one analysis pixel of antialiasing and edge drift.
        if(miss>.1){
          const buf=p>q?b:a,idx=p>q?h0:k;
          miss=Math.max(0,Math.max(p,q)-Math.max(buf[idx],buf[idx+1],buf[idx-1],buf[idx+W],buf[idx-W]));
        }
        delta[k]=miss;
      }
    }
  }
  const coverage=Math.min(1,n*step*step/((W-2)*(H-2)));
  const d=Math.sqrt(Math.max(0,(n*ll-l*l)*(n*mm-m*m)));
  const correlation=d>1?(n*lm-l*m)/d:0;
  return {coverage,correlation,score:correlation*Math.min(1,Math.sqrt(coverage/.67))-.09*(1-coverage)};
}
function smooth(a){
  const out=new Float32Array(count);
  for(let k=W+1;k<count-W-1;k++)out[k]=(a[k]*2+a[k-W]+a[k+W]+a[k+1]+a[k-1])/6;
  return out;
}
export function fit(photo,model,aspect){
  const a=smooth(model.edge),b=smooth(photo.edge);
  let best=identity(),peak=-Infinity;
  function probe(t,step){
    const {coverage,score}=match(a,b,aspect,t,step);
    const adjusted=score-.035*Math.abs(Math.log(t.zoom))-.0004*(Math.abs(t.x)+Math.abs(t.y));
    if(coverage>.21&&adjusted>peak){best=t;peak=adjusted}
  }
  probe(best,3);
  if(!photo.warning){
    for(const zoom of [.72,.82,.91,1,1.11,1.25,1.4,1.6])for(let y=-16;y<=16;y+=4)
      for(let x=-24;x<=24;x+=4)probe({x,y,zoom,angle:0},3);
    for(const d of [2,1,.5]){
      const origin=best;
      peak=-Infinity;
      for(const dz of [-2,-1,0,1,2])for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)
        probe({x:origin.x+i*d,y:origin.y+j*d,zoom:origin.zoom*(1+dz*d*.016),angle:0},d===2?2:1);
    }
  }
  return best;
}

// Semantic names describe regions on the *model* image. They are questions
// for the reviewer, not object detections or claims about the actual school.
const panes='检查窗框的分格数量、窗台高度和外墙接缝';
const trim='对照牌匾边界、字距和安装高度';
const stairs='逐级核对踏步、平台及两侧栏杆';
const regions={
  gate:[[.08,.14,.92,.36,'校牌与钢架',trim],[.24,.33,.41,.68,'左侧门柱','对照柱脚宽度与钢架连接点'],[.59,.33,.77,.68,'右侧门柱','对照柱间距与门卫室位置']],
  facade:[[.03,.09,.94,.34,'门楣与校牌',trim],[.1,.34,.4,.94,'左侧立柱','核对立柱内缘和基座'],[.63,.34,.97,.94,'右侧立柱','核对立柱内缘和基座']],
  sign:[[.17,.16,.83,.66,'校牌',trim],[.02,.66,.98,.92,'下沿钢架','核对斜撑间距与连接方式']],
  window:[[0,0,.98,.5,'窗框与墙面',panes],[0,.5,1,.91,'首层及绿化','检查窗台和花坛的相对高度']],
  steps:[[.18,.44,.82,1,'主楼台阶',stairs],[.21,.01,.8,.44,'门廊','检查门框、入口和花盆位置']],
  library:[[.18,.04,.69,.67,'圆厅幕墙','沿弧面核对立柱间隔和层间横带'],[.25,.67,.68,.94,'圆厅入口','对照入口宽度和雨棚轮廓'],[.69,.1,1,.78,'侧翼立面',panes]],
  door:[[.18,0,.95,.49,'幕墙横带','查看玻璃分格与横带位置'],[.36,.49,1,.9,'门廊雨棚','以门框核对雨棚高度与进深']],
  annex:[[0,.06,.48,.81,'圆厅入口','检查弧面和雨棚连接处'],[.48,.1,1,.82,'侧翼与连廊',panes]]
};
const facade=[[.35,.06,.67,.46,'屋檐与校徽','核对校徽位置、檐口和顶棚轮廓'],[0,.19,.35,.72,'左翼窗框',panes],[.67,.19,1,.72,'右翼窗框',panes],[.35,.46,.67,.82,'台阶与门厅',stairs]];
const generic=[[0,0,1,.5,'上部轮廓','核对顶部轮廓、横向边界'],[0,.5,1,1,'下部轮廓','对照建筑基座、道路与设施位置']];

export function inspect(photo,model,aspect,t,id){
  const delta=new Float32Array(count).fill(-1);
  const {coverage,correlation}=match(model.edge,photo.edge,aspect,t,1,delta);
  const obstacles=photo.warning|| (coverage<.35?'有效重叠较少':correlation<.19?'机位或轮廓不够接近':'');
  const zones=regions[id]||(views[id]?.[0]==='teaching'?facade:generic);
  const findings=[];
  if(!obstacles){
    for(const [x,y,r,b,title,action] of zones){
      let n=0,d=0;
      for(let j=Math.floor(y*H);j<b*H;j++)for(let i=Math.floor(x*W);i<r*W;i++){
        const miss=delta[j*W+i];
        if(miss>=0){n++;d+=miss}
      }
      if(n>(r-x)*(b-y)*count*.48&&d/n>.029){
        findings.push({title,action,box:[x,y,r,b],strength:Math.round(100*d/n)});
      }
    }
  }
  findings.sort((a,b)=>b.strength-a.strength);
  return {delta,coverage,correlation,obstacles,findings};
}
