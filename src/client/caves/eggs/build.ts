// The eggs of the wall (shared/caves/wall.ts) as pieces: the skin of each look of one, its husk once burst, the silk that
// holds it, and the seams that glow. In metres from the middle of its foot, so that a piece may swell and flinch there.
import { hash } from '../../../shared/caves/layout';
import { OUTLINE, WALL_EGGS } from '../../../shared/caves/wall';
import type { Egg } from '../../../shared/caves/wall';
import { TEX } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import { sub, unit } from '../../mesh';
import { meet } from '../crystals/build';
import type { Tint } from '../data';
import { across, add, glowing, matt, rocky, times, turned } from '../dress/shapes';
import type { Ring } from '../dress/shapes';
import { SEAMS, SILK } from './data';

type Slot = (t: Tint) => number;

/** How much an egg of each look has sunk, and how wide its lips are open. */
const SUNK = [1, 0.95, 0.86];
const WIDE = [1, 1.35, 1.8];

const rnd = (egg: number, k: number) => hash(egg, k, 57);

/** The outline of `egg` in its look `n`: up its lean, how wide. */
const ringsOf = ({ lean, h }: Egg, n: number, k: number): Ring[] => {
  const way = unit(lean);
  return OUTLINE.map(([up, r], i) => {
    const dent = n ? 1 + 0.07 * n * Math.sin(2.7 * i + 5 * k) : 1;
    return [times(way, up * h * (up > 0.3 ? SUNK[n] : 1)), r * h * dent];
  });
};

/** How wide the skin is `up` its lean, between two rings. */
const wideAt = (rings: readonly Ring[], h: number, up: number) => {
  const i = Math.max(
    1,
    OUTLINE.findIndex(([u]) => u >= up),
  );
  const [[a], [b]] = [OUTLINE[i - 1], OUTLINE[i]];
  const t = (up - a) / (b - a);
  const mix = (f: (r: Ring) => number) => f(rings[i - 1]) * (1 - t) + f(rings[i]) * t;
  return {
    at: [0, 1, 2].map(c => mix(r => r[0][c])) as Vec3,
    r: mix(r => r[1]) + 0.004 * h,
  };
};

/** Its four lips, opened `wide`. */
const lips = (out: number[], egg: Egg, k: number, wide: number, slot: Slot, sunk: number) => {
  const { h } = egg;
  const way = unit(egg.lean);
  const [s, t] = across(way);
  const top = times(way, 0.9 * h * sunk);
  for (let i = 0; i < 4; i++) {
    const a = 1.571 * i + 6 * rnd(k, 4) + 0.25 * rnd(k, 5 + i);
    const d = add(times(s, Math.cos(a)), t, Math.sin(a));
    const rings = [
      [0.16, -0.1, 0.075],
      [0.17 * wide, 0.02, 0.085],
      [0.16 * wide, 0.11, 0.06],
      [0.17 * wide, 0.17, 0],
    ].map(([o, y, r]): Ring => [add(add(top, d, o * h), way, y * h), r * h]);
    turned(out, rings, 7, rocky(slot('nest'), 1.5));
  }
};

/** The egg `k` in its look `n` (LOOKS): a leathery sack, lumps under its skin, its lips more open as it is hurt. */
export const eggSkin = (out: number[], k: number, n: number, slot: Slot): void => {
  const egg = WALL_EGGS[k];
  const { h } = egg;
  const rings = ringsOf(egg, n, k);
  turned(out, rings, 16, rocky(slot('nest'), 1.25), {
    rough: 0.05 + 0.03 * n,
    seed: 6 * rnd(k, 3),
  });
  const way = unit(egg.lean);
  const [s, t] = across(way);
  // Roots that splay from its foot over what it stands on.
  for (let i = 0; i < 7; i++) {
    const a = 0.9 * i + 0.5 * rnd(k, 20 + i);
    const d = add(times(s, Math.cos(a)), t, Math.sin(a));
    const rise = add(times(d, 0.36 * h), way, 0.3 * h);
    turned(
      out,
      [
        [rise, 0.05 * h],
        [add(times(d, 0.47 * h), way, 0.1 * h), 0.075 * h],
        [add(times(d, (0.58 + 0.14 * rnd(k, 30 + i)) * h), way, -0.03 * h), 0.03 * h],
      ],
      6,
      rocky(slot('nest'), 1),
    );
  }
  lips(out, egg, k, WIDE[n], slot, SUNK[n]);
};

