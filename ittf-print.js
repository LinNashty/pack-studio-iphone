import {goldInk} from './ittf-gold-ink.js';
import {cards,backs} from './assets/ittf-print/manifest.js';

const finishes=['cold','hot','uv'];

function registeredFinishes(masks) {
  return finishes.filter(key=>masks[key]).map(key=>
    '<i class="ittf-deposit deposit-'+key+'" style="--plate:url('+masks[key]+')"><i></i></i>'
  ).join('');
}

function foil(card, plate) {
  // The full carrier reacts to light. The two white underprints control how
  // much spectrum remains visible beneath the ink at each point in the design.
  const transmission=plate.masks.underprint;
  const glossy='<div class="ittf-coating"><i class="ittf-clearcoat"></i></div>';
  const spectrum='<pack-press-foil class="press-surface" style="--orbit-duration:'+
    (card.gold?7100:9200)+'ms;--orbit-delay:-2250ms"><i class="press-angle"><i class="press-orbit">'+
    '<i class="card__shine"></i><i class="card__glare"></i></i></i></pack-press-foil>';
  return glossy+'<div class="ittf-stock"'+(transmission?' style="--underprint:url('+transmission+')"':'')+'>'+
    spectrum+'</div>'+registeredFinishes(plate.masks)+
    (card.gold?goldInk(card.artKey,plate.masks.screenGold):'');
}

function reverseStock(card,underprint) {
  const pigment=card.gold?'back-wsg-ink.webp':'back-ws-ink.webp';
  const reflection=(material,content='')=>'<i class="vault-angle"><i class="vault-beam '+material+'">'+content+'</i></i>';
  return '<pack-press-foil class="ittf-vault">'+
    '<i class="ittf-back-stock" style="--plate:url('+underprint+')">'+reflection('vault-lacquer')+'</i>'+
    '<i class="ittf-back-foil" style="--pigment:url(/pack-studio-iphone/assets/ittf-print/'+pigment+')">'+
    reflection('vault-metal','<i class="card__shine"></i><i class="card__glare"></i>')+
    '<i class="vault-grain">'+reflection('vault-spark')+'</i></i></pack-press-foil>';
}

// Keep decoded images alive only for the pack on the table. The same file is
// often used on several backs; all callers share its pending request.
export function packPrints(pack,signal) {
  const images=new Map();
  signal.addEventListener('abort',()=>{
    for(const {image} of images.values())if(!image.complete)image.removeAttribute('src');
    images.clear();
  },{once:true});
  function load(path,priority) {
    if(signal.aborted)return Promise.reject(signal.reason);
    const cached=images.get(path);
    if(cached){
      if(priority==='high')cached.image.fetchPriority='high';
      return cached.ready;
    }
    const image=new Image();
    image.decoding='async'; image.fetchPriority=priority;
    image.src=path;
    // A stalled connection should eventually release the control for a retry.
    // Removing a still-pending source rejects its decode without touching any
    // rendered card or poisoning the next attempt for that URL.
    const timer=setTimeout(()=>{if(!image.complete)image.removeAttribute('src');},15000);
    const ready=image.decode().catch(error=>{
      if(images.get(path)?.image===image)images.delete(path);
      throw error;
    }).finally(()=>clearTimeout(timer));
    images.set(path,{image,ready});
    return ready;
  }
  return (slot,back,priority='high')=>{
    const card=pack[slot],plate=cards[card.artKey];
    const ready=load(back?plate.back:plate.front,priority);
    if(!back&&card.gold)return Promise.all([ready,load('/pack-studio-iphone/assets/ittf-print/gold-ink/'+card.artKey+'.webp',priority)]);
    return ready;
  };
}

export function ittfPrint(card,back=false) {
  const plate=cards[card.artKey];
  if(!plate)throw new Error('Unknown ITTF print '+card.artKey);
  const edition=card.gold?'wsg':card.seriesId;
  const asset=back?plate.back:plate.front;
  const landscape=plate.landscape;
  const mask=back?backs[asset]?.masks?.underprint:null;
  const coating=back?(mask?reverseStock(card,mask):'')
    :edition==='os'?'':foil(card,plate);
  const stock=back?(mask?' data-rarity="rare shiny"':''):(edition==='os'?'':' data-rarity="rare holo"');
  return '<div aria-hidden="true" class="card ittf '+(back?'reverse':'front')+(mask?' masked':'')+' tier-'+card.tier+
    '" data-edition="'+edition+'" data-art="'+card.artKey+'"'+(landscape?' data-wide':'')+stock+'>'+
    '<div class="ittf-trim"><div class="ittf-print-sheet"><img class="ittf-ink" src="'+asset+
    '" alt="" decoding="async" draggable="false">'+coating+'</div></div></div>';
}
