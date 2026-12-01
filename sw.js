const scope="/pack-studio-iphone/";
importScripts(scope+'mobile-offline-worker.js');

// This origin contains only the local player. Keep its installer available
// even if WebKit later evicts a group of downloaded cards.
const shellName='packstudio-iphone-bootstrap-e2ec0902adee0ebad3';
const bootstrap=["/pack-studio-iphone/","/pack-studio-iphone/pack-studio.webmanifest","/pack-studio-iphone/assets/app-icon-192.png","/pack-studio-iphone/assets/app-icon-512.png","/pack-studio-iphone/assets/flagship/manifest.json","/pack-studio-iphone/studio.css","/pack-studio-iphone/cards.css","/pack-studio-iphone/stage.css","/pack-studio-iphone/wtt-print.css","/pack-studio-iphone/celadon-canvas.css","/pack-studio-iphone/nba-print.css","/pack-studio-iphone/nba-finishes.css","/pack-studio-iphone/glass.css","/pack-studio-iphone/reveal.css","/pack-studio-iphone/unseal-motion.css","/pack-studio-iphone/foil-serial.css","/pack-studio-iphone/card-odds.css","/pack-studio-iphone/signature-material.css","/pack-studio-iphone/rarity-flow.css","/pack-studio-iphone/reveal-beat.css","/pack-studio-iphone/vendor/pokemon-cards-css/regular-holo.css","/pack-studio-iphone/vendor/pokemon-cards-css/shiny-rare.css","/pack-studio-iphone/press-foil.css","/pack-studio-iphone/dylan-print.css","/pack-studio-iphone/ittf-print.css","/pack-studio-iphone/ittf-gold-ink.css","/pack-studio-iphone/packaging-ittf.css","/pack-studio-iphone/offline-ui.css","/pack-studio-iphone/studio.js","/pack-studio-iphone/dylan-print.js","/pack-studio-iphone/foil-serial.js","/pack-studio-iphone/nba-finishes.js","/pack-studio-iphone/pen-strokes.js","/pack-studio-iphone/signature-plates.js","/pack-studio-iphone/engine/nba/printed-serial.mjs","/pack-studio-iphone/engine/wtt/release.mjs","/pack-studio-iphone/pack-progress.js","/pack-studio-iphone/rarity-light.js","/pack-studio-iphone/rarity-flow.js","/pack-studio-iphone/card-info.js","/pack-studio-iphone/ui.js","/pack-studio-iphone/press-foil.js","/pack-studio-iphone/ittf-print.js","/pack-studio-iphone/ittf-gold-ink.js","/pack-studio-iphone/assets/ittf-print/manifest.js","/pack-studio-iphone/wtt-print.js","/pack-studio-iphone/wtt-subject.js","/pack-studio-iphone/engine/wtt/catalog.mjs","/pack-studio-iphone/nba-print.js","/pack-studio-iphone/card-odds.js","/pack-studio-iphone/engine/wtt/pack-counts.mjs","/pack-studio-iphone/engine/wtt/v29-pack-counts.mjs","/pack-studio-iphone/pack-layout.js","/pack-studio-iphone/packaging.js","/pack-studio-iphone/packaging-ittf.js","/pack-studio-iphone/card-waterfall.js","/pack-studio-iphone/offline-mode.js","/pack-studio-iphone/offline-setup.js","/pack-studio-iphone/mobile-offline.js"];
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(shellName);
  await cache.addAll(bootstrap);
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith('packstudio-iphone-bootstrap-')&&key!==shellName).map(key=>caches.delete(key)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==location.origin||!url.pathname.startsWith(scope)||url.pathname.startsWith(scope+'offline-library/'))return;
  event.respondWith((async()=>{
    if(offlineLibrary.eligible(event,url)){
      const saved=await offlineLibrary.match(event,url);
      if(saved)return saved;
    }
    const path=url.pathname===scope+'index.html'?scope:url.pathname;
    if(bootstrap.includes(path)){
      const saved=await caches.match(path,{cacheName:shellName});
      if(saved)return saved;
    }
    return fetch(request);
  })());
});
