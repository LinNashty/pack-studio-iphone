(()=>{
  const scope=new URL('./',location.href),release='b6487945fcbbbd763e3b';
  const url=p=>new URL(p,scope).href;
  const stateCache='packstudio-iphone-sealed-state-v1',chunkCache='packstudio-iphone-sealed-chunks-v1';
  const statePath=url('.device/installed');
  const $=id=>document.getElementById(id),status=$('status'),entry=$('entry'),input=$('invite'),install=$('install'),progress=$('progress');
  let key,plan,working=false;
  function parse(text){
    try{
      const link=new URL(text);
      if(link.origin!==location.origin||!link.pathname.startsWith(scope.pathname))return '';
      return /^#key=([\w-]{43})$/.exec(link.hash)?.[1]||'';
    }catch{return ''}
  }
  const initial=parse(location.href);
  // A prior public service worker can still control this tab on the first visit.
  async function controller(){
    const reg=await navigator.serviceWorker.register(url('sw.js'),{scope:scope.pathname,updateViaCache:'none'});
    if(navigator.onLine)void reg.update().catch(()=>{});
    for(let i=0;i<70;i++){
      if(reg.active&&navigator.serviceWorker.controller===reg.active){
        const version=await new Promise(resolve=>{
          const chan=new MessageChannel(),timer=setTimeout(()=>{chan.port1.close();resolve(null)},180);
          chan.port1.onmessage=e=>{clearTimeout(timer);chan.port1.close();resolve(e.data?.sealed)};
          try{reg.active.postMessage({type:'sealed-version'},[chan.port2])}catch{clearTimeout(timer);resolve(null)}
        });
        if(version===release)return;
      }
      await new Promise(done=>setTimeout(done,150));
    }
    throw Error('离线入口仍在更新，请稍后重新打开专属链接。');
  }
  function noKey(message){status.textContent=message;entry.hidden=false;install.hidden=true;progress.hidden=true}
  async function decrypt(bytes){
    if(bytes.byteLength<29)throw Error('下载内容不完整。');
    return crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12));
  }
  async function load(code){
    entry.hidden=true;install.hidden=true;status.textContent='正在核对专属链接…';
    try{
      const raw=Uint8Array.from(atob(code.replace(/-/g,'+').replace(/_/g,'/')+'='),c=>c.charCodeAt(0));
      key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);
      const response=await fetch(url('catalog.bin'),{cache:'no-store'});
      if(!response.ok)throw Error('下载目录暂时无法打开，请稍后重试。');
      const clear=await decrypt(await response.arrayBuffer());
      plan=JSON.parse(new TextDecoder().decode(clear));
      if(!plan.files?.length||!plan.chunks?.length)throw Error('卡库目录不完整。');
      status.textContent='卡库约 '+Math.ceil(plan.bytes/1e6)+' MB。下载完成后即可断网拆卡。';
      input.value='';install.hidden=false;
    }catch(e){
      plan=null;noKey(e.name==='OperationError'?'专属链接无效，请粘贴完整链接。':e.message);
    }
  }
  async function start(){
    if(!globalThis.isSecureContext||!navigator.serviceWorker||!globalThis.caches||!crypto.subtle)throw Error('请用 Safari 或 Chrome 打开 HTTPS 专属链接。');
    await controller();
    const active=await (await caches.open(stateCache)).match(statePath);
    const saved=active&&await active.json();
    if(saved&&(!initial||saved.release===release)){
      const existing=new Set((await(await caches.open(chunkCache)).keys()).map(r=>r.url));
      if(saved.chunks.every(c=>existing.has(url('.device/'+c.hash)))){
        location.replace(scope.href);return;
      }
    }
    if(initial)await load(initial);
    else noKey('这台设备需要专属链接才能打开卡库。');
  }
  entry.onsubmit=e=>{
    e.preventDefault();const code=parse(input.value.trim());
    if(code)void load(code);else noKey('请粘贴包含 #key 的完整专属链接。');
  };
  install.onclick=async()=>{
    if(!plan||working)return;
    working=true;install.disabled=true;progress.hidden=false;
    try{
      const chunks=await caches.open(chunkCache),state=await caches.open(stateCache);
      const keys=new Set((await chunks.keys()).map(r=>r.url));
      const todo=plan.chunks.filter(c=>!keys.has(url('.device/'+c.hash)));
      let done=plan.bytes-todo.reduce((s,c)=>s+c.bytes,0),cursor=0,failed;
      const update=()=>{progress.max=plan.bytes;progress.value=done;status.textContent='已下载 '+Math.round(done/1e6)+' / '+Math.ceil(plan.bytes/1e6)+' MB';};
      update();
      async function next(){
        while(cursor<todo.length&&!failed){
          const c=todo[cursor++];
          try{
            const response=await fetch(url('sealed/'+c.cipher),{cache:'no-store'});
            if(!response.ok)throw Error('下载中断，联网后可继续。');
            const clear=await decrypt(await response.arrayBuffer());
            const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',clear)),n=>n.toString(16).padStart(2,'0')).join('');
            if(clear.byteLength!==c.bytes||hash!==c.hash)throw Error('卡图校验未通过，请点继续下载。');
            await chunks.put(url('.device/'+c.hash),new Response(clear));
            done+=c.bytes;update();
          }catch(e){failed=e;return;}
        }
      }
      await Promise.all(Array.from({length:Math.min(3,todo.length)},next));
      if(failed)throw failed;
      // Activate only when the full version is ready; an interrupted update never
      // replaces an installed copy. Player IndexedDB belongs to the game and is untouched.
      await state.put(statePath,new Response(JSON.stringify({...plan,release})));
      if(navigator.storage?.persist)void navigator.storage.persist().catch(()=>{});
      location.replace(scope.href);
    }catch(e){
      status.textContent=e.name==='QuotaExceededError'?'设备空间不足。腾出空间后可继续下载。':e.message;
      install.textContent='继续下载';install.disabled=false;working=false;
    }
  };
  start().catch(e=>{status.textContent=e.message;});
})();
