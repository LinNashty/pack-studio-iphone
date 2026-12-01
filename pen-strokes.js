import {columns,rows,cellRatio,sheets,signedNames,referencePlate} from './signature-plates.js';

const plateRoot='/pack-studio-iphone/assets/print/signatures/';
const normalized=name=>String(name||'').normalize('NFKD').toLowerCase().replace(/[^a-z0-9\p{Script=Han}]/gu,'');
export const wangSource='https://www.cardhobby.com.cn/market/item/83761631';
export const hasWangInk=card=>card.product==='wtt'&&
  (card.name==='王楚钦'||normalized(card.nameEn)==='wangchuqin')&&
  ['facsimile','auto'].includes(card.seriesId);

export function redSignatureInk(card){
  // Red foil and red marker are separate physical features.
  const pen=String(card.signatureInk||card.inkColor||'').trim();
  if(pen)return /^(?:red(?:[ -](?:ink|pen|marker))?|红(?:色)?(?:墨(?:迹|水)?|笔(?:签)?|签)?)$/i.test(pen);
  const description=[card.version,card.variant,card.parallelEn,card.parallel].filter(Boolean).join(' ');
  if(/\bred[ -](?:ink|pen|marker)\b|红笔|红墨/i.test(description))return true;
  const photoShoot=String(card.seriesEn||card.series||'').toUpperCase()==='ROOKIE PHOTO SHOOT AUTOGRAPHS';
  const redEdition=/^ROOKIE PHOTO SHOOT AUTOGRAPHS RED$/i.test(card.variant||'') ||
    (photoShoot && [card.parallelEn,card.parallel].some(label=>/^(?:red|红色?)$/i.test(label||'')));
  const referenceCopy=Number(card.serialIndex)===1&&Number(card.serialCap)===5 || /^0*1\s*[/／]\s*0*5$/.test(card.serial||'');
  return redEdition && referenceCopy && /^RPS-CW$/i.test(card.number||card.cardNo||card.code||'');
}

export function penMark(name,kind,extraClass,nativeName=''){
  const person=normalized(name),native=normalized(nativeName);
  const reference=native==='王楚钦'||person==='wangchuqin';
  let style;
  if(reference){
    style='--nib:url('+plateRoot+referencePlate+');';
  }else{
    const slot=signedNames[native]??signedNames[person];
    if(!Number.isInteger(slot))return '';
    const sheet=sheets[Math.floor(slot/(columns*rows))];
    const col=slot%columns,row=Math.floor(slot/columns)%rows;
    style='--nib:url('+plateRoot+sheet+');--nib-size:'+columns*100+'% '+rows*100+
      '%;--nib-x:'+col*100/(columns-1)+'%;--nib-y:'+row*100/(rows-1)+'%;--cell-ratio:'+cellRatio+';';
  }
  const finish=kind==='foil'?'pen-foil':'pen-ink';
  return '<i aria-hidden="true" class="pen-mark '+extraClass+' '+finish+
    (reference?' pen-reference':' pen-sheet')+'" style="'+style+'"><i class="pen-body"></i></i>';
}
