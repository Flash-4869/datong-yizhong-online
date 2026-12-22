// Keep the form, device key and local drafts on Pages. This small, stateless
// frame on the archive origin only forwards the public contributor operations.
const pages='https://flash-4869.github.io';
const service='https://datong-campus-archive.misty-pika-6829.chatgpt.site';
const protocol='campus-photo-v1';
const record='/photos/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}';
const image=new RegExp('^'+record+'/image$');
const withdrawal=new RegExp('^'+record+'$');
const listing=/^\/photos\?scope=(mine|public)&limit=100(?:&cursor=[1-9]\d{0,15})?$/;
function allowed(method,path,key) {
  if(typeof path!=='string'||(key!==undefined&&(typeof key!=='string'||!/^[0-9a-f]{64}$/.test(key))))return false;
  if(method==='GET')return path==='/session'||image.test(path)||
    (listing.test(path)&&(!path.includes('scope=mine')||!!key));
  return !!key&&((method==='POST'&&path==='/photos')||(method==='DELETE'&&withdrawal.test(path)));
}

async function serve(event) {
  const {origin,source,data,ports}=event;
  if(origin!==pages||source!==window.parent||data?.protocol!==protocol||ports.length!==1)return;
  const [port]=ports;
  const controller=new AbortController();
  const {path,method,key,fields}=data;
  const timer=setTimeout(()=>controller.abort(),method==='POST'?55000:28000);
  port.onmessage=()=>controller.abort();
  try {
    if(!allowed(method,path,key))throw new Error();
    const headers={'X-Photo-Relay':'1'};
    if(key)headers['X-Device-Key']=key;
    let body;
    if(method==='POST'){
      body=new FormData();
      for(const [name,value] of fields)body.append(name,value);
    }
    const res=await fetch('/api'+path,{method,body,headers,signal:controller.signal,
      mode:'same-origin',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error'});
    const type=res.headers.get('Content-Type')||'';
    if(!type.startsWith('application/json')&&!(image.test(path)&&type.startsWith('image/jpeg')))throw new Error();
    const bytes=await res.arrayBuffer();
    port.postMessage({status:res.status,type,bytes},[bytes]);
  } catch {
    port.postMessage(null);
  } finally {
    clearTimeout(timer);
    port.close();
  }
}

if(typeof window!=='undefined'&&location.origin===service&&window.parent!==window)
  window.addEventListener('message',serve);

let frame,loaded;
function openFrame(){
  if(!frame){
    frame=document.createElement('iframe');
    frame.title='照片服务';
    frame.hidden=true;
    frame.setAttribute('sandbox','allow-scripts allow-same-origin');
    frame.referrerPolicy='no-referrer';
    frame.src=service+'/photo-relay.html?v=16';
    loaded=new Promise((resolve,reject)=>{
      frame.onload=resolve;
      frame.onerror=reject;
    });
    document.body.append(frame);
  }
  return loaded;
}

export function relay(base,path,{method,headers,body,signal}){
  const key=headers['X-Device-Key'];
  if(base!==service||location.origin!==pages||!allowed(method,path,key)||signal.aborted)
    return Promise.reject(new Error('连接不可用'));
  // Each request gets its own port. Nothing is broadcast and only a frame
  // still at the pinned destination can receive the device credential.
  return new Promise((resolve,reject)=>{
    const {port1,port2}=new MessageChannel();
    let done=false;
    function finish(response){
      if(done)return;
      done=true;
      signal.removeEventListener('abort',abort);
      port1.close();
      if(response)resolve(response);
      else {
        if(path==='/session'){frame?.remove();frame=loaded=null;}
        reject(new Error('连接不可用'));
      }
    }
    function abort(){
      port1.postMessage(null);
      finish();
    }
    signal.addEventListener('abort',abort,{once:true});
    port1.onmessageerror=()=>finish();
    port1.onmessage=({data})=>{
      if(!data)return finish();
      try{finish(new Response(data.bytes,{status:data.status,headers:{'Content-Type':data.type}}));}
      catch{finish();}
    };
    openFrame().then(()=>{
      if(done)return;
      const fields=body?[...body.entries()]:undefined;
      frame.contentWindow.postMessage({protocol,path,method,key,fields},service,[port2]);
    }).catch(()=>finish());
  });
}
