// Route only on checked, bidirectional 12.5 cm edges. Two cells can each be
// clear while a railing, drop or floor change lies in the space between them.
export function crossings(g,links){
  const E=new Set(links.east),S=new Set(links.south),hops=new Map();
  const plane=g.width*g.depth;
  for(const [a,b] of links.stairs){
    const step=(b-a+plane)%plane;
    if(step!==1&&step!==g.width||!g.value(a)||!g.value(b))throw Error('楼梯数据不匹配');
    hops.set(a*4+(step===1?1:3),b);
    hops.set(b*4+(step===1?0:2),a);
  }
  const moves=[-1,1,-g.width,g.width];
  function next(i,k){
    const j=i+moves[k];
    // Do not wrap to the opposite edge of the campus or the next deck.
    if(k<2?Math.floor(i/g.width)!==Math.floor(j/g.width):
      Math.floor(i/plane)!==Math.floor(j/plane))return;
    if(g.value(j)&&!(k<2?E:S).has(Math.min(i,j)))return j;
    return hops.get(4*i+k);
  }
  return {E,S,next};
}

// The reverse distance on half-metre tiles guides the fine search through
// the correct building and stairwells. It can underestimate a detour around
// furniture. A tile is never an instruction for the walker.
function directions(g,{E,S},stairs){
  const span=4,w=g.width/span,n=w*g.depth/span*g.last;
  if(g.width%span||g.depth%span)throw Error('步行图尺寸与查路网格不匹配');
  const tile=i=>Math.floor(i/g.width/span)*w+Math.floor(i%g.width/span);
  const mask=new Uint8Array(n),connections=new Map(),steps=[-1,1,-w,w];
  for(let y=0;y<g.depth*g.last;y++){
    const row=g.row(y);
    const south=y%span===span-1&&(y+1)%g.depth?g.row(y+1):null;
    const base=y*g.width;
    for(let x=0,t=Math.floor(y/span)*w;x<g.width;x+=span,t++){
      const end=x+span-1;
      if(row[end]&&row[end+1]&&!E.has(base+end)){
        mask[t]|=2;mask[t+1]|=1;
      }
      if(south)for(let i=x;i<=end;i++){
        if(row[i]&&south[i]&&!S.has(base+i)){
          mask[t]|=8;mask[t+w]|=4;
          break;
        }
      }
    }
  }
  function link(a,b){
    if(!connections.has(a))connections.set(a,new Set());
    connections.get(a).add(b);
  }
  for(const [i,j] of stairs){link(tile(i),tile(j));link(tile(j),tile(i))}
  // Only touched tiles are queued. Reuse the field on a manual diversion
  // and on successive taps near the same destination.
  const cost=new Uint16Array(n);
  const queue=new Uint32Array(mask.reduce((count,m)=>count+Number(!!m),0)+connections.size+1);
  let last=-1;
  function aim(goal){
    const t=tile(goal);
    if(last===t)return;
    last=t;
    cost.fill(0);cost[t]=1;
    let end=1;
    queue[0]=t;
    for(let a=0;a<end;a++){
      const i=queue[a],d=cost[i]+1,bits=mask[i];
      for(let k=0;k<4;k++)if(bits&(1<<k)){
        const j=i+steps[k];
        if(!cost[j]){cost[j]=d;queue[end++]=j}
      }
      const extra=connections.get(i);
      if(extra)for(const j of extra)if(!cost[j]){cost[j]=d;queue[end++]=j}
    }
  }
  return {aim,distance:i=>(cost[tile(i)]-1)*span};
}

export function planner(g,links){
  const edges=crossings(g,links),guide=directions(g,edges,links.stairs);
  const {width,depth}=g,plane=width*depth;
  const moves=[-1,1,-width,width],turn=12;
  function risk(i){
    for(const n of [1,2,3]){
      for(const step of moves)if(!g.value(i+step*n))return [0,10,4,1][n];
    }
    return 0;
  }
  // Avoid repeated tiny turns at the boundaries of the coarse tiles. Try
  // both elbows between bends on one deck. Never cut a diagonal, skip a
  // collision check or make the shortcut more expensive than the walk.
  function straighten(path){
    const bends=[0],cost=[0],out=[path[0]];
    for(let i=1;i<path.length;i++){
      cost.push(cost.at(-1)+4+risk(path[i]));
      if(path[i+1]-path[i]!==path[i]-path[i-1])bends.push(i);
    }
    for(let a=0;a<bends.length-1;){
      const start=path[bends[a]];
      let best,stop=a+1;
      for(let b=a+2;b<=Math.min(a+10,bends.length-1);b++){
        const end=path[bends[b]];
        if(Math.floor(start/plane)!==Math.floor(end/plane))break;
        const dx=end%width-start%width,dz=(end-start-dx)/width;
        const x=[dx>0?1:0,Math.abs(dx)],z=[dz>0?3:2,Math.abs(dz)];
        let limit=cost[bends[b]]-cost[bends[a]]+(b-a-1)*turn;
        for(const order of [[x,z],[z,x]]){
          let i=start,score=dx&&dz?turn:0;
          const trial=[];
          route:for(const [k,n] of order)for(let j=0;j<n;j++){
            const next=edges.next(i,k);
            if(next!==i+moves[k])break route;
            i=next;
            trial.push(i);
            score+=4+risk(i);
            if(score>limit)break route;
          }
          if(i===end&&score<limit){
            best=trial;stop=b;limit=score;
          }
        }
      }
      out.push(...(best??path.slice(bends[a]+1,bends[stop]+1)));
      a=stop;
    }
    return out;
  }
  // Weighted A*. Prefer long clear stretches to running against a wall.
  // Sparse integer buckets avoid a full-campus allocation for each walk.
  return function plan(from,to){
    if(!g.value(from)||!g.value(to))throw Error('该位置无法站立');
    if(from===to)return [from];
    guide.aim(to);
    const x=to%width,z=Math.floor(to%plane/width);
    const best=new Map(),frontier=new Map();
    let first=Infinity,pending=0;
    function add(i,prev,heading,cost){
      const flat=Math.abs(i%width-x)+Math.abs(Math.floor(i%plane/width)-z);
      const score=cost+9*Math.max(flat,guide.distance(i)-6);
      const step={i,prev,heading,cost};
      best.set(i,step);
      if(!frontier.has(score))frontier.set(score,[]);
      frontier.get(score).push(step);
      first=Math.min(first,score);
      pending++;
    }
    add(from,null,-1,0);
    while(pending){
      while(!frontier.get(first)?.length)first++;
      const p=frontier.get(first).pop();
      pending--;
      if(best.get(p.i)!==p)continue;
      if(p.i===to){
        const path=[];
        for(let r=p;r;r=r.prev)path.push(r.i);
        return straighten(path.reverse());
      }
      best.set(p.i,null);
      for(let k=0;k<4;k++){
        const j=edges.next(p.i,k);
        if(j==null)continue;
        const other=best.get(j);
        if(other===null)continue;
        const cost=p.cost+4+(k===p.heading?0:turn)+risk(j);
        if(!other||cost<other.cost)add(j,p,k,cost);
      }
    }
    throw Error('未找到连续步行路线');
  };
}
