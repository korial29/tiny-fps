// The tactics view's sidebar (the user, 2026-12-21, after Dune 2000: buying troops in the match went
// unseen in a small panel): the right side's full height, from the top the radar (radar.ts), the
// points and a card for each kind of squad to load. Our squads stand in a strip of their own at the
// bottom (strip.ts, the user, 2026-12-23), over the selected ones' orders (commands.ts). They let the
// mouse through, as our cursor is drawn: hits.ts finds what a click is on, control.ts does it.
//
// A card loads as Dune 2000's icons do (the user, 2026-12-23): a click starts it, a dial sweeps its
// picture clear, a click holds it, another goes on, the right button gives it up (training.ts).
// On a map with motor pools the vehicles come last (vehicles/tiles.ts).
import { DROP_DELAY, FORWARD_DELAY, MAX_SQUADS } from '../../src/shared/tactics/data';
import type { Training } from '../../src/shared/tactics/loading';
import type { Squad } from '../../src/shared/tactics/squads';
import { barHtml } from './commands';
import { badge } from './insignia';
import type { Art } from './portraits';
import { face, stripHtml } from './strip';
import { tip } from './tip';
import type { CarArt } from './vehicles/pictures';
import { motorHtml, motorShare } from './vehicles/tiles';
import type { Motor } from './vehicles/tiles';

export interface Sidebar {
  /** Our side's reinforcement points, and what it earns a second. */
  bank: number;
  income: number;
  /** The points a kill brings it now, while it is behind (bounty.ts). */
  bounty?: number;
  /** The kinds sold at `cost`, `price` the same or Infinity with every slot taken (recruit.ts recruitCost()). */
  kinds: readonly {
    name: string;
    about: string;
    role: number;
    size: number;
    cost: number;
    price: number;
    /** Its squad being loaded. */
    training?: Training;
  }[];
  squads: readonly {
    /** Its number, its own till it is lost (Squad.n). */
    n: number;
    /** Its type, for its insignia. */
    type: number;
    name: string;
    role: number;
    up: number;
    of: number;
    doing: string;
    aggressive: boolean;
    formation: string;
    selected: boolean;
    /** Its drop's seconds to land. */
    coming?: number;
    /** Most of its fighters up hold the high ground over their enemy (height.ts). */
    high?: boolean;
  }[];
  selected: readonly Squad[];
  /** Our vehicles and the jeep for sale: unset on a map without motor pools. */
  motor?: Motor;
  /** The plane patrol asked for, its spot awaited (control/orders.ts). */
  patrolling?: boolean;
}

type Kind = Sidebar['kinds'][number];

/** What a card's state is called in its class: loading, held, every slot taken, affordable. */
const stateOf = (s: Sidebar, k: Kind): 'load' | 'load held' | 'full' | 'can' | '' =>
  k.training
    ? k.training.paused
      ? 'load held'
      : 'load'
    : k.price === Infinity
      ? 'full'
      : k.price <= s.bank
        ? 'can'
        : '';

/** What a click on the card does now. */
const ABOUT = {
  load: 'Loading. Click: hold. Right click: cancel, points back.',
  'load held': 'On hold. Click: go on. Right click: cancel, points back.',
  full: 'Every squad slot is taken.',
  can: `Click: load one. Shift+click: land it on a flank you hold, ${FORWARD_DELAY} s later.`,
  '': 'Not enough points yet.',
} as const;

/** The points and what they earn. */
export const pointsHtml = (s: Sidebar): string => {
  const about =
    'They buy new squads. Each point you hold brings more.' +
    (s.bounty
      ? ` Your side is behind: each enemy fighter it puts down brings ${s.bounty} points.`
      : '');
  return (
    `<div class="points" data-tip="${tip('Points', '', about)}"><b>${Math.floor(s.bank)}</b>` +
    `${s.bounty ? `<em>+${s.bounty} a kill</em>` : ''}<small>+${s.income}/s</small></div>`
  );
};

/** The cards' title, with the squad slots taken, those being loaded with them. */
export const slotsHtml = (s: Sidebar): string => {
  const loading = s.kinds.filter(k => k.training).length;
  return `<h2>Troops<span>${s.squads.length + loading} / ${MAX_SQUADS} squads</span></h2>`;
};

/** Kind `n`'s card. How far it is (--load, --bank) is set apart (createSidebar()), so that the dial glides. */
export const cardHtml = (s: Sidebar, n: number, art: Art) => {
  const k = s.kinds[n];
  const state = stateOf(s, k);
  const about = `${k.about} ${k.size} fighters, ${k.cost} points, there in ${DROP_DELAY} s. ${ABOUT[state]}`;
  return (
    `<div data-recruit="${n}" class="card${state && ` ${state}`}" data-tip="${tip(k.name, `Shift+${n + 1}`, about)}">` +
    `<div class="pic">${face(art(k.role, n))}${k.training ? '<i class="clock"></i>' : ''}${badge(n)}` +
    `${k.training?.paused ? '<span class="hold">On hold</span>' : ''}</div>` +
    `<small>${k.name}</small><strong>${k.cost}</strong><i class="bar"><i></i></i></div>`
  );
};

/** Draws the consoles' parts, hidden with nothing to show; each touches the page only on a change. */
export const createSidebar = (
  el: { root: HTMLElement; build: HTMLElement; strip: HTMLElement; bar: HTMLElement },
  art: Art,
  cars: CarArt = () => undefined,
) => {
  const drawn = new Map<HTMLElement, string>();
  const put = (part: HTMLElement, html: string) => {
    if (drawn.get(part) !== html) {
      drawn.set(part, html);
      part.innerHTML = html;
    }
  };
  const part = (parent: HTMLElement, className = '') => {
    const e = document.createElement('div');
    e.className = className;
    parent.append(e);
    return e;
  };
  const points = part(el.build);
  const title = part(el.build);
  const cards = part(el.build, 'cards');
  const motor = part(el.build);
  return (s: Sidebar | undefined): void => {
    el.root.hidden = !s;
    el.strip.hidden = !s?.squads.length && !s?.motor?.rides.length;
    const rides = s?.motor?.rides.filter(r => r.selected) ?? [];
    // A menu of its own, there while squads or vehicles are selected.
    el.bar.hidden = !s?.selected.length && !rides.length;
    // The boards centred over the view make room for it (skin.ts).
    el.root.parentElement?.classList.toggle('side', !!s);
    el.root.parentElement?.classList.toggle('orders', !el.bar.hidden);
    if (!s) {
      return;
    }
    put(points, pointsHtml(s));
    put(title, slotsHtml(s));
    s.kinds.forEach((k, n) => {
      const card = (cards.children[n] as HTMLElement | undefined) ?? part(cards);
      put(card, cardHtml(s, n, art));
      const share = k.training ? k.training.share : k.price === Infinity ? 0 : s.bank / k.cost;
      const shown = card.firstElementChild as HTMLElement;
      shown.style.setProperty('--load', Math.min(1, share).toFixed(3));
    });
    put(motor, motorHtml(s.motor, s.bank, cars));
    // Set apart, as a card's: the dial glides.
    const jeep = motor.querySelector<HTMLElement>('.card');
    jeep?.style.setProperty('--load', motorShare(s.motor!, s.bank).toFixed(3));
    put(el.strip, stripHtml(s, art, cars));
    if (!el.bar.hidden) {
      put(el.bar, barHtml(s.selected, rides, s.patrolling));
    }
  };
};
