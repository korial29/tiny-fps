// The nest's own: eggs at its walls' feet, great webs from wall to pillar over his head, and what hangs in them.
import { hash, spanAt } from '../../../shared/caves/layout';
import { CAVES_PLACES } from '../../../shared/caves/places';
import { TEX } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import { sub, unit } from '../../mesh';
import { meet } from '../crystals/build';
import { CLEAR } from '../data';
import { add, glowing, matt, rocky, times, turned } from '../dress/shapes';
import type { Ring } from '../dress/shapes';
import type { Spot } from '../dress/spot';
import { walled } from '../dress/spot';
import { footOf } from '../light';
import { COCOONS, EGG, EGGS, LOW, WEBS } from './data';

type SpotAt = (p: Vec3, up: Vec3, l: number, seed: number) => Spot;

/** An egg `h` high: a leathery sack on a splayed foot, its mouth a cross that glows from what waits in it. */
const egg = (s: Spot, h: number) => {
  const lean: Vec3 = [0.16 * (s.r(1) - 0.5), 1, 0.16 * (s.r(2) - 0.5)];
  const body = [
    [-0.06, 0.5],
    [0.04, 0.4],
    [0.2, 0.41],
    [0.42, 0.44],
    [0.66, 0.37],
    [0.86, 0.22],
    [0.95, 0.13],
  ].map(([y, r]): Ring => [add(s.p, lean, y * h), r * h]);
  turned(s.big, body, 10, rocky(s.slot('nest'), s.l * 1.25), { rough: 0.09, seed: 6 * s.r(3) });
  const top = add(s.p, lean, 0.9 * h);
  turned(
    s.big,
    [
      [top, 0.15 * h],
      [add(top, lean, 0.12 * h), 0.1 * h],
      [add(top, lean, 0.2 * h), 0],
    ],
    8,
    glowing(EGG.deep as unknown as Vec3, EGG.slit as unknown as Vec3),
  );
  // What moves in it shows through its skin.
  for (let i = 0; i < 5; i++) {
    const a = 1.257 * i + 5 * s.r(5);
    const d: Vec3 = [Math.cos(a), 0, Math.sin(a)];
    const rings = [
      [0.2, 0.43, 0],
      [0.4, 0.455, 0.022],
      [0.64, 0.39, 0.016],
      [0.84, 0.25, 0],
    ].map(([y, r, w], k): Ring => {
      const e = 0.12 * Math.sin(2.4 * k + i);
      return [add(add(add(s.p, lean, y * h), d, r * h), [-d[2], 0, d[0]], e * h), w * h];
    });
    turned(s.out, rings, 4, glowing(EGG.deep as unknown as Vec3, EGG.slit as unknown as Vec3));
  }
  // Its four lips, half open.
  for (let i = 0; i < 4; i++) {
    const a = 1.571 * i + 6 * s.r(4);
    const d: Vec3 = [Math.cos(a), 0, Math.sin(a)];
    const rings = [
      [0.17, -0.07, 0.07],
      [0.17, 0.02, 0.075],
      [0.13, 0.1, 0.055],
      [0.1, 0.16, 0],
    ].map(([o, y, r]): Ring => [add(add(top, d, o * h), lean, y * h), r * h]);
    turned(s.big, rings, 5, rocky(s.slot('nest'), s.l * 1.5));
  }
};

/** A thread from `p` to `q`, a little slack. */
const thread = (s: Spot, p: Vec3, q: Vec3, r = 0.011) => {
  const slack = 0.05 * Math.hypot(...sub(p, q));
  const m = add(times(add(p, q), 0.5), [0, -slack, 0]);
  turned(
    s.big,
    [
      [p, r],
      [m, r],
      [q, r],
    ] as Ring[],
    3,
    matt(s.slot('web'), 1.5, TEX.WALL),
  );
};

