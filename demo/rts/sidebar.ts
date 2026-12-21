// The tactics view's sidebar (the user, 2026-12-21, after Dune 2000: buying troops in the match went
// unseen in a small panel): the right side's full height, from the top the radar (radar.ts), the
// points, a card for each kind of squad to buy, our squads with their reinforcements, and the
// selected squads' orders (commands.ts). It lets the mouse through, as our cursor is drawn:
// hits.ts finds what a click is on, control.ts does it.
import { DROP_DELAY, MAX_SQUADS } from '../../src/shared/tactics/data';
import type { Squad } from '../../src/shared/tactics/squads';
import { menuHtml } from './commands';

/** The sidebar's width, CSS pixels. */
export const SIDEBAR_W = 232;

export interface Sidebar {
  /** Our side's reinforcement points, and what it earns a second. */
  bank: number;
  income: number;
  /** The kinds sold, `price` Infinity with every slot taken (recruit.ts recruitCost()). */
  kinds: readonly { name: string; role: number; size: number; cost: number; price: number }[];
  squads: readonly {
    name: string;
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

/** The points and the cards: a card fills up as the bank nears its price, and lights once we can pay. */
export const buildHtml = (s: Sidebar, art: (role: number) => string | undefined): string => {
  const full = s.squads.length >= MAX_SQUADS;
  const cards = s.kinds.map((k, n) => {
    const src = art(k.role);
    const can = k.price <= s.bank;
    return (
      `<div data-recruit="${n}" class="card${full ? ' full' : can ? ' can' : ''}">` +
      `${src ? `<img src="${src}" alt="">` : '<img alt="">'}<em>⇧${n + 1}</em>` +
      `<b>${k.name}</b><small>× ${k.size}</small><strong>${k.cost}</strong>${bar(full ? 0 : s.bank / k.cost)}</div>`
    );
  });
  return (
    `<div class="points"><span><b>${Math.floor(s.bank)}</b> points</span><small>+${s.income}/s</small></div>` +
    `<h2>Buy a squad <small>${s.squads.length}/${MAX_SQUADS}${full ? ' · full' : ''}</small></h2>` +
    `<div class="cards">${cards.join('')}</div>`
  );
};

/** Our squads: a line each, with its fighters up, what it does, and its reinforcement or its drop. */
export const squadsHtml = (s: Sidebar): string =>
  `<h2>Squads <small>0 selects all</small></h2>` +
  s.squads
    .map((q, k) => {
      const pips = Array.from(
        { length: q.of },
        (_, i) => `<u class="${i < q.up ? 'up' : ''}"></u>`,
      );
      const call =
        q.cost < Infinity
          ? `<b data-buy="${k}" class="${q.cost <= s.bank ? 'can' : ''}">${q.up ? 'Reinforce' : 'Buy back'} ${q.cost}</b>`
          : '';
      const drop =
        q.coming === undefined
          ? ''
          : `<span class="drop">lands in ${Math.ceil(q.coming)} s</span>${bar(1 - q.coming / DROP_DELAY)}`;
      return (
        `<div data-squad="${k}" class="squad${q.selected ? ' sel' : ''}">` +
        `<div><strong>${k + 1}</strong> ${q.name} <span class="pips">${pips.join('')}</span>${call}</div>` +
        `<small>${drop || `${q.doing} · ${q.aggressive ? 'attack' : 'defend'} · ${q.formation}`}` +
        `${q.high ? ' <span class="high">▲ high</span>' : ''}</small></div>`
      );
    })
    .join('');

/** Draws the sidebar's parts, hidden with nothing to show; each touches the page only on a change. */
export const createSidebar = (
  el: { root: HTMLElement; build: HTMLElement; squads: HTMLElement; menu: HTMLElement },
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
    // The boards centred over the view make room for it (page.ts).
    el.root.parentElement?.classList.toggle('side', !!s);
    if (s) {
      put(el.build, buildHtml(s, art));
      put(el.squads, squadsHtml(s));
      put(el.menu, menuHtml(s.selected));
    }
  };
};
