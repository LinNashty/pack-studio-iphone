const directory='/pack-studio-iphone/assets/ittf-print/gold-ink/';

export function goldInk(artKey, screenPlate) {
  // The registered image carries the physical edges and fixed grains.
  // Its alpha also describes the four-colour gold title strokes and card
  // number. The original spot plate adds a second response on the thick ink.
  const registered=directory+artKey+'.webp';
  return '<div class="world-gold-ink" style="--gold-register:url('+registered+');--gold-screen:url('+screenPlate+')">'+
    '<img class="world-gold-body" src="'+registered+'" alt="" decoding="async" draggable="false">'+
    '<i class="world-gold-relief"><i></i></i><i class="world-gold-powder"><i></i></i></div>';
}
