import {displayFlagshipCard} from './engine/nba/printed-serial.mjs';
import './press-foil.js';
import {backLighting,frontLighting} from './rarity-light.js';
import {foilSerial,seatSerial} from './foil-serial.js';
import {ittfPrint} from './ittf-print.js';
import {cards as ittfPlates} from './assets/ittf-print/manifest.js';
import {wttPrint} from './wtt-print.js';
import {nbaPrint} from './nba-print.js';
export const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
export const icons={logo:'<path fill="currentColor" stroke="none" d="M2 6.5 10.8 3v16L2 22zm11-3.5 9 3.5V22l-9-3z"/>',box:'<path d="m3 7 9-4 9 4-9 4z M3 7v10l9 4 9-4V7 M12 11v10"/>',stack:'<rect x="7" y="4" width="12" height="16" rx="2"/><path d="m4 7-1 11q0 2 2 2"/>',book:'<path d="M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3z M12 6v15"/>',settings:'<circle cx="12" cy="8" r="3"/><path d="M4 21c0-8 16-8 16 0"/>',back:'<path d="m14 5-7 7 7 7"/>',next:'<path d="m9 5 7 7-7 7"/>',close:'<path d="m6 6 12 12 M18 6 6 18"/>',spark:'<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',loupe:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6 M7 10h6 M10 7v6"/>',muted:'<path d="M3 9h4l5-4v14l-5-4H3z M16 9l5 6 M21 9l-5 6"/>',sound:'<path d="M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14"/>',play:'<path d="m8 4 12 8-12 8z"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v7l4 2"/>',sheet:'<path d="M4 3h16v18H4z M4 9h16 M4 15h16 M10 3v18"/>',check:'<path d="m3 13 6 6L21 6"/>',globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>'};
export const ico=(k)=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+(icons[k]||'')+'</svg>';
export const en=()=>localStorage.getItem('packstudio.iphone.language')==='en';
export const t=(zh,eng)=>en()?eng:zh;
export const tiers=()=>[t('基础','Base'),t('常规特卡','Insert'),t('盒配／精选平行','Select'),t('高稀有','Rare'),t('最高追逐','Chase')];
export const symbols=['Ⅰ','⌁','Ⅱ','✣','✷'];
export const formats={centennial:{get name(){return t('百周年纪念版','Centennial Edition')},packs:5,cards:4,boxes:48,desc:['每盒 10 张 OS、9 张 CS 和 1 张 WS。每箱 48 个 WS 卡位中，4 个为金版。','Each box holds 10 OS, 9 CS and one WS. Four of the 48 WS slots in a case are gold.']},china2:{get name(){return t('中国版手雷 · Wave 2','China Blaster · Wave 2')},packs:10,cards:6,boxes:null,desc:['按 China EX Wave 2 出率，第 5 张为配置位。箱规和签物保底尚未公布。','China EX Wave 2 pack odds apply to the fifth slot. Case size and autograph or relic guarantees are undisclosed.']},atlas:{name:'Atlas',packs:10,cards:6,boxes:20,desc:['星图封面与球星印签各 1 张，每盒 2–3 张带编。','One cover and one facsimile per box, plus 2–3 numbered cards including parallels.']},hobby:{name:'Hobby',packs:20,cards:12,boxes:12,desc:['每盒 1 张亲签或物料。第 7 张为主配置位，部分包第 6 张另有 BASE 平行。随盒附 1 包 5 张 Chrome 银包。','One autograph or relic per box. The main hit is in slot 7. Some packs also carry a base parallel in slot 6. Includes one five-card Chrome Silver Pack.']},jumbo:{name:'Jumbo',packs:10,cards:28,boxes:6,desc:['每盒 1 张亲签和 1 张物料。每包 3–5 张配置卡连续排到第 22 位，BASE 平行排在插卡前。随盒附 2 包银包，每包 5 张。','One autograph and one relic per box. Three to five specials end at slot 22, with base parallels first. Includes two five-card Silver Packs.']},hanger:{name:'Hanger',packs:1,cards:48,boxes:null,desc:['整叠 48 张，按 Hanger 专属位置表拆取。','One 48-card stack with its own collation.']},value:{name:'Value',packs:6,cards:12,boxes:40,desc:['第 8、9、10 位为特卡位。','Positions 8–10 are special slots.']},china1:{get name(){return t('中国版手雷 · Wave 1','China Blaster · Wave 1')},packs:10,cards:6,boxes:40,desc:['首发 Wave 1，第 5 位单槽互斥。40 盒／箱为模拟箱规。','Wave 1. One exclusive slot at position 5. Simulated 40-box case.']}};
export const products={ittf:{id:'ittf',name:'ITTF 世界杯 · 荣耀之路',english:'ITTF World Cup · Road to Glory',line:'CENTENNIAL EDITION',sport:['乒乓球','Table tennis'],formats:['centennial'],stamp:'ITTF',art:'ittf'},wtt:{id:'wtt',name:'WTT 星图',english:'WTT Atlas',line:'ATLAS SERIES',sport:['乒乓球','Table tennis'],formats:['atlas'],stamp:'ATLAS',art:'wtt'},nba:{id:'nba',name:'Topps NBA Flagship',english:'Topps NBA Flagship',line:'2026–27 BASKETBALL',sport:['篮球','Basketball'],formats:['china2','hobby','jumbo'],stamp:'BASKETBALL',art:'nba'}};
export const pn=p=>en()?p.english:p.name;
export function opts(o){return Object.entries(o).map(([v,k])=>'<option value="'+esc(v)+'">'+esc(k)+'</option>').join('')}
export function tags(n){return '<i class="grade grade-'+n+'">'+symbols[n-1]+'</i> '+esc(tiers()[n-1])}
export function safeImage(s){if(typeof s!=='string')return '';try{const u=new URL(s,location.origin);return u.origin===location.origin && /^\/(assets|api\/asset)\//.test(u.pathname.slice(19))?esc(u.pathname):''}catch{return ''}}
export function isLandscapePrint(card, product) {
  if (product === 'ittf') return ittfPlates[card.artKey]?.landscape === true;
  return card.orientation === 'landscape';
}

// Packs stand on their short edge. Outside the opening table, displayFace
// puts each known landscape print into its native reading orientation.
export function face(c,p,back=false,slot=0) {
  if (p==='ittf') {
    const print=ittfPrint(c,back);
    return back?backLighting(print,c,p,slot):print;
  }
  if (p==='nba') c=displayFlagshipCard(c);
  const upright=c.orientation==='landscape'?{...c,orientation:'portrait'}:c;
  const print=printFace(upright,p,back);
  return back?backLighting(print,c,p,slot):seatSerial(frontLighting(print,c,p,slot),c.serial);
}

export function displayFace(card, product, back=false, slot=0) {
  const print=face(card,product,back,slot);
  return isLandscapePrint(card,product)?print.replace('class="card ','class="card land '):print;
}
function englishField(...values){
  return values.find(value=>typeof value==='string' && value.trim() && !/\p{Script=Han}/u.test(value)) || '';
}
function printFace(c,p,back){
  if(p==='wtt')return wttPrint(c,back);
  if(p==='nba')return nbaPrint(c,back);
  const tier=Math.min(5,Math.max(1,Number(c.tier)||1));
  const key=String(c.material||'paper').toLowerCase().replace(/[^a-z0-9-]/g,'');
  const id=String(c.seriesId||'base').toLowerCase().replace(/[^a-z0-9-]/g,'');
  const color=/^#[0-9a-f]{3,8}$/i.test(c.parallelColor||'')?c.parallelColor:'';
  const klass='card custom mat-'+key+' series-'+id+' tier-'+tier;
  if(back)return '<div aria-hidden="true" class="'+klass+' reverse'+(key==='golden-mirror'?' gold-back':'')+'"><div class="backlines"></div><b>STUDIO</b><i>'+symbols[tier-1]+'</i><span>'+['Base','Insert','Select','Rare','Chase'][tier-1]+'</span></div>';
  const series=esc(englishField(c.seriesEn,c.series)||'Trading Card');
  const name=englishField(c.nameEn,c.name);
  const code=englishField(...[c.cardNo,c.number,c.code,c.cardNumber].map(value=>String(value??'')));
  const art=safeImage(c.image||c.imageUrl),auto=['autograph','ink','foil-signature'].includes(key),relic=['relic','fabric'].includes(key);
  const feature=auto?'<div class="autograph">'+esc(name.split(/[ /]+/).filter(Boolean).map(v=>v[0]).join(' · '))+'</div>':relic?'<div class="relic-window"></div>':'';
  return '<div aria-hidden="true" class="'+klass+' front" '+(color?'style="--foil:'+color+'"':'')+'><div class="inkfield"></div><div class="cardpic" '+(art?'data-art style="background-image:url(&quot;'+art+'&quot;)"':'')+'></div><div class="motif"></div><header><span>PACK STUDIO</span><small>'+esc(c.rc?'RC':code)+'</small></header><div class="seriesmark">'+series+'</div>'+feature+'<div class="cardfoot"><small>'+esc(englishField(c.teamEn,c.team,c.parallelEn,c.parallel))+'</small><strong>'+esc(name||code)+'</strong><em>'+series+'</em></div>'+foilSerial(c.serial)+'<div class="shine"></div></div>';
}
