import {warmCupEdges} from './rarity-flow.js';

// Layout belongs to the original slot so the same sparks survive a slow peek or replay.
const points = [
  [2, 29, -7, -10], [99, 71, 8, -9], [72, 1, 5, -12],
  [18, 97, -5, -9], [94, 18, 7, -13], [3, 77, -8, -9],
  [45, 1, 1, -16], [97, 47, 10, -9], [70, 98, 5, -9],
  [5, 52, -9, -12], [29, 3, -6, -14], [91, 90, 8, -13],
  [99, 31, 13, -19], [10, 6, -9, -17], [81, 100, 11, -15], [2, 88, -12, -16],
  [54, 0, 3, -20], [98, 92, 13, -15], [36, 99, -5, -10], [1, 14, -11, -19]
];
const grainCounts = [0, 0, 2, 5, 8, 12];
const flagshipMarks = [
  ['Ⅰ','纸本','Stock'],['Ⅱ','银线','Silver edge'],['Ⅲ','碧闪','Jade flecks'],
  ['Ⅳ','冰钻','Ice diamond'],['Ⅴ','紫电','Violet arc'],['Ⅵ','粉钻','Rose diamond'],
  ['Ⅶ','星芒','Starburst'],['Ⅷ','银河欧泊','Galactic opal'],['Ⅸ','暗物质','Dark matter']
];
export function flagshipMark(rank) {
  const [symbol,zh,en]=flagshipMarks[rank-1]||flagshipMarks[0];
  return {symbol,zh,en};
}
// This is a presentation scale. The frozen five-tier collation, hit quotas and
// probabilities still live on the original card; changing packages can change its printed odds.
export function flagshipRank(card) {
  if (card.variant==='BASE') return 1;
  const cap=Number(card.serialCap)||Infinity, odds=Number(card.denominator ?? card.oddsDenominator)||0;
  if (cap===1 || odds>=100000) return 9;
  if (cap<=5 || odds>=5000 || card.marketTag==='SSP') return 8;
  if (cap<=25 || odds>=1500) return 7;
  if (cap<=50 || odds>=250 || card.marketTag==='SP' || ['AUTOGRAPH','RELIC'].includes(card.category)) return 6;
  if (cap<=150 || odds>=50) return 5;
  if (cap<Infinity || odds>=15) return 4;
  if (card.formatId==='silver' || odds>=4 || card.parallel || card.parallelEn || card.material==='foil') return 3;
  return card.tier===1 ? 1 : 2;
}
const flagshipOptic=['','','silver','jade','diamond','voltage','rose','sun','galaxy','void'];
const wttOptic=['','','jade','diamond','voltage','void'];
const wttPressure=[0,1,3,5,7,9];
const fsGrains=[0,0,0,3,4,5,5,7,9,12];
const fsMechanism=['','','line','flecks','prism','filaments','wave','star','orbit','corona'];
const fsBase=[0,1,2,2,3,4,4,4,5,5];

const cupOptic=card=>card.gold?'ittf-gold':card.seriesId==='ws'?'ittf-emerald':'ittf-pearl';
export function warmPackRims(cards,signal){
  warmCupEdges([...new Set(cards.filter(card=>card.seriesId!=='os').map(cupOptic))],signal);
}

export function cardLight(card,product,phase,slot=0) {
  if(product==='ittf'){
    if(card.seriesId==='os')return '';
    const optic=cupOptic(card);
    return '<span class="rfx rfx-flow ittf-rim rfx-'+phase+'" data-optic="'+optic+'" aria-hidden="true">'+
      '<pack-rarity-flow data-optic="'+optic+'" data-seed="'+(slot+card.tier*17)+'"></pack-rarity-flow></span>';
  }
  if(product!=='nba')return rarityLight(card.tier,phase,slot);
  const level=flagshipRank(card);
  if(level===1)return '';
  const extra='<i class="fs-optic fs-'+fsMechanism[level]+'"></i>';
  return rarityLight(fsBase[level],phase,slot,{level,extra});
}

