// Metres from the existing east doors. d increases westwards, v southwards.
// The central south exit and its link to the campus west gate come from
// alumni recollection. The bays, seating and widths are illustrative.
export const canteen={id:'canteen',x:-103.339,y:.371,z:-13.098,depth:21.66,height:4.986};
export const diningShell={x:-130,z:canteen.z,w:51.562,d:58.399};
export const centre=+(canteen.x-diningShell.x).toFixed(3);
export const southFront=diningShell.z+diningShell.d/2;
export const westGate={x:-168,z:20.88,half:3.17};
export const mealRise=5.61;
// Distinguish a clear opening from the bay centre line and walking clearance.
export const eastEntry={step:1.86,count:5,open:[1,2,3]};
export const mealDoors=eastEntry.open.map(i=>(i-(eastEntry.count-1)/2)*eastEntry.step);
export const southEntry={
  jamb:2.31,post:.101,piers:4.47,offset:2.18,cut:4.43,
  steps:4,landing:.99,tread:.52,half:4.8
};
export const southRun=southEntry.landing+(southEntry.steps-1)*southEntry.tread;
// From the top landing to the street. Keep the exact change in width
// visible in plan view and use the same edges for the walking surface.
export const southTreads=Array.from({length:southEntry.steps},(_,i)=>{
  const {steps,landing,tread}=southEntry;
  const depth=i?tread:landing;
  const z=southFront+(i?landing+(i-.5)*tread:landing/2);
  return {i,z,depth,width:7.9+i*.51,top:canteen.y*(steps-i)/steps};
});
export const clearSouth=southEntry.jamb*2-southEntry.post;
export const passage={d:11.79,w:10.32};
export const lineUp={start:15.695,end:18.216,side:1.277};
export const table={w:.868,d:1.65,r:.22,stand:1.566};
export const flight={
  mid:-14.429,front:2.765,back:18.856,north:-16.677,south:-12.207,
  count:15,tread:.325,first:4.824,landing:1.45,width:4.351,
  lower:{d:4.121,w:2.024},upper:{d:17.266,w:2.258},exit:2.92
};
export const run=flight.tread*flight.count;
export const starts=[flight.first,flight.first+run+flight.landing];
export const floorChange=flight.first+run+flight.landing/2;
export const serviceWindows=[7.95,2.65,-2.65,-7.95];
export const benchX=.746,benchZ=.457;
export const lunchTables=[-6.18,-9.67,-13.16].flatMap(x=>
  [-8.6,-5.73,-2.86,2.86,5.73,8.6].map(z=>({x,z})));
export const upperTables=[4.18,7.69,11.2,14.71].flatMap(d=>[-19.56,-25.33].map(v=>({d,v})));
const grid=(cols,rows)=>cols.flatMap(d=>rows.map(v=>({d,v})));
const eastRows=[4.2,7.8,11.4,15,18.6,22.2];
const westRows=[30.7,34.3,37.9,41.5,45.1,48.7];
// Leave the whole central north-south aisle and the cross aisles open.
const south=grid(eastRows,[18.55,21.65,24.75]);
const west=grid(westRows,[-24.75,-21.65,-18.55,-10.2,-7.1,-4,4,7.1,10.2,18.55,21.65,24.75]);
export const diningAreas=[
  {name:'南门餐区',level:1,rect:[.88,22,12.2,29.2],tables:south,columns:grid([4.2,11.4,18.6],[16.1])},
  {name:'北窗餐区',level:1,rect:[.88,22,-29.2,-16.68],tables:grid(eastRows.slice(0,5),[-25.62,-22.55,-19.48]),columns:[]},
  {name:'东侧餐区',level:2,rect:[.88,22,-12.2,29.2],tables:[...south,...grid(eastRows,[-9.2,-6,-2.8,2.8,6,9.2])],
    columns:grid([4.2,11.4,18.6],[0,16.1])},
  ...[1,2].map(level=>({name:'西侧餐区',level,rect:[22,52.44,-29.2,29.2],tables:west,
    columns:grid([30.7,41.5,48.7],[-16.1,-1.55,16.1])}))
];


// Every dining area uses this single d,v convention for checks and plans.
// Preserve local seating order in the original east hall for saved URLs.
export function tablesOn(level){
  const original=level===1?lunchTables.map(({x,z})=>({d:-x,v:z})):upperTables;
  return diningAreas.filter(a=>a.level===level).flatMap(a=>a.tables).concat(original);
}
