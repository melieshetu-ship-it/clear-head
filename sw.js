/* Clear Head offline worker */
const CACHE='clear-head-81c0ff7f';
const FILES=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png'];
const FONT_CSS='https://fonts.googleapis.com/css2?family=Nunito:wght@400;700;800&display=swap';
const isFont=u=>u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com';
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(CACHE);
  await c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})));
  try{ /* the font is a nicety: never block installing on it */
    const r=await fetch(FONT_CSS);if(r.ok){const css=await r.clone().text();await c.put(FONT_CSS,r);
      await Promise.all([...css.matchAll(/url\((https:[^)]+)\)/g)].map(m=>c.add(m[1]).catch(()=>{})))}
  }catch(err){}
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('clear-head-')&&k!==CACHE)await caches.delete(k);
  await self.clients.claim();
})()));
/* answer from the phone first, then refresh the copy when there is internet */
self.addEventListener('fetch',e=>{
  const req=e.request,url=new URL(req.url);
  if(req.method!=='GET'||!(url.href.startsWith(self.registration.scope)||isFont(url)))return;
  const work=(async()=>{
    const c=await caches.open(CACHE),key=req.mode==='navigate'?'./index.html':req;
    const hit=await c.match(key);
    const fresh=fetch(req,isFont(url)?{}:{cache:'no-cache'}).then(async r=>{if(r.ok)await c.put(key,r.clone());return r});
    return {hit,fresh};
  })();
  e.respondWith(work.then(({hit,fresh})=>hit||fresh));
  e.waitUntil(work.then(({fresh})=>fresh).catch(()=>{}));
});
