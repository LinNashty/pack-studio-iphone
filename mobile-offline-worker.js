// A reader belongs to the version that supplied its document. Keep whole
// chunks in the Cache API, and only a few recently read blobs in memory.
const offlineLibrary=(()=>{
  const stateName='packstudio-iphone-mobile-state-v1',chunksName='packstudio-iphone-mobile-chunks-v1';
  const installedKey='/pack-studio-iphone/offline-library/installed';
  const clientPlans=new Map(),blobs=new Map();
  let newest;
  const localPages=new Set(["/pack-studio-iphone/",'/pack-studio-iphone/assets/nba-print/credits.html','/pack-studio-iphone/assets/wtt-print/credits.html']);
  const offlinePage=url=>localPages.has(url.pathname)||url.pathname==="/pack-studio-iphone/index.html";
  const mime={html:'text/html; charset=utf-8',js:'text/javascript',mjs:'text/javascript',json:'application/json',
    css:'text/css',webp:'image/webp',png:'image/png',svg:'image/svg+xml',woff:'font/woff',woff2:'font/woff2',
    txt:'text/plain; charset=utf-8',md:'text/plain; charset=utf-8',webmanifest:'application/manifest+json'};
  async function plan(){
    if(!newest){
      newest=(async()=>{
        const res=await caches.match(installedKey,{cacheName:stateName});
        if(!res)return null;
        const manifest=await res.json();
        return {chunks:manifest.chunks,files:new Map(manifest.files.map(([path,...location])=>[path,location]))};
      })().catch(()=>null);
    }
    return newest;
  }
  function pin(id,value){
    if(id){
      if(clientPlans.size>=64)clientPlans.delete(clientPlans.keys().next().value);
      clientPlans.set(id,value);
    }
    return value;
  }
  async function clientPlan(event,url){
    if(event.request.mode==='navigate'){
      return pin(event.resultingClientId,offlinePage(url)?await plan():null);
    }
    const id=event.clientId;
    if(!id)return null;
    if(clientPlans.has(id))return clientPlans.get(id);
    const document=await self.clients.get(id);
    return pin(id,document&&offlinePage(new URL(document.url))?await plan():null);
  }
  async function readBlob(url){
    let value=blobs.get(url);
    if(value)blobs.delete(url);
    else {
      value=(async()=>{
        const hit=await caches.match(url,{cacheName:chunksName});
        return hit?hit.blob():null;
      })();
    }
    blobs.set(url,value);
    if(blobs.size>5)blobs.delete(blobs.keys().next().value);
    try{
      const blob=await value;
      if(!blob&&blobs.get(url)===value)blobs.delete(url);
      return blob;
    }catch(e){
      if(blobs.get(url)===value)blobs.delete(url);
      throw e;
    }
  }
  function eligible(event,url){
    if(event.request.mode==='navigate')return offlinePage(url);
    return !!event.clientId&&!url.pathname.startsWith('/api/')&&!url.pathname.startsWith('/admin')&&
      !url.pathname.startsWith('/pack-studio-iphone/offline-library/')&&!url.pathname.includes('signin-with-chatgpt')&&
      !url.pathname.includes('signout-with-chatgpt')&&!(clientPlans.has(event.clientId)&&clientPlans.get(event.clientId)===null);
  }
  async function match(event,url){
    const reader=await clientPlan(event,url);
    if(!reader)return null;
    const path=url.pathname==="/pack-studio-iphone/"?"/pack-studio-iphone/index.html":decodeURIComponent(url.pathname);
    const file=reader.files.get(path);
    if(!file)return null;
    const [part,offset,size]=file,blob=await readBlob(reader.chunks[part].url);
    if(!blob||blob.size<offset+size)return null;
    const type=mime[path.split('.').pop()]||'application/octet-stream';
    return new Response(blob.slice(offset,offset+size),{headers:{
      'Content-Type':type,'Content-Length':String(size),'X-Content-Type-Options':'nosniff'
    }});
  }
  self.addEventListener('message',event=>{
    if(event.data?.type==='mobile-library-capability')event.ports[0]?.postMessage({mobileLibrary:1});
    if(event.data?.type==='mobile-library-installed'){
      newest=null;
      // A tab used to install the first copy started without a pinned version.
      if(clientPlans.get(event.source?.id)===null)clientPlans.delete(event.source.id);
    }
  });
  return {eligible,match};
})();
