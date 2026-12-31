import {routeGrid} from '../drawings/route-grid.js?v=47';
import {planner} from './planner.js?v=48';

let plan;
self.onmessage=({data:{data,from,to}})=>{
  if(data){
    plan=planner(routeGrid(data),data.links);
    return;
  }
  try{
    const path=Int32Array.from(plan(from,to));
    self.postMessage({path},[path.buffer]);
  }catch(err){
    self.postMessage({error:err.message});
  }
};
