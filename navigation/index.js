import {plates} from '../drawings/catalog.js?v=47';
import {followWalk} from '../drawings/follow.js?v=48';
import {routeService,readNetwork} from './search.js?v=48';
import {radar} from './map.js?v=48';
import {picker} from './picker.js?v=48';

export function navigation(api){
  const root=document.createElement('div');
  root.id='navRadar';root.hidden=true;
  root.innerHTML='<button id="navOpen" aria-labelledby="navLabel" aria-haspopup="dialog" aria-keyshortcuts="M" title="从这里导航（M）">'+
    '<span class="nav-window"><canvas width="320" height="320" aria-hidden="true"></canvas>'+
      '<span class="nav-north" aria-hidden="true">北</span>'+
      '<svg class="nav-pointer" viewBox="-16 -16 32 32" aria-hidden="true"><path d="M0-13L10 11L0 7L-10 11Z"/></svg>'+
      '<span class="nav-here"></span></span><span id="navLabel">'+api.svg('map')+'导航<kbd>M</kbd></span></button>'+
    '<button class="nav-fold" aria-controls="navOpen" aria-expanded="true" aria-label="收起小地图" title="收起小地图">'+api.svg('minus')+'</button>';
  document.getElementById('tourUI').append(root);
  const map=radar(root,api.draw);
  let service,loading,epoch=0;
  function getService(){
    if(service)return service;
    const version=epoch;
    return loading??=readNetwork().then(network=>{
      if(version!==epoch)throw new DOMException('已退出实景','AbortError');
      return service=routeService(network);
    }).finally(()=>{if(version===epoch)loading=null});
  }
  function begin(route){
    if(root.hidden)return;
    api.beforeWalk();
    const guide=followWalk(route,{...api,service,choose:()=>open()});
    api.attach(guide);
  }
  const select=picker({svg:api.svg,getService,current:api.current,begin});
  function open(id){
    if(root.hidden||!api.ready())return;
    api.beforeMap();
    const sheet=plates.find(p=>p.no===id);
    return select(sheet?{sheet}:api.guide);
  }
  root.querySelector('#navOpen').onclick=e=>{
    if(e.detail)e.currentTarget.blur();
    open();
  };
  return {
    show(){root.hidden=false},
    open,
    start(itinerary){
      service?.dispose();
      service=routeService(itinerary);
      begin(itinerary);
    },
    update(){
      if(!root.hidden)map.update(api.pose,api.guide);
    },
    hide(){
      if(root.hidden)return;
      root.hidden=true;
      epoch++;
      document.getElementById('routePlan').close();
      service?.dispose();service=loading=null;
      map.release();
    }
  };
}
