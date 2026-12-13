'use strict';
const RELEASE='6189454d5a7d2cbd';
const ROOT=self.registration.scope;
const CACHE='ps-flagship-shell-'+RELEASE;
const path=s=>new URL(s,ROOT).href;
const files=['index.html','icon.png'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  for (const name of files) {
    const r=await fetch(path(name+'?v='+RELEASE),{cache:'no-store',referrerPolicy:'no-referrer',credentials:'omit'});
    if (!r.ok||r.redirected)throw Error('installer unavailable');
    if(name==='index.html'&&!(await r.clone().text()).includes('"id":"'+RELEASE+'"'))throw Error('installer mismatch');
    await cache.put(path(name),r);
  }
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  const r=event.request,u=new URL(r.url);
  if(r.method!=='GET'||!u.href.startsWith(ROOT))return;
  const rel=u.pathname.slice(new URL(ROOT).pathname.length);
  if(rel!==''&&!files.includes(rel))return;
  const v=u.searchParams.get('v');
  const version=/^[0-9a-f]{16}$/.test(v)?v:RELEASE;
  event.respondWith((async()=>{
    const name=rel||'index.html';
    const saved=await caches.match(path(name),{cacheName:'ps-flagship-shell-'+version});
    if(saved)return saved;
    return fetch(r);
  })());
});
