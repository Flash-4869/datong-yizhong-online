// The worker and export pack use the same allowlist. A worksheet never
// carries an image, a download URL, EXIF, browser credentials or a GPS fix.
import {views,viewPose} from './inspection.js?v=22';

const between=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b;
const round=n=>Math.round(n*10000)/10000;
export function checkSheet(s,place){
  if(!s||(s.v!==1&&!(s.v===2&&place==='gate'))||typeof s.view!=='string'||!Object.hasOwn(views,s.view)||views[s.view][0]!==place||
     !Array.isArray(s.issues)||s.issues.length>8||!between(s.coverage,0,1)||!between(s.correlation,-1,1))return null;
  const {x,y,zoom,angle}=s.transform||{};
  if(!between(x,-128,128)||!between(y,-80,80)||!between(zoom,.4,3)||!between(angle,-15,15))return null;
  const issues=[];
  for(const item of s.issues){
    const {box,text,kind}=item||{};
    if(!['manual','candidate'].includes(kind)||typeof text!=='string'||text.length>120||!text.trim()||
       !Array.isArray(box)||box.length!==4||!box.every(v=>between(v,0,1))||
       box[2]-box[0]<.004||box[3]-box[1]<.004)return null;
    issues.push({kind,box:box.map(round),text:text.trim()});
  }
  return {v:s.v,view:s.view,transform:{x:round(x),y:round(y),zoom:round(zoom),angle:round(angle)},
    correlation:round(s.correlation),coverage:round(s.coverage),issues};
}
export function exportSheet(record){
  const reviewed=checkSheet(record.reviewSheet,record.place);
  const sheet=reviewed||checkSheet(record.proposal,record.place);
  if(!sheet)return null;
  return {...sheet,source:reviewed?'review':'contributor',modelPose:viewPose(sheet.view,sheet.v),
    coordinates:'Normalized model image [left,top,right,bottom], top left origin. Transform maps photo into 128x80, contain fit, then center zoom, clockwise degrees, pixel offset.'};
}