const web = (s: Spot, at: Vec3, to: Vec3, r: number) => {
  const side = unit(to);
  const ends: Vec3[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (6.283 * (i + 0.5 * s.r(i))) / 12;
    const d: Vec3 = [side[0] * Math.cos(a), Math.sin(a), side[2] * Math.cos(a)];
    const hit = meet(at, add(at, d, 4));
    if (hit && hit.p[1] > LOW && Math.hypot(...sub(hit.p, at)) < 7) {
      ends.push(add(hit.p, d, 0.15));
    }
  }
  for (const e of ends) {
    thread(s, at, e, 0.014);
  }
  // Its rounds, from thread to thread, some torn.
  const on = (e: Vec3, k: number) =>
    add(at, unit(sub(e, at)), Math.min(k, 0.9 * Math.hypot(...sub(e, at))));
  for (let k = 0.3, n = 0; k <= r; k += 0.27, n++) {
    for (let i = 0; i + 1 < ends.length; i++) {
      const [p, q] = [on(ends[i], k), on(ends[i + 1], k)];
      if (s.r(100 + n * 13 + i) > 0.16 && Math.hypot(...sub(p, q)) < 1.9 * k && p[1] > LOW) {
        thread(s, p, q, 0.008);
      }
    }
  }
};

/** Someone, or something, wound in silk and hung by its feet. */
const cocoon = (s: Spot, long: number) => {
  const top = add(s.p, [0, -0.5 - 0.5 * s.r(1), 0]);
  thread(s, add(s.p, [0, 0.2, 0]), top, 0.02);
  const rings = [
    [0, 0.03],
    [0.06, 0.08],
    [0.24, 0.12],
    [0.48, 0.18],
    [0.68, 0.22],
    [0.8, 0.17],
    [0.86, 0.12],
    [0.94, 0.12],
    [1, 0.03],
  ].map(([t, r]): Ring => [
    add(top, [0.05 * Math.sin(5 * t + 6 * s.r(2)), -t * long, 0.05 * Math.cos(4 * t)]),
    r * (0.75 + 0.18 * long),
  ]);
  turned(s.big, rings, 9, matt(s.slot('web'), 1, TEX.WALL), { rough: 0.12, seed: 6 * s.r(3) });
  // Silk wound round it.
  for (let i = 0; i < 9; i++) {
    const t = 0.12 + 0.085 * i;
    const c = add(top, [0, -t * long, 0]);
    const r = 0.21 * (0.75 + 0.18 * long);
    const a = 6 * s.r(10 + i);
    const p = add(c, [Math.cos(a) * r, 0.1, Math.sin(a) * r]);
    thread(s, p, add(c, [-Math.cos(a) * r, -0.1, -Math.sin(a) * r]), 0.012);
  }
};

const KEEP = [
  ...CAVES_PLACES.finds.map(f => f.at as Vec3),
  ...CAVES_PLACES.ambushes.flatMap(a => a.lairs.map(l => l.at as Vec3)),
];

/** Every egg's place: along its wall's foot, off the finds and the lairs, never two in one another. */
export const eggs = (): { p: Vec3; h: number }[] => {
  const out: { p: Vec3; h: number }[] = [];
  EGGS.forEach(([at, n], g) => {
    const { foot, out: way } = footOf(at);
    for (let i = 0, had = 0; i < 40 && had < n; i++) {
      const r = (k: number) => hash(g * 50 + i, k, 23);
      const [a, b] = [(r(1) - 0.5) * 3.2, 0.1 + 0.75 * r(2)];
      const [x, z] = [foot[0] - way[2] * a + way[0] * b, foot[2] + way[0] * a + way[2] * b];
      const s = spanAt(x, foot[1] + 0.8, z);
      const p: Vec3 = [x, s?.[0] ?? 0, z];
      const h = EGG.h[0] + EGG.h[1] * r(3);
      if (
        s &&
        Math.abs(p[1] - foot[1]) < 0.4 &&
        walled(p, 1) &&
        KEEP.every(k => Math.hypot(...sub(k, p)) > CLEAR + 0.4) &&
        out.every(o => Math.hypot(...sub(o.p, p)) > 0.42 * (o.h + h))
      ) {
        out.push({ p, h });
        had++;
      }
    }
  });
  return out;
};

export const nest = (spot: SpotAt) => {
  eggs().forEach(({ p, h }, i) => egg(spot(p, [0, 1, 0], 1, 8400 + i), h));
  WEBS.forEach(({ at, to, r }, i) => web(spot(at, [0, 1, 0], 1.4, 8500 + i), at, to, r));
  COCOONS.forEach(([x, z, long], i) => {
    const up = meet([x, 19.6, z], [x, 27, z]);
    if (up && up.p[1] - 1 - long > LOW - 0.4) {
      cocoon(spot(up.p, [0, -1, 0], 1, 8600 + i), long);
    }
  });
};
