import {api} from './api.js';
export default {
  async fetch(request,env){
    const path=new URL(request.url).pathname;
    if(path==='/mcp'||path.startsWith('/api/'))return api(request,env);
    if(env.ASSETS)return env.ASSETS.fetch(request);
    return new Response('未找到该资源',{status:404});
  }
};
