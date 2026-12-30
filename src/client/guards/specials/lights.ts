// The light the special attacks of the guards' chief throw on the grass, the rocks and him: two at most at a time, since every pixel pays for
// each. The same two objects from frame to frame.
import { SPECIAL, WHIRL } from '../../../shared/caves/chief/data';
import { flightOf, flown } from '../../../shared/caves/chief/state';
import { LIGHT } from '../../render/lights';
import type { Light } from '../../render/lights';
import { duelNow, flownTicks, special } from './clock';
import { SPECIALS as S } from './data';
import { him } from './him';

const made = (): Light => ({
  ...{ kind: LIGHT.POINT, p: [0, 0, 0], d: [0, -1, 0], cone: 0 },
  ...{ range: 1, color: [0, 0, 0], shadow: false },
});
const both = [made(), made()];
const LISTS: readonly (readonly Light[])[] = [[], [both[0]], both];
const RED = [1, 0.05, 0.05];
const GOLD = [1, 0.62, 0.12];

export const specialLights = (): readonly Light[] => {
  const d = duelNow();
  if (!d) {
    return LISTS[0];
  }
  let n = 0;
  const lay = (x: number, y: number, z: number, range: number, rgb: number[], k: number) => {
    if (n < both.length && k > 0.01) {
      const l = both[n++];
      [l.p[0], l.p[1], l.p[2], l.range] = [x, y, z, range];
      for (let i = 0; i < 3; i++) {
        l.color[i] = rgb[i] * k;
      }
    }
  };
  // The latest first: the blow that has just fallen, then what flies.
  for (let i = d.rings.length - 1; i >= 0; i--) {
    const t = flownTicks(i);
    lay(d.rings[i].x, d.rings[i].y + 0.9, d.rings[i].z, 7, RED, 3.2 * Math.exp(-t / 14));
  }
  for (let i = d.blades.length - 1; i >= 0; i--) {
    const c = d.blades[i];
    const t = flownTicks(d.rings.length + i);
    const r = flown(t, c.back) - 0.3;
    const k = Math.min(1, Math.max(0, (flightOf(c.back) - t) / S.gone));
    const [x, z] = [c.x - Math.sin(c.yaw) * r, c.z - Math.cos(c.yaw) * r];
    lay(x, c.y + 0.7, z, 4.5, c.back ? GOLD : RED, 1.7 * k);
  }
  const { act, t } = special();
  if (act === SPECIAL.WHIRL) {
    const over = WHIRL.warn + WHIRL.ticks;
    const k = Math.min(1, t / WHIRL.warn) * Math.min(1, Math.max(0, 1 - (t - over) / S.whirl.gone));
    lay(him.at[0], him.at[1] + 1.2, him.at[2], 5, RED, 1.5 * k);
  }
  return LISTS[n];
};
