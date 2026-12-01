import { foilSerial } from './foil-serial.js';
import { penMark, redSignatureInk, hasWangInk } from './pen-strokes.js';
import { wttSubject } from './wtt-subject.js';

const art = '/pack-studio-iphone/assets/wtt-print';
const plates = art + '/edition-plates';
const groups = {
  base: ['ATLAS', 'paper', ['after-hours','vermilion-blade','net-impact','locker-room','overhead-match','open-serve','sunlit-hall','apricot-net']],
  variation: ['Variations', 'foil', ['variation-pavilion','variation-winter-window','variation-velvet-court','variation-cypress','variation-gallery','variation-summerlight','variation-night-session','variation-spring']],
  motion: ['Motion', 'motion', ['topspin','ink-impact']],
  chronicle: ['Chronicle', 'press', ['grandstand','travel-case']],
  master: ['Masterclass', 'masterclass', ['table-blueprint','blade-anatomy']],
  cover: ['ATLAS', 'cover'],
  facsimile: ['Facsimile', 'foil-signature', ['crimson-standard']],
  stellar: ['Stellar', 'stellar', ['stellar-compass','orrery']],
  champions: ['Champions', 'champions', ['golden-laurels','medal']],
  dual: ['Dual Stars', 'dual', ['enamel-pair','paired-orbits']],
  dimensional: ['Dimensional', 'lenticular', ['ribbon-arena','prism-court','prism-arena']],
  celadon: ['Celadon', 'celadon', ['celadon-canvas']],
  auto: ['Autographs', 'autograph', ['written-stroke']],
  relic: ['Object Inlays', 'relic', ['woven-laurel']]
};
const tierNamesEn = ['Base','Insert','Select','Rare','Chase'];
const tierMarks = ['•','◆','✧','✣','✶'];
const swatchColors = ['#1f526c','#863b45','#31554c','#504678'];

function escape(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[ch]);
}

function imageFor(c, type, pair) {
  const index = Math.max(0, (Number(c.design) || Number(String(c.code || '').split('-').pop()) || 1) - 1);
  if (pair && type === 'base') return ['overhead-match','sunlit-hall','apricot-net','after-hours'][index % 4];
  const choices = groups[type][2];
  return choices[index % choices.length];
}

function printLayer(plate, reflective, depth) {
  const source = plates + '/' + plate + '.webp';
  const mask = plates + '/' + plate + '-ink.webp';
  const variables='--print:url('+source+');'+(reflective?'--register:url('+mask+');':'');
  return '<div class="wp-picture" style="'+variables+'">' +
    '<img class="wp-artwork" draggable="false" decoding="async" alt="" src="'+source+'">' +
    (depth?'<i class="wp-depth" aria-hidden="true"></i>':'') +
    (reflective?'<i class="wp-varnish" aria-hidden="true"><i></i></i>':'')+'</div>';
}

function signature(c, printed) {
  const mark = penMark(c.nameEn,printed?'foil':'ink',redSignatureInk(c)?'wp-script pen-red':'wp-script',c.name);
  return '<div class="wp-sign">'+mark+'<span>'+ (printed?'FACSIMILE PRINT':hasWangInk(c)?'AUTOGRAPH STUDY':'SIMULATED INK')+'</span></div>';
}

