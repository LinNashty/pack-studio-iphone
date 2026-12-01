import {flagshipRank} from './rarity-light.js';

export function manualReveal(card,product){
  if(!card)return false;
  if(card.serial||card.serialCap||card.cap||['SP','SSP'].includes(card.marketTag||card.marketLabel))return true;
  if(product==='nba')return flagshipRank(card)>=6||['AUTOGRAPH','RELIC'].includes(card.category);
  return card.tier>=4||(product==='wtt'&&['cover','facsimile','auto','relic','dimensional','celadon'].includes(card.seriesId));
}

export function ordinarySlots(cards,product){
  return cards.flatMap((card,i)=>manualReveal(card,product)?[]:[i]);
}

export function initialPack(mode,first,product){
  return {mode,order:mode==='hand'&&!manualReveal(first,product)?[0]:[],current:mode==='hand'?0:null};
}

export function firstUnseen(order,count){
  for(let i=0;i<count;i++)if(!order.includes(i))return i;
  return -1;
}

// The open pack owns two independent facts: which positions have been seen, and
// which card is on top. A protected top position may still be back-side up.
export function advancePack(pack,event,count){
  const {position,action}=event;
  if(action==='bulk'){
    const fresh=event.positions.filter(i=>!pack.order.includes(i));
    if(!fresh.length)return pack;
    const order=[...pack.order,...fresh], next=firstUnseen(order,count);
    return {...pack,order,current:next>=0?next:fresh.at(-1)};
  }
  if(!Number.isInteger(position)||position<0||position>=count)return pack;
  const seen=pack.order.includes(position);
  if(action==='current')return seen&&position!==pack.current?{...pack,current:position}:pack;
  if(seen)return pack;
  if(pack.mode==='hand'&&firstUnseen(pack.order,count)!==position)return pack;
  if(action==='hold')return pack.mode==='hand'&&position!==pack.current?{...pack,current:position}:pack;
  if(action==='reveal')return {...pack,order:[...pack.order,position],current:position};
  return pack;
}
