// The Dictator's bar at the top of the screen, under the score bar (boss/): his name in gold, his
// health's bar marked where he falls back to his bunker, shielded and greyed on his throne, and
// his phase under it. Its own style, in the HUD's shadow root; written only when it changes.
import type { BossState } from '../../../shared/types';
import { set } from '../dom';
import { BAR_TOP, BAR_W, BOSS_NAME, GOLD } from './data';
import { bossLine } from './logic';

// The match's shell styles every div, i and b (play/shell.ts: the screen, the crosshair, the tags):
// the bar's own rules reset what they set.
const CSS =
  `div.bb{pointer-events:none;position:absolute;left:50%;top:${BAR_TOP}px;transform:translateX(-50%);width:min(${BAR_W}px,70vw);height:auto;overflow:visible;background:none;display:grid;gap:4px;text-align:center;color:#fff;text-shadow:0 1px 2px #000c}` +
  `div.bb[hidden]{display:none}` +
  `div.bb b{position:static;transform:none;font:900 clamp(12px,3vw,15px)/1 system-ui,sans-serif;letter-spacing:.24em;text-transform:uppercase;color:${GOLD}}` +
  `div.bb i{position:relative;left:auto;top:auto;display:block;width:auto;height:10px;margin:0;border-radius:2px;background:linear-gradient(90deg,${GOLD} calc(var(--f) * 100%),#0000 0),#000b;box-shadow:inset 0 0 0 1px #fff5,0 0 10px #000a}` +
  `div.bb i::after{content:"";position:absolute;top:-3px;bottom:-3px;left:calc(var(--m) * 100%);width:2px;background:#fff}` +
  `div.bb.sh i{background:linear-gradient(90deg,#9fd8ff calc(var(--f) * 100%),#0000 0),#000b;box-shadow:inset 0 0 0 1px #bfe6ff,0 0 12px #6cc4ff}` +
  `div.bb small{font:800 clamp(9px,2.2vw,11px)/1 system-ui,sans-serif;letter-spacing:.16em;opacity:.9}`;

/** The bar, appended to the HUD's `screen`; hidden until a snapshot carries a Dictator. */
export const createBossBar = (screen: HTMLElement) => {
  const box = document.createElement('div');
  box.className = 'bb';
  box.hidden = true;
  const style = document.createElement('style');
  style.textContent = CSS;
  const [name, bar, line] = [
    document.createElement('b'),
    document.createElement('i'),
    document.createElement('small'),
  ];
  name.textContent = BOSS_NAME;
  box.append(style, name, bar, line);
  screen.append(box);
  let shown = '';
  return {
    box,
    /** The fight as the last snapshot told it; undefined hides the bar. */
    show(b: BossState | undefined) {
      const key = b ? `${b.phase},${b.wave},${b.left},${b.hp}` : '';
      if (key === shown) {
        return;
      }
      shown = key;
      box.hidden = !b;
      if (!b) {
        return;
      }
      const { fill, mark, shield, text } = bossLine(b);
      box.classList.toggle('sh', shield);
      bar.style.setProperty('--f', `${fill}`);
      bar.style.setProperty('--m', `${mark}`);
      set(line, text);
    },
  };
};