function caption(c, pair, rail) {
  if (pair) {
    const names = c.members?.length>1 ? c.members : String(c.name).split(/\s+vs\s+|[／/]/i);
    const english = String(c.nameEn || '').split(/\s+vs\s+|[／/]/i);
    const labels = names.slice(0,2).map((who,i)=>'<div><b>'+escape(who)+'</b>'+(rail?'':'<small>'+escape(english[i]||'')+'</small>')+'</div>');
    return '<div class="wp-pair-name'+(rail?' wp-base-names':'')+'">'+labels[0]+'<i>'+(/\bvs\b/i.test(c.nameEn)?'VS':'×')+'</i>'+(labels[1]||'')+'</div>';
  }
  const variant = c.version && c.version !== 'regular' ? String(c.parallelEn || '').replace(/\s*\/\d+\s*$/, '') : '';
  const country = String(c.team || '').match(/^[A-Z]{2,4}(?:\/[A-Z]{2,4})?$/)?.[0] || '';
  const series = String(c.seriesEn || '').replace(/[^A-Za-z0-9 &-]/g,'');
  const context = [country,series].filter(Boolean).join(' · ');
  return '<div class="wp-caption'+(rail?' wp-base-names':'')+'"><div class="wp-idline"><small>'+escape(context)+'</small>'+
    (variant?'<span class="wp-parallel">'+escape(variant)+'</span>':'')+'</div><b>'+escape(c.name)+'</b>'+
    (rail?'':'<em>'+escape(c.nameEn)+'</em>')+'</div>';

}

function reverse(tier) {
  return '<div aria-hidden="true" class="card wtt wp reverse tier-'+tier+'">'+
    '<div class="wp-back-etch"></div><div class="wp-back-edge"></div><div class="wp-back-center">'+
    '<small>TABLE TENNIS</small><b>ATLAS</b><i>TOUR COLLECTION</i></div><div class="wp-back-tier">'+
    '<strong>'+tierMarks[tier-1]+'</strong><span>'+tierNamesEn[tier-1]+'</span></div></div>';
}

export function wttPrint(c, back=false) {
  const tier = Math.min(5,Math.max(1,Number(c.tier)||1));
  if (back) return reverse(tier);
  const pair = c.members?.length>1 || /\s+(?:vs|\/)\s+|／/i.test(String(c.nameEn || c.name));
  const type = Object.hasOwn(groups,c.seriesId) ? c.seriesId : 'base';
  const [title,material] = groups[type];
  const baseLayout = type==='base' || type==='variation';
  const metal = /^#[0-9a-f]{6}$/i.test(c.parallelColor||'') ? c.parallelColor : '';
  const parallel = !!metal || !!(c.parallel && c.version !== 'regular');
  const style = metal ? ' style="--wp-metal:'+metal+'"' : '';
  const classes = ['card','wtt','wp','front','tier-'+tier,'series-'+type,'mat-'+(c.material==='foil'?'foil':material),
    baseLayout?'wp-base-layout':'',pair?'wp-pair':'',parallel?'wp-par':'',String(c.name||'').length>9?'wp-long-name':''].filter(Boolean).join(' ');
  const imprint = '<div class="wp-imprint"><span>WTT <i>✦</i> ATLAS</span><small>'+escape(c.code)+'</small></div>';
  const artLayer = type === 'cover' ? '' : printLayer(imageFor(c,type,pair),tier>1 || parallel, type==='dimensional');
  const seriesTitle = baseLayout ? '' : '<div class="wp-title"><strong>'+escape(title)+'</strong></div>';
  const enNames = String(c.nameEn || '').split(/\s+vs\s+|[／/]/i).slice(0,2);
  const sideName = baseLayout ? '<div class="wp-name-rail">'+enNames.map(name=>'<span>'+escape(name.trim())+'</span>').join('')+'</div>' : '';
  const feature = type==='auto'||type==='facsimile' ? signature(c,type==='facsimile') :
    type==='relic' ? '<div class="wp-swatch" style="--yarn:'+swatchColors[(Math.max(1,Number(c.design)||1)-1)%4]+'"><div></div><span>TEXTILE STUDY</span></div>' : '';
  return '<div aria-hidden="true" class="'+classes+'"'+style+'>'+artLayer+
    '<i class="wp-design-rules"></i>'+wttSubject(c,type)+imprint+seriesTitle+sideName+
    feature+caption(c,pair,baseLayout)+foilSerial(c.serial)+'<div class="wp-frame"></div></div>';

}
