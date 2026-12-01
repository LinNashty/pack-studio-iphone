const layouts = {
  hobby: { regular: 20, bonus: 1 },
  jumbo: { regular: 10, bonus: 2 }
};
export const bonusCount = format => layouts[format]?.bonus || 0;
export function regularPacks(run){
  const rule=!run.review&&run.product==='nba'&&layouts[run.format];
  return rule && run.packsPerBox === rule.regular + rule.bonus ? rule.regular : run.packsPerBox;
}
export function isSilver(run,index){
  return index>=regularPacks(run)&&index<run.packsPerBox;
}
export const cardSlots = (run,index) => isSilver(run,index) ? 5 : run.cardsPerPack;
export function totalCards(run){
  const regular=regularPacks(run);
  return run.boxCount*(regular*run.cardsPerPack+(run.packsPerBox-regular)*5);
}
