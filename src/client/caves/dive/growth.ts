// What grows under the water of the drowned tunnel, in place of the caves' mushrooms and drips: weed in beds, anemones
// and small crystals by the glows. Soft or no higher than a hand where he swims.
import type { Vec3 } from '../../mesh';
import { crystals } from '../dress/growth';
import { across, add, glowing, times, turned } from '../dress/shapes';
import type { Spot } from '../dress/spot';
import { walled } from '../dress/spot';
import { noise3 } from '../skin';
import { rubble } from '../dress/stones';
import { HUE } from '../data';
import { huesAt } from '../flow/stretch';
import { ANEMONE, COLONY, SWAY, WEED } from './data';
import { swayed } from './sway';

/** A triangle lit through, which sways (sway.ts): one face does for both its sides, nothing is culled. */
const blade = (
  out: number[],
  q: readonly Vec3[],
  colors: readonly Vec3[],
  sway: readonly Vec3[],
) => {
  for (const i of [0, 1, 2]) {
    const [r, g, b] = colors[i];
    out.push(...q[i], ...sway[i], r, g, SWAY.layer, b);
  }
};

/** A tuft of weed `h` high: ribbons that bend as in a slow current, paler to the tip. */
const weed = (s: Spot, h: number) => {
  const n = 6 + Math.floor(5 * s.r(20));
  const hue = 0.7 + 0.6 * s.r(21);
  const clump = 6.28 * s.r(22);
  for (let i = 0; i < n; i++) {
    const e = 6.28 * s.r(30 + i);
    const len = h * (0.55 + 0.45 * s.r(40 + i));
    const wide = 0.03 + 0.03 * s.r(50 + i);
    const root = add(s.p, [Math.cos(e), 0, Math.sin(e)], 0.22 * s.r(60 + i));
    const at = (t: number): Vec3 =>
      add(
        add(root, [0, 1, 0], len * t),
        [Math.cos(e + 2.4 * t), 0, Math.sin(e + 2.4 * t)],
        0.24 * len * t * t + 0.05 * len * Math.sin(7 * t + e),
      );
    const N = 4;
    const color = (t: number): Vec3 =>
      WEED.foot.map(
        (v, c) => (v + (WEED.tip[c] - v) * t ** 1.4) * (c ? 1 : hue) * (0.5 + 0.4 * s.l),
      ) as Vec3;
    const side = (t: number, k: number): Vec3 =>
      add(at(t), [-Math.sin(e + 2 * t), 0, Math.cos(e + 2 * t)], k * wide * (1 - t) ** 0.6);
    const lag = 0.5 * s.r(90 + i);
    const sway = (t: number) => swayed(SWAY.far * len * t ** 1.5, clump, lag + 1.5 * t);
    for (let k = 0; k < N; k++) {
      const [t, u] = [k / N, (k + 1) / N];
      const [a, b, c, d] = [side(t, 1), side(t, -1), side(u, -1), side(u, 1)];
      const [lo, hi] = [color(t), color(u)];
      const [m, w] = [sway(t), sway(u)];
      blade(s.out, [a, b, c], [lo, lo, hi], [m, m, w]);
      if (k + 1 < N) {
        blade(s.out, [a, c, d], [lo, hi, hi], [m, w, w]);
      }
    }
  }
};

/** An anemone, `r` wide: arms out of one foot, bent out, lit at their tips. */
const anemone = (s: Spot, r: number, hue: Vec3) => {
  const [a, b] = across(s.n);
  const n = 7;
  for (let i = 0; i < n; i++) {
    const e = 2.4 * i + 6.28 * s.r(70);
    const out = add(times(a, Math.cos(e)), b, Math.sin(e));
    const far = r * (0.35 + 0.65 * (i / n));
    const tall = r * (1.25 - 0.6 * (i / n)) * (0.8 + 0.4 * s.r(80 + i));
    const bend = (t: number) => add(add(s.p, s.n, tall * t), out, far * t * t);
    turned(
      s.out,
      [
        [bend(0), 0.1 * r],
        [bend(0.55), 0.075 * r],
        [bend(1), 0],
      ],
      3,
      glowing(times(hue, 0.12), times(hue, 0.95)),
    );
  }
};

/** What a point under the water has; `near` a glow, of its colour, 1 at its foot and 0 at 2.4 m. */
export const sunken = (s: Spot, near: number, hue: Vec3 = ANEMONE): void => {
  const dice = s.r(0);
  const bed = noise3(...s.p, 3.2, 47);
  const colony = noise3(...s.p, 2.6, 48);
  if (dice < 0.35 * near) {
    crystals(s, 0.1 + 0.3 * s.r(64) ** 2, hue);
  } else if (dice < 0.5 * near) {
    anemone(s, 0.09 + 0.13 * s.r(65), hue);
  } else if (colony > (s.n[1] > 0.6 ? COLONY.over : COLONY.wall) && dice > 1 - COLONY.thick) {
    const own = HUE[huesAt(s.p)[s.r(69) > 0.7 ? 1 : 0]] as Vec3;
    if (s.r(70) * COLONY.stones < 1) {
      crystals(s, 0.1 + 0.26 * s.r(64) ** 2, own);
    } else {
      anemone(s, 0.08 + 0.16 * s.r(65), own);
    }
  } else if (s.n[1] > 0.6) {
    const side = walled(s.p, 0.9);
    if (bed > -0.2 && dice > (side ? 0.36 : 0.56)) {
      const [lo, hi] = WEED.high;
      weed(s, (side ? 1 : 0.45) * (lo + (hi - lo) * s.r(66)));
    } else if (bed < -0.2 && dice > 0.9) {
      rubble(s, 0.05 + 0.14 * s.r(67) ** 2);
    }
  }
};
