// Read physical openings before projection, independently of the navigation
// model. Ignore window panes, wall erasers and detail copies of other plans.
import {Drawing} from '../web/drawings/pen.js';
import {build} from '../web/drawings/atlas.js';
import {plates,planLevel} from '../web/drawings/catalog.js';
import {followSegment,walkSegment} from './walk-map.mjs';

export function planOpenings(){
  const unique=new Map();
  for(const plate of plates){
    if(plate.id==='site'||plate.id==='classroom')continue;
    const pen=new Drawing(),level=planLevel(plate);
    pen.opening=function(axis,line,at,width,kind='door',...rest){
      if(kind==='door'||kind==='open'){
        // D102 repeats the canteen's south door on the ground-level road.
        const deck=plate.no==='D102'?1:level;
        const key=[axis,line.toFixed(3),at.toFixed(3),deck].join('/');
        if(!unique.has(key))unique.set(key,{no:plate.no,axis,line,at,width,kind,level:deck});
      }
      return Drawing.prototype.opening.call(this,axis,line,at,width,kind,...rest);
    };
    build(plate,pen);
  }
  return [...unique.values()];
}

// A clear centre point can still lead straight into a table or a wall.
// Traverse a metre on both sides of the threshold and walk back on the
// same line. Let the walker decide if the two sides belong to different decks.
export function throughOpening(map,{axis,line,at,level},offset=0,inspect){
  function point(d){
    return axis==='x'?{x:line+d,z:at+offset}:{x:at+offset,z:line+d};
  }
  const centre={...point(0),level};
  for(const side of [-1,1]){
    const end=followSegment(map,centre,point(side));
    if(!end||!walkSegment(map,end,centre))return false;
    inspect?.(centre,end);
  }
  return true;
}
