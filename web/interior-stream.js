// Walking, doors and floor heights never wait for this queue. The permanent
// shell and low-detail classroom furniture are available on the first frame.
import {buildSurfaces} from './classroom-kit.js?v=42';

export function interiorStream(renderer){
  const jobs=new Set(),tracks=[];
  const idle=globalThis.requestIdleCallback?.bind(globalThis);
  let timer=null,paused=false;
  function schedule(){
    if(paused||timer!==null||!jobs.size||typeof window==='undefined')return;
    timer=idle?idle(pump,{timeout:48}):setTimeout(pump,32);
  }
  function pump(deadline){
    timer=null;
    if(paused)return;
    // A task is one geometry batch, canvas or texture upload. Never compile
    // every subject or a whole building in a single idle callback.
    const until=performance.now()+Math.min(4,Math.max(1,deadline?.timeRemaining()??3));
    do{
      let first;
      for(const job of jobs){
        // Read this after the main pass so a teleport uses the new view.
        if(job.distant&&!job.track.inView){jobs.delete(job);continue}
        if(!first||job.priority<first.priority)first=job;
      }
      if(!first)break;
      first.step(true);
    }while(performance.now()<until);
    schedule();
  }
  function register(group,build,{bounds=group,preview=false}={}){
    const track={group:bounds,inView:true};
    tracks.push(track);
    group.visible=false;
    let parts,upload,complete=false;
    const job={track,priority:Infinity,step(warm=false){
      if(warm&&upload){
        renderer?.initTexture?.(upload);
        upload=null;
        return;
      }
      parts??=buildSurfaces(group,build,preview);
      const {done,value}=parts.next();
      upload=value;
      if(done){
        complete=true;
        parts=null;
        jobs.delete(job);
      }
    }};
    return (show,priority=Infinity,immediate=true)=>{
      if(!complete){
        if(show&&immediate){
          // A direct link or a fast turn may outrun idle time. Finish this
          // room now. The upcoming real draw will upload any remaining maps.
          while(!complete)job.step();
        }else{
          if(show&&!parts)job.step();
          // Beyond the approach radius, only finish the artwork of public
          // rooms still visible through glass. Near and next-floor jobs win.
          job.distant=preview&&show&&!Number.isFinite(priority);
          if(Number.isFinite(priority)||job.distant){
            job.priority=job.distant?200:priority;
            jobs.add(job);
          }else jobs.delete(job);
        }
      }
      group.visible=show;
    };
  }
  function pause(stop){
    paused=stop;
    if(stop&&timer!==null){
      if(idle)globalThis.cancelIdleCallback?.(timer);
      else clearTimeout(timer);
      timer=null;
    }
  }
  return {register,schedule,pause,tracks};
}
