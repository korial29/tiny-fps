// The Conquest card, first and featured on the title page's first step (the user, 2026-12-16), in
// the look of the mode cards. It opens the conquest at once, with no detour through Battle's steps.
// Once a faction has beaten the Dictator, a badge says so (the user, 2026-12-19).
import { FACTION_NAMES } from '../../src/client/conquest/data';
import { esc } from './frame';
export const conquestCard = (root: HTMLElement, open: () => void): HTMLButtonElement => {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'mode-card play-card conquest-card';
  card.innerHTML =
    `<span class="art"><span class="pic"><i>CONQUEST</i></span><b>CAMPAIGN</b></span>` +
    `<span class="body"><strong>Conquest</strong><em>Three factions, one planet, a mad dictator.</em>` +
    `<span class="facts"><span>Solo</span><span>12 territories</span><span>Turn by turn</span></span>` +
    `<span class="lore"><small>Story</small>A dictator pits three factions against each other for his planet, while his people watch. Pick a faction once, take territory after territory, and hold your capital.</span>` +
    `<span class="complete" hidden></span>` +
    `<span class="cta">Start the conquest →</span></span>`;
  card.addEventListener('click', open);
  root.prepend(card);
  return card;
};

/** The card's badge: the factions (their classes) that beat the Dictator, hidden while none has. */
export const markCard = (card: HTMLElement, wins: readonly number[]) => {
  const badge = card.querySelector<HTMLElement>('.complete')!;
  badge.hidden = !wins.length;
  badge.innerHTML = wins.length
    ? `★ Conquest complete: ${wins.map(f => esc(FACTION_NAMES[f])).join(', ')}`
    : '';
};
