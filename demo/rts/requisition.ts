// The requisition screen (Claude's design, 2026-12-20, after Ground Control): before the first drop
// the player picks 1 to MAX_SQUADS squads on a budget of BUDGET points, over the frozen overview.
// Each kind has a − and a + (its card adds too, the right button removes), each squad taken a cross;
// keys 1-3 add, with Shift remove, Backspace removes the last, Enter deploys. While it is open it takes every key and mouse event that is not its own, so
// the tactics view's controls (control.ts: digits select squads) stay still; the styles are
// requisition-skin.ts's. Plain DOM, outside the game's shadow root; the maths are force.ts's.
import { DEFAULT_FORCE, MAX_SQUADS } from '../../src/shared/tactics/data';
import {
  SHOP,
  canAdd,
  costOfForce,
  leftOf,
  valid,
  withType,
  without,
} from '../../src/shared/tactics/force';
import type { Force, Shop } from '../../src/shared/tactics/force';
import { createPortraits } from './portraits';
import { REQ_STYLE } from './requisition-skin';

/** The last change made to the force: a squad of `kind` in (`by` 1) or out (-1). */
export interface Change {
  kind: number;
  by: 1 | -1;
}

type Art = (role: number) => string | undefined;

/**
 * The word under the slots (the user, 2026-12-21: deployed with 3 fighters against 14 unawares): a
 * squad may still be added, or why every card is off.
 */
const adviceOf = (force: Force, shop: Shop): string => {
  if (force.length >= MAX_SQUADS) {
    return 'Every slot is taken. Points left are kept for the match.';
  }
  return shop.kinds.some((_, k) => canAdd(force, k, shop))
    ? '<span class="warn">You can still afford a squad.</span> Points left are kept for the match.'
    : 'Not enough points for another squad. Points left are kept for the match.';
};

/** What the last change did, in the words' colour of its way. */
const saidOf = (shop: Shop, last?: Change): string => {
  if (!last) {
    return '';
  }
  const { name, cost } = shop.kinds[last.kind];
  return last.by > 0
    ? `<b class="in">+ ${name} added: ${cost} points spent</b>`
    : `<b class="out">− ${name} removed: ${cost} points back</b>`;
};

/**
 * The screen's HTML for `force`, picked in `shop` (the user, 2026-12-23: what was added or removed
 * did not read): each kind with its count between a − and a +, the squads taken with a cross each,
 * the budget as a bar cut into their prices, and the last change in words.
 */
export const screenHtml = (
  force: Force,
  shop: Shop = SHOP,
  last?: Change,
  art: Art = () => undefined,
): string => {
  const img = (k: number) => `<img src="${art(shop.kinds[k].role) ?? ''}" alt="">`;
  const cards = shop.kinds
    .map((t, k) => {
      const n = force.filter(f => f === k).length;
      const can = canAdd(force, k, shop);
      return (
        `<div class="card${can ? '' : ' off'}"><div class="add" data-add="${k}">${img(k)}<b>${t.name}</b>` +
        `<small>${t.about}</small></div>` +
        `<div class="step"><button data-drop="${k}" title="Remove one" ${n ? '' : 'disabled'}>−</button>` +
        `<span><b>${n}</b> × ${t.cost} points</span>` +
        `<button data-add="${k}" title="Add one" ${can ? '' : 'disabled'}>+</button></div></div>`
      );
    })
    .join('');
  const slots = Array.from({ length: MAX_SQUADS }, (_, k) => {
    const t = force[k] === undefined ? undefined : shop.kinds[force[k]];
    const fresh = last?.by === 1 && k === force.length - 1 ? ' new' : '';
    return t
      ? `<div class="slot${fresh}">${img(force[k])}<div><b>${t.name}</b><small>${t.size} fighters</small></div>` +
          `<button data-slot="${k}" title="Remove">✕</button></div>`
      : `<div class="slot empty">free slot</div>`;
  }).join('');
  const fighters = force.reduce((n, t) => n + shop.kinds[t].size, 0);
  const left = leftOf(force, shop);
  const part = (cost: number, text: string, cls = '') =>
    cost > 0
      ? `<i class="${cls}" style="width:${((100 * cost) / shop.budget).toFixed(2)}%">${text}</i>`
      : '';
  const budget =
    force
      .map(t => part(shop.kinds[t].cost, `${shop.kinds[t].name} ${shop.kinds[t].cost}`))
      .join('') + part(left, String(left), 'left');
  return (
    `<div class="box"><h1>PREPARE YOUR FORCE</h1>` +
    `<h2>Available troops</h2><div class="row">${cards}</div>` +
    `<h2>Your force<span>${force.length} / ${MAX_SQUADS} squads · ${fighters} fighters</span></h2><div class="row">${slots}</div>` +
    `<h2>Points<span>${costOfForce(force, shop.kinds)} spent · ${left} left of ${shop.budget}</span></h2><div class="budget">${budget}</div>` +
    `<div class="foot"><div class="said">${saidOf(shop, last)}${adviceOf(force, shop)}</div>` +
    `<button class="go" data-go ${valid(force, shop) ? '' : 'disabled'}>Deploy</button></div>` +
    `<div class="keys">1-${shop.kinds.length} add · Shift+1-${shop.kinds.length} or right click remove · Backspace remove the last · Enter deploy</div></div>`
  );
};

