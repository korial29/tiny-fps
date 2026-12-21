// The tactics view's HUD: the game's own (hud/create.ts) shows only its score bar and clock while
// the overview is on. What follows the hero's eyes is hidden: the crosshair, the face, the pips and
// the ammo, the kill feed, the banners, the radio's screen, the visor's frame, the markers toward
// the flags (their distances are the hero's) and the name tags (a pile from up there); the pause
// menu (aside) stays. A rule in the HUD's shadow root, switched by a class on its screen, so the
// game's code stays as it is. The game's score bar (nav: flags at base, captures, the clock) and its
// end screen (section: captures, frags, returns) are capture the flag's: hidden in both views, the
// page draws its own (board.ts).
const RULE =
  `.rts-tactics > :not(nav, canvas, aside, section) { display: none !important; }` +
  ` nav, section { display: none !important; }`;

/** The game's screen: the first element of the shadow root tinyFps() mounts in `box`. */
const screenOf = (box: HTMLElement) => {
  for (const el of [box, ...box.querySelectorAll('*')]) {
    if (el.shadowRoot?.querySelector('canvas')) {
      return el.shadowRoot.querySelector('canvas')!.parentElement ?? undefined;
    }
  }
  return undefined;
};

/** Hides the hero's HUD while `on`; a no-op until the game's screen exists. */
export const tacticalHud = (box: HTMLElement, on: boolean) => {
  const screen = screenOf(box);
  const root = screen?.getRootNode() as ShadowRoot | undefined;
  if (!screen || !root) {
    return;
  }
  if (!root.querySelector('style[data-rts]')) {
    const style = document.createElement('style');
    style.dataset.rts = '';
    style.textContent = RULE;
    root.append(style);
  }
  screen.classList.toggle('rts-tactics', on);
};

/** What the tactical panel shows (lot 1, 2026-12-19): the hero's squads. */
export interface Panel {
  /** Name, fighters up of all, what they were told, aggressive or not, selected. */
  squads: readonly {
    name: string;
    up: number;
    of: number;
    doing: string;
    aggressive: boolean;
    selected: boolean;
    formation: string;
    /** What reinforcing it costs now (Infinity: nothing to buy), and its drop's seconds to land. */
    cost: number;
    coming?: number;
    /** Most of its fighters up hold the high ground over their enemy (height.ts). */
    high?: boolean;
  }[];
  /** Our side's reinforcement points. */
  bank: number;
  /** The kinds a new squad may be bought in while a slot is free (recruit.ts), by type; empty: none. */
  recruits: readonly { name: string; size: number; cost: number }[];
}

/** The tactical panel: the hero's squads and the keys (the points and counts are the score bar's, board.ts). */
export const panel = (el: HTMLElement, p: Panel | undefined) => {
  el.hidden = !p;
  if (!p) {
    return;
  }
  // The squad's reinforcement: its drop's countdown, and its price, lit when we can pay it
  // (both while a second drop may follow the first).
  const call = (s: Panel['squads'][number], k: number) =>
    (s.coming !== undefined ? ` <span class="drop">drop ${Math.ceil(s.coming)}s</span>` : '') +
    (s.cost < Infinity
      ? ` <b data-buy="${k}" class="${s.cost <= p.bank ? 'can' : ''}">R +${s.cost}</b>`
      : '');
  const rows = p.squads.map(
    (s, k) =>
      `<div data-squad="${k}" class="${s.selected ? 'sel' : ''}">${k + 1} ${s.name.padEnd(7)} ${s.up}/${s.of} ` +
      `${s.doing.padEnd(6)} ${s.aggressive ? 'agg' : 'def'} ${s.formation}` +
      `${s.high ? ' <span class="high">▲ high</span>' : ''}${call(s, k)}</div>`,
  );
  const recruits = p.recruits.map(
    (r, k) =>
      `<div>+ ${r.name.padEnd(7)} ${r.size} up ` +
      `<b data-recruit="${k}" class="${r.cost <= p.bank ? 'can' : ''}">Shift+${k + 1} +${r.cost}</b></div>`,
  );
  el.innerHTML =
    rows.join('') +
    (recruits.length ? `<div class="keys">new squad, bank ${Math.floor(p.bank)}:</div>` : '') +
    recruits.join('') +
    `<div class="keys">1-4, click, drag: select · 0 all\nShift+click: add a squad\nright click: move, attack\nright drag: facing\nTab hero\nR reinforce · Shift+R on a flank (A, C)</div>`;
};
