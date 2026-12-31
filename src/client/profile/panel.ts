// The rank panel of the character screen (the user, 2026-12-16): the profile's insignia and rank,
// its XP bar, and for the class picked every weapon as a pixel art icon (weapons/icons.ts: greyed with
// "rank N" until reached, the user, 2026-12-31), the health steps and the escort soldier. The armour pieces
// are the paper doll's round the picture (hud/inventory/slots.ts, the user, 2026-12-19), not listed
// here a second time.
import { ESCORT_RANK, HP_STEPS, LASER_ROCKETS_RANK, RANKS, UNLOCKS } from '../../shared/rank/data';
import { classKey } from './class';
import { PANEL, WEAPON_NAMES, WORDS } from './data';
import { insigniaImg } from './insignia';
import { standing } from './store';
import { TILE_CSS, weaponTile } from './weapons/icons';

/** The panel's styles, for the screen that holds it. */
const PANEL_CSS =
  `.rk{display:grid;gap:clamp(5px,1vh,9px);padding:clamp(8px,1.4vh,14px) 14px;border:1px solid #26323e;border-radius:12px;background:#0b1117}` +
  `.rk .hd{display:flex;align-items:center;gap:12px}.rk .hd>div{flex:1;min-width:0}.rk h5{margin:0;font:800 clamp(14px,2.2vh,18px)/1.1 system-ui,sans-serif;color:#fff;letter-spacing:.04em}` +
  `.rk h5 small{margin-left:8px;font-size:11px;font-weight:700;letter-spacing:.14em;color:#e8d9a8}` +
  `.rk .bar{position:relative;height:9px;margin:5px 0 3px;background:#05080c;box-shadow:0 0 0 1px #3a2c12}.rk .bar i{position:absolute;inset:0 auto 0 0;background:linear-gradient(#ffd45a,#e8890c)}` +
  `.rk .xp{font-size:12px;color:#8d9aa7;font-variant-numeric:tabular-nums}` +
  `.rk .ws{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px 16px}` +
  `.rk .w{display:flex;justify-content:space-between;gap:8px;font-size:clamp(12px,1.8vh,15px);color:${PANEL.LIT}}.rk .w.off{color:${PANEL.LOCKED}}.rk .w span{font-size:.85em;white-space:nowrap}` +
  `.rk .w::before{content:"";flex:none;width:8px;height:8px;margin:auto 6px auto 0;background:#5ad17a}.rk .w.off::before{background:#2c3743}` +
  `.rk .w b{flex:1;font-weight:600}.rk .wide{grid-column:1/-1}` +
  TILE_CSS;

const row = (name: string, note: string, on: boolean) => {
  const el = document.createElement('div');
  el.className = on ? 'w' : 'w off';
  const [b, s] = [document.createElement('b'), document.createElement('span')];
  [b.textContent, s.textContent] = [name, note];
  el.append(b, s);
  return el;
};

/** The panel for `role` at `xp`, as a fresh element. */
export const rankPanel = (role: number, xp: number): HTMLElement => {
  const s = standing(xp);
  const el = document.createElement('div');
  el.className = 'rk';
  // Its own styles: the screen that loads this chunk names none of it.
  const style = document.createElement('style');
  style.textContent = PANEL_CSS;
  el.append(style);
  const head = document.createElement('div');
  head.className = 'hd';
  const text = document.createElement('div');
  const h = document.createElement('h5');
  h.textContent = RANKS[s.rank - 1].id;
  const small = document.createElement('small');
  small.textContent = `RANK ${s.rank}`;
  h.append(small);
  const bar = document.createElement('div');
  bar.className = 'bar';
  const fill = document.createElement('i');
  fill.style.width = `${s.fill * 100}%`;
  bar.append(fill);
  const count = document.createElement('div');
  count.className = 'xp';
  count.textContent = s.span
    ? `${s.into} / ${s.span} XP to ${RANKS[s.rank].id}`
    : `${xp} XP, the highest rank`;
  text.append(h, bar, count);
  head.append(insigniaImg(s.rank, 2), text);
  el.append(head);
  const key = classKey(role);
  const list = Object.entries(UNLOCKS[key]) as [string, number][];
  const grid = (...rows: HTMLElement[]) => {
    const g = document.createElement('div');
    g.className = 'ws';
    g.append(...rows);
    return g;
  };
  if (list.length) {
    const tiles = document.createElement('ul');
    tiles.className = 'wt';
    tiles.append(
      ...list
        .sort((a, b) => a[1] - b[1])
        .map(([w, at]) => weaponTile(key, w, WEAPON_NAMES[key][w], at, s.rank >= at)),
    );
    el.append(tiles);
  } else {
    const note = document.createElement('div');
    note.className = 'xp';
    note.textContent = WORDS.CLAWS;
    el.append(note);
  }
  // His laser's rockets, a power more of a weapon he has: a row, no tile of their own.
  const rockets = key === 'hunter' && [
    row(WEAPON_NAMES.hunter.rockets, `rank ${LASER_ROCKETS_RANK}`, s.rank >= LASER_ROCKETS_RANK),
  ];
  const more = grid(
    ...HP_STEPS.map(([at, hp]) => row(`+${hp} HP`, `rank ${at}`, s.rank >= at)),
    ...(rockets || []),
    row(WORDS.ESCORT, `rank ${ESCORT_RANK}`, s.rank >= ESCORT_RANK),
  );
  // Alone on its line without them.
  more.lastElementChild!.classList.toggle('wide', !rockets);
  el.append(more);
  return el;
};
