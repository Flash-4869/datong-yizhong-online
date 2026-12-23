// Datong's growing season is short. These are calendar estimates for the
// Xiangyang Street model, not a live observation of individual plants.
import {clock} from './climate.js?v=17';

const dates={spring:[4,26],summer:[7,15],autumn:[10,17],winter:[12,23]};
const names={spring:'春',summer:'夏',autumn:'秋',winter:'冬'};
const hour=3600000;
export const isSeason=id=>Object.hasOwn(dates,id);

export function seasonAt(now,preview){
  const year=new Date(now+8*hour).getUTCFullYear();
  const at=(m,d)=>Date.UTC(year,m-1,d)-8*hour;
  const chosen=isSeason(preview);
  const midnight=chosen?at(...dates[preview]):clock(now).midnight;
  const between=(m,d,n,e)=>midnight>=at(m,d)&&midnight<at(n,e);
  function fade(m,d,n,e){
    const t=Math.max(0,Math.min(1,(midnight-at(m,d))/(at(n,e)-at(m,d))));
    return t*t*(3-2*t);
  }
  const id=between(3,20,6,1)?'spring':between(6,1,9,1)?'summer':between(9,1,11,10)?'autumn':'winter';
  const leaves=fade(4,6,5,12)*(1-fade(10,8,11,16));
  const autumn=fade(9,14,10,23);
  const litter=fade(9,26,10,26)*(1-fade(11,3,12,9));
  const spring=1-fade(4,25,6,6);
  const dry=1-fade(3,30,5,9)*(1-fade(9,15,11,12));
  const uniform=between(6,1,9,1)?'summer':between(3,25,11,1)?'tracksuit':'winter';
  return {id,name:names[id],midnight,preview:chosen,leaves,spring,autumn,litter,dry,uniform};
}
export const deciduous=kind=>['tree','broad','poplar','autumn','red'].includes(kind);
