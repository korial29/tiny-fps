// The Conquest card of the modes step, in the look of the mode cards. Solo only: the page hides it
// in multiplayer.
export const conquestCard = (root: HTMLElement, open: () => void): HTMLButtonElement => {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'mode-card play-card conquest-card';
  card.innerHTML =
    `<span class="art"><span class="pic">CONQUEST</span><b>SOLO</b></span>` +
    `<span class="body"><strong>Conquest</strong><em>Three factions, one planet, a mad dictator.</em>` +
    `<span class="facts"><span>Solo</span><span>12 territories</span><span>Turn by turn</span></span>` +
    `<span class="lore"><small>Story</small>A dictator pits three factions against each other for his planet, while his people watch. Pick a faction once, take territory after territory, and hold your capital.</span>` +
    `<span class="cta">Start the conquest →</span></span>`;
  card.addEventListener('click', open);
  root.append(card);
  return card;
};
