import {displayFlagshipCard} from './engine/nba/printed-serial.mjs';
import { penMark, redSignatureInk } from './pen-strokes.js';
import {dylanPlate,dylanPrint} from './dylan-print.js';
import { foilSerial } from './foil-serial.js';
import { flagshipMark,flagshipRank } from './rarity-light.js';
import { nbaFinishClass,nbaFinishFilm } from './nba-finishes.js';

const asset = '/pack-studio-iphone/assets/nba-print/';
const escape = value => String(value ?? '').replace(/[&<>"']/g, key => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[key]));
const paint = {
  Hawks:['#a52e38','#f4c66b'], Celtics:['#096549','#dac79c'], Nets:['#292c32','#c1c7cc'], Hornets:['#176f79','#a58cb6'], Bulls:['#a72238','#292738'], Cavaliers:['#761f3b','#e0b351'], Mavericks:['#075785','#b5c5cf'], Nuggets:['#22345b','#e3b448'], Pistons:['#bc3347','#205a9c'], Warriors:['#204e8a','#eab63f'], Rockets:['#a62439','#b2b6b7'], Pacers:['#243c60','#edbf50'], Clippers:['#213f64','#c93243'], Lakers:['#503273','#e8b83b'], Grizzlies:['#3a5f7b','#b3c7d2'], Heat:['#a32c3d','#e4ac53'], Bucks:['#225440','#d0c399'], Timberwolves:['#263e5c','#9bc394'], Pelicans:['#283c4d','#cda362'], Knicks:['#cc6131','#214d7d'], Thunder:['#267497','#e78b55'], Magic:['#2d6989','#c0c6ce'], '76ers':['#23588c','#cd4657'], Suns:['#614279','#d17b44'], Blazers:['#a53341','#b5bbc0'], Kings:['#61427f','#c0b6ca'], Spurs:['#333e43','#c1c8c6'], Raptors:['#9c293a','#bab9b6'], Jazz:['#3c3d6e','#aa8ac2'], Wizards:['#344d67','#bf4855'], Bullets:['#973e43','#56789f'], Supersonics:['#276243','#e6c864']
};
const ink = {'ROSE GOLD':'#dc997e',GOLD:'#d5aa47',YELLOW:'#e4c74e',BLUE:'#518bcc',RED:'#c24655',GREEN:'#4ca47e',ORANGE:'#ea8446',BLACK:'#403f44',PURPLE:'#a078be',PINK:'#d982a8',AQUA:'#60c7c1',PLATINUM:'#c2cdd6',SILVER:'#bac5cb'};
const kings = {"AK-1":["Giannis Antetokounmpo","Miami Heat"],"AK-2":["Kareem Abdul-Jabbar","Los Angeles Lakers"],"AK-3":["Cooper Flagg","Dallas Mavericks"],"AK-4":["LeBron James","Los Angeles Lakers"],"AK-6":["Luka Dončić","Los Angeles Lakers"],"AK-7":["Victor Wembanyama","San Antonio Spurs"],"AK-8":["Anthony Edwards","Minnesota Timberwolves"],"AK-9":["Kevin Durant","Houston Rockets"],"AK-10":["Stephen Curry","Golden State Warriors"],"AK-11":["Nikola Jokić","Denver Nuggets"],"AK-12":["Shaquille O'Neal","Los Angeles Lakers"],"AK-13":["Dirk Nowitzki","Dallas Mavericks"],"AK-14":["Magic Johnson","Los Angeles Lakers"],"AK-15":["Larry Bird","Boston Celtics"],"AK-16":["AJ Dybantsa","Washington Wizards"],"AK-17":["Darryn Peterson","Utah Jazz"],"AK-18":["Cameron Boozer","Memphis Grizzlies"],"AK-19":["Caleb Wilson","Chicago Bulls"],"AK-20":["Keaton Wagler","Los Angeles Clippers"],"AK-21":["Mikel Brown Jr.","Brooklyn Nets"],"AK-22":["Darius Acuff Jr.","Sacramento Kings"],"AK-23":["Kingston Flemings","Atlanta Hawks"],"AK-24":["Morez Johnson Jr.","Dallas Mavericks"],"AK-25":["Brayden Burries","Milwaukee Bucks"],"AK-26":["LeBron James","Philadelphia 76ers"]};
const skins = [
  [/ALL KINGS/,'king'],[/QUEST FOR THE CROWN/,'crown'],[/1981 82/,'retro'],[/DAILY DRIBBLE/,'press'],
  [/HARDWOOD STARS/,'court'],[/GOLDEN MIRROR/,'mirror'],[/BASE CARDS CLEAR/,'clear'],
  [/CLASS OF 26/,'class'],[/CERTIFIED COLD/,'ice'],[/POSTER FACTORY/,'poster'],[/COMIC COURT/,'comic'],
  [/LEVITATION/,'orbit'],[/STARS OF DESTINY/,'destiny'],[/THE JOURNEY/,'journey'],[/BOUNCE/,'bounce'],[/SOUNDCHECK/,'audio'],
  [/FROM THE VAULT/,'archive'],[/CRAFTED EXCELLENCE/,'crafted'],[/FLAGSHIP COLLECTION/,'collection'],
  [/ROOKIE CODE/,'code'],[/PROJECT ROOKIE/,'project'],[/SCAN AND SLAM/,'scan'],[/BREAK POINT/,'break'],
  [/DRIVERS/,'drivers'],[/NO LIMIT/,'limit'],[/GENERATION NOW/,'generation'],[/NEW SCHOOL/,'school'],
  [/LIMITED STOCK/,'ticket'],[/REDEMPTION/,'voucher'],[/FROM THE STANDS/,'stands'],[/STARS OF NBA/,'stadium'],
  [/FACSIMILE/,'facsimile'],[/CONTEMPORARY MARKS/,'contemporary'],[/GAME SCRIPT/,'script'],[/LEVEL UP/,'level'],
  [/NEW APPLICANTS/,'applicants'],[/ROOKIE PATHWAY/,'pathway'],[/ROOKIE PHOTO SHOOT/,'shoot'],
  [/^SIGNED$/,'signed-set'],[/FLAGSHIP REAL ONE.*AUTOGRAPH/,'realone'],
  [/FRANCHISE FABRICS/,'fabric'],[/IMPACT RELICS/,'impact'],[/OWN THE GAME/,'own'],
  [/RISE TO THE OCCASION/,'rise'],[/ROOKIE ROUNDBALL REMNANTS/,'roundball'],[/WOVEN RELICS/,'weave'],[/RELIC/,'patch']
];
const brand = {king:'ALL KINGS',crown:'Quest for the Crown',retro:'1981–82',press:'The Daily Dribble',class:'CLASS OF 26',mirror:'GOLDEN MIRROR',bounce:'Bounce',court:'Hardwood Stars',ice:'Certified Cold',own:'Own the Game'};
const subjects = name => name.split(/\s+\/\s+|\s+&\s+/);
const cityCodes = {
  Hawks:'atl', Celtics:'bos', Nets:'bkn', Hornets:'cha', Bulls:'chi', Cavaliers:'cle', Mavericks:'dal',
  Nuggets:'den', Pistons:'det', Warriors:'gsw', Rockets:'hou', Pacers:'ind', Clippers:'lac', Lakers:'lal',
  Grizzlies:'mem', Heat:'mia', Bucks:'mil', Timberwolves:'min', Pelicans:'nop', Knicks:'nyk', Thunder:'okc',
  Magic:'orl', '76ers':'phi', Suns:'phx', Blazers:'por', Kings:'sac', Spurs:'sas', Supersonics:'sea',
  Raptors:'tor', Jazz:'uta', Wizards:'was', Bullets:'was'
};

function homeCourt(team) {
  if (team === 'New Orleans Hornets') return 'nop';
  return cityCodes[team.split(' ').at(-1)];
}
function cleanFamily(family){
  return family.replace(/^THE /,'').replace(/\bTOPPS\s*/g,'').replace(/ IMAGE VARIATION [IVX]+$/,'').replace(/^BASE CARDS$/,'FLAGSHIP').replace(/^BASE CARDS /,'').replace(/\s+AUTOGRAPHS?$/,'').trim();
}
// The printed image follows the card's city, insert or documented subject illustration.
const insertArt = {
  court:'editions/hardwood-floor',bounce:'editions/bounce-sphere',ice:'editions/certified-cold',poster:'editions/poster-glass',
  crown:'editions/crown-scroll',class:'editions/class-prism',orbit:'editions/lunar-flight',own:'editions/hoop-patch',
  comic:'editions/court-comic',audio:'editions/sound-grooves',code:'editions/rookie-code',project:'editions/rookie-code',
  scan:'editions/rookie-code',press:'editions/news-ledger',drivers:'editions/tipoff-speed',limit:'editions/tipoff-speed',
  generation:'editions/tipoff-speed',school:'editions/court-comic',break:'editions/poster-glass',ticket:'editions/press-ticket',
  voucher:'editions/press-ticket',stands:'editions/news-ledger',destiny:'editions/night-sky',journey:'editions/lunar-flight',
  patch:'editions/hoop-patch',fabric:'editions/woven-loom',impact:'editions/hoop-patch',rise:'editions/class-prism',
  roundball:'editions/bounce-sphere',weave:'editions/woven-loom',stage:'rim-print',stadium:'rim-print',
  archive:'hardwood-medallion',crafted:'hardwood-medallion',mirror:'hardwood-medallion',collection:'archive-engraving'
};

function cardArt(c,skin,number,teams,signature,patch) {
  const identity=kings[number],name=c.nameEn||c.name;
  if(skin==='king'&&identity&&identity[0]===name&&identity[1]===teams[0]){
    const gold=/\bGOLD\b/i.test(c.variant||c.parallelEn||'');
    return ['editions/royal-'+number.slice(3)+(gold?'-gold':'')];
  }
  if(skin==='retro'&&number==='81BR-17'&&name==='Christian Anderson')return ['editions/retro-anderson'];
  if(skin==='contemporary'&&teams[0]==='Charlotte Hornets')return ['editions/hornet-lacquer'];
  if(patch)return [insertArt[skin]||'editions/woven-loom'];
  const cities=[...new Set(teams.map(homeCourt).filter(Boolean))].slice(0,2);
  if(cities.length&&(signature||['base','clear','facsimile','retro'].includes(skin)))return cities.map(code=>'editions/city-'+code);
  return [insertArt[skin]||'rim-print'];
}

function artWindow(plates,coated) {
  return plates.map(key => {
    const plate = asset + key;
    const relief = coated ? '<span class="nbp-lacquer" style="--relief:url(' + plate +
      '-relief.webp)"><i></i></span>' : '';
    return '<div class="nbp-image"><img class="nbp-art" alt="" decoding="async" draggable="false" src="' +
      plate + '.webp">' + relief + '</div>';
  }).join('');
}

// Each body organizes the same recorded identity, art and finish into the geometry of a printed insert.
const compositionBySkin = {
  press:'news',court:'parquet',bounce:'sphere',comic:'panel',school:'panel',break:'panel',
  ticket:'ticket',voucher:'ticket',stands:'ticket',audio:'record',destiny:'chart',journey:'chart',
  code:'technical',project:'technical',scan:'technical',drivers:'velocity',generation:'velocity',limit:'velocity',
  stadium:'parquet',collection:'archive',crafted:'archive',archive:'archive',
  contemporary:'signed-column',script:'signed-script',level:'signed-column',applicants:'signed-ledger',
  pathway:'signed-ledger','signed-set':'signed-script',shoot:'signed-portrait',
  patch:'swatch-left',fabric:'swatch-left',impact:'swatch-right',own:'swatch-right',rise:'swatch-medal',
  roundball:'swatch-medal',weave:'swatch-band'
};

function printNames(value) {
  const parts=subjects(value);
  return parts.map(escape).join('<span class="nbp-name-divider"> / </span><wbr>');
}

function identityMarkup(name,team) {
  return '<div class="nbp-identity"><strong data-print-name>'+printNames(name)+
    '</strong><small data-print-team>'+escape(team)+'</small></div>';
}

function compositionBody({layout,title,number,name,team,picture,feature,badge,edition}) {
  const identity=identityMarkup(name,team);
  const headline='<div class="nbp-series-copy" data-print-series>'+escape(title)+'</div>';
  const code='<span class="nbp-folio" data-print-code>'+escape(number)+'</span>';
  const register='<div class="nbp-imprint">'+code+badge+'</div>';
  const strip='<div class="nbp-print-caption">'+identity+'</div>';
  const stock='<small class="nbp-edition-copy">'+escape(edition)+'</small>';
  if(layout==='ticket')return '<div class="nbp-sheet">'+headline+picture+strip+
    '<aside class="nbp-stub">'+badge+code+'</aside></div>';
  if(layout.startsWith('swatch-'))return '<div class="nbp-sheet">'+headline+register+picture+
    '<div class="nbp-mount">'+feature+'<div class="nbp-mount-info">'+identity+stock+'</div></div></div>';
  if(layout.startsWith('signed-'))return '<div class="nbp-sheet">'+headline+register+picture+
    strip+'<div class="nbp-ink-bay">'+feature+'</div></div>';
  return '<div class="nbp-sheet">'+headline+register+picture+strip+'</div>';
}

function backFace(card,tier,gold) {
  const rank=flagshipRank(card);
  const plate = '<div class="nbp-back-plate"><div class="nbp-back-engraving"></div>' +
    '<div class="nbp-back-rules"></div><div class="nbp-back-top"><b>TOPPS</b><span>26 / 27</span></div>' +
    '<div class="nbp-back-oval"><small>BASKETBALL</small><strong>Flagship</strong><i></i></div>' +
    '<div class="nbp-back-index">' + flagshipMark(rank).symbol + '</div></div>';
  return '<div aria-hidden="true" lang="en" class="card nba nbp reverse tier-'+tier+' fs-seal-'+rank+(gold?' gold-back':'')+
    '" data-light-level="'+rank+'">'+plate+'<div class="shine glint"></div></div>';
}

// Older saves may have an English value in the unlocalized field.
function printEnglish(primary,legacy,fallback='') {
  return [primary,legacy].find(value=>typeof value==='string' && value.trim() && !/\p{Script=Han}/u.test(value)) || fallback;
}

export function nbaPrint(card,back=false){
  const c=displayFlagshipCard(card);
  const tier=Math.min(5,Math.max(1,Number(c.tier)||1));
  const family=printEnglish(c.seriesEn,c.series,'BASE CARDS').toUpperCase();
  const name=printEnglish(c.nameEn,c.name),number=String(c.number || c.cardNo || '');
  const variant=printEnglish(c.parallelEn,c.parallel).trim(),row=String(c.variant || '').toUpperCase();
  const skin=skins.find(([pattern])=>pattern.test(family))?.[1] || 'base';
  if(back)return backFace(c,tier,skin==='mirror'||c.material==='golden-mirror');
  const suppliedPlate=dylanPlate(c);
  if(suppliedPlate)return dylanPrint(c,suppliedPlate,tier);
  const facsimile=family.includes('FACSIMILE');
  const signature=!facsimile && (c.category==='AUTOGRAPH' || c.material==='ink' || /AUTOGRAPH|SIGNATURE|GAME SCRIPT|CONTEMPORARY MARKS|^SIGNED$/.test(family));
  const patch=c.category==='RELIC' || c.material==='fabric' || /RELIC|FRANCHISE FABRICS|OWN THE GAME/.test(family);
  const team=printEnglish(c.teamEn,c.team),teams=team.split(' / '),teamKey=teams[0].split(' ').at(-1);
  const [main,alt]=paint[teamKey] || ['#3b5864','#d7b078'];
  const foilColor=Object.keys(ink).find(k=>new RegExp('(?:^| )'+k+'(?: |$)').test(row));
  const foil=ink[foilColor] || (skin==='mirror'?'#d7ae56':'#b5c2ca');
  const pattern=/WOOD/.test(row)?'wood':/GLITTER|DIAMANTE|FOILFRACTOR|CONFETTI|SAND/.test(row)?'crystal':/RAINBOW|HOLO|CHROME|REFRACTOR/.test(row)?'rainbow':/FOIL|PLATINUM|CLEAR|METAL/.test(row)?'foil':'plain';
  const style='--nbp-team:'+main+';--nbp-accent:'+alt+';--nbp-foil:'+foil+';--foil:'+foil;
  const title = c.teamCombo ? 'Team Collection' : brand[skin] || cleanFamily(family);
  const plates = cardArt(c,skin,number,teams,signature,patch);
  const cityArt = plates[0].startsWith('editions/city-');
  const englishTitle=skin==='shoot'&&family.includes('DUAL')?'Rookie Photo Shoot Dual Autographs':
    skin==='shoot'?'Rookie Photo Shoot Autographs':skin==='realone'?'Flagship Real One Autographs':
    skin==='retro'?(family.includes('CHROME')?'1981–82 Chrome':'1981–82 Topps')+(signature?' Autographs':''):
    skin==='facsimile'?'Facsimile Autographs':title;
  const layout=skin==='shoot'&&subjects(name).length>1?'signed-dual':compositionBySkin[skin]||'';

  const feature=signature||facsimile?
    '<div class="nbp-signed"><div class="nbp-marks">'+subjects(name).map(n=>penMark(n,facsimile?'foil':'ink','nbp-ink-drawing')).join('')+'</div><small>'+
      (facsimile?'FACSIMILE PRINT':'SIMULATED INK')+'</small></div>':
    patch?'<div class="nbp-window"><div></div></div>':'';
  const edition=variant || (signature?'Autograph':patch?'Relic':facsimile?'Facsimile':skin==='base'?'Base card':'Flagship');
  const finish=nbaFinishClass(c);
  const classes=['card nba nbp front','tier-'+tier,'nbp-'+skin,'nbp-'+pattern,layout?'nbp-composed layout-'+layout:'nbp-legacy',finish,signature?'nbp-auto':'',
    facsimile?'nbp-stamp':'',patch?'nbp-relic':'',variant?'nbp-parallel':'',cityArt?'nbp-city':'',
    skin==='king'?'nbp-royal':'',skin==='king'&&/GOLD/.test(row)?'nbp-royal-gold':'',
    skin==='retro'&&family.includes('CHROME')?'nbp-chrome-retro':'',signature&&redSignatureInk(c)?'nbp-red-ink':'',
    /BLACKOUT/.test(family)?'nbp-blackout':'',/TEAM COLOR BORDER/.test(family)?'nbp-team-border':'',
    /PLAYER NUMBER/.test(family)?'nbp-number-variation':'',teams.length>1?'nbp-multi':'',
    plates[0]==='editions/hornet-lacquer'?'nbp-lacquer-signature':'',name.length>25?'nbp-long':''].filter(Boolean).join(' ');
  const rimText=skin==='base'?(homeCourt(teams[0])||'NBA').toUpperCase():skin==='retro'?'Topps':'2026 / 27';
  const treatment = tier>=2 || Boolean(variant) || Boolean(c.serial) || skin==='mirror'||skin==='king';
  const royalSuit=({'AK-3':'♥','AK-4':'♣','AK-8':'♦','AK-12':'♦'})[number]||['♠','♦','♣','♥'][(Number(number.slice(3))||0)%4];
  const corner=skin==='king'?'<span class="nbp-pip upper">K<i>'+royalSuit+'</i></span><span class="nbp-pip lower">K<i>'+royalSuit+'</i></span>':'';
  const picture='<div class="nbp-field">'+artWindow(plates,treatment)+nbaFinishFilm(finish)+'</div>';
  const badge=c.rc?'<img class="nbp-rc" src="/pack-studio-iphone/assets/nba-print/topps-rc-2026-27.webp" alt="RC" draggable="false" decoding="async">':'';
  const end=foilSerial(c.serial)+'<div class="nbp-finish"></div><div class="shine glint"></div></div>';
  const front='<div aria-hidden="true" lang="en" class="'+classes+'" style="'+style+'">';
  if(layout){
    return front+compositionBody({layout,title:englishTitle,number,name,team,picture,feature,badge,edition})+end;
  }
  const folio='<span class="nbp-folio" data-print-code>'+escape(number)+'</span>';
  const mastHasTitle=['base','retro','realone','facsimile'].includes(skin);
  const mastLabel=mastHasTitle?englishTitle:'TOPPS BASKETBALL';
  return front+picture+'<div class="nbp-presslines"></div>'+corner+
    '<div class="nbp-mast"><strong>'+rimText+'</strong><span'+(mastHasTitle?' data-print-series':'')+'>'+escape(mastLabel)+'</span></div>'+badge+folio+
    '<div class="nbp-title"'+(mastHasTitle?'':' data-print-series')+'>'+(skin==='poster'?'<span>Poster</span><span>Factory</span>':escape(englishTitle))+'</div>'+feature+
    '<div class="nbp-caption"><small data-print-team>'+escape(team)+'</small><strong data-print-name>'+printNames(name)+'</strong>'+
    '<div class="nbp-index"><span>'+escape(edition)+'</span></div></div>'+end;
}
