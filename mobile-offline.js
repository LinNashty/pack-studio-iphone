// Complete downloads are activated with one metadata write. The previous
// installation stays playable while a new one is incomplete.
const manifestUrl='/pack-studio-iphone/offline-library/index.json';
const stateCache='packstudio-iphone-mobile-state-v1';
const chunkCache='packstudio-iphone-mobile-chunks-v1';
const installedKey='/pack-studio-iphone/offline-library/installed';
const stagedKey='/pack-studio-iphone/offline-library/staged';
const previousKey='/pack-studio-iphone/offline-library/previous';
let activeDownload=null;

function requireStorage(){
  if(!globalThis.isSecureContext||!('serviceWorker' in navigator)||!globalThis.caches){
    throw new Error('请用 Safari 或 Chrome 打开本站，以便保存离线版。');
  }
}
async function saved(cache,path){return (await cache.match(path))?.json()||null}
function store(cache,path,data){
  return cache.put(path,new Response(JSON.stringify(data),{headers:{'Content-Type':'application/json'}}));
}
async function latest(timeout){
  if(!navigator.onLine)return null;
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),timeout);
  try{
    const response=await fetch(manifestUrl,{cache:'no-store',signal:abort.signal});
    if(!response.ok)return null;
    const data=await response.json();
    if(data.schema!==1||!data.files?.length||!data.chunks?.length||!data.version)return null;
    return data;
  }catch{return null}finally{clearTimeout(timer)}
}
function present(plan,urls){
  let complete=0,downloaded=0;
  for(const part of plan?.chunks||[]){
    if(urls.has(part.url)){complete+=part.files;downloaded+=part.bytes}
  }
  return {total:plan?.files.length||0,bytes:plan?.bytes||0,complete,downloaded};
}
async function local(){
  const [state,chunks]=await Promise.all([caches.open(stateCache),caches.open(chunkCache)]);
  const [installed,staged,keys]=await Promise.all([saved(state,installedKey),saved(state,stagedKey),chunks.keys()]);
  const urls=new Set(keys.map(key=>new URL(key.url).pathname));
  const ready=!!installed&&installed.chunks.every(p=>urls.has(p.url));
  return {state,chunks,installed,staged,urls,ready};
}
export async function offlineStatus({checkForUpdates=true}={}){
  requireStorage();
  const disk=await local();
  // A saved Home Screen copy opens at once, even on Wi-Fi without internet.
  const remote=!disk.ready||checkForUpdates?await latest(1800):null;
  if(disk.ready){
    const registration=await navigator.serviceWorker.getRegistration("/pack-studio-iphone/");
    disk.ready=!!registration?.active;
  }
  const plan=remote||disk.staged||disk.installed;
  return {...present(plan,disk.urls),ready:disk.ready,updateAvailable:disk.ready&&!!plan&&plan.version!==disk.installed.version};
}
async function readyWorker(){
  const registration=await navigator.serviceWorker.register('/pack-studio-iphone/sw.js');
  // A tab left open across a release may still have the old lightweight worker.
  // Wait for one that understands a complete library before declaring success.
  const deadline=Date.now()+45000;
  let updateRequested=false;
  while(Date.now()<deadline){
    const worker=registration.active;
    if(worker?.state==='activated'){
      const compatible=await new Promise(resolve=>{
        const channel=new MessageChannel();
        const finish=ok=>{clearTimeout(timer);channel.port1.close();resolve(ok)};
        const timer=setTimeout(()=>finish(false),500);
        channel.port1.onmessage=e=>finish(e.data?.mobileLibrary===1);
        try{worker.postMessage({type:'mobile-library-capability'},[channel.port2]);}
        catch{finish(false)}
      });
      if(compatible)return worker;
      if(!updateRequested){updateRequested=true;void registration.update().catch(()=>{});}
    }
    await new Promise(done=>setTimeout(done,200));
  }
  throw new Error('手机仍在准备离线入口。请保持联网，稍后点击继续下载。');
}
async function transfer(part,cache){
  const response=await fetch(part.url,{cache:'no-store'});
  if(!response.ok)throw new Error('下载中断。联网后可以继续下载。');
  const buffer=await response.arrayBuffer();
  const digest=await crypto.subtle.digest('SHA-256',buffer);
  const hex=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
  if(buffer.byteLength!==part.bytes||part.url!=='/pack-studio-iphone/offline-library/'+hex+'.bin'){
    throw new Error('有一组卡图下载不完整，请点击继续下载。');
  }
  await cache.put(part.url,new Response(buffer,{headers:{'Content-Type':'application/octet-stream'}}));
}
async function install(notify){
  requireStorage();
  const [disk,remote,worker]=await Promise.all([local(),latest(12000),readyWorker()]);
  const plan=remote||disk.staged||disk.installed;
  if(!plan)throw new Error('请先联网下载卡图，再离线拆卡。');
  await store(disk.state,stagedKey,plan);
  const status={...present(plan,disk.urls),ready:disk.ready,updateAvailable:disk.ready&&disk.installed.version!==plan.version};
  notify({...status});
  const remaining=plan.chunks.filter(part=>!disk.urls.has(part.url));
  let next=0,failure;
  async function consume(){
    while(next<remaining.length&&!failure){
      const part=remaining[next++];
      try{await transfer(part,disk.chunks);}
      catch(error){failure=error;return;}
      status.complete+=part.files;status.downloaded+=part.bytes;notify({...status});
    }
  }
  await Promise.all(Array.from({length:Math.min(4,remaining.length)},consume));
  if(failure){
    if(failure.name==='QuotaExceededError')throw new Error('这台设备空间不足。腾出空间后可以继续下载。');
    throw failure;
  }
  const keys=new Set((await disk.chunks.keys()).map(entry=>new URL(entry.url).pathname));
  if(!plan.chunks.every(part=>keys.has(part.url)))throw new Error('部分卡图尚未保存。请点击继续下载。');
  if(disk.installed&&disk.installed.version!==plan.version)await store(disk.state,previousKey,disk.installed);
  await store(disk.state,installedKey,plan);
  worker.postMessage({type:'mobile-library-installed'});
  // Unsupported or declined persistence still permits normal offline use.
  if(navigator.storage?.persist)void navigator.storage.persist().catch(()=>{});
  const previous=await saved(disk.state,previousKey);
  const keep=new Set([...plan.chunks,...previous?.chunks||[]].map(part=>part.url));
  await Promise.all([...keys].filter(url=>!keep.has(url)).map(url=>disk.chunks.delete(url)));
  status.ready=true;status.updateAvailable=false;notify({...status});
  return status;
}
const progressListeners=new Set();
export async function downloadOffline(onProgress=()=>{}){
  progressListeners.add(onProgress);
  try{
    if(!activeDownload){
      const run=()=>install(data=>{for(const listener of progressListeners)listener(data)});
      activeDownload=(navigator.locks?navigator.locks.request('packstudio-iphone-mobile-install',run):run()).finally(()=>{activeDownload=null});
    }
    return await activeDownload;
  }finally{progressListeners.delete(onProgress)}
}
