// A boss's bar at the top of the screen, under the score bar (boss/): his name in gold, a
// segment for each phase's bar, shielded and blue while nothing hurts him, and the line on what he
// does under it. While he hunts this player his name turns to a red warning and the screen's edges
// glow. Its own style, in the HUD's shadow root; written only when it changes.
import { bossIn } from '../../../shared/boss/kinds';
import type { BossState } from '../../../shared/types';
import { set } from '../dom';
import {
  ALARM,
  ALARM_INK,
  ALARM_STRIP,
  BANNER_TOP,
  BAR_TOP,
  BAR_W,
  FRAG_TOP,
  GOLD,
  HUNTED,
  NAMES,
  SEGMENTS,
  SLOWED,
} from './data';
import { bossLine } from './logic';

// The match's shell styles every div, i and b (play/shell.ts: the screen, the crosshair, the tags):
// the bar's own rules reset what they set.
const CSS =
  `div.bb{pointer-events:none;position:absolute;left:50%;top:${BAR_TOP}px;transform:translateX(-50%);width:min(${BAR_W}px,70vw);height:auto;overflow:visible;background:none;display:grid;gap:4px;text-align:center;color:#fff;text-shadow:0 1px 2px #000c}` +
  `div.bb[hidden]{display:none}` +
  `div.bb b{position:static;transform:none;font:900 clamp(12px,3vw,15px)/1 system-ui,sans-serif;letter-spacing:.24em;text-transform:uppercase;color:var(--bb,${GOLD})}` +
  `div.bb span{display:flex;gap:5px}` +
  `div.bb i{position:relative;left:auto;top:auto;display:block;flex:1;width:auto;height:10px;margin:0;border-radius:2px;background:linear-gradient(90deg,var(--bb,${GOLD}) calc(var(--f) * 100%),#0000 0),#000b;box-shadow:inset 0 0 0 1px #fff5,0 0 10px #000a}` +
  `div.bb.sh i{background:linear-gradient(90deg,#9fd8ff calc(var(--f) * 100%),#0000 0),#000b;box-shadow:inset 0 0 0 1px #bfe6ff,0 0 12px #6cc4ff}` +
  `div.bb i[hidden]{display:none}` +
  // The Jarl's claws feed his bar: it flashes red as it goes up.
  `div.bb.f1 i{animation:bbf .6s ease-out}div.bb.f2 i{animation:bbg .6s ease-out}` +
  ['bbf', 'bbg']
    .map(n => `@keyframes ${n}{from{box-shadow:0 0 0 2px ${ALARM},0 0 18px ${ALARM}}}`)
    .join('') +
  `div.bb.br small{color:${GOLD};font-size:clamp(12px,3vw,16px)}` +
  // On a strip as tall as its line and its gaps: the bar takes no more room.
  `div.bb.hu b,div.bb.hu small{justify-self:center;margin:-2px 0;padding:2px 10px;border-radius:3px;background:${ALARM_STRIP};color:${ALARM_INK};opacity:1}` +
  `div.bb.hu b{animation:bbn .5s ease-in-out infinite alternate}@keyframes bbn{to{color:${ALARM}}}` +
  // The match's own banner and frag (hud/css.ts) go under the bar's line; no higher than they were.
  `div.duel>output{top:max(18%,${BANNER_TOP}px);padding-block:4px}` +
  `div.duel>h2{top:max(29%,${FRAG_TOP}px)}` +
  // His warning on the screen's edges: seen without a look at the bar.
  `div.bh{pointer-events:none;position:absolute;inset:0;width:auto;height:auto;transform:none;background:none;box-shadow:inset 0 0 90px 10px ${ALARM}88;animation:bbh .5s ease-in-out infinite alternate}` +
  `div.bh[hidden]{display:none}` +
  `@keyframes bbh{to{opacity:.45}}` +
  // Slowed by his howl: the edges closed in, dull and still, so that it is not his hunt's red.
  `div.bh.sl{box-shadow:inset 0 0 110px 26px ${SLOWED};opacity:0;transition:opacity .35s;animation:none}div.bh.sl.on{opacity:1;transition:opacity .08s}` +
  `div.bb small{font:800 clamp(9px,2.2vw,11px)/1 system-ui,sans-serif;letter-spacing:.16em;opacity:.9}`;

