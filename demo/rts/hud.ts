// The tactics view's HUD: the game's own (hud/create.ts) shows only its score bar and clock while
// the overview is on. What follows the hero's eyes is hidden: the crosshair, the face, the pips and
// the ammo, the kill feed, the banners, the radio's screen, the visor's frame, the markers toward
// the flags (their distances are the hero's) and the name tags (a pile from up there); the pause
// menu (aside) and the end screen (section) stay. A rule in
// the HUD's shadow root, switched by a class on its screen, so the game's code stays as it is.
const RULE = `.rts-tactics > :not(nav, canvas, aside, section) { display: none !important; }`;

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

/** What the tactical panel shows (lot 1, 2026-12-19). */
export interface Panel {
  /** The hero's team. */
  team: number;
  /** Each point's owner (-1 none). */
  owners: readonly number[];
  /** Each team's seconds held, and the goal. */
  held: readonly number[];
  goal: number;
  /** The hero's squads: name, fighters up of all, what they were told, aggressive or not, selected. */
  squads: readonly {
    name: string;
    up: number;
    of: number;
    doing: string;
    aggressive: boolean;
    selected: boolean;
  }[];
  /** The winner once decided, else -1. */
  winner: number;
}

const COLOURS = ['#ff3d4f', '#2f80ff'];
const SIDE = ['Red', 'Blue'];

/** The tactical panel: the points held, the seconds counted, the hero's squads and the end. */
export const panel = (el: HTMLElement, banner: HTMLElement, p: Panel | undefined) => {
  el.hidden = banner.hidden = !p;
  if (!p) {
    return;
  }
  const dot = (o: number, k: number) =>
    `<b style="color:${o >= 0 ? COLOURS[o] : '#d9d4c7'}">${'ABC'[k]}</b>`;
  const count = (t: number) =>
    `<span style="color:${COLOURS[t]}">${SIDE[t]} ${Math.floor(p.held[t])}/${p.goal} s</span>`;
  const rows = p.squads.map(
    (s, k) =>
      `<div class="${s.selected ? 'sel' : ''}">${k + 1} ${s.name.padEnd(7)} ${s.up}/${s.of} ` +
      `${s.doing.padEnd(6)} ${s.aggressive ? 'agg' : 'def'}</div>`,
  );
  el.innerHTML =
    `<div>Points ${p.owners.map(dot).join(' ')}</div>` +
    `<div>${count(p.team)}\n${count(1 - p.team)}</div>` +
    rows.join('') +
    `<div class="keys">1-3, click, drag: select\nright click: move, attack\nH hold · V stance · Tab hero</div>`;
  banner.hidden = p.winner < 0;
  if (p.winner >= 0) {
    banner.textContent = p.winner === p.team ? 'VICTORY' : 'DEFEAT';
    banner.style.color = COLOURS[p.winner];
  }
};
