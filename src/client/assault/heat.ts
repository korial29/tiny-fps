// The held gun's heat on the HUD (issue #961): a bar under the crosshair, amber as it heats, red
// and marked OVERHEAT until it is cold again. Hidden off a gun.
import { GUN_HEAT } from '../../shared/assault/data';

/** The bar's width in pixels, and its colours: heating, and overheated. */
const W = 160;
const [WARM, HOT] = ['#f0b429', '#e5484d'];

export interface HeatBar {
  /** The gun's heat (0 to GUN_HEAT) and overheat; undefined hides the bar. */
  show(g?: { heat: number; hot: boolean }): void;
}

export const createHeatBar = (screen: HTMLElement): HeatBar => {
  const box = document.createElement('div');
  box.hidden = true;
  box.style.cssText = `position:absolute;left:50%;top:64%;transform:translateX(-50%);width:${W}px;pointer-events:none;font:800 11px/1 system-ui,sans-serif;letter-spacing:.12em;text-align:center;color:#fff;text-shadow:0 1px 2px #000`;
  const label = document.createElement('div');
  const track = document.createElement('div');
  track.style.cssText =
    'margin-top:4px;height:8px;border-radius:4px;background:#fff3;overflow:hidden;box-shadow:0 1px 2px #000';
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
