import {foilSerial} from './foil-serial.js';
import {nbaFinishClass, nbaFinishFilm} from './nba-finishes.js';

const plates = new Map([
  ['BDW-1', ['BASE DYLAN WANG', 'base']],
  ['FS-1', ['FROM THE STANDS', 'stands']],
  ['TFRD-DW', ['FLAGSHIP REAL ONE AUTOGRAPHS DYLAN WANG', 'auto']],
]);
const frames = new Map([
  ['GOLD RAINBOW', 'gold'], ['ORANGE RAINBOW', 'orange'],
  ['BLACK RAINBOW', 'black'], ['RED RAINBOW', 'red'], ['FOILFRACTOR', 'foilfractor'],
]);

export function dylanPlate(card) {
  const entry = plates.get(card.number || card.cardNo);
  if (!entry) return;
  const family = String(card.seriesEn || card.family || card.seriesId || card.series || '').replaceAll('-', ' ').toUpperCase();
  if (family !== entry[0]) return;
  const name = String(card.nameEn || card.name || '').trim().toLowerCase();
  if (name === 'dylan wang' || name === '王鹤棣') return entry[1];
}

export function dylanPrint(card, plate, tier) {
  const family = plates.get(card.number || card.cardNo)[0];
  const row = String(card.variant || '').toUpperCase();
  const parallel = row.startsWith(family + ' ') ? row.slice(family.length + 1) : String(card.parallelEn || '').toUpperCase();
  const frame = frames.get(parallel) || 'original';
  const file = '/pack-studio-iphone/assets/nba-print/dylan/' + plate;
  const finish = frame === 'original' ? '' : nbaFinishClass(card);
  const metal = frame !== 'original' || plate === 'auto';
  const optic = metal ? '<div class="dylan-reflection"><i class="dylan-lustre"></i><i class="dylan-deposit"></i>' +
    (frame === 'foilfractor' ? nbaFinishFilm(finish) : '') + '</div>' : '';
  const rim = metal || plate === 'stands' ? '<div class="dylan-rim"><i class="dylan-frame"></i>' + optic + '</div>' : '';
  const stamp = plate === 'base' ? '' : foilSerial(card.serial);
  return '<div aria-hidden="true" class="card nba nbp front dylan-print tier-' + tier + ' ' + finish +
    '" data-plate="' + plate + '" data-frame="' + frame + '" data-stamp-seat="artwork" style="--dylan-mask:url(' + file + '-mask.webp)">' +
    '<img class="dylan-art" src="' + file + '.webp" alt="" decoding="async" draggable="false">' +
    rim + stamp + '</div>';
}
