// Cache only public files from this project. Never intercept third-party URLs,
// local media, feedback or range requests from the browser's audio player.
const home=self.registration.scope,storage='groove-lab-trial-v1';
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(storage);
  const response=await fetch(home,{cache:'force-cache'});
  if(response.ok && !response.redirected)await cache.put(home,response);
  await self.skipWaiting();
 })());
});
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||!request.url.startsWith(home)||request.headers.has('range'))return;
 const path=request.url.slice(home.length).split('?')[0];
 const entry=request.mode==='navigate' && (path===''||path==='index.html');
 if(!entry && !/^(engine\.js|audio\/(voice\/)?[\w-]+\.mp3)$/.test(path))return;
 const key=entry?home:home+path;
 const stored=caches.open(storage).then(c=>c.match(key)).catch(()=>null);
 // Reopen immediately on a slow connection; refresh the app for the next visit.
 const update=stored.then(async hit=>{
  if(hit&&!entry&&path!=='engine.js')return hit;
  const response=await fetch(request);
  if(response.status===200&&!response.redirected){
   const copy=response.clone();
   const writing=caches.open(storage).then(c=>c.put(key,copy)).catch(()=>{});
   event.waitUntil(writing);
  }
  return response;
 });
 event.waitUntil(update.then(()=>{},()=>{}));
 event.respondWith(stored.then(hit=>hit||update));
});
