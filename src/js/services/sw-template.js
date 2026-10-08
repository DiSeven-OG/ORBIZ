/* Cache exclusivo de conteúdo público neutro. Nunca armazena telas ou respostas de contas. */
const VERSION='__ORBIZ_VERSION__',CACHE='orbiz-pwa-'+VERSION;
const PUBLIC_FILES=['/offline.html','/icons/orbiz-192.png','/icons/orbiz-512.png','/icons/orbiz-maskable-512.png','/icons/apple-touch-icon.png'];
self.addEventListener('install',e=>e.waitUntil((async()=>{const cache=await caches.open(CACHE);for(const path of PUBLIC_FILES){const r=await fetch(new Request(path,{cache:'reload'}));if(!r.ok)throw Error('Conteúdo offline indisponível');await cache.put(path,r);}})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const name of await caches.keys())if(name.startsWith('orbiz-pwa-')&&name!==CACHE)await caches.delete(name);await self.clients.claim();})()));
self.addEventListener('message',e=>{if(e.data?.type==='ORBIZ_ACTIVATE')e.waitUntil(self.skipWaiting());});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin||e.request.mode!=='navigate'||!['/','/index.html'].includes(u.pathname))return;e.respondWith(fetch(new Request(e.request,{cache:'no-store'})).catch(async()=>{const r=await (await caches.open(CACHE)).match('/offline.html');return r||new Response('Sem conexão. Reconecte para acessar a Orbiz.',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}});}));});
