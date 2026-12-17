// The Conquest card, first and featured on the title page's first step (the user, 2026-12-16), in
// the look of the mode cards. It opens the conquest at once, with no detour through Battle's steps.
export const conquestCard = (root: HTMLElement, open: () => void): HTMLButtonElement => {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'mode-card play-card conquest-card';
  card.innerHTML =
    `<span class="art"><span class="pic">CONQUEST</span><b>CAMPAIGN</b></span>` +
    `<span class="body"><strong>Conquest</strong><em>Three factions, one planet, a mad dictator.</em>` +
    `<span class="facts"><span>Solo</span><span>12 territories</span><span>Turn by turn</span></span>` +
    `<span class="lore"><small>Story</small>A dictator pits three factions against each other for his planet, while his people watch. Pick a faction once, take territory after territory, and hold your capital.</span>` +
    `<span class="cta">Start the conquest →</span></span>`;
  card.addEventListener('click', open);
  root.prepend(card);
  return card;
};
