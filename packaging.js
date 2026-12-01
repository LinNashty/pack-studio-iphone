import {warmITTFBox} from './packaging-ittf.js';

const centenary = {
  box:{src:'/pack-studio-iphone/assets/ittf-pack/box.webp',label:'百周年纪念版纸盒',width:714,height:1106},
  pack:{src:'/pack-studio-iphone/assets/ittf-pack/pack.webp',label:'百周年纪念版密封铝箔包',width:342,height:574},
  cover:{src:'/pack-studio-iphone/assets/ittf-pack/cover.webp',label:'荣耀之路收藏卡百周年纪念版',width:1320,height:1255},
};

// Every photograph is keyed to both its retail format and sealed unit.
const catalog = await fetch('/pack-studio-iphone/assets/flagship/manifest.json').then(r=>r.ok?r.json():{}).catch(()=>({}));
export function packagePhoto(format,unit) {
  if(format==='ittf'){
    if(unit==='box')warmITTFBox();
    return centenary[unit]||null;
  }
  const entry=catalog[format]?.[unit];
  return entry?.src?.startsWith('/pack-studio-iphone/assets/flagship/') ? entry : null;
}
export function packageSources(format) {
  const entries=Object.values(catalog[format] || {});
  return entries.filter((entry,i)=>/^https:\/\//.test(entry?.source) && entries.findIndex(other=>other?.source===entry.source)===i)
    .map(entry=>entry.sourceLabel ? {...entry,label:entry.sourceLabel} : entry);
}
