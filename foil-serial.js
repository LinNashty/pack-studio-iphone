// The die marks only the actual issue number. Keep stored values and leading zeroes.
export function foilSerial(value){
  const serial=String(value??'').trim();
  if(!serial)return '';
  const text=serial.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  return '<span class="foil-serial" data-stamp="'+text+'"><span class="foil-metal">'+text+'</span></span>';
}

export function seatSerial(print,value){
  if(!value||print.slice(0,print.indexOf('>')).includes('data-stamp-seat="artwork"'))return print;
  // The renderer returns a single card div. Keep its outside dimensions and
  // use the remaining paper below the illustration as the foil-stamping area.
  const stamp=foilSerial(value),start=print.indexOf('>')+1,end=print.lastIndexOf('</div>');
  if(!print.includes(stamp)||!start||end<start)return print;
  const ink=print.slice(start,end).replace(stamp,'');
  return print.slice(0,start)+'<div class="foil-print-panel">'+ink+'</div>'+
    '<div class="foil-register"><span class="foil-edition-label">LIMITED EDITION</span>'+
    stamp+'</div></div>';
}
