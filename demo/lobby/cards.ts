import type { Kind } from './path';

const CARDS: { kind: Kind; tag: string; name: string; pitch: string; pic: string }[] = [
  {
    kind: 'solo',
    tag: 'OFFLINE',
    name: 'Battle',
    pitch: 'Play against bots, offline.',
    pic: 'BATTLE',
  },
  {
    kind: 'multi',
    tag: 'ONLINE',
    name: 'Multiplayer',
    pitch: 'Create a game or join one on a server.',
    pic: 'VS',
  },
];

/** The first step's cards (Battle, Multiplayer), in the look of the mode cards; `pick` runs with the way chosen. */
export const playCards = (root: HTMLElement, pick: (kind: Kind) => void) => {
  for (const c of CARDS) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'mode-card play-card';
    card.dataset.kind = c.kind;
    card.innerHTML =
      `<span class="art"><span class="pic"><i>${c.pic}</i></span><b>${c.tag}</b></span>` +
      `<span class="body"><strong>${c.name}</strong><em>${c.pitch}</em>` +
      `<span class="cta">Choose ${c.name.toLowerCase()} →</span></span>`;
    card.addEventListener('click', () => pick(c.kind));
    root.append(card);
  }
};
