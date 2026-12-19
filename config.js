// Only the deployed Pages host uses the shared photo service.
export const API_BASE = typeof location!=='undefined' && location.origin==='https://flash-4869.github.io' && location.pathname.startsWith('/datong-yizhong-online/')
  ? 'https://datong-campus-archive.misty-pika-6829.chatgpt.site'
  : '';
