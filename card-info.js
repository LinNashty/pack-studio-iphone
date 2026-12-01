import {en, esc, t} from './ui.js';
import {packOdds} from './card-odds.js';

const styles = {
  RC:['rookie','新秀卡','Rookie card'],
  AUTO:['signed','亲笔签字','Autograph'],
  FACSIMILE:['facsimile','印刷签名','Facsimile signature'],
  RELIC:['relic','物料卡','Relic'],
  SP:['sp','大比例','Short print'],
  SSP:['ssp','超大比例','Super short print']
};

export function cardAttributes(card, product = card.product) {
  const marks = [];
  if (card.rc ?? card.players?.some(player => player.rc)) marks.push('RC');
  const kind = card.seriesId || card.type;
  const printed = card.signatureKind === 'printed' || card.material === 'foil-signature' ||
    kind === 'facsimile' || /\bFACSIMILE\b/i.test(card.seriesEn || card.family || '');
  if (printed) marks.push('FACSIMILE');
  else if (card.category === 'AUTOGRAPH' || card.signatureKind === 'autograph' || kind === 'auto' ||
    ['ink','autograph'].includes(card.material)) marks.push('AUTO');
  if (card.category === 'RELIC' || kind === 'relic' || ['fabric','relic'].includes(card.material)) marks.push('RELIC');
  const rarity = card.marketTag || card.marketLabel;
  const flagshipHit = product === 'nba' && (marks.includes('AUTO') || marks.includes('RELIC'));
  if (!flagshipHit && (rarity === 'SP' || rarity === 'SSP')) marks.push(rarity);
  return marks;
}

export function cardBadges(card, product = card.product) {
  const marks = cardAttributes(card, product);
  if (!marks.length) return '';
  return '<span class="card-badges">' + marks.map(mark => {
    const [style,zh,english] = styles[mark], label = mark + ' · ' + t(zh, english);
    const icon = mark === 'RC' && product === 'nba'
      ? '<img src="/pack-studio-iphone/assets/nba-print/topps-rc-2026-27.webp" alt="" draggable="false">'
      : '<i aria-hidden="true"></i>';
    return '<span class="card-badge badge-' + style + '" data-card-mark="' + mark +
      '" role="img" aria-label="' + label + '" title="' + label + '">' + icon + '<span>' + mark + '</span></span>';
  }).join('') + '</span>';
}

export function plainBase(card,product) {
  if (product === 'ittf') return card.seriesId === 'os';
  if (product === 'nba') return card.variant === 'BASE';
  if (product === 'wtt') return card.seriesId === 'base' && card.version === 'regular';
  return !card.serial && !card.parallel && (card.packRateBasis === 'base-card' ||
    (card.tier === 1 && card.material === 'paper' && /^(基础|基础卡|base)$/i.test(card.series || '')));
}

export function oddsLine(card, product, compact = false) {
  if (plainBase(card,product)) return '';
  const odds = packOdds(card,product);
  const fullLabel = [odds.label,odds.value,odds.extra,odds.detail].filter(Boolean).join(' · ');
  const label = compact ? t('出率','Odds') : odds.label;
  return '<span class="pack-odds odds-level-' + odds.level + (compact?' pack-odds-compact':'') + '" aria-label="' + esc(fullLabel) + '">' +
    '<span class="pack-odds-label">' + esc(label) + '</span>' +
    '<b class="pack-odds-value">' + esc(odds.value) + '</b>' +
    (!compact && odds.extra ? '<span class="pack-odds-extra">' + esc(odds.extra) + '</span>' : '') + '</span>';
}

export function cardInformation(card, product = card.product, {showOdds = false} = {}) {
  const name = en() ? card.nameEn || card.name : card.name || card.nameEn;
  const series = en() ? card.seriesEn || card.series : card.series || card.seriesEn;
  const parallel = en() ? card.parallelEn || card.parallel : card.parallel || card.parallelEn;
  const showParallel = (showOdds || product === 'ittf') && parallel && !['常规','原版','Base'].includes(parallel);
  return '<span class="card-information"><span class="card-info-name">' + esc(name) +
    '</span><span class="card-info-set">' + esc(series) + (showParallel ? ' · ' + esc(parallel) : '') +
    '</span>' + cardBadges(card, product) +
    (showOdds ? oddsLine(card, product) : '') + '</span>';
}
