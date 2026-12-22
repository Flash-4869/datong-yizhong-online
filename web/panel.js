// Main entrance, surveyed from the existing campus mesh in Blender metres.
// Only the division pattern is inferred. Thickness and offsets are model defaults.
export const existing={columns:18,cuts:[.197,.5,.791],dark:[6,14]};
export const aperture={center:-13.15,bottom:17.04,top:19.51,width:18.216};
const integer=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi;
export function layout(value){
  if(!value)return;
  const {columns,cuts,dark}=value;
  if(!integer(columns,10,26)||!Array.isArray(cuts)||!integer(cuts.length,1,4)||
    !cuts.every((v,i)=>Number.isFinite(v)&&v>=.1&&v<=.9&&(!i||v-cuts[i-1]>=.09))||
    !Array.isArray(dark)||dark.length>columns/2||
    !dark.every((v,i)=>integer(v,1,columns)&&(!i||dark[i-1]<v)))return;
  return {columns,cuts:cuts.map(n=>Math.round(n*1000)/1000),dark:[...dark]};
}
export function samePanel(a,b=existing){
  return a.columns===b.columns&&a.cuts.length===b.cuts.length&&a.cuts.every((v,i)=>Math.abs(v-b.cuts[i])<.08)
    &&a.dark.join()===b.dark.join();
}
// Strictly numeric recipe, shared by the Blender worker and the public renderer.
// Coordinates use Blender X, Y, Z. The cover fits in front of the previous trim,
// so removal restores the base geometry, texture coordinates and baked lighting.
export function panelParts(input){
  const p=layout(input);
  if(!p)throw Error('无效的窗格参数');
  const {columns,cuts,dark}=p,{center,bottom,top,width}=aperture;
  const left=center-width/2,height=top-bottom,step=width/columns,depth=-67.613;
  const parts=[];
  const add=(type,x,y,z,w,d,h)=>parts.push([type,x,y,z,w,d,h]);
  add('back',center,depth+.019,(bottom+top)/2,width+.025,.031,height+.025);
  const rows=[0,...cuts,1].map(t=>top-height*t);
  for(let i=0;i<columns;i++){
    const x=left+step*(i+.5);
    for(let j=0;j<rows.length-1;j++){
      const shade=j===rows.length-2&&dark.includes(i+1);
      const z=(rows[j]+rows[j+1])/2,h=rows[j]-rows[j+1];
      const glass=['pane','slate','pane','blue','pane','slate','blue'][i%7];
      add(shade?'shade':glass,x,depth-.005,z,step-.021,.021,h-.018);
      if(shade){
        add('edge',x,depth-.042,rows[j]-.047,step-.082,.052,.026);
        for(const side of [-1,1])add('edge',x+side*(step/2-.045),depth-.036,z,.018,.026,h-.064);
      }
    }
  }
  for(let i=0;i<=columns;i++)add('post',left+i*step,depth-.042,(top+bottom)/2,(i===0||i===columns) ? .079 : .053,.097,height+.048);
  for(const z of rows){
    add('rail',center,depth-.038,z,width+.062,.076,.055);
    add('edge',center,depth-.072,z+.023,width+.062,.014,.011);
  }
  return parts;
}
export const palette={
  back:0x17232c,post:0x25313b,rail:0x303e49,edge:0x77818a,
  pane:0x91949b,blue:0x828892,slate:0x9398a0,shade:0x34383f
};
