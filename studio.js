import {dylanPlate} from './dylan-print.js';
import {hasWangInk,wangSource} from './pen-strokes.js';
import {displayFlagshipCard} from './engine/nba/printed-serial.mjs';
import {version as wttVersion} from './engine/wtt/release.mjs';
import {advancePack,initialPack,ordinarySlots} from './pack-progress.js';
import {cardInformation} from './card-info.js';
import {packOddsDescription} from './card-odds.js';
import {flagshipMark,flagshipRank} from './rarity-light.js';
import {bonusCount,cardSlots,isSilver,regularPacks,totalCards} from './pack-layout.js';
import {packagePhoto,packageSources} from './packaging.js';
import {esc,ico,t,en,tiers,tags,displayFace as face,formats,products,pn} from './ui.js';
import './card-waterfall.js';

import {localPlayer,portable} from './offline-mode.js';
const app=document.querySelector('#app'),modal=document.querySelector('#modal');
let store,releaseStage,screenKey=0,activeFilter='all',lastFocus,toastTimer,collectionPage=0,collectionParams={},allocating=false;
const reviews=new Map(), pageRows=24;
const $=(s,r=document)=>r.querySelector(s);
const nodes=(s,r=document)=>[...r.querySelectorAll(s)];
const go=path=>{if(location.hash==='#'+path)route();else location.hash=path};
const routeParts=()=>location.hash.slice(1).split('/').map(s=>{try{return decodeURIComponent(s)}catch{return ''}});
function tell(message){const el=$('#toast');el.textContent=message;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.textContent='',3500)}
const safe=fn=>async e=>{try{await fn(e)}catch(err){tell(err.message||String(err))}};
function bind(q,fn,where=document){nodes(q,where).forEach(el=>el.addEventListener('click',safe(e=>fn(el,e))))}
function drawNav(active){return '<header class="mast"><div class="mastin"><a class="mark" href="#home" aria-label="Pack Studio">'+ico('logo')+'<span>PACK<em>STUDIO</em></span></a><nav class="topnav"><a href="#home" '+(active==='home'?'aria-current="page"':'')+'>'+ico('box')+'<span class="nav-lg">'+t('产品画册','Catalog')+'</span><span class="nav-sm">'+t('画册','Catalog')+'</span></a><a href="#collection" '+(active==='collection'?'aria-current="page"':'')+'>'+ico('book')+'<span class="nav-lg">'+t('我的收藏','Collection')+'</span><span class="nav-sm">'+t('收藏','Cards')+'</span></a></nav><div class="upper-actions"><button class="top-btn language" data-lang aria-label="Switch language">'+(en()?'中文':'EN')+'</button><button class="top-btn" data-account aria-label="'+t('玩家档案','Profile')+'">'+ico('settings')+'<span class="acctext">'+(localPlayer?t('本机档案','On this device'):store?.state.user?t('我的账号','Account'):t('游客档案','Guest'))+'</span></button></div></div></header>'}
function chrome(html,active='home'){document.body.classList.remove('in-stage');app.innerHTML=drawNav(active)+'<main class="wrap">'+html+'<footer class="footer"><span>PACK STUDIO</span><span class="foot-links"><a href="#review">'+t('样包回放','Replay lab')+'</a>'+(localPlayer?'':'<a href="/admin/">'+t('产品管理','Manage products')+'</a>')+'</span></footer></main>';bind('[data-lang]',()=>{localStorage.setItem('packstudio.iphone.language',en()?'zh':'en');document.documentElement.lang=en()?'en':'zh-CN';route()});bind('[data-account]',account)}
function dialog(title,html,trigger=document.activeElement){modal.classList.remove('inspection');if(modal.open)modal.close();lastFocus=trigger;modal.innerHTML='<div class="modalhead"><h2>'+esc(title)+'</h2><button class="dlg-close" data-close aria-label="'+t('关闭','Close')+'">'+ico('close')+'</button></div><div class="modalbody">'+html+'</div>';modal.showModal();$('[data-close]',modal).onclick=()=>modal.close()}
modal.addEventListener('close',()=>{if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true})});modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}});
function account(){
   dialog(t('本机档案','On this device'),'<p>'+t('离线收藏和拆包进度保存在当前浏览器。下次用同一台设备和同一浏览器打开，即可继续。清除网站数据会删除这份存档。','Your offline cards and progress are saved in this browser. Reopen it on this device to continue. Clearing site data deletes this save.')+'</p>');
}
function custom(){for(const data of store?.state.products||[]){const refs=data.formats.map(f=>data.id+'~'+f.id);products[data.id]={id:data.id,name:data.title,english:data.titleEn||data.title,line:data.version,stamp:data.title,art:'custom',sport:[t('收藏卡','Cards'),'Cards'],formats:refs,config:data};data.formats.forEach((f,i)=>formats[refs[i]]={...f,name:f.name,packs:f.packsPerBox,cards:f.cardsPerPack,boxes:f.boxesPerCase,desc:[data.source||'',data.source||'']})}}
function poster(p,format){
 if(p.id==='ittf')return '<div class="poster ittf-cover"><img src="/pack-studio-iphone/assets/ittf-pack/cover.webp" alt="" decoding="async"></div>';
 if(p.id==='nba'&&!format){
   const cover=packagePhoto('collection','cover');
   if(cover)return '<div class="poster flagship-cover"><img alt="" src="'+esc(cover.src)+'" width="'+cover.width+'" height="'+cover.height+'" decoding="async"></div>';
 }
 const image=p.id==='nba'&&packagePhoto(format,'box');
 if(image)return '<div class="poster official-poster"><span class="sporttag">TOPPS</span><span class="season">'+esc(formats[format].name)+'</span><img alt="'+esc(image.label)+'" src="'+esc(image.src)+'" decoding="async"></div>';
 const w=p.id==='wtt',n=p.id==='nba';return '<div class="poster '+p.art+'" aria-hidden="true"><div class="court"></div><span class="sporttag">'+esc(w?'TABLE TENNIS':n?'BASKETBALL':'TRADING CARDS')+'</span><span class="season">'+esc(w?'ATLAS SERIES':n?'2026 / 27':p.line)+'</span><div class="wrapper-graphic"><small>'+esc(w?'WTT':n?'Topps':'STUDIO')+'</small><b>'+esc(w?'ATLAS':n?'FLAGSHIP':p.stamp)+'</b><span>'+esc(w?'TABLE TENNIS CARDS':n?'BASKETBALL COLLECTION':'TRADING CARD COLLECTION')+'</span></div></div>'}
