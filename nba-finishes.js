// Only the print layer uses these families. Odds, rarity, names and serials stay with the card record.
const finishes = [
  [/SUPER\s*FRACTOR/, 'super'],
  [/FOIL\s*FRACTOR/, 'foilfractor'],
  [/\bMOJO\b|1981\s+82\s+TOPPS\s+CHROME\s+BASKETBALL/, 'mojo'],
  [/\bSHIMMER\b|闪丝折|流光折/, 'shimmer'],
  [/SAND\s*GLITTER/, 'sand'],
  [/DIAMANT[ÉE]/, 'diamond'],
  [/HOLO\s*FOIL/, 'holo'],
  [/RAINBOW/, 'rainbow'],
  [/\bREFRACTOR\b/, 'refraction'],
  [/\bWOOD\b/, 'wood']
];

export function nbaFinishClass(c) {
  const words = [c.variant, c.parallelEn, c.seriesEn, c.parallel].filter(Boolean)
    .join(' ').toUpperCase().replace(/[–—-]/g, ' ');
  const treatment = finishes.find(([pattern]) => pattern.test(words));
  if (!treatment) return '';
  const colored = /\b(?:ROSE GOLD|GOLD|YELLOW|BLUE|RED|GREEN|ORANGE|BLACK|PURPLE|PINK|AQUA|PLATINUM|SILVER)\b/.test(words);
  return 'nbf nbf-' + treatment[1] + (colored ? ' nbf-dyed' : '');
}

export function nbaFinishFilm(finish) {
  if (!finish) return '';
  return '<i class="nbf-film" aria-hidden="true"><i class="nbf-channel nbf-a"><i></i></i><i class="nbf-channel nbf-b"><i></i></i></i>';
}
