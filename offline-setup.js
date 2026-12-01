import {ico,t} from './ui.js';

const formatMB = bytes => (bytes / 1_000_000).toFixed(1) + ' MB';

export async function offlineSetup(app, {showOptions, enter}) {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const wechat=/MicroMessenger/i.test(navigator.userAgent);
  const install = wechat && isApple
    ? t('点微信右上角的「…」，选择「在浏览器打开」，用 Safari 打开本页。','Open the menu at the top right of WeChat and choose Open in browser to open this page in Safari.')
    : isApple ? t('在 Safari 点「分享」→「添加到主屏幕」，然后从新图标打开并下载。','In Safari, tap Share, then Add to Home Screen. Open the new icon to download.')
    : t('在浏览器菜单中选择「安装应用」或「添加到主屏幕」。从新图标打开后下载。','In the browser menu, choose Install app or Add to Home screen. Open the new icon to download.');
  const stage = document.createElement('main');
  stage.className = 'offline-setup';
  stage.innerHTML = '<section class="offline-sheet"><div class="offline-brand">'+ico('logo')+' PACK STUDIO</div>'+
    '<h1>'+t('iPhone 离线抽卡','Offline edition')+'</h1>'+
    '<p>'+t('一次下载三款产品的卡图、包装和出率。以后开飞行模式，也能从新盒、新箱开始拆。','Download the artwork, packaging and odds for all three products. Open fresh boxes and cases in airplane mode.')+'</p>'+
    '<p class="offline-storage">'+t('收藏和拆包进度保存在这台设备上。','Your cards and progress are saved on this device in a separate collection.')+'</p>'+
    (!standalone?'<p class="offline-install">'+install+'</p>':'')+
    '<div class="offline-progress"><progress aria-label="'+t('素材下载进度','Download progress')+'" max="1"></progress>'+
    '<p role="status" aria-live="polite"></p></div><div class="actions">'+
    '<button class="btn" type="button" data-download hidden></button><button class="btn" type="button" data-play-local hidden>'+t('进入离线版','Play offline')+'</button></div>'+
    '</section>';
  document.body.classList.remove('in-stage');
  app.replaceChildren(stage);
  const status = stage.querySelector('[role=status]'), progress = stage.querySelector('progress');
  const download = stage.querySelector('[data-download]'), play = stage.querySelector('[data-play-local]');
  status.textContent = t('正在检查本机素材…','Checking saved files…');
  const proceed = () => { if (stage.isConnected) enter(); };
  let activated = false;
  play.onclick = () => {
    if (!activated) { proceed(); return; }
    // Reopen the document so its scripts and artwork come from one installed version.
    if (location.hash === '#offline-download') history.replaceState(null,'','#home');
    location.reload();
  };
  if (wechat && isApple && !standalone) {
    progress.hidden = true;
    status.textContent = '';
    const shareURL = new URL('./',location.href).href;
    const actions = stage.querySelector('.actions');
    const copy = document.createElement('button');
    copy.type='button'; copy.className='btn'; copy.dataset.copyUrl='';
    copy.textContent=t('复制网址','Copy website link');
    const address = document.createElement('input');
    address.type='url'; address.readOnly=true; address.value=shareURL; address.hidden=true;
    address.setAttribute('aria-label',t('独立网址','Website address'));
    actions.append(copy,address);
    copy.onclick=async()=>{
      try{
        await navigator.clipboard.writeText(shareURL);
        status.textContent=t('网址已复制，可粘贴到 Safari。','Link copied. Paste it into Safari.');
      }catch{
        address.hidden=false;
        address.focus();address.select();address.setSelectionRange(0,address.value.length);
        status.textContent=t('长按已选中的网址，选择「复制」。','Touch and hold the selected address, then choose Copy.');
      }
    };
    return;
  }
  let library, state;
  function show(result) {
    state = result;
    const {ready,bytes,downloaded,updateAvailable} = result;
    progress.max = bytes || 1;
    progress.value = Math.min(bytes || 0,downloaded || 0);
    status.textContent = ready
      ? (updateAvailable ? t('本机版本可玩。也可以下载更新。','Ready to play. An update is available.') : t('下载完成，可离线使用。','Download complete. Ready to play offline.'))
      : downloaded ? t('已保存 ','Saved ')+formatMB(downloaded)+' / '+formatMB(bytes) : bytes ? t('需要下载约 ','Download size: ')+formatMB(bytes) : t('请联网下载三款产品的素材。','Connect to download the three collections.');
    download.hidden = ready && !updateAvailable;
    play.hidden = !ready;
    download.textContent = ready ? t('下载更新','Update') : downloaded ? t('继续下载','Resume download') : t('下载离线版','Download offline edition');
  }
  function failed(error) {
    if (!stage.isConnected) return;
    progress.removeAttribute('value');
    status.textContent = error?.message || t('请联网后重试。','Connect and try again.');
    download.hidden = false;
    download.textContent = t('重试','Retry');
    play.hidden = !state?.ready;
  }
  async function check() {
    library = await import('./mobile-offline.js');
    const result = await library.offlineStatus({checkForUpdates:showOptions});
    if (!stage.isConnected) return;
    if (result.ready && !showOptions) { proceed(); return; }
    show(result);
  }
  download.onclick = async () => {
    download.disabled = true;
    try {
      if (!library || !state) { await check(); if (!stage.isConnected || !state || state.ready) return; }
      play.hidden = true;
      download.textContent = t('下载中…','Downloading…');
      let lastPercent = -1;
      const result = await library.downloadOffline(p => {
        if (!stage.isConnected) return;
        progress.max = p.bytes || 1; progress.value = p.downloaded || 0;
        const percent = Math.floor(100*progress.value/progress.max);
        if (percent !== lastPercent) {
          lastPercent = percent;
          status.textContent = percent+'% · '+formatMB(p.downloaded || 0)+' / '+formatMB(p.bytes || 0);
        }
      });
      activated = result.ready;
      if (stage.isConnected) show(result);
    } catch (error) { failed(error); }
    finally { download.disabled = false; }
  };
  try { await check(); } catch(error) { failed(error); }
}