export const createRequisition = (o: {
  /** The force chosen, when the player deploys. */
  deploy: (force: Force) => void;
  /** The screen is shown or hidden: lets the pointer lock go and come back (mount.ts). */
  shown?: (open: boolean) => void;
  host?: HTMLElement;
  /** The budget and the kinds picked from: the demo's (SHOP) by default. */
  shop?: Shop;
  /** Aborted, every listener goes (mount.ts destroy()). */
  signal?: AbortSignal;
}) => {
  const shop = o.shop ?? SHOP;
  const signal = o.signal;
  /** The screen's first pick: today's force (DEFAULT_FORCE) where the shop allows it, else none. */
  const first: Force = valid(DEFAULT_FORCE, shop) ? DEFAULT_FORCE : [];
  const style = document.createElement('style');
  style.textContent = REQ_STYLE;
  const el = document.createElement('div');
  el.id = 'rts-req';
  el.hidden = true;
  (o.host ?? document.body).append(style, el);
  signal?.addEventListener('abort', () => (style.remove(), el.remove()));
  let force: Force = first;
  let open = false;
  let last: Change | undefined;
  const draw = () => {
    el.innerHTML = screenHtml(force, shop, last, art);
  };
  const art = createPortraits(() => open && draw());
  /** The force `to`, a squad of `kind` in or out: drawn with its change, nothing when it is the same. */
  const change = (to: Force, kind: number, by: Change['by']) => {
    if (to.length !== force.length) {
      force = to;
      last = { kind, by };
      draw();
    }
  };
  const add = (kind: number) => change(withType(force, kind, shop), kind, 1);
  const removeAt = (k: number) => k >= 0 && change(without(force, k), force[k], -1);
  const remove = (kind: number) => removeAt(force.lastIndexOf(kind));
  const go = () => {
    if (open && valid(force, shop)) {
      open = false;
      el.hidden = true;
      o.shown?.(false);
      o.deploy(force);
    }
  };
  // Capture phase, before the tactics controls': what is not the screen's own is swallowed.
  const stop = (e: Event) => {
    e.stopImmediatePropagation();
    e.preventDefault();
  };
  window.addEventListener(
    'keydown',
    e => {
      if (!open) {
        return;
      }
      stop(e);
      const n = /^(?:Digit|Numpad)(\d)$/.exec(e.code)?.[1];
      if (n !== undefined && Number(n) >= 1 && Number(n) <= shop.kinds.length) {
        (e.shiftKey ? remove : add)(Number(n) - 1);
      } else if (e.code === 'Backspace') {
        removeAt(force.length - 1);
      } else if ((e.code === 'Enter' || e.code === 'NumpadEnter') && !e.repeat) {
        go();
      }
    },
    { capture: true, signal },
  );
  for (const type of ['keyup', 'mouseup', 'wheel', 'contextmenu', 'mousemove'] as const) {
    window.addEventListener(
      type,
      e => {
        if (open && !(e.target instanceof Node && el.contains(e.target))) {
          stop(e);
        }
      },
      { capture: true, signal },
    );
  }
  window.addEventListener(
    'mousedown',
    e => {
      if (!open) {
        return;
      }
      if (!(e.target instanceof Element && el.contains(e.target))) {
        stop(e);
      }
    },
    { capture: true, signal },
  );
  const partOf = (e: Event) =>
    (e.target as Element).closest<HTMLElement>('[data-add], [data-drop], [data-slot], [data-go]')
      ?.dataset;
  el.addEventListener('click', e => {
    const { add: kind, drop, slot, go: deploy } = partOf(e) ?? {};
    if (kind !== undefined) {
      add(Number(kind));
    } else if (drop !== undefined) {
      remove(Number(drop));
    } else if (slot !== undefined) {
      removeAt(Number(slot));
    } else if (deploy !== undefined) {
      go();
    }
  });
  // The right button on a kind takes one out, as it gives a loading up in the match (sidebar.ts).
  el.addEventListener('contextmenu', e => {
    e.preventDefault();
    const kind = partOf(e)?.add;
    if (kind !== undefined) {
      remove(Number(kind));
    }
  });
  return {
    /** Shows the screen with the default force (or `from`). */
    show(from: Force = first) {
      force = from;
      last = undefined;
      open = true;
      el.hidden = false;
      draw();
      o.shown?.(true);
    },
    /** Deploys the force now, as the Deploy button does. */
    deploy: go,
    isOpen: () => open,
    /** Whether `target` is in the screen while it is open: the tactics' controls leave it its clicks. */
    owns: (target: EventTarget | null) => open && target instanceof Node && el.contains(target),
    force: () => force,
  };
};