export function rarityLight(tier, phase, slot = 0,flagship=null) {
  const rank = Math.min(5, Math.max(1, Math.trunc(Number(tier)) || 1));
  if (rank === 1) return '';
  const index = Number.isInteger(slot) ? slot : 0;
  const offset = (index % 11) * .19;
  const concealed=phase==='back'||phase==='peek';
  const pressure=flagship?.level||wttPressure[rank];
  if(concealed){
    const kind=flagship?flagshipOptic[pressure]:wttOptic[rank];
    return '<span class="rfx rfx-'+phase+' rfx-'+rank+' pressure-'+pressure+(flagship?' fs-seal-'+pressure+' fs-light':'')+
      ' rfx-flow" aria-hidden="true" data-optic="'+kind+'" style="--phase:-'+offset+'s">'+
      '<pack-rarity-flow data-optic="'+kind+'" data-seed="'+(index+17*pressure)+'"></pack-rarity-flow></span>';
  }
  const grains = points.slice(0,flagship?fsGrains[flagship.level]:grainCounts[rank]).map(([x,y,dx,dy],i) => {
    const delay = ((i * .47 + offset) % 2.74).toFixed(2);
    return '<i class="rfx-grain" style="left:'+x+'%;top:'+y+'%;--dx:'+dx+'px;--dy:'+dy+'px;--lag:-'+delay+'s"></i>';
  }).join('');
  const rayFan=pressure>=7&&phase==='impact'?'<i class="rfx-rays"></i>':'';
  const revealAxis=pressure>=6&&phase==='impact'?'<i class="rfx-axis"></i>':'';
  return '<span class="rfx rfx-'+phase+' rfx-'+rank+' pressure-'+pressure+(flagship?' fs-seal-'+flagship.level+' fs-light':'')+'" aria-hidden="true" style="--phase:-'+offset+'s">'+
    rayFan+revealAxis+'<i class="rfx-corona"></i><i class="rfx-edge"></i>'+
    (rank >= 3 ? '<i class="rfx-facet"></i>' : '')+
    '<i class="rfx-dust">'+grains+'</i>'+(flagship?.extra||'')+'</span>';
}

export function backLighting(markup, card, product, slot) {
  const light = cardLight(card,product,'back',slot);
  const pressure=product==='nba'?flagshipRank(card):wttPressure[card.tier]||1;
  return light?markup.slice(0,-6).replace('class="','data-pressure="'+pressure+'" class="')+light+'</div>':markup;
}

// Compose the foil inside the print window, below the edition title and lettering.
export function frontLighting(print, card, product, slot) {
  const pressure = product === 'nba' ? flagshipRank(card) : wttPressure[card.tier] || 1;
  if (pressure < 2) return print;
  const periods = [0, 0, 9400, 8700, 8100, 7600, 7100, 6700, 6300, 6100];
  const phase = ((Number(card.design) || 0) + (Number(slot) || 0) * 7) % 19 / 19;
  const time = periods[pressure];
  const offset = Math.round(-phase * time);
  const film = '<pack-press-foil class="press-surface" aria-hidden="true" style="--orbit-duration:' +
    time + 'ms;--orbit-delay:' + offset + 'ms"><i class="press-angle"><i class="press-orbit">' +
    '<i class="card__shine"></i><i class="card__glare"></i></i></i></pack-press-foil>' +
    (pressure >= 7 ? '<i class="print-pinlights" aria-hidden="true" style="--film-offset:' +
      offset + 'ms"><i></i></i>' : '');
  const opening = print.indexOf('>');
  const stock = print.slice(0, opening) + ' data-reflection="' + pressure + '" data-rarity="rare holo">';
  const body = print.slice(opening + 1);
  if (product === 'nba') {
    // Each Flagship composition has its own image window, including the narrow
    // windows beside relics and signatures. The paper legends overprint it.
    const window = '<div class="nbp-field">';
    return stock + body.replace(window, window + film);
  }
  return stock + film + body;
}
