const CACHE='bustapaga-control-v331';
const SHELL=['./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./background.jpg'];
self.addEventListener('install',event=>{self.skipWaiting();event.waitUntil(caches.open(CACHE).then(async cache=>{for(const path of SHELL){try{const response=await fetch(new Request(path,{cache:'reload'}));if(response.ok)await cache.put(path,response)}catch(e){}}}))});
self.addEventListener('activate',event=>{event.waitUntil((async()=>{for(const name of await caches.keys())if(name.startsWith('bustapaga-control-')&&name!==CACHE)await caches.delete(name);await self.clients.claim()})())});
self.addEventListener('fetch',event=>{const req=event.request,url=new URL(req.url);if(req.method!=='GET'||url.origin!==self.location.origin)return;
if(req.mode==='navigate'||url.pathname.endsWith('/index.html')){event.respondWith((async()=>{try{const res=await fetch(new Request(req,{cache:'no-store'}));if(res.ok){const cache=await caches.open(CACHE);await cache.put('./index.html',res.clone())}return res}catch(e){return (await caches.match('./index.html'))||Response.error()}})());return}
event.respondWith(caches.match(req).then(cached=>cached||fetch(req).then(async res=>{if(res.ok){const cache=await caches.open(CACHE);await cache.put(req,res.clone())}return res})))});
