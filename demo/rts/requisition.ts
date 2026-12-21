// The requisition screen (Claude's design, 2026-12-20, after Ground Control): before the first drop
// the player picks 1 to MAX_SQUADS squads on a budget of BUDGET points, over the frozen overview.
// Click a type to add a squad, a slot to remove it; keys 1-3 add, Backspace removes the last,
// Enter deploys. While it is open it takes every key and mouse event that is not its own, so
// the tactics view's controls (control.ts: digits select squads) stay still; the styles are the
// page's HUD (rts.html). Plain DOM, outside the game's shadow root; the maths are force.ts's.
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

const COLOUR = '#f2c94c';
const STYLE = `
#rts-req { position: fixed; inset: 0; z-index: 20; display: flex; align-items: center; justify-content: center;
  background: #0a0b0fa0; font: 12px/1.4 monospace; color: #e8e4da; user-select: none; }
#rts-req[hidden] { display: none; }
#rts-req .box { width: 640px; max-width: 94vw; padding: 14px 18px 16px; background: #14161cf0; border: 1px solid #3a3d48; }
#rts-req h1 { margin: 0 0 2px; font-size: 16px; letter-spacing: 2px; color: ${COLOUR}; }
#rts-req .sub { color: #9a968c; margin-bottom: 10px; }
#rts-req .points { margin: 8px 0; font-size: 13px; }
#rts-req .points b { color: ${COLOUR}; }
#rts-req .row { display: flex; gap: 8px; margin-bottom: 8px; }
#rts-req .card, #rts-req .slot { flex: 1; padding: 6px 8px; border: 1px solid #3a3d48; background: #1b1e26; cursor: pointer; }
#rts-req .card:hover:not(.off), #rts-req .slot.full:hover { border-color: ${COLOUR}; }
#rts-req .card.off { opacity: 0.4; cursor: not-allowed; }
#rts-req .card b, #rts-req .slot b { color: #fff; }
#rts-req .card .cost { float: right; color: ${COLOUR}; }
#rts-req .card small, #rts-req .slot small { display: block; color: #9a968c; font-size: 10px; margin-top: 2px; }
#rts-req .slot { text-align: center; min-height: 34px; cursor: default; border-style: dashed; color: #6b6e78; }
#rts-req .slot.full { cursor: pointer; border-style: solid; text-align: left; color: #e8e4da; }
#rts-req .warn { color: #ff9d5c; }
#rts-req .go { display: block; margin: 12px 0 0 auto; padding: 6px 22px; font: 13px monospace; color: #14161c; background: ${COLOUR};
  border: 0; cursor: pointer; }
#rts-req .go:disabled { background: #3a3d48; color: #6b6e78; cursor: not-allowed; }
#rts-req .keys { margin-top: 8px; color: #9a968c; font-size: 10px; }
`;

/**
 * The word under the slots (the user, 2026-12-21: deployed with 3 fighters against 14 unawares): a
 * squad may still be added, or why every card is off.
 */
const adviceOf = (force: Force, shop: Shop): string => {
  if (force.length >= MAX_SQUADS) {
    return 'Every slot is taken: click a squad to remove it.';
  }
  return shop.kinds.some((_, k) => canAdd(force, k, shop))
    ? '<span class="warn">You can still afford a squad.</span>'
    : 'Not enough points for another squad: click one to remove it.';
};

/** The screen's HTML for `force`, picked in `shop`. */
export const screenHtml = (force: Force, shop: Shop = SHOP): string => {
  const cards = shop.kinds
    .map(
      (t, k) =>
        `<div class="card${canAdd(force, k, shop) ? '' : ' off'}" data-add="${k}">` +
        `<span class="cost">${t.cost}</span><b>${k + 1} ${t.name}</b>` +
        `<small>${t.size} fighters</small><small>${t.about}</small></div>`,
    )
    .join('');
  const slots = Array.from({ length: MAX_SQUADS }, (_, k) => {
    const t = force[k] === undefined ? undefined : shop.kinds[force[k]];
    return t
      ? `<div class="slot full" data-slot="${k}"><b>${t.name}</b> ${t.cost}<small>click to remove</small></div>`
      : `<div class="slot">empty</div>`;
  }).join('');
  const fighters = force.reduce((n, t) => n + shop.kinds[t].size, 0);
  return (
    `<div class="box"><h1>REQUISITION</h1>` +
    `<div class="sub">Pick up to ${MAX_SQUADS} squads. Points left reinforce or buy squads in the match.</div>` +
    `<div class="row">${cards}</div><div class="row">${slots}</div>` +
    `<div class="points"><b>${fighters}</b> fighters · <b>${force.length}</b> / ${MAX_SQUADS} squads</div>` +
    `<div>${adviceOf(force, shop)}</div>` +
    `<div class="points">Points left <b>${leftOf(force, shop)}</b> / ${shop.budget} (spent ${costOfForce(force, shop.kinds)})</div>` +
    `<button class="go" data-go ${valid(force, shop) ? '' : 'disabled'}>Deploy</button>` +
    `<div class="keys">1-${shop.kinds.length} add a squad · click a slot or Backspace remove · Enter deploy</div></div>`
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
  style.textContent = STYLE;
  const el = document.createElement('div');
  el.id = 'rts-req';
  el.hidden = true;
  (o.host ?? document.body).append(style, el);
  signal?.addEventListener('abort', () => (style.remove(), el.remove()));
  let force: Force = first;
  let open = false;
  const draw = () => {
    el.innerHTML = screenHtml(force, shop);
  };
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
        force = withType(force, Number(n) - 1, shop);
        draw();
      } else if (e.code === 'Backspace') {
        force = without(force, force.length - 1);
        draw();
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
  el.addEventListener('click', e => {
    const hit = (e.target as Element).closest<HTMLElement>('[data-add], [data-slot], [data-go]');
    if (!hit) {
      return;
    }
    if (hit.dataset.add !== undefined) {
      force = withType(force, Number(hit.dataset.add), shop);
      draw();
    } else if (hit.dataset.slot !== undefined) {
      force = without(force, Number(hit.dataset.slot));
      draw();
    } else {
      go();
    }
  });
  return {
    /** Shows the screen with the default force (or `from`). */
    show(from: Force = first) {
      force = from;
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
