// The tactics view's sidebar (the user, 2026-12-21, after Dune 2000: buying troops in the match went
// unseen in a small panel): the right side's full height, from the top the radar (radar.ts), the
// points, a card for each kind of squad to buy and our squads with their reinforcements; the
// selected squads' orders are the command bar's, at the bottom (commands.ts). Both let the mouse through, as our cursor is drawn:
// hits.ts finds what a click is on, control.ts does it.
import { DROP_DELAY, MAX_SQUADS } from '../../src/shared/tactics/data';
import type { Squad } from '../../src/shared/tactics/squads';
import { barHtml } from './commands';
import { tip } from './tip';

export interface Sidebar {
  /** Our side's reinforcement points, and what it earns a second. */
  bank: number;
  income: number;
  /** The kinds sold, `price` Infinity with every slot taken (recruit.ts recruitCost()). */
  kinds: readonly {
    name: string;
    about: string;
    role: number;
    size: number;
    cost: number;
    price: number;
  }[];
  squads: readonly {
    name: string;
    role: number;
    up: number;
    of: number;
    doing: string;
    aggressive: boolean;
    formation: string;
    selected: boolean;
    /** What reinforcing it costs now (Infinity: nothing to buy), and its drop's seconds to land. */
    cost: number;
    coming?: number;
    /** Most of its fighters up hold the high ground over their enemy (height.ts). */
    high?: boolean;
  }[];
  selected: readonly Squad[];
}

/** A bar filled to `share`, 0 to 1. */
const bar = (share: number): string =>
  `<i class="bar"><i style="width:${Math.round(100 * Math.max(0, Math.min(1, share)))}%"></i></i>`;

const face = (src: string | undefined) => `<img src="${src ?? ''}" alt="">`;

/** The points and the cards: a card fills up as the bank nears its price, and lights once we can pay. */
export const buildHtml = (s: Sidebar, art: (role: number) => string | undefined): string => {
  const full = s.squads.length >= MAX_SQUADS;
  const cards = s.kinds.map((k, n) => {
    const can = k.price <= s.bank;
    const about =
      `${k.about} ${k.size} fighters, ${k.cost} points, there in ${DROP_DELAY} s. ` +
      (full
        ? 'Every squad slot is taken.'
        : can
          ? 'Shift+click: land on a flank you hold.'
          : `${Math.ceil(k.cost - s.bank)} points short.`);
    return (
      `<div data-recruit="${n}" class="card${full ? ' full' : can ? ' can' : ''}" data-tip="${tip(`Buy ${k.name}`, `Shift+${n + 1}`, about)}">` +
      `${face(art(k.role))}<strong>${k.cost}</strong>${bar(full ? 0 : s.bank / k.cost)}</div>`
    );
  });
  return (
    `<div class="points" data-tip="${tip('Points', '', 'They buy and reinforce squads. Each point you hold brings more.')}"><b>${Math.floor(s.bank)}</b><small>+${s.income}/s</small></div>` +
    `<h2>Build</h2><div class="cards">${cards.join('')}</div>`
  );
};

/** Squad `k`'s portrait: its number, its fighters up as pips, its drop's countdown over it. */
const portrait = (
  q: Sidebar['squads'][number],
  k: number,
  art: (role: number) => string | undefined,
): string => {
  const pips = Array.from({ length: q.of }, (_, i) => `<u class="${i < q.up ? 'up' : ''}"></u>`);
  const about =
    `${q.up} of ${q.of} fighters up. ${q.doing}, ${q.aggressive ? 'auto attack' : 'defend'}, ${q.formation}.` +
    `${q.high ? ' On high ground.' : ''} Shift+click: add to the selection.`;
  return (
    `<div data-squad="${k}" class="face${q.selected ? ' sel' : ''}${q.up ? '' : ' down'}" data-tip="${tip(q.name, String(k + 1), about)}">` +
    `${face(art(q.role))}<em>${k + 1}</em>${q.high ? '<i class="high">▲</i>' : ''}` +
    `${q.coming === undefined ? '' : `<span class="drop">${Math.ceil(q.coming)}</span>`}` +
    `<span class="pips">${pips.join('')}</span></div>`
  );
};

/** Our squads' portraits, each over its reinforcement's price, and the free slots. */
export const squadsHtml = (s: Sidebar, art: (role: number) => string | undefined): string =>
  `<h2>Squads</h2><div class="squads">` +
  Array.from({ length: MAX_SQUADS }, (_, k) => {
    const q = s.squads[k];
    if (!q) {
      return '<div class="slot"></div>';
    }
    const what = q.up ? 'Reinforce' : 'Buy back';
    const call =
      q.cost < Infinity
        ? `<b data-buy="${k}" class="${q.cost <= s.bank ? 'can' : ''}" data-tip="${tip(`${what} ${q.name}`, 'R', `Its fallen fighters come back for ${q.cost} points. Shift+click: land on a flank you hold.`)}">+${q.cost}</b>`
        : '';
    return `<div>${portrait(q, k, art)}${call}</div>`;
  }).join('') +
  '</div>';

/** Draws the sidebar's parts, hidden with nothing to show; each touches the page only on a change. */
export const createSidebar = (
  el: { root: HTMLElement; build: HTMLElement; squads: HTMLElement; bar: HTMLElement },
  art: (role: number) => string | undefined,
) => {
  const drawn = new Map<HTMLElement, string>();
  const put = (part: HTMLElement, html: string) => {
    if (drawn.get(part) !== html) {
      drawn.set(part, html);
      part.innerHTML = html;
    }
  };
  return (s: Sidebar | undefined): void => {
    el.root.hidden = !s;
    // A menu of its own, there while squads are selected.
    el.bar.hidden = !s?.selected.length;
    // The boards centred over the view make room for it (skin.ts).
    el.root.parentElement?.classList.toggle('side', !!s);
    el.root.parentElement?.classList.toggle('orders', !el.bar.hidden);
    if (s) {
      put(el.build, buildHtml(s, art));
      put(el.squads, squadsHtml(s, art));
      if (s.selected.length) {
        const faces = s.squads.map((q, k) =>
          q.selected ? portrait({ ...q, selected: false }, k, art) : '',
        );
        put(el.bar, barHtml(s.selected, faces.join('')));
      }
    }
  };
};