/** The bar, appended to the HUD's `screen`; hidden until a snapshot carries a Dictator. */
export const createBossBar = (screen: HTMLElement) => {
  const box = document.createElement('div');
  box.className = 'bb';
  box.hidden = true;
  const style = document.createElement('style');
  style.textContent = CSS;
  const [name, row, line, edge, dull] = [
    document.createElement('b'),
    document.createElement('span'),
    document.createElement('small'),
    document.createElement('div'),
    document.createElement('div'),
  ];
  const bars = Array.from({ length: SEGMENTS }, () => document.createElement('i'));
  row.append(...bars);
  edge.className = 'bh';
  edge.hidden = true;
  dull.className = 'bh sl';
  box.append(style, name, row, line);
  screen.append(dull, edge, box);
  let [shown, plain] = ['', ''];
  /** The points his claws had given back, and the flash of the bar for the next (two names of one animation, in turn). */
  let [fed, flash] = [0, 0];
  return {
    box,
    edge,
    /** The edges of a player his howl slowed. */
    dull,
    /** One who is no boss of a capital, with a name and one bar in his own colour alone (the guards' chief: GUARD_BAR), `hp` left `of` his health; undefined hides it. */
    alone(b: { name: string; color: string; hp: number; of: number } | undefined) {
      const key = b ? `${b.name},${b.color},${b.hp},${b.of}` : '';
      if (key === plain) {
        return;
      }
      plain = key;
      // Written afresh by whoever has it next (show()).
      shown = '';
      box.hidden = !b;
      screen.classList.toggle('duel', !!b);
      if (!b) {
        box.style.removeProperty('--bb');
        return;
      }
      // Nothing left of the boss's it takes the place of.
      box.classList.remove('sh', 'br', 'hu', 'f1', 'f2');
      edge.hidden = true;
      dull.classList.remove('on');
      box.style.setProperty('--bb', b.color);
      bars.forEach((bar, k) => (bar.hidden = k > 0));
      bars[0].style.setProperty('--f', `${Math.max(0, Math.min(1, b.hp / b.of))}`);
      set(name, b.name);
      set(line, '');
    },
    /** The fight as the last snapshot told it, read by the player `you`, `slow` when the Jarl's howl has him; undefined hides the bar. */
    show(b: BossState | undefined, you?: number, nameOf?: (id: number) => string, slow = false) {
      const [held, points] = [b?.jarl?.held?.id ?? -1, b?.jarl?.fed ?? 0];
      const key = b
        ? `${b.phase},${b.wave},${b.left},${b.hp},${b.act},${b.foe === you},${held},${points},${slow}`
        : '';
      if (key === shown) {
        return;
      }
      shown = key;
      if (!b && plain) {
        // The one alone has it.
        return;
      }
      box.hidden = !b;
      screen.classList.toggle('duel', !!b);
      dull.classList.toggle('on', !!b?.jarl && slow);
      const l = b && bossLine(b, you, nameOf);
      edge.hidden = !l?.hunted;
      if (!l) {
        return;
      }
      box.classList.toggle('sh', l.shield);
      box.classList.toggle('br', l.broken);
      box.classList.toggle('hu', l.hunted);
      bars.forEach((bar, k) => {
        bar.hidden = k >= l.fills.length;
        bar.style.setProperty('--f', `${l.fills[k] ?? 0}`);
      });
      flash = points > fed ? 1 + (flash % 2) : points ? flash : 0;
      fed = points;
      box.classList.toggle('f1', flash === 1);
      box.classList.toggle('f2', flash === 2);
      set(name, l.hunted ? HUNTED : NAMES[(b && bossIn(b.phase)) ?? 'dictator']);
      set(line, l.text);
    },
  };
};
