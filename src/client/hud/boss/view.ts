// The Dictator's bar at the top of the screen, under the score bar (boss/): his name in gold, a
// segment for each phase's bar, shielded and blue while nothing hurts him, and the line on what he
// does under it. While he hunts this player his name turns to a red warning and the screen's edges
// glow. Its own style, in the HUD's shadow root; written only when it changes.
import { flung } from '../../../shared/boss';
import type { BossState } from '../../../shared/types';
import { set } from '../dom';
import {
  ALARM,
  ALARM_INK,
  ALARM_STRIP,
  BANNER_TOP,
  BARRED,
  BAR_TOP,
  BAR_W,
  BOSS_NAME,
  FRAG_TOP,
  GOLD,
  HUNTED,
} from './data';
import { bossLine } from './logic';

// The match's shell styles every div, i and b (play/shell.ts: the screen, the crosshair, the tags):
// the bar's own rules reset what they set.
const CSS =
  `div.bb{pointer-events:none;position:absolute;left:50%;top:${BAR_TOP}px;transform:translateX(-50%);width:min(${BAR_W}px,70vw);height:auto;overflow:visible;background:none;display:grid;gap:4px;text-align:center;color:#fff;text-shadow:0 1px 2px #000c}` +
  `div.bb[hidden]{display:none}` +
  `div.bb b{position:static;transform:none;font:900 clamp(12px,3vw,15px)/1 system-ui,sans-serif;letter-spacing:.24em;text-transform:uppercase;color:${GOLD}}` +
  `div.bb span{display:flex;gap:5px}` +
  `div.bb i{position:relative;left:auto;top:auto;display:block;flex:1;width:auto;height:10px;margin:0;border-radius:2px;background:linear-gradient(90deg,${GOLD} calc(var(--f) * 100%),#0000 0),#000b;box-shadow:inset 0 0 0 1px #fff5,0 0 10px #000a}` +
  `div.bb.sh i{background:linear-gradient(90deg,#9fd8ff calc(var(--f) * 100%),#0000 0),#000b;box-shadow:inset 0 0 0 1px #bfe6ff,0 0 12px #6cc4ff}` +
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
  `div.bb small{font:800 clamp(9px,2.2vw,11px)/1 system-ui,sans-serif;letter-spacing:.16em;opacity:.9}`;

/** The bar, appended to the HUD's `screen`; hidden until a snapshot carries a Dictator. */
export const createBossBar = (screen: HTMLElement) => {
  const box = document.createElement('div');
  box.className = 'bb';
  box.hidden = true;
  const style = document.createElement('style');
  style.textContent = CSS;
  const [name, row, line, edge] = [
    document.createElement('b'),
    document.createElement('span'),
    document.createElement('small'),
    document.createElement('div'),
  ];
  const bars = BARRED.map(() => document.createElement('i'));
  row.append(...bars);
  edge.className = 'bh';
  edge.hidden = true;
  name.textContent = BOSS_NAME;
  box.append(style, name, row, line);
  screen.append(edge, box);
  let shown = '';
  return {
    box,
    edge,
    /** The fight as the last snapshot told it, read by the player `you`; undefined hides the bar. */
    show(b: BossState | undefined, you?: number) {
      const key = b
        ? `${b.phase},${b.wave},${b.left},${b.hp},${b.act},${flung(b.act, b.t)},${b.foe === you}`
        : '';
      if (key === shown) {
        return;
      }
      shown = key;
      box.hidden = !b;
      screen.classList.toggle('duel', !!b);
      const l = b && bossLine(b, you);
      edge.hidden = !l?.hunted;
      if (!l) {
        return;
      }
      box.classList.toggle('sh', l.shield);
      box.classList.toggle('br', l.broken);
      box.classList.toggle('hu', l.hunted);
      bars.forEach((bar, k) => bar.style.setProperty('--f', `${l.fills[k]}`));
      set(name, l.hunted ? HUNTED : BOSS_NAME);
      set(line, l.text);
    },
  };
};
