// Interior staging is fictional. Every scene uses the same phase as the
// students, including the example timetable and the holiday calendar.
import {schoolDay} from './school-day.js?v=31';

const clamp=x=>Math.max(0,Math.min(1,x));
export const courseCount=8;

export function classroomProfile({east,number,level}){
  const wing=number-1+(east?0:4),id=(level-1)*8+wing;
  const subject=(wing+3*(level-2)+courseCount)%courseCount;
  const stamp=(7*id+13)%40;
  let seed=0x2f4a8e6b^((id+1)*0x754ab);
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  // Keep pairs intact: satchels on outer hooks must stay outside the pair.
  const pairs=Array.from({length:18},(_,i)=>i);
  for(let i=pairs.length-1;i>0;i--){
    const j=Math.floor(rand()*(i+1));
    [pairs[i],pairs[j]]=[pairs[j],pairs[i]];
  }
  const seats=pairs.flatMap(i=>[i*2,i*2+1]);
  return {id,subject,seats,stamp};
}

export function interiorState(climate){
  const {sky={},sun={},season={}}=climate;
  const day=schoolDay(climate);
  const cloud=clamp(sky.clouds||0);
  const elevation=sun.elevation??45;
  const light=clamp((elevation+6)/21);
  const warmth=light*clamp((24-elevation)/15)*(1-cloud*.78);
  const snow=clamp(sky.cover?.grass||0);
  const mist=sky.fog?.76:1;
  const daylight=light*(1-.27*cloud)*mist*(1+.23*snow);
  const direct=clamp((elevation+.4)/12)*(1-.96*cloud)*(sky.fog?.08:1);
  const wet=clamp((sky.rain||0)*1.7+(sky.snow||0)*.42);
  const frost=season.uniform==='winter'?.21+.56*(1-light)+.22*cloud:0;
  return {...day,cloud,light,warmth,daylight,direct,wet,frost,sun,snow};
}

// Explicit dependencies make it possible to switch backwards in time and
// load a shared viewpoint without first having to play a previous scene.
export function roomSetting(zone,state){
  const {phase,minute,light,cloud,regular}=state;
  const quiet=phase==='quiet';
  const evening=phase==='evening';
  const meal=!!state.meal;
  const classroom=!quiet&&phase!=='departure'&&(regular||phase==='free');
  const erasing=phase==='break';
  const match=phase==='sports'||phase==='free';
  const reading=classroom&&(!regular||minute>=465);
  const occupied=phase==='lesson'||evening||phase==='break';
  const sleeping=minute>=1260||minute<390;
  const fixtures=clamp(1.03-.84*light+.41*cloud);
  let ceiling=fixtures,task=0;
  switch(zone){
    case 'teaching':
      ceiling=classroom?(occupied?fixtures:.27*fixtures):.018;
      break;
    case 'corridor':
    case 'passage':
      ceiling=quiet?.14:.36+.45*fixtures;
      break;
    case 'library':
    case 'dorm-north':
      ceiling=reading?.16+.70*fixtures:.035;
      task=reading?(evening||phase==='library'?.99:.46+.4*fixtures):0;
      break;
    case 'canteen':
      ceiling=meal?.32+.68*fixtures:quiet?.016:.09+.15*fixtures;
      break;
    case 'boshi':
      ceiling=classroom&&occupied?.53+.35*fixtures:quiet?.025:.16;
      break;
    case 'hall':
      ceiling=match?.92:quiet?.036:.21+.21*fixtures;
      break;
    case 'dorm-south':
      ceiling=quiet?.045:evening?.59:.22+.33*fixtures;
      break;
  }
  const props={
    meal,shutters:!meal,reading,shelved:!reading,
    study:classroom,packed:!classroom,
    writing:classroom&&regular&&!erasing&&!evening,
    review:classroom&&(evening||!regular),
    erasing,wiped:!classroom,
    practical:regular&&phase==='lesson',
    standby:!regular||phase!=='lesson',
    bedding:sleeping,folded:!sleeping,
    match,idle:!match
  };
  return {ceiling,task,props,quiet};
}
