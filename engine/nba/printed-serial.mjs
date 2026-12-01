// The /500 figure in the Flagship sell sheet is a print-run preview.
// The observed cards have no foil-stamped copy number.
export function flagshipPrintedCap(cap) {
  return Number(cap) === 500 ? null : cap;
}

export function displayFlagshipCard(card) {
  if (Number(card.serialCap) !== 500 && !/[/／]\s*0*500\s*$/.test(card.serial || '')) return card;
  return {...card,serial:'',serialCap:null,serialIndex:null};
}
