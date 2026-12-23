// The held gun's heat on the HUD (issue #961): a bar at the foot of the view, yellow as it heats, red
// and marked OVERHEAT until it is cold again. Hidden off a gun.
import { GUN_HEAT } from '../../shared/assault/data';

/** The bar's width in pixels, and its colours: heating, and overheated. */
const W = 220;
const [WARM, HOT] = ['#ffd21f', '#ff3b30'];

export interface HeatBar {
  /** The gun's heat (0 to GUN_HEAT) and overheat; undefined hides the bar. */
  show(g?: { heat: number; hot: boolean }): void;
}

export const createHeatBar = (screen: HTMLElement): HeatBar => {
  const box = document.createElement('div');
  box.hidden = true;
  // The match's style gives every div 100 % of the height on black (play/shell.ts): undone here.
  box.style.cssText = `position:absolute;left:50%;bottom:15%;transform:translateX(-50%);width:${W}px;height:auto;overflow:visible;background:none;pointer-events:none;font:800 13px/1 system-ui,sans-serif;letter-spacing:.12em;text-align:center;color:#fff;text-shadow:0 1px 2px #000`;
  const label = document.createElement('div');
  label.style.cssText =
    'height:auto;overflow:visible;background:none;font:inherit;text-shadow:inherit';
  const track = document.createElement('div');
  track.style.cssText =
    'margin-top:4px;height:14px;border:2px solid #000c;border-radius:4px;background:#000a;overflow:hidden';
  const fill = document.createElement('div');
  fill.style.cssText = 'height:100%;width:0';
  track.append(fill);
  box.append(label, track);
  screen.append(box);
  let last = '';
  return {
    show(g) {
      const key = g ? `${g.heat}${g.hot}` : '';
      if (key === last) {
        return;
      }
      last = key;
      box.hidden = !g;
      if (g) {
        label.textContent = g.hot ? 'OVERHEAT' : 'HEAT';
        fill.style.width = `${Math.min(100, (100 * g.heat) / GUN_HEAT)}%`;
        fill.style.background = g.hot ? HOT : WARM;
      }
    },
  };
};
