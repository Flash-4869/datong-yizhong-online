import {Drawing} from './pen.js?v=45';
import {sheet,project} from './sheet.js?v=45';
import {school} from './school.js?v=46';
import {west} from './west.js?v=46';
import {sport} from './sports.js?v=46';
import {gates} from './gates.js?v=46';
import {site,locator,indexPanel} from './site.js?v=46';

const builders={G:site,A:school,B:west,C:sport,D:gates};
export function build(plate,p=new Drawing()){
  builders[plate.code[0]](p,plate);
  p.locator=locator(plate);
  return p;
}
export function render(plate){
  const p=build(plate);
  const v=project(p);
  const [left,top,right,bottom]=v.bounds;
  const area=p.site?[left-39,top-26,right+8,bottom+30]:
    [left-88,top-88,right+65,bottom+65];
  return {markup:sheet(p,plate,p.site?indexPanel(p):''),area,ratio:p.scale,
    wide:v.wide,notes:p.notes,details:p.details.map(([title])=>title)};
}
