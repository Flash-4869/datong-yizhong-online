// Node 22.13+ (node:sqlite). Run node scripts/develop.mjs [--port 3917] [--owner].
// Test locally with non-sensitive images only. The in-memory gallery disappears
// when the process exits. --owner grants every local request reviewer privileges.
// Never forward this loopback server through a public tunnel.
import { createServer } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { api } from '../server/api.js';
import { mockStorage } from '../server/mock-storage.mjs';

const args = process.argv.slice(2);
let port = Number(process.env.PORT ?? 3917);
let owner = false;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--owner') owner = true;
  else if (args[i] === '--port') port = Number(args[++i]);
  else if (args[i].startsWith('--port=')) port = Number(args[i].slice(7));
  else throw new Error('Use --owner or --port NUMBER');
}
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid port');
const {env} = mockStorage();
delete env.PAGES_ORIGIN;
const root = await realpath(new URL('../web/',import.meta.url));
const prefix = '/datong-yizhong/';
const types = {
  html:'text/html; charset=utf-8', css:'text/css; charset=utf-8',
  js:'text/javascript; charset=utf-8', json:'application/json', svg:'image/svg+xml',
  glb:'model/gltf-binary', jpg:'image/jpeg', jpeg:'image/jpeg', webp:'image/webp',
  png:'image/png', mp3:'audio/mpeg', mp4:'video/mp4', woff2:'font/woff2', ico:'image/x-icon'
};

async function handle(req) {
  const host = req.headers.host;
  if (host !== '127.0.0.1:' + port && host !== 'localhost:' + port)
    return new Response('Invalid Host',{status:403});
  const origin = 'http://' + host;
  const url = new URL(req.url,origin);
  if (url.origin !== origin) return new Response('Invalid origin',{status:403});
  if (url.pathname==='/mcp'||url.pathname.startsWith('/api/')) {
    const headers = new Headers(req.headers);
    headers.delete('oai-authenticated-user-email');
    headers.delete('oai-authenticated-user-id');
    if (owner) {
      headers.set('oai-authenticated-user-email',env.MODERATOR_EMAIL);
      headers.set('oai-authenticated-user-id','local-owner');
    }
    const init = {method:req.method,headers};
    if (!['GET','HEAD'].includes(req.method)) Object.assign(init,{body:req,duplex:'half'});
    return api(new Request(url,init),env);
  }
  if (!['GET','HEAD'].includes(req.method)) return new Response(null,{status:405});
  if (url.pathname === '/' || url.pathname === prefix.slice(0,-1))
    return Response.redirect(origin + prefix + url.search,302);
  if (!url.pathname.startsWith(prefix)) return new Response('Not found',{status:404});
  const name = decodeURIComponent(url.pathname.slice(prefix.length)) || 'index.html';
  if (name.split('/').some(segment => !segment || segment.startsWith('.') || segment.includes('\\')))
    return new Response('Not found',{status:404});
  const file = await realpath(root + '/' + name);
  if (!file.startsWith(root + '/')) return new Response('Not found',{status:404});
  // Even if config.js already targets production, tests must use the local API.
  const data = name === 'config.js' ? Buffer.from("export const API_BASE='';\n") : await readFile(file);
  const headers = {
    'Content-Type':types[name.split('.').at(-1)] || 'application/octet-stream',
    'Content-Length':String(data.length),
    'Cache-Control':'no-store',
    'X-Content-Type-Options':'nosniff'
  };
  return new Response(req.method === 'HEAD' ? null : data,{headers});
}

createServer(async (req,res)=>{
  try {
    const reply = await handle(req);
    const bytes = req.method === 'HEAD' ? null : Buffer.from(await reply.arrayBuffer());
    res.writeHead(reply.status,Object.fromEntries(reply.headers));
    res.end(bytes);
  } catch (error) {
    const missing = ['ENOENT','ENOTDIR','EISDIR'].includes(error.code);
    res.writeHead(missing ? 404 : 400);
    res.end(missing ? 'Not found' : 'Bad request');
  }
}).listen(port,'127.0.0.1',()=>{
  console.log('http://127.0.0.1:' + port + prefix + (owner ? '  [owner]' : ''));
});
