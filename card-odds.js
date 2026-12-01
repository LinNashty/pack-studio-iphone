import {wttPackCountsByVersion} from './engine/wtt/pack-counts.mjs';
import {t} from './ui.js';

const number = new Intl.NumberFormat('en-US', {maximumFractionDigits:3});
const validRate = n => Number.isFinite(n) && n >= 1;
export const formatOdds = n => validRate(n)
  ? '1:' + Math.round(n)
  : t('未公布','Undisclosed');

function intensity(p) {
  if (p >= .5) return 5;
  if (p >= .1) return 4;
  if (p >= .02) return 3;
  if (p >= .001) return 2;
  return 1;
}

function formatName(id) {
  const names = {
    hobby:'Hobby', jumbo:'Jumbo', hanger:'Hanger', value:'Value',
    china2:t('中国手雷 Wave 2','China Wave 2'), china1:t('中国首发', 'China Wave 1'), silver:t('赠送银包','Promo Silver Pack')
  };
  return names[id] || '';
}

function wttOdds(card) {
  const counts = wttPackCountsByVersion[card.rulesVersion];
  const key = card.seriesId + ':' + card.version;
  if (!counts || !Object.hasOwn(counts.hits,key)) return;
  const hits = counts.hits[key], probability = hits / counts.total;
  return {
    label:t('本版每包出率','Edition pack odds'),
    value:formatOdds(counts.total / hits), extra:'',
    level:intensity(probability),
    detail:t(
      '全批 ' + number.format(counts.total) + ' 包中，' + number.format(hits) +
        ' 包含此卡种的同一版本（任一球员）。',
      number.format(hits) + ' of ' + number.format(counts.total) +
        ' packs in the full batch contain this edition, across all players.'
    )
  };
}

function flagshipOdds(card) {
  if (!validRate(card.denominator) || !formatName(card.formatId)) return;
  const d = card.denominator;
  const simulated = card.simulatedDenominator;
  const adjusted = validRate(simulated) && Math.abs(simulated - d) > .00001;
  const label = formatName(card.formatId) + ' · ' + t('原表每包出率','published pack odds');
  let detail = t('该盒型中同卡种、同版本的 Topps 原表出率（任一球员）。',
    'Topps published odds for this variant in this pack format, across all players.');
  if (card.oddsPage) detail += t('原表第 ' + card.oddsPage + ' 页。',' See page ' + card.oddsPage + '.');
  if (card.inventoryAdjusted) detail += t('本次抽取按剩余合资格库存补位。',' This draw used remaining eligible stock.');
  if (simulated === null && card.variant !== 'BASE') {
    detail += t('模拟频率另受盒配或固定卡位影响。',' Box quotas or slot assignments affect simulated frequency.');
  }
  return {label, value:formatOdds(d), level:intensity(1/d), detail,
    extra:adjusted ? t('模拟约 ','model ≈ ') + formatOdds(simulated) : ''};
}

function customOdds(card) {
  // Previously saved custom cards carry the configured pack ratio as a string.
  const stored = typeof card.odds === 'string' && /^1:(\d+(?:\.\d+)?)$/.exec(card.odds);
  const d = card.packDenominator ?? (stored ? Number(stored[1]) : null);
  if (!validRate(d)) return;
  const base = card.packRateBasis === 'base-card';
  return {
    label:base ? t('卡号每包出率','Card pack odds') : t('卡号配置出率','Configured pack odds'),
    value:formatOdds(d), level:intensity(1/d), extra:'',
    detail:base
      ? t('按本盒型的基础卡位、补位与基础卡池，计算每包至少出现一次此卡号的概率。',
        'Chance of this card number appearing at least once per pack, from the base pool and slot rules.')
      : t('该卡号在此盒型中配置的每包出率。','Configured per-pack odds for this card number and box format.')
  };
}

function ittfOdds(card) {
  const d=card.denominator, hits=card.packsContainingPerCase, packs=card.packsPerCase;
  if (!validRate(d) || !hits || !packs) return;
  let detail=t(
    '每箱 '+packs+' 包中，'+hits+' 包含此版本，共 '+card.copiesPerCase+' 张，包含该卡种全部球员。',
    'In each case, '+hits+' of '+packs+' packs contain this edition, with '+card.copiesPerCase+' copies across all players.'
  );
  if(!Number.isInteger(d)) detail+=t(' 显示分母取整。',' Displayed odds use a rounded denominator.');
  return {label:t('本版每包出率','Edition pack odds'),value:formatOdds(d),level:intensity(1/d),detail,extra:''};
}

export function packOdds(card, product = card.product) {
  const data = product === 'ittf' ? ittfOdds(card) : product === 'wtt' ? wttOdds(card) : product === 'nba' ? flagshipOdds(card) : customOdds(card);
  if (data) return data;
  const study = product === 'nba' && card.variant === 'SHIMMER' && !card.formatId;
  const stock = product !== 'nba' && product !== 'wtt' && !!card.serial;
  return {
    label:t('每包出率','Pack odds'), value:study ? t('工艺试样','Finish study')
      : stock ? t('按余量分配','Stock dependent') : t('未公布','Undisclosed'),
    level:0, extra:'',
    detail:study ? t('仅供试光，无抽取出率。','Finish study outside the pack pool.')
      : stock ? t('该卡在盒配编号位按剩余合资格库存分配。','Assigned within the box quota from remaining eligible numbered cards.')
      : t('未提供此盒型下该版本的出率。','No odds are available for this edition in this format.')
  };
}

export function packOddsDescription(card, product) {
  const odds = packOdds(card,product);
  return [odds.label,odds.value,odds.extra].filter(Boolean).join(' · ') + '　' + odds.detail;
}
