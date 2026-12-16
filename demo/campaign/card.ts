// The Campaign card of the modes step, in the look of the mode cards. Solo only: the page hides it
// in multiplayer.
export const campaignCard = (root: HTMLElement, open: () => void): HTMLButtonElement => {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'mode-card play-card campaign-card';
  card.innerHTML =
    `<span class="art"><span class="pic">STORY</span><b>CAMPAIGN</b></span>` +
    `<span class="body"><strong>Campaign</strong><em>A tournament run by a mad dictator.</em>` +
    `<span class="facts"><span>Solo</span><span>4 maps</span><span>3 lives</span></span>` +
    `<span class="lore"><small>Story</small>The best fighters of the galaxy were teleported to his arena to fight for his amusement. Pick your class once, then win map after map.</span>` +
    `<span class="cta">Start the campaign →</span></span>`;
  card.addEventListener('click', open);
  root.append(card);
  return card;
};