/** What is left of it: a torn cup on the floor, no higher than a shin; of one held up in the throat, rags on the rock. */
export const husk = (out: number[], k: number, slot: Slot): void => {
  const { h, lean, at } = WALL_EGGS[k];
  if (at[1] > 17.5) {
    return;
  }
  const way = unit([lean[0], 3, lean[2]]);
  const [s, t] = across(way);
  turned(
    out,
    [
      [[0, -0.05, 0], 0.5 * h],
      [times(way, 0.05 * h), 0.42 * h],
      [times(way, 0.13 * h), 0.4 * h],
      [times(way, 0.1 * h), 0.3 * h],
      [times(way, 0.03 * h), 0],
    ],
    12,
    rocky(slot('nest'), 0.8),
    { rough: 0.16, seed: 6 * rnd(k, 3) },
  );
  // Its skin laid open in petals.
  for (let i = 0; i < 6; i++) {
    const a = 1.05 * i + 0.6 * rnd(k, 40 + i);
    const d = add(times(s, Math.cos(a)), t, Math.sin(a));
    const l = 0.75 + 0.4 * rnd(k, 50 + i);
    turned(
      out,
      [
        [add(times(d, 0.38 * h), way, 0.1 * h), 0.1 * h],
        [add(times(d, 0.52 * l * h), way, 0.15 * h), 0.09 * h],
        [add(times(d, 0.74 * l * h), way, 0.02 * h), 0.02 * h],
      ],
      5,
      rocky(slot('nest'), 1.1),
    );
  }
};

/** Threads from it to the rock round it; `torn`, what hangs there once it is gone. */
export const silk = (out: number[], k: number, torn: boolean, slot: Slot): void => {
  const { at, lean, h } = WALL_EGGS[k];
  const way = unit(lean);
  const [s, t] = across(way);
  const from = add(at, way, 0.45 * h);
  const coat = matt(slot('web'), 1.3, TEX.WALL);
  for (let i = 0; i < SILK.n; i++) {
    const a = (6.283 * (i + 0.6 * rnd(k, 60 + i))) / SILK.n;
    const d = add(add(times(s, Math.cos(a)), t, Math.sin(a)), way, -0.2);
    const hit = meet(from, add(from, unit(d), SILK.most));
    if (!hit || Math.hypot(...sub(hit.p, from)) > SILK.most || (torn && hit.p[1] < 18.6)) {
      continue;
    }
    const end = sub(add(hit.p, unit(d), 0.12), at);
    // It leaves the skin, not the middle of it.
    const near = sub(add(from, unit(d), 0.42 * h), at);
    const r = SILK.r * (0.7 + 0.8 * rnd(k, 70 + i));
    const rings: Ring[] = torn
      ? [
          [end, 2 * r],
          [add(end, [0, -0.12, 0]), r],
          [add(end, [0.03, -0.2 - 0.25 * rnd(k, 80 + i), 0.02]), 0.3 * r],
        ]
      : [
          [near, 3 * r],
          [add(add(times(near, 0.6), end, 0.4), [0, -0.04, 0]), r],
          [end, 2.6 * r],
        ];
    turned(out, rings, 5, coat);
  }
};

/** What glows of the egg `k` in its look `n`: its mouth and the seams up its skin. The vertices of a glowing coat. */
export const gleamOf = (k: number, n: number): number[] => {
  const egg = WALL_EGGS[k];
  const { h } = egg;
  const out: number[] = [];
  const white = glowing([0.55, 0.55, 0.55], [1, 1, 1]);
  const way = unit(egg.lean);
  const [s, t] = across(way);
  const top = times(way, 0.88 * h * SUNK[n]);
  const wide = 0.14 * WIDE[n] * h;
  turned(
    out,
    [
      [top, wide],
      [add(top, way, 0.11 * h), 0.72 * wide],
      [add(top, way, 0.2 * h), 0],
    ],
    10,
    white,
  );
  const rings = ringsOf(egg, n, k);
  for (let i = 0; i < SEAMS.n; i++) {
    const a = (6.283 * (i + 0.4 * rnd(k, 90 + i))) / SEAMS.n;
    const tall = 0.62 + 0.26 * rnd(k, 100 + i);
    const line = Array.from({ length: 8 }, (_, j): Ring => {
      const u = 0.12 + (tall * j) / 7;
      const b = a + 0.16 * Math.sin(2.1 * j + 3 * i);
      const { at, r } = wideAt(rings, h, Math.min(0.94, u));
      const d = add(times(s, Math.cos(b)), t, Math.sin(b));
      const w =
        SEAMS.wide[n] * h * Math.sin((Math.PI * (j + 0.35)) / 7.7) * (0.6 + 0.8 * rnd(k, 110 + i));
      // Let in the skin: a low ridge.
      return [add(at, d, r - 0.4 * w), Math.max(0, w)];
    });
    turned(out, line, 5, white);
  }
  return out;
};