const getRun=id=>reviews.get(id)||store?.state.runs.find(r=>r.id===id);
const fmtOf=r=>formats[r.format]||formats[r.product+'~'+r.format]||{name:r.format,packs:r.packsPerBox,cards:r.cardsPerPack,boxes:r.boxesPerCase};
function remainingInBox(run,box,after=-1){
  const incomplete=i=>(run.packs[box+'/'+i]?.order.length||0)<cardSlots(run,i);
  for(let step=1;step<=run.packsPerBox;step++){
    const i=(after+step)%run.packsPerBox;
    if(incomplete(i))return i;
  }
}
const cardCount=r=>Object.values(r.packs||{}).reduce((n,p)=>n+p.order.length,0);
const done=r=>cardCount(r)>=totalCards(r);
const recent=()=>[...(store?.state.runs||[])].sort((a,b)=>b.updated-a.updated);
function where(r){if(r.cursor&&Number.isInteger(r.cursor.box)&&Number.isInteger(r.cursor.pack))return [r.cursor.box,r.cursor.pack,r.cursor.phase];let newest=null;for(const [k,p] of Object.entries(r.packs||{})){if(!newest||p.updated>=newest[1].updated)newest=[k,p]}if(newest){const [b,p]=newest[0].split('/').map(Number);return [b,p,'play']}return [0,0,r.kind==='case'?'case':'box']}
async function reviewPrint(id,key){
 let card,product='nba',caption=t('固定鉴赏样卡','Artwork preview');
 if(id==='wang-ink'){
   product='wtt';
   card=await fetch('/pack-studio-iphone/engine/wtt/wang-ink-sample.json').then(response=>response.json());
   caption=t('王楚钦 · 球星亲签样卡','Wang Chuqin · autograph sample');
 }else if(id==='red-ink'||id==='foil-ink'){
   product=id==='red-ink'?'nba':'wtt';
   const samples=await fetch('/pack-studio-iphone/engine/'+product+'/print-selection.json').then(r=>r.json());
   card=id==='red-ink'?samples.find(c=>c.variant==='ROOKIE PHOTO SHOOT AUTOGRAPHS RED'&&c.number==='RPS-CW'):
     samples.find(c=>c.seriesId==='facsimile');
   caption=id==='red-ink'?t('Caleb Wilson 1/5 实卡墨色参考','Ink reference from the Caleb Wilson 1/5 card'):t('WTT 星图 · 烫金印签样卡','WTT Atlas · gold foil facsimile sample');
 }else if(id==='blue-sand'){
   card=await fetch('/pack-studio-iphone/engine/nba/sandglitter-sample.json').then(response=>response.json());
   caption=t('Jumbo · 蓝色砂闪固定样卡','Jumbo · Blue Sandglitter sample');
 }else if(id==='kings'){
   const engine=await (await import('./engine/nba/index.mjs')).loadNBA();
   const odds=engine.oddsRows('hobby').find(row=>row.name==='ALL KINGS');
   const subject=engine.eligibleRows(odds.name).find(c=>c.number==='AK-7');
   card={...subject,series:odds.series,seriesEn:odds.family,variant:odds.name,formatId:'hobby',
     tier:5,marketTag:'SSP',material:'kings',denominator:odds.denominator,odds:'Hobby · 1:'+odds.denominator};
 }else if(id==='shimmer'){
   const pack=await fetch('/pack-studio-iphone/engine/nba/hobby-replay.json').then(r=>r.json());
   const base=pack.cards.find(c=>c.variant==='BASE');
   card={...base,variant:'SHIMMER',parallelEn:'Shimmer study',parallel:'Shimmer 工艺试样',material:'foil',tier:2,formatId:'',
     marketTag:'',serial:'',serialCap:null,denominator:null,odds:t('仅供试光，无抽取出率','Finish study, no pack odds')};
 }else{
   const file=await fetch('/pack-studio-iphone/engine/nba/light-gallery.json').then(r=>r.json());
   card=(file.cards||file).find(c=>c.formatId==='silver'&&c.serialCap===150);
 }
 if(card&&key===screenKey)detail(card,product,0,(id==='shimmer'?t('独立工艺试样，不计入卡池','Standalone finish study outside the checklist'):caption),document.querySelector('[href="#review/'+id+'"]'));
}
const urlRun=(r,b,p,phase)=>'play/'+encodeURIComponent(r.id)+'/'+b+'/'+p+'/'+phase;
function continueRun(r){if(done(r))go('summary/'+r.id+'/all');else go(urlRun(r,...where(r)))}
function restartDialog(trigger){
  if(!store?.state.sessionKey){tell(t('请联网后重开模拟。','Connect to restart the simulator.'));return}
  const {sessionKey,generation}=store.state;
  dialog(t('重新开始抽卡？','Start over?'),
    '<p>'+(localPlayer?t('将清空这台设备的离线收藏和拆卡记录，库存与限量编号从头开始。','This clears your offline cards and opening history on this device and starts fresh stock and serial numbers.'):t('将清空当前玩家所有产品的收藏和拆卡记录，库存与限量编号从头开始。','This clears your cards and opening history across all products and starts fresh stock and serial numbers.'))+'</p>'+
    '<div class="actions"><button class="ghost" data-keep>'+t('继续当前存档','Keep playing')+'</button><button class="btn" data-restart-confirm>'+t('确认重开','Start over')+'</button></div>',trigger);
  bind('[data-keep]',()=>modal.close(),modal);
  $('[data-keep]',modal).focus();
  bind('[data-restart-confirm]',async button=>{
    if(button.disabled)return;
    button.disabled=true;
    try{await store.restart(sessionKey,generation);tell(t('已重新开始，可以选择第一盒。','Ready to start. Choose your first box.'))}
    finally{button.disabled=false}
  },modal);
}
window.addEventListener('studio-restarted',()=>{
  reviews.clear();
  for(const key of Object.keys(sessionStorage))if(key.startsWith('studio.iphone.review.'))sessionStorage.removeItem(key);
  activeFilter='all';collectionParams={};collectionPage=0;
  go('home');
});
function home(){const r=recent().find(x=>!done(x));const all=Object.values(products),chosen=all.filter(p=>activeFilter==='all'||activeFilter===p.id||(activeFilter==='wtt'&&p.id==='ittf'));
chrome('<div class="intro"><div><h1>'+(localPlayer?t('离线抽卡模拟器','Pack Studio Offline'):t('抽卡模拟器','Pack Studio'))+'</h1><p>'+(localPlayer?t('已可离线拆卡，收藏保存在本机。','Ready to play offline. Your collection is saved on this device.'):t('选一款球星卡，从第一包开始收藏。','Choose a collection and open your first pack.'))+'</p></div><div class="catalog-tools">'+(portable?'':localPlayer?'<a class="ghost" href="#offline-download">'+t('离线素材','Offline files')+'</a>':'<a class="ghost" href="/?offline=1">'+t('手机离线版','Play offline')+'</a>')+'<button class="ghost restart-control" data-restart><svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/></svg>'+t('一键重开','Start over')+'</button></div></div>'+(r?'<div class="resume"><div><b>'+t('继续上次','Continue opening')+'</b><p>'+esc(pn(products[r.product]||{name:r.product,english:r.product}))+' · '+esc(fmtOf(r).name)+' · '+cardCount(r)+' '+t('张已揭晓','revealed')+'</p></div><button class="btn" data-resume>'+t('继续拆卡','Resume')+'</button></div>':'')+'<div class="section-head"><h2>'+t('产品画册','Product catalog')+'</h2><div class="filterbar">'+[['all',t('全部','All')],['wtt',t('乒乓球','Table tennis')],['nba',t('篮球','Basketball')]].map(([v,k])=>'<button data-filter="'+v+'" aria-pressed="'+(activeFilter===v)+'">'+k+'</button>').join('')+'</div></div><div class="product-grid">'+chosen.map(p=>'<button class="product-tile" data-product="'+esc(p.id)+'">'+poster(p)+'<div class="tile-foot"><div><h2>'+esc(pn(p))+'</h2><p>'+esc(p.id==='wtt'?t('星图系列 · 6 张／包 · 10 包／盒','Atlas Series · 6 cards/pack · 10 packs/box'):p.id==='ittf'?t('百周年纪念版 · 4 张／包 · 5 包／盒','Centennial Edition · 4 cards/pack · 5 packs/box'):p.id==='nba'?t('2026–27 赛季 · 3 种盒型','2026–27 season · 3 box formats'):p.line)+'</p></div><span class="open-icon">'+ico('next')+'</span></div></button>').join('')+'</div><div class="review-strip"><div class="review-label">'+ico('stack')+'<div><strong>'+t('固定样包回放','Fixed pack replay')+'</strong><p>'+t('用同一个 Hobby 样包体验手持与铺牌。','Try both modes with the same Hobby pack.')+'</p></div></div><a href="#review" class="ghost">'+t('进入回放','Open replay')+'</a></div>');bind('[data-filter]',el=>{activeFilter=el.dataset.filter;home()});bind('[data-product]',el=>go('product/'+encodeURIComponent(el.dataset.product)));bind('[data-resume]',()=>continueRun(r));bind('[data-restart]',restartDialog)}
async function allocate(p,f,kind,button,newBatch=false){if(allocating)return;allocating=true;const old=button?.textContent;if(button){button.disabled=true;button.textContent=t('正在封装…','Preparing…')}try{if(!store)throw Error(t('存档正在连接，请稍候。','Connecting to storage.'));const r=await store.allocate({product:p,format:f.includes('~')?f.split('~')[1]:f,kind,newBatch});go(urlRun(r,0,0,kind==='case'?'case':'box'))}finally{allocating=false;if(button?.isConnected){button.disabled=false;button.textContent=old}}}
function productPage(id,format){const p=products[id];if(!p)return home();format=p.formats.includes(format)?format:p.formats[0];const f=formats[format],bonus=id==='nba'?bonusCount(format):0;chrome('<div class="submain"><a class="backlink" href="#home">'+ico('back')+t('产品画册','Catalog')+'</a><section class="product-detail">'+poster(p,format)+'<div class="product-info"><span class="micro">'+esc(p.line)+'</span><h1>'+esc(pn(p))+'</h1><div class="formatbar">'+p.formats.map(v=>'<button aria-pressed="'+(v===format)+'" data-f="'+esc(v)+'">'+esc(formats[v].name)+'</button>').join('')+'</div><div class="stats"><div><b>'+f.packs+'</b><small>'+(bonus?t('常规包／盒','regular packs/box'):t('包／盒','packs/box'))+'</small></div><div><b>'+f.cards+'</b><small>'+(bonus?t('张／常规包','per regular pack'):t('张／包','cards/pack'))+'</small></div>'+(bonus?'<div><b>'+bonus+' × 5</b><small>'+t('赠包 × 张','bonus packs × cards')+'</small></div>':'')+(f.boxes?'<div><b>'+f.boxes+'</b><small>'+t('盒／箱','boxes/case')+'</small></div>':'')+'</div><p>'+esc(t(...f.desc))+'</p><div class="actions"><button class="btn" data-buy="box">'+ico('box')+t('拆一盒','Open a box')+'</button>'+(f.boxes?'<button class="ghost" data-buy="case">'+t('拆一箱','Open a case')+'</button>':'')+((id==='wtt'||id==='nba'||id==='ittf')?'<a class="ghost" href="#prints/'+id+'">'+ico('grid')+t('看卡面图鉴','Card designs')+'</a>':'')+'</div></div></section><details class="panel" id="data-panel"><summary>'+ico('sheet')+' '+t('卡表与出率','Checklist & odds')+'</summary><div id="checklist"></div></details><details class="panel"><summary>'+t('批次与资料','Batch & sources')+'</summary><p>'+esc(id==='wtt'?t('个人批次含 5,000 箱。单盒与整箱共用库存，每包最多一张带编。','5,000 cases per personal batch. Boxes and cases draw from one inventory. One numbered card maximum per pack.'):id==='nba'?t('按盒型读取已导入出率。编号由个人批次分配，未知总印量显示为未公布。','Each format uses its imported odds. Numbering is personal to each batch. Unknown print runs stay undisclosed.'):id==='ittf'?t('每个个人批次有 5,000 箱，整箱和散盒共用库存。资料定价为 20 元／包、100 元／盒、4,800 元／箱。','Each personal batch has 5,000 cases. Cases and individual boxes share one inventory. Listed prices are ¥20 per pack, ¥100 per box and ¥4,800 per case.'):p.config?.source)+'</p><p class="notice">'+(id==='nba'?t('王鹤棣三款使用提供的卡面原图，亲签保留图中蓝墨。平行外框与限量编号模拟实卡工艺。其余卡面、墨迹和物料采用模拟设计。','The three Dylan Wang designs use supplied card images, including the blue signature. Parallel frames and serial stamps are simulated, as are other card designs, signatures and swatches.')+packageSources(format).map(a=>' <a target="_blank" rel="noopener" href="'+esc(a.source)+'">'+esc(en()?'Packaging source':a.label)+'</a>').join(''):id==='ittf'?t('卡表与出率来自 11 月 5 日版资料。正背面取自印刷稿，卡盒依封套及内盒刀线还原，铝箔袋使用宣传图的正面。','The November 5 checklist and odds sheet supply the collation. Both sides use the supplied print files. The box follows the carton and sleeve dielines. The wrapper front uses the supplied product image.'):t('包装与卡面为模拟设计。','Packaging and card designs are simulated.'))+'</p><div id="stock-info"></div><button class="ghost" data-new-batch>'+t('从独立新批次开一盒','Start a box in a new batch')+'</button></details></div>');bind('[data-f]',e=>go('product/'+encodeURIComponent(id)+'/'+encodeURIComponent(e.dataset.f)));bind('[data-buy]',e=>allocate(id,format,e.dataset.buy,e));bind('[data-new-batch]',e=>{dialog(t('开启独立新批次','Start a new batch'),'<p>'+t('新批次有独立库存和编号，现有进度与收藏可在记录中继续查看。','The new batch has its own stock and numbering. Existing progress remains in your history.')+'</p><div class="actions"><button class="btn" data-yes>'+t('新批次拆一盒','Open first box')+'</button></div>',e);bind('[data-yes]',async b=>{await allocate(id,format,'box',b,true);modal.close()},modal)});const el=$('#data-panel');el.ontoggle=async()=>{if(el.open&&!el.dataset.loaded){el.dataset.loaded='1';try{const {mountChecklist}=await import('./checklist.js');await mountChecklist($('#checklist'),id,format,p.config)}catch(error){$('#checklist').textContent=error.message;delete el.dataset.loaded}}};const batch=(store?.state.batches||[]).find(x=>x.product===id&&(id!=='wtt'||x.version===wttVersion)),stock=batch?.stock?.[format];if(id==='wtt'||id==='ittf'){const rest=(id==='ittf'?240000:100000)-(stock?.next||0),loose=stock?.remaining||0;$('#stock-info').textContent=t('可用整箱 ','Whole cases ')+Math.floor(rest/f.boxes)+t(' · 已拆散箱中剩余 ',' · loose boxes ')+loose+t(' 盒','')}}
function detail(c,p,position,info,trigger){const fromPrintedBack=p==='ittf'&&trigger?.matches('.ittf-back-proof [data-print-sample]');if(p==='nba')c=displayFlagshipCard(c);const optics=p==='nba'?flagshipMark(flagshipRank(c)):null;const titleName=en()?(c.nameEn||c.name):(c.name||c.nameEn);const supplied=p==='nba'&&dylanPlate(c);const facts=[[t('卡种','Series'),en()?c.seriesEn:c.series],[t('版本','Parallel'),(en()?c.parallelEn:c.parallel)||c.parallel||t('原版','Original')],[t('编号','Serial'),c.serial],[t('卡背档位','Card-back tier'),optics?optics.symbol+' · '+t(optics.zh,optics.en):tiers()[c.tier-1]],[t('组合属性','Team card'),c.teamCombo?'TEAM':''],[t('盒型出率','Format odds'),packOddsDescription(c,p)],[t('来源','Location'),info],[t('卡面资料','Artwork'),p==='ittf'?t('产品原始正背面印刷稿','Original front and back print files'):supplied?(supplied==='auto'?t('提供的原图及图中蓝墨签字','Supplied card image and the blue autograph shown on it'):t('提供的卡面原图','Supplied card image')):(c.image?c.source:t('模拟卡面','Simulated artwork'))+(hasWangInk(c)?t(' · 签迹取自实卡',' · ink from a photographed card'):['ink','autograph','foil-signature'].includes(c.material)?t(' · 模拟墨迹',' · simulated lettering'):'')]];if(p==='ittf'){facts.unshift([t('卡号','Card number'),c.number]);if(c.results)facts.push([t('卡表收录战绩','Tournament results as listed'),c.results.split(/\r?\n/).filter(Boolean).join(' · ')])}if(p==='nba'&&c.number==='RPS-CW'&&c.variant==='ROOKIE PHOTO SHOOT AUTOGRAPHS RED')facts.push([t('笔色依据','Ink reference'),t('参考样卡 1/5 使用红笔。所列出率适用于该平行版全部合资格球员，红墨与指定球员的独立出率未公布。','The 1/5 reference card is signed in red. Published odds cover all eligible players in this parallel. Separate odds for the ink color or player are undisclosed.')]);const inkCredit=hasWangInk(c)?'<p class="notice">'+t('签迹取自奇卡 Infinity 的 05/10 实卡照片。','Signature from the photographed QICA Infinity 05/10 card.')+' <a href="'+wangSource+'" target="_blank" rel="noopener">'+t('查看实卡','View source card')+'</a></p>':'';const creditParams=new URLSearchParams();if(localPlayer)creditParams.set('offline','1');if(p==='nba')creditParams.set('series',c.seriesEn||'');const credit=p==='nba'||p==='wtt'?'<a class="credit-link" href="/pack-studio-iphone/assets/'+p+'-print/credits.html'+(creditParams.size?'?'+esc(creditParams.toString()):'')+'" target="_blank" rel="noopener">'+t('卡面美术与工艺','Card artwork & finishes')+' ↗</a>':'';dialog(titleName,'<div class="inspect-layout"><div class="inspect-art"><div class="detailface">'+face(c,p,fromPrintedBack)+'</div>'+cardInformation(c,p,{showOdds:true})+'<div class="actions detailbtns"><button class="ghost" data-turn>'+t('看卡背','View back')+'</button><button class="ghost" data-relight>'+ico('spark')+t('试光','Tilt in light')+'</button>'+(c.serial?'<button class="ghost" data-stamp-inspect aria-pressed="false">'+ico('loupe')+t('放大编号','Zoom stamp')+'</button>':'')+'</div></div><div class="inspect-data"><dl class="facts">'+facts.filter(x=>x[1]).map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl>'+inkCredit+credit+'</div></div>',trigger);modal.classList.add('inspection');const holder=$('.detailface',modal);
if(p==='nba')void import('./engine/nba/name-sources.mjs').then(m=>m.readNameSources()).then(sourceForName=>{if(!holder.isConnected)return;const list=$('.facts',modal);for(const player of String(c.nameEn||'').split(' / ')){const src=sourceForName(player);const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=t('姓名资料','Name source');dd.textContent=player+' · '+(src.status==='official'?t('官方中文译名','Official translation'):src.status==='conventional'?t('通行译名','Published translation'):t('原文姓名','Original name'));if(/^https?:\/\//.test(src.url)){const a=document.createElement('a');a.href=src.url;a.target='_blank';a.rel='noopener';a.textContent=t(' 查看出处',' Source');dd.append(a)}list.append(dt,dd)}}).catch(()=>{});mountInspection(holder,c,p)}
function mountInspection(holder,c,p){
 let back=false,turning=false,frame=0,play=0;
 const reduce=matchMedia('(prefers-reduced-motion:reduce)');
 const zoomButton=$('[data-stamp-inspect]',modal),turnButton=$('[data-turn]',modal);
 let revealTimer,cancelCupLoad;
 function selectSide(showBack){
   back=showBack;
   turnButton.textContent=back?t('看正面','View front'):t('看卡背','View back');
   if(zoomButton)zoomButton.hidden=back;
 }
 function frontLight(){
   clearTimeout(revealTimer);holder.classList.remove('revealing');
   if(back||reduce.matches)return;
   holder.classList.add('revealing');
   revealTimer=setTimeout(()=>holder.classList.remove('revealing'),1250);
 }
 if(!holder.firstElementChild.classList.contains('reverse'))frontLight();
 function fitStamp(){
   if(!holder.classList.contains('magnified'))return;
   const card=holder.firstElementChild,stamp=card.querySelector('.foil-serial');if(!stamp)return;
   const cw=card.offsetWidth,ch=card.offsetHeight,w=holder.clientWidth,h=holder.clientHeight;
   const zoom=Math.max(w/cw,h/ch,Math.min(5,w*.57/Math.max(1,stamp.offsetWidth)));
   const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
   let sx=0,sy=0;
   for(let node=stamp;node&&node!==card;node=node.offsetParent){sx+=node.offsetLeft;sy+=node.offsetTop;}
   card.style.setProperty('--mag',zoom);
   card.style.setProperty('--mx',clamp(w/2-(sx+stamp.offsetWidth/2)*zoom,w-cw*zoom,0)+'px');
   card.style.setProperty('--my',clamp(h/2-(sy+stamp.offsetHeight/2)*zoom,h-ch*zoom,0)+'px');
 }
 function closeZoom(){holder.classList.remove('magnified');zoomButton?.setAttribute('aria-pressed','false');if(zoomButton)zoomButton.lastChild.textContent=t('放大编号','Zoom stamp')}
 if(zoomButton)zoomButton.onclick=()=>{clearGeometry();if(holder.classList.contains('magnified')){closeZoom();return}holder.classList.add('magnified');zoomButton.setAttribute('aria-pressed','true');zoomButton.lastChild.textContent=t('查看全卡','Full card');fitStamp()};
 let geometry,clientX,clientY,stillTimer;
 function clearGeometry(){geometry=null}
 const resize=new ResizeObserver(()=>{clearGeometry();fitStamp()});resize.observe(holder);
 // The card tilts inside a stationary mount. Keep its untransformed bounds
 // for the gesture, including a stationary mouse after scrolling the dialog.
 const boundsEvents=new AbortController();
 const listen={passive:true,signal:boundsEvents.signal};
 document.addEventListener('scroll',clearGeometry,{...listen,capture:true});
 window.addEventListener('resize',clearGeometry,listen);
 window.visualViewport?.addEventListener('resize',clearGeometry,listen);
 window.visualViewport?.addEventListener('scroll',clearGeometry,listen);
 function paint(x,y){
   holder.toggleAttribute('data-inspecting',true);
   holder.style.setProperty('--foil-x',x.toFixed(4));
   holder.style.setProperty('--foil-y',y.toFixed(4));
 }
 function reset(){
   clearTimeout(stillTimer);
   cancelAnimationFrame(frame);cancelAnimationFrame(play);
   frame=0;play=0;clearGeometry();
   holder.removeAttribute('data-inspecting');
   holder.style.removeProperty('--foil-x');
   holder.style.removeProperty('--foil-y');
 }
 function drawPointer(){
   frame=0;
   if(!geometry){
     const rect=holder.getBoundingClientRect(),card=holder.firstElementChild;
     const zoomed=holder.classList.contains('magnified');
     geometry={cx:rect.left+rect.width/2,cy:rect.top+rect.height/2,
       width:zoomed?rect.width:card.offsetWidth,height:zoomed?rect.height:card.offsetHeight};
   }
   const {cx,cy,width,height}=geometry;
   if(!width||!height)return;
   const axis=(value,center,size)=>Math.max(-1,Math.min(1,(value-center)*2/size));
   paint(axis(clientX,cx,width),axis(clientY,cy,height));
 }
 function aim(e){
   if(turning||!e.isPrimary||(e.pointerType!=='mouse'&&!holder.hasPointerCapture(e.pointerId)))return;
   cancelAnimationFrame(play);clearTimeout(stillTimer);
   clientX=e.clientX;clientY=e.clientY;
   if(!frame)frame=requestAnimationFrame(drawPointer);
 }
 function turnCup(){
   if(turning){cancelCupLoad?.();return}
   const outgoing=holder.firstElementChild;
   const wasBack=outgoing.classList.contains('reverse');
   if(wasBack===back)return;
   turning=true;
   const toBack=back;
   // Keep the readable print in place until its replacement has decoded.
   holder.insertAdjacentHTML('afterbegin',face(c,p,toBack));
   const incoming=holder.firstElementChild;
   incoming.classList.add('cup-arriving');
   outgoing.classList.add('cup-departing');
   holder.classList.add('cup-pair');
   holder.toggleAttribute('data-cup-back',toBack);
   function releasePair(){
     holder.classList.remove('cup-pair','cup-turning');
     holder.removeAttribute('data-cup-back');turning=false;
   }
   function abortLoad(report=false){
     if(cancelCupLoad!==abortLoad)return;
     clearTimeout(loadTimer);cancelCupLoad=null;
     for(const image of incoming.querySelectorAll('img'))if(!image.complete)image.removeAttribute('src');
     incoming.remove();outgoing.classList.remove('cup-departing');
     releasePair();selectSide(wasBack);
     if(report&&holder.isConnected&&modal.open)tell(t('卡图暂未载入，可再次翻面。','The print could not load. Try turning it again.'));
   }
   cancelCupLoad=abortLoad;
   const loadTimer=setTimeout(()=>abortLoad(true),10000);
   const settle=()=>{
     incoming.removeEventListener('animationend',onFinish);
     incoming.removeEventListener('animationcancel',onFinish);
     for(const animation of incoming.getAnimations()){
       if(animation.animationName==='cup-turn')animation.cancel();
     }
     outgoing.remove();incoming.classList.remove('cup-arriving');
     releasePair();
     if(holder.isConnected&&modal.open){frontLight();turnCup()}
   };
   const onFinish=e=>{
     if(e.target===incoming&&e.animationName==='cup-turn')settle();
   };
   Promise.all([...incoming.querySelectorAll('img')].map(image=>image.decode())).then(()=>{
     if(cancelCupLoad!==abortLoad)return;
     if(!holder.isConnected||!modal.open){abortLoad();return}
     clearTimeout(loadTimer);cancelCupLoad=null;
     if(reduce.matches){settle();return}
     incoming.addEventListener('animationend',onFinish);
     incoming.addEventListener('animationcancel',onFinish);
     holder.classList.add('cup-turning');
   },()=>abortLoad(true));
 }
 if(p==='ittf')turnCup();
 bind('[data-turn]',()=>{
   reset();closeZoom();selectSide(!back);
   if(p==='ittf'){turnCup();return}
   holder.innerHTML=face(c,p,back);frontLight();
   if(!reduce.matches){
     const timing={duration:295,easing:'cubic-bezier(.18,.75,.22,1)'};
     holder.firstElementChild.animate([{transform:'perspective(800px) rotateY(-72deg)'},
       {transform:'perspective(800px) rotateY(0deg)'}],timing);
     holder.querySelector('.dylan-reflection')?.animate([{'--dylan-turn-x':'-1.3'},{'--dylan-turn-x':'0'}],timing);
   }
 },modal);
 bind('[data-relight]',()=>{
   reset();
   if(reduce.matches){
     paint(.65,-.4);stillTimer=setTimeout(reset,900);return;
   }
   const start=performance.now();
   const sweep=now=>{
     if(!holder.isConnected||!modal.open)return;
     const u=Math.min(1,(now-start)/1800);
     if(u>=1){reset();return}
     const ramp=Math.min(1,u*6,(1-u)*6);
     const gain=ramp*ramp*(3-2*ramp),angle=(u-.12)*2*Math.PI;
     paint(.95*gain*Math.sin(angle),.84*gain*Math.cos(angle));
     play=requestAnimationFrame(sweep);
   };
   play=requestAnimationFrame(sweep);
 },modal);
 holder.onpointerdown=e=>{if(!e.isPrimary||e.button!==0)return;clearGeometry();holder.setPointerCapture(e.pointerId);aim(e)};
 holder.onpointermove=aim;
 holder.onpointerup=holder.onpointercancel=holder.onlostpointercapture=reset;
 holder.onpointerleave=e=>{if(!holder.hasPointerCapture(e.pointerId))reset()};
 function onClose(){
   if(holder.isConnected&&modal.open)return;
   cancelCupLoad?.();clearTimeout(revealTimer);reset();resize.disconnect();
   boundsEvents.abort();
   modal.removeEventListener('close',onClose);
 }
 modal.addEventListener('close',onClose);
}
function sourceLine(r,b,p,i,order){if(isSilver(r,p))return t('第 ','Box ')+(b+1)+t(' 盒 · 赠送银包 ',' · Silver Pack ')+(p-regularPacks(r)+1)+t(' · 原卡位 ',' · position ')+(i+1)+(order!=null?t(' · 第 ',' · revealed #')+(order+1)+t(' 张揭晓',''):'');return (r.kind==='case'?t('本箱第 ','Case box ')+(b+1)+t(' 盒 · ',' · '):'')+t('第 ','Pack ')+(p+1)+t(' 包 · 原卡位 ',' · position ')+(i+1)+(order!=null?t(' · 第 ',' · revealed #')+(order+1)+t(' 张揭晓',''):'')}
async function makeReview(key,mode,routeKey=screenKey){
  const opening=key==='opening',flagship=key==='flagship-backs',backs=key==='backs'||flagship||key==='wtt-spread';
  const hobby=opening||flagship||['hobby','ten'].includes(key),gallery=key==='backs'||key==='five';
  const product=hobby?'nba':'wtt',file=flagship?'light-gallery':hobby?'hobby-replay':gallery?'gallery':['wtt-print','wtt-spread'].includes(key)?'wtt-print-replay':'wtt-replay';
  const response=await fetch('/pack-studio-iphone/engine/'+product+'/'+file+'.json');
  if(!response.ok)throw Error(t('样包读取失败。','Could not load the replay.'));
  const payload=await response.json();if(routeKey!==screenKey)return;
  const sourceCards=gallery?payload.tiers:key==='ten'?payload.cards.filter(c=>c.tier===1).slice(0,10):Array.isArray(payload)?payload:payload.cards;
  const cards=product==='nba'?sourceCards.map(displayFlagshipCard):sourceCards;
  const id='review-'+crypto.randomUUID(),updated=Date.now();
  const r={id,product,format:hobby?'hobby':'atlas',version:'review',kind:opening?'case':'box',
    cardsPerPack:cards.length,packsPerBox:1,boxCount:1,packs:{},cards,updated,review:true,mode:opening?'hand':backs?'table':mode,key};
  if(backs)r.packs['0/0']={mode:'table',order:[],current:null,updated};
  reviews.set(id,r);persistReview(r);
  go(urlRun(r,0,0,opening?'case':backs?'play':'sealed'));
}
function persistReview(r){sessionStorage.setItem('studio.iphone.review.'+r.id,JSON.stringify(r))}
function recoverReview(id){if(id?.startsWith('review-')&&!reviews.has(id)){try{const r=JSON.parse(sessionStorage.getItem('studio.iphone.review.'+id));if(r){if(r.product==='nba')r.cards=r.cards.map(displayFlagshipCard);reviews.set(id,r)}}catch{}}}
async function reviewsPage(){chrome('<div class="submain"><a class="backlink" href="#home">'+ico('back')+t('产品画册','Catalog')+'</a><div class="intro"><div><h1>'+t('固定样包回放','Replay lab')+'</h1><p>'+t('回放可重复体验，独立于个人库存和收藏。','Replay as often as you like. Replay cards are separate from your inventory and collection.')+'</p></div></div><div class="actions"><a class="btn" href="#review/opening">'+t('从外箱开始拆 Hobby','Unseal a Hobby case')+'</a><a class="ghost" href="#review/backs">'+t('WTT 五档卡背','Five WTT card backs')+'</a><a class="ghost" href="#review/flagship-backs">'+t('Flagship 九档卡背','Nine Flagship card backs')+'</a><a class="ghost" href="#review/blue-sand">'+t('看蓝色砂闪','Blue Sandglitter')+'</a><a class="ghost" href="#review/wang-ink">'+t('王楚钦 · 蓝墨签迹','Wang Chuqin · blue ink')+'</a><a class="ghost" href="#review/foil-ink">'+t('看烫金印签','Gold foil facsimile')+'</a><a class="ghost" href="#review/red-ink">'+t('看红墨亲签','Red-ink autograph')+'</a><a class="ghost" href="#review/kings">All Kings</a><a class="ghost" href="#review/chrome">'+t('银包 Chrome 折射','Silver Pack Chrome')+'</a><a class="ghost" href="#review/shimmer">'+t('Shimmer 工艺试样','Shimmer finish study')+'</a></div><div class="section-list">'+[['hobby','Hobby · 12 '+t('张','cards'),t('第 7 位固定为同一张编号亲签，慢推第 6 张可预览稀有卡背。','Slide position 6 aside to see the rare back; tap position 7 to reveal the autograph.')],['wtt','WTT · '+t('青瓷样包','Celadon pack'),t('查看四角箔光预告和青瓷画布。','Reveal the celadon canvas after its foil-edged back.')],['wtt-print','WTT · '+t('印签样包','Facsimile pack'),t('揭开印签卡，倾斜卡面可见金箔沿笔画反光。','Reveal the facsimile and tilt the card to catch the gold leaf along each pen stroke.')]].map(([k,n,d])=>'<section class="reviewcard"><h3>'+n+'</h3><p>'+d+'</p><div class="actions"><button class="btn" data-review="'+k+'" data-mode="hand">'+ico('stack')+t('手持回放','Stack replay')+'</button><button class="ghost" data-review="'+k+'" data-mode="table">'+ico('grid')+t('桌面回放','Table replay')+'</button></div>'+(k==='hobby'?'<a class="material-link" href="#review/foil">'+t('欣赏 2/50 烫金编号','Inspect the 2/50 foil stamp')+' ↗</a>':k==='wtt'?'<a class="material-link" href="#review/celadon">'+t('欣赏粉青画布','Inspect the pale celadon canvas')+' ↗</a> <a class="material-link" href="#review/celadon-199">'+t('欣赏梅子青 /199','Inspect the deep celadon /199')+' ↗</a>':'')+'</section>').join('')+'</div><section class="panel"><h3>'+t('五档卡背与材质','Five visual tiers')+'</h3><card-waterfall class="tierline material-gallery">'+tiers().map((k,i)=>'<button data-demo="'+i+'"><span class="sample-print"></span><b>'+tags(i+1)+'</b></button>').join('')+'</card-waterfall><div class="actions"><button class="ghost" data-demo="celadonPhoto">'+t('王楚钦 · 青瓷珍藏','Wang Chuqin · Celadon')+'</button><button class="ghost" data-demo="landscapeBaseParallel">'+t('双打 BASE 平行','Doubles BASE parallel')+'</button><button class="ghost" data-demo="dimensional">'+t('立体视界','Dimensional Views')+'</button></div><div class="actions"><button class="ghost" data-review="five" data-mode="hand">'+t('五档连续演示','Replay five tiers')+'</button><button class="ghost" data-review="ten" data-mode="hand">'+t('普通卡十连拨','Ten BASE cards')+'</button><a class="ghost" href="#blind">'+t('卡背辨识测试','Card back test')+'</a></div></section></div>');bind('[data-review]',b=>makeReview(b.dataset.review,b.dataset.mode));bind('[data-demo]',async b=>{const g=await fetch('/pack-studio-iphone/engine/wtt/gallery.json').then(r=>r.json());const k=b.dataset.demo;
 let c=g[k]||g.tiers[Number(k)];
 if(k==='celadonPhoto'){const {checklist}=await import('./engine/wtt/index.mjs');const master=checklist.find(row=>row.code==='CE-001');c={...master,material:'celadon',tier:4}}
 detail(c,'wtt',0,t('固定材质样卡','Material sample'),b)});const gallery=$('.material-gallery'),data=await fetch('/pack-studio-iphone/engine/wtt/gallery.json').then(r=>r.json());if(gallery.isConnected)nodes('.sample-print',gallery).forEach((el,i)=>{el.innerHTML=face(data.tiers[i],'wtt')})}


async function play(id,b,p,requested,key){recoverReview(id);const r=getRun(id);if(!r){if(!store)return;throw Error(t('找不到这次开盒记录。','Opening not found.'))}const fmt={...fmtOf(r),packs:r.packsPerBox,cards:cardSlots(r,p),boxes:r.boxesPerCase||fmtOf(r).boxes};if(!Number.isInteger(b)||!Number.isInteger(p)||b<0||p<0||b>=r.boxCount||p>=fmt.packs)throw Error(t('无效的盒包位置。','Invalid pack position.'));const pos=b+'/'+p,old=r.packs[pos],phase=old?'play':r.format==='hanger'?'sealed':(['case','box','sealed'].includes(requested)?requested:'sealed');document.body.classList.add('in-stage');app.innerHTML='<main id="stage" aria-label="'+t('拆卡台','Opening table')+'"><p class="loadingstage">'+t('正在取出这包卡…','Preparing your pack…')+'</p></main>';
const [{mountStage},cards]=await Promise.all([import('./stage.js'),r.review?Promise.resolve(r.cards):store.box(r.id,b).then(box=>box[p])]);if(key!==screenKey)return;
const setReviewPack=value=>{r.packs[pos]=value;r.updated=Date.now();persistReview(r);return value};
if(!r.review&&store.checkpoint&&!(r.cursor?.box===b&&r.cursor?.pack===p&&r.cursor?.phase===phase))void store.checkpoint(r.id,b,p,phase).catch(()=>{});let opening=r.packs[pos],mode=r.mode||localStorage.getItem('studio.iphone.mode.'+r.product)||'hand';
function recordCard(action,position){
  if(!r.review){
    if(action==='bulk')return store.revealOrdinary(r.id,b,p);
    return action==='hold'?store.hold(r.id,b,p,position):store.reveal(r.id,b,p,position);
  }
  const event=action==='bulk'?{action,positions:ordinarySlots(cards,r.product)}:{action,position};
  return setReviewPack({...advancePack(r.packs[pos],event,cards.length),updated:Date.now()});
}
const navPhase=q=>{
  if(q==='play')return;
  history.replaceState(null,'','#'+urlRun(r,b,p,q));
  if(!r.review&&store.checkpoint)void store.checkpoint(r.id,b,p,q).catch(()=>{});
};
const regular=regularPacks(r),silver=isSilver(r,p),hasGifts=regular<r.packsPerBox;
const unfinished=(index)=>index!==p && (r.packs[b+'/'+index]?.order.length||0)<cardSlots(r,index);
const incomplete=(from,to)=>Array.from({length:to-from},(_,i)=>i+from).find(unfinished);
const switchTo=hasGifts?(silver?incomplete(0,regular):incomplete(regular,r.packsPerBox)):undefined;
const nextPack=()=>remainingInBox(getRun(id)||r,b,p);
const packLabel=index=>isSilver(r,index)?t('赠送银包 ','Silver Pack ')+(index-regular+1)+' / '+(r.packsPerBox-regular):t('第 ','Pack ')+(index+1)+' / '+regular+t(' 包','');
const toPack=i=>go(urlRun(r,b,i,r.packs[b+'/'+i]?'play':'sealed'));
const onComplete=()=>{if(r.review)return go('summary/'+id+'/pack/'+b+'/'+p);const i=nextPack();if(i===undefined)return go('summary/'+id+'/box/'+b);toPack(i)};
releaseStage=mountStage({root:$('#stage'),run:{...r,replay:!!r.review},fmt,boxIndex:b,packIndex:p,cards,unitFormat:silver?'silver':r.format,packTitle:hasGifts?packLabel(p):'',switchPack:switchTo===undefined?null:{label:silver?t('回常规包','Regular packs'):t('拆随盒银包','Open bonus pack'),action:()=>toPack(switchTo)},afterLabel:hasGifts?()=>{const i=nextPack();return i===undefined?t('查看本盒','Box result'):isSilver(r,i)?t('拆赠送银包','Open bonus pack'):t('继续常规包','Regular packs')}:null,pack:opening,phase,mode,onPhase:navPhase,onMode:m=>{mode=m;if(r.review){r.mode=m;persistReview(r)}else localStorage.setItem('studio.iphone.mode.'+r.product,m)},open:async m=>{const next=r.review?setReviewPack(r.packs[pos]||{...initialPack(m,cards[0],r.product),updated:Date.now()}):await store.open(r.id,b,p,m);if(key!==screenKey)return next;history.replaceState(null,'','#'+urlRun(r,b,p,'play'));if(!r.review&&store.checkpoint)void store.checkpoint(r.id,b,p,'play').catch(()=>{});return next},onReveal:i=>recordCard('reveal',i),onHold:i=>recordCard('hold',i),onBulk:()=>recordCard('bulk'),onNext:onComplete,onBack:()=>go(r.review?'review':'product/'+encodeURIComponent(r.product)+'/'+encodeURIComponent(r.format)),onSummary:()=>go('summary/'+id+'/pack/'+b+'/'+p),onDetails:(c,i,button)=>detail(c,r.product,i,sourceLine(r,b,p,i,r.packs[pos]?.order.indexOf(i)),button),sound:localStorage.getItem('studio.sound')==='1',toggleSound:value=>{const v=typeof value==='boolean'?value:localStorage.getItem('studio.sound')!=='1';localStorage.setItem('studio.sound',v?'1':'0');return v}});
}
async function revealed(runList,scope={}){const rows=[];for(const r of runList){const cache=new Map();for(const [k,pk] of Object.entries(r.packs||{})){const [b,p]=k.split('/').map(Number);if(scope.b!=null&&scope.b!==b||scope.p!=null&&scope.p!==p||!pk.order.length)continue;if(!cache.has(b))cache.set(b,r.review?[r.cards]:await store.box(r.id,b));const cards=cache.get(b)[p];pk.order.forEach((i,n)=>{if(cards?.[i])rows.push({c:cards[i],i,b,p,n,r,date:pk.updated})})}}return rows}
const designKey=x=>[x.r.product,x.r.version,x.c.catalogId||x.c.id,x.c.parallel].join('|');
function sorted(rows,sort){const list=[...rows];if(sort==='pos')list.sort((a,b)=>a.b-b.b||a.p-b.p||a.i-b.i);if(sort==='tier')list.sort((a,b)=>b.c.tier-a.c.tier||+!!b.c.serial-+!!a.c.serial);if(sort==='serial')list.sort((a,b)=>(parseInt(a.c.serial?.split('/')[1])||Infinity)-(parseInt(b.c.serial?.split('/')[1])||Infinity));if(sort==='odds')list.sort((a,b)=>(b.c.oddsDenominator||b.c.denominator||0)-(a.c.oddsDenominator||a.c.denominator||0));return list}
function resultPackName(run,pack){
  return isSilver(run,pack)
    ? t('赠包 '+(pack-regularPacks(run)+1),'Silver pack '+(pack-regularPacks(run)+1))
    : t('第 '+(pack+1)+' 包','Pack '+(pack+1));
}

function resultItems(items,level){
  return items.map(({c,r,b,p,i},index)=>{
    const location=[
      level==='case'?t('第 '+(b+1)+' 盒','Box '+(b+1)):'',
      level!=='pack'?resultPackName(r,p):'',
      t('卡位 '+(i+1),'Slot '+(i+1))
    ].filter(Boolean).join(' · ');
    const meta=[c.number,c.serial].filter(Boolean).map(esc).join(' · ');
    return '<button type="button" data-colcard="'+index+'" class="result-card">'+
      '<span class="result-print">'+face(c,r.product)+'</span>'+
      '<span class="result-caption">'+cardInformation(c,r.product)+
      (meta?'<span class="result-code">'+meta+'</span>':'')+
      '<span class="result-origin">'+esc(location)+'</span></span></button>';
  }).join('');
}

function grid(where,rows,page,duplicates){
  const pages=Math.max(1,Math.ceil(rows.length/pageRows));
  page=Math.max(0,Math.min(page,pages-1));
  const items=rows.slice(page*pageRows,page*pageRows+pageRows);
  const level=where.dataset.resultLevel;
  const cards=level?resultItems(items,level):items.map((x,i)=>'<button data-colcard="'+i+'">'+face(x.c,x.r.product)+cardInformation(x.c,x.r.product)+'<small>'+[x.c.serial,duplicates?(duplicates.get(designKey(x))>1?'×'+duplicates.get(designKey(x)):t('新收集','New')):''].filter(Boolean).map(esc).join(' · ')+'</small></button>').join('');
  where.innerHTML='<card-waterfall class="'+(level?'result-shelf':'collectgrid')+'">'+cards+'</card-waterfall>'+
    (items.length?'':'<div class="empty">'+t('还没有符合条件的已揭晓卡片。','No revealed cards match.')+'</div>')+
    (pages>1?'<div class="pagebar"><button class="ghost" data-prev '+(!page?'disabled':'')+'>'+t('上一页','Previous')+'</button><span>'+(page+1)+' / '+pages+'</span><button class="ghost" data-next '+(page+1===pages?'disabled':'')+'>'+t('下一页','Next')+'</button></div>':'');
  bind('[data-colcard]',button=>{
    const x=items[Number(button.dataset.colcard)];
    detail(x.c,x.r.product,x.i,sourceLine(x.r,x.b,x.p,x.i,x.n)+' · '+t('批次 ','Batch ')+(x.r.batch||t('回放','replay')).slice(-8),button);
  },where);
  const changePage=next=>{
    if(!level)collectionPage=next;
    grid(where,rows,next,duplicates);
    if(level)where.scrollIntoView({block:'start'});
  };
  bind('[data-prev]',()=>changePage(page-1),where);bind('[data-next]',()=>changePage(page+1),where);
}
const sortOpts=()=>[['tier',t('按档位','Visual tier')],['serial',t('按限编上限','Serial cap')],['odds',t('按出率','Pack odds')],['pos',t('按原卡位','Original position')]].map(([v,l])=>'<option value="'+v+'">'+l+'</option>').join('');
async function summary(id,type,b,p,key){
  recoverReview(id);
  const r=getRun(id);if(!r)throw Error('Opening not found');
  const isPack=type==='pack',isBox=type==='box',scope=isPack?{b,p}:isBox?{b}:{};
  const level=isPack?'pack':isBox||r.kind!=='case'?'box':'case';
  const title=level==='pack'?t('本包所得','Pack result'):level==='box'?t('本盒所得','Box result'):t('整箱收藏','Case result');
  const fmt=fmtOf(r),nextBox=isBox&&b+1<r.boxCount;
  const location=[(isPack||isBox)&&r.kind==='case'?t('第 '+(b+1)+' 盒','Box '+(b+1)):'',isPack?resultPackName(r,p):''].filter(Boolean);
  const context=[pn(products[r.product]),fmt.name,...location].map(esc).join(' · ');
  chrome('<div class="submain opening-result"><a class="backlink" href="#'+(r.review?'review':'collection')+'">'+ico('back')+t(r.review?'固定样包':'我的收藏',r.review?'Replay lab':'Collection')+'</a>'+
    '<div class="result-header"><div><h1>'+title+'</h1><p>'+context+'</p></div><div class="actions" id="end-actions"></div></div>'+
    '<div class="filters result-toolbar"><b id="num"></b><select id="sort" aria-label="'+t('排序','Sort')+'">'+sortOpts()+'</select></div>'+
    '<div id="cards" data-result-level="'+level+'"></div></div>','collection');
const actions=$('#end-actions');if(r.review)actions.innerHTML='<button class="btn" data-retest>'+t('同包再回放','Replay same pack')+'</button><a class="ghost" href="#review">'+t('返回样包','Replay lab')+'</a>';else if(isPack){const finished=(r.packs[b+'/'+p]?.order?.length||0)>=cardSlots(r,p),next=remainingInBox(r,b,p);actions.innerHTML='<button class="btn" data-cont>'+(!finished?t('回到本包','Resume pack'):next===undefined?t('查看本盒','Box result'):isSilver(r,next)?t('拆赠送银包','Open bonus pack'):t('拆下一包','Next pack'))+'</button>';bind('[data-cont]',()=>go(!finished?urlRun(r,b,p,'play'):next===undefined?'summary/'+id+'/box/'+b:urlRun(r,b,next,r.packs[b+'/'+next]?'play':'sealed')),actions)}else if(nextBox){actions.innerHTML='<button class="btn" data-nextbox>'+t('拆本箱下一盒','Next box in this case')+'</button>';bind('[data-nextbox]',()=>go(urlRun(r,b+1,0,'box')),actions)}else if(r.product==='nba'&&!products.nba.formats.includes(r.format)){
 actions.innerHTML='<a class="btn" href="#product/nba">'+t('选择现行盒型','Choose a current format')+'</a>'+(isBox&&r.kind==='case'?'<a class="ghost" href="#summary/'+encodeURIComponent(id)+'/all">'+t('查看整箱','Whole case')+'</a>':'');
}else{actions.innerHTML='<button class="btn" data-again>'+t(r.kind==='case'?'再拆一箱':'再拆一盒',r.kind==='case'?'Open another case':'Open another box')+'</button>'+(isBox&&r.kind==='case'?'<button class="ghost" data-all>'+t('查看整箱','Whole case')+'</button>':'');bind('[data-again]',el=>allocate(r.product,r.format,r.kind,el),actions);bind('[data-all]',()=>go('summary/'+id+'/all'),actions)}bind('[data-retest]',()=>makeReview(r.key,r.packs['0/0']?.mode==='hand'?'table':'hand'),actions);
const rows=await revealed([r],scope);if(screenKey!==key)return;$('#num').textContent=rows.length+' '+t('张已揭晓','revealed');const paint=()=>grid($('#cards'),sorted(rows,$('#sort').value),0);$('#sort').onchange=paint;paint()}
async function collection(key,tab){const runs=recent(),filters=collectionParams;chrome('<div class="intro"><div><h1>'+t('我的收藏','My collection')+'</h1><p>'+t('按原包回看卡片，或从上次的位置继续。','Revisit revealed cards or continue an opening.')+'</p></div></div><div class="section-head"><div class="seg"><button data-tab="cards" aria-pressed="'+(tab!=='records')+'">'+t('卡片','Cards')+'</button><button data-tab="records" aria-pressed="'+(tab==='records')+'">'+t('拆卡记录','Openings')+'</button></div></div><div id="collection-body"></div>','collection');bind('[data-tab]',b=>go('collection/'+b.dataset.tab));const root=$('#collection-body');if(tab==='records'){root.innerHTML='<div class="archive">'+runs.map(r=>'<button data-record="'+esc(r.id)+'"><div><b>'+esc(pn(products[r.product])+' · '+fmtOf(r).name)+'</b><small>'+t(r.kind==='case'?'整箱':'独立盒',r.kind==='case'?'Case':'Single box')+' · '+esc(r.version)+' · '+t('批次 ','Batch ')+esc(r.batch.slice(-8))+' · '+cardCount(r)+' / '+totalCards(r)+'</small></div>'+ico('next')+'</button>').join('')+'</div>'+(runs.length?'':'<p class="empty">'+t('从画册领取第一盒，即可在这里续拆。','Open a box from the catalog to start a record.')+'</p>');bind('[data-record]',b=>continueRun(getRun(b.dataset.record)));return}
root.innerHTML='<div class="filters"><input id="search" placeholder="'+t('搜索球员、卡种、编号','Player, series or serial')+'" aria-label="'+t('搜索收藏','Search collection')+'" value="'+esc(filters.q||'')+'"><select id="filter-product" aria-label="'+t('产品','Product')+'"><option value="">'+t('全部产品','All products')+'</option>'+Object.values(products).map(p=>'<option value="'+esc(p.id)+'">'+esc(pn(p))+'</option>').join('')+'</select><select id="filter-version" aria-label="'+t('版本','Version')+'"><option value="">'+t('全部版本','All versions')+'</option>'+[...new Set(runs.map(x=>x.version))].map(v=>'<option>'+esc(v)+'</option>').join('')+'</select><select id="sort" aria-label="'+t('排序','Sort')+'">'+sortOpts()+'</select></div><p id="collect-stat" class="muted"></p><div id="cards"></div>';const rows=await revealed(runs);if(screenKey!==key)return;const dup=new Map();for(const x of rows){const k=designKey(x);dup.set(k,(dup.get(k)||0)+1)}$('#filter-product').value=filters.prod||'';$('#filter-version').value=filters.v||'';const paint=()=>{const q=$('#search').value.trim().toLowerCase(),prod=$('#filter-product').value,v=$('#filter-version').value;collectionParams={q,prod,v};const visible=rows.filter(x=>(!prod||x.r.product===prod)&&(!v||x.r.version===v)&&(!q||[x.c.name,x.c.nameEn,x.c.series,x.c.seriesEn,x.c.serial,x.c.parallel,x.c.parallelEn,x.r.version].join(' ').toLowerCase().includes(q)));$('#collect-stat').textContent=visible.length+' '+t('张卡','cards');grid($('#cards'),sorted(visible,$('#sort').value),0,dup)};for(const e of nodes('input,select',root))e.oninput=paint;paint()}
let offlineUnlocked = !localPlayer || portable;
let starting;
async function showSetup(showOptions=false){
  const key=++screenKey;
  releaseStage?.();releaseStage=null;
  if(modal.open)modal.close();
  const {offlineSetup}=await import('./offline-setup.js');
  if(key!==screenKey)return;
  await offlineSetup(app,{showOptions,enter:()=>{
    if(key!==screenKey)return;
    offlineUnlocked=true;
    if(routeParts()[0]==='offline-download')history.replaceState(null,'','#home');
    if(store)route();else startPlayer();
  }});
}
async function route(){
 if(localPlayer&&!portable&&(!offlineUnlocked||routeParts()[0]==='offline-download'))return showSetup(routeParts()[0]==='offline-download');
 const key=++screenKey;if(releaseStage){releaseStage();releaseStage=null}if(modal.open)modal.close();const [page,id,k,b,p]=routeParts();try{if(page==='product')productPage(id,k);else if(page==='prints'&&['wtt','nba','ittf'].includes(id)){
 const {printGallery}=await import('./print-gallery.js');
 const html=await printGallery(id,k,b);
 if(key!==screenKey)return;
 chrome(html.page);
 html.mount?.(app);
 const openSample=button=>detail(html.cards[Number(button.dataset.printSample)],id,0,t('卡面图鉴 · 固定样卡','Card designs · fixed sample'),button);
 bind('[data-print-sample]',openSample);
 if(id==='nba'&&k==='dylan'&&b){
   const index=html.cards.findIndex(card=>card.number===b);
   const button=app.querySelector('[data-print-sample="'+index+'"]');
   if(button){
     const directHash=location.hash;
     openSample(button);
     modal.addEventListener('close',()=>{
       if(location.hash===directHash)history.replaceState(history.state,'','#prints/nba/dylan');
     },{once:true});
   }
 }
}else if(page==='review'){
 if(['opening','backs','flagship-backs','wtt-spread'].includes(id)){await makeReview(id,id==='opening'?'hand':'table',key);return}
 await reviewsPage();
 if(['kings','chrome','shimmer','red-ink','foil-ink','blue-sand','wang-ink'].includes(id)){await reviewPrint(id,key);return;}
 if(screenKey===key&&['foil','celadon','celadon-199'].includes(id)){
   const hobby=id==='foil',p=hobby?'nba':'wtt',data=await fetch(hobby?'/pack-studio-iphone/engine/nba/hobby-replay.json':'/pack-studio-iphone/engine/wtt/gallery.json').then(r=>r.json());
   if(screenKey===key)detail(hobby?data.cards[6]:id==='celadon-199'?data.celadonCanvasParallel:data.tiers[3],p,hobby?6:0,hobby?t('固定 Hobby 样包 · 原卡位 7','Fixed Hobby pack · position 7'):t('青瓷珍藏 · 画布样卡','Celadon · canvas sample'),$('[data-review="'+(hobby?'hobby':'wtt')+'"]'));
 }
}else if(page==='blind'){chrome('<div class="submain"><a class="backlink" href="#review">'+ico('back')+t('固定样包回放','Replay lab')+'</a><section class="panel" id="blind"></section></div>');const m=await import('./blind.js');if(key===screenKey)await m.blindTest($('#blind'))}else if(page==='play')await play(id,Number(k),Number(b),p,key);else if(page==='summary')await summary(id,k,Number(b),Number(p),key);else if(page==='collection')await collection(key,id);else home()}catch(err){if(screenKey!==key)return;chrome('<div class="intro"><div><h1>'+t('暂时无法打开','Unable to open')+'</h1><p>'+esc(err.message)+'</p></div></div><div class="actions"><button id="retry" class="btn">'+t('重试','Retry')+'</button><a class="ghost" href="#home">'+t('返回画册','Catalog')+'</a></div>');$('#retry').onclick=route}}
window.addEventListener('hashchange',route);
document.documentElement.lang=en()?'en':'zh-CN';
function startPlayer(){
 if(starting)return starting;
 if(!localPlayer)home();
 const open=import('./offline-store.js').then(m=>m.createOfflineStore());
 starting=open.then(s=>{store=s;custom();let fingerprint='';s.subscribe(state=>{custom();const [page,id,b,p]=routeParts();const run=getRun(id);if(page==='play'&&run&&!run.review){const pk=run.packs[b+'/'+p];const sync=pk?[id,b,p,pk.mode,pk.current,pk.order.join(',')].join('/') : '';if(sync!==fingerprint){fingerprint=sync;window.dispatchEvent(new CustomEvent('studio-pack-progress',{detail:{id,box:Number(b),pack:Number(p),state:pk}}))}}});route() }).catch(error=>{
    starting=null;
    if(!localPlayer){route();tell(error.message);return;}
    chrome('<div class="intro"><div><h1>'+t('无法打开本机存档','Device storage unavailable')+'</h1><p>'+esc(error.message)+'</p></div><button class="btn" data-retry-local>'+t('重试','Retry')+'</button></div>');
    bind('[data-retry-local]',startPlayer);
  });
 return starting;
}
if(!portable&&'serviceWorker' in navigator)navigator.serviceWorker.register('/pack-studio-iphone/sw.js').catch(()=>{});
if(localPlayer&&!portable)void route();else startPlayer();

setInterval(()=>{if(store?.state.user&&location.hash.startsWith('#play/')&&!document.hidden&&navigator.onLine)void store.refresh().catch(()=>{})},6500);
