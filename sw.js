const root=new URL('./',self.registration.scope);
const local=p=>new URL(p,root).href;
const scope=root.pathname,release='b6487945fcbbbd763e3b',upgradeFrom='42e8f39700622d3eb437';
const history={"5aa80c0d3630d1e39ef1":"42e8f39700622d3eb437"};
const shell='packstudio-iphone-gate-'+release,state='packstudio-iphone-sealed-state-v1',chunks='packstudio-iphone-sealed-chunks-v1';
const boot=['invite.html','start.js','manifest.webmanifest','icon.png'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(shell);
  await cache.addAll(boot.map(p=>new Request(local(p),{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const keys=await caches.keys();await Promise.all(keys.filter(k=>k.startsWith('packstudio-iphone-gate-')&&k!==shell).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('message',e=>{if(e.data?.type==='sealed-version')e.ports[0]?.postMessage({sealed:release});});
const mime={html:'text/html; charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',webmanifest:'application/manifest+json',json:'application/json',webp:'image/webp',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',svg:'image/svg+xml',woff:'font/woff',woff2:'font/woff2',txt:'text/plain',md:'text/plain',bin:'application/octet-stream'};
const clientsPlans=new Map(),plans=new Map(),blobs=new Map();
let updating;
const sha=async data=>new Uint8Array(await crypto.subtle.digest('SHA-256',data));
async function applyUpdate(){
  if(!upgradeFrom||self.navigator.onLine===false)return;
  const device=await caches.open(state),path=local('.device/installed'),record=await device.match(path);
  if(!record)return;
  const saved=await record.json();
  if(saved.release===release)return;
  const from=saved.release,next=from===upgradeFrom?release:history[from];
  if(!next)return;
  delete saved.release;
  const key=await crypto.subtle.importKey('raw',await sha(new TextEncoder().encode('packstudio-code-update-v1\n'+JSON.stringify(saved))),'AES-GCM',false,['decrypt']);
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),7000);
  let packed;
  try{
    const response=await fetch(local(from===upgradeFrom?'update.bin':'updates/'+from+'.bin'),{cache:'no-store',signal:abort.signal});
    if(!response.ok)return;
    packed=new Uint8Array(await response.arrayBuffer());
  }finally{clearTimeout(timer);}
  const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:packed.subarray(0,12)},key,packed.subarray(12));
  const patch=JSON.parse(new TextDecoder().decode(clear));
  if(patch.release!==next)return;
  const cache=await caches.open(chunks);
  for(const [index,base64] of patch.parts){
    const part=patch.plan.chunks[index];
    const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
    const hash=Array.from(await sha(bytes),v=>v.toString(16).padStart(2,'0')).join('');
    if(part.bytes!==bytes.length||part.hash!==hash)throw Error('Incomplete update');
    await cache.put(local('.device/'+hash),new Response(bytes));
  }
  const available=new Set((await cache.keys()).map(request=>request.url));
  if(!patch.plan.chunks.every(c=>available.has(local('.device/'+c.hash))))return;
  await device.put(path,new Response(JSON.stringify({...patch.plan,release:next})));
  if(next!==release)await applyUpdate();
}
function refresh(){
  if(!updating)updating=applyUpdate().catch(()=>{}).finally(()=>{updating=null});
  return updating;
}
self.addEventListener('activate',event=>event.waitUntil(refresh()));
async function installed(){
  const record=await caches.match(local('.device/installed'),{cacheName:state});
  if(!record)return;
  const p=await record.json();
  if(!plans.has(p.release)){
    if(plans.size>2)plans.delete(plans.keys().next().value);
    plans.set(p.release,{chunks:p.chunks,files:new Map(p.files.map(([file,...loc])=>[file,loc]))});
  }
  return plans.get(p.release);
}
async function read(plan,file){
  const loc=plan?.files.get(file);
  if(!loc)return;
  const [part,offset,length]=loc,hash=plan.chunks[part].hash;
  let data=blobs.get(hash);
  if(!data){
    const bytes=await caches.match(local('.device/'+hash),{cacheName:chunks});
    if(!bytes)return;
    data=await bytes.blob();blobs.set(hash,data);
    if(blobs.size>4)blobs.delete(blobs.keys().next().value);
  }
  return new Response(data.slice(offset,offset+length),{headers:{'Content-Type':mime[file.split('.').pop()]||'application/octet-stream','Content-Length':String(length),'X-Content-Type-Options':'nosniff'}});
}
self.addEventListener('fetch',event=>{
  const req=event.request,u=new URL(req.url);
  if(req.method!=='GET'||u.origin!==root.origin||!u.pathname.startsWith(scope))return;
  const rel=u.pathname.slice(scope.length);
  if(rel.startsWith('sealed/')||rel.startsWith('updates/')||rel==='catalog.bin'||rel==='update.bin'||rel==='sw.js')return;
  // Pin existing tabs to their version. On a slow connection allow an offline
  // game to open immediately while caching the update for the next launch.
  const update=req.mode==='navigate'&&refresh();
  if(update)event.waitUntil(update);
  event.respondWith((async()=>{
    if(update)await Promise.race([update,new Promise(resolve=>setTimeout(resolve,850))]);
    if(boot.includes(rel))return await caches.match(local(rel),{cacheName:shell})||fetch(req);
    let plan=clientsPlans.get(event.clientId);
    if(req.mode==='navigate'||!plan){
      plan=await installed();
      const id=event.resultingClientId||event.clientId;
      if(id&&plan){
        if(clientsPlans.size>64)clientsPlans.delete(clientsPlans.keys().next().value);
        clientsPlans.set(id,plan);
      }
    }
    const path=u.pathname===scope?scope+'index.html':decodeURIComponent(u.pathname);
    const player=await read(plan,path);
    if(player)return player;
    if(rel===''||rel==='index.html')return await caches.match(local('invite.html'),{cacheName:shell})||fetch(local('invite.html'));
    return new Response('Not found',{status:404});
  })());
});
