// The Jarl's rage (docs/JARL.md), with his two claws: the flurry of four cuts, an arm then the other,
// each told by the one that rises, and the howl. The pounce is the leap (hunt.ts).
import { FLURRY, HOWL } from '../../../shared/boss/jarl/data';
import { TICK_HZ } from '../../../shared/constants/core';
import { mixed, plus } from '../../dictator/acts/body';
import { bump, drift, eased, knock } from '../../dictator/acts/life';
import type { Stance } from './body';
import { spent } from './fight';
import { carried, into } from '../../boss/clock';
import { course, strained } from './moment';
import type { Scene } from './moment';
import { HOWLING, HOWL_IN, PAST, RAKED, REARED } from './rage-stances';

const EVERY = FLURRY.every / TICK_HZ;
export const FLURRY_LONG = FLURRY.cuts * EVERY;

/** `b` in a mirror, his left arm's work for his right one's. */
const flip = (a: number[], ...at: number[]) => a.map((v, i) => (at.includes(i) ? -v : v));
export const mirrored = (b: Stance): Stance => ({
  ...b,
  hips: flip(b.hips, 0),
  pelvis: flip(b.pelvis, 1, 2),
  spine: flip(b.spine, 1, 2),
  chest: flip(b.chest, 1, 2),
  neck: flip(b.neck, 1, 2),
  head: flip(b.head, 1, 2),
  clavL: b.clavR,
  clavR: b.clavL,
  legL: flip(b.legR, 0, 3, 8),
  legR: flip(b.legL, 0, 3, 8),
  armL: flip(b.armR, 0, 4, 7, 10),
  armR: flip(b.armL, 0, 4, 7, 10),
});

/** No two cuts are the same: how much higher it rears, how much further round and lower it goes. */
const CUTS = [
  [0, 0, 0],
  [-0.06, -0.05, 0.03],
  [0.03, 0.1, -0.05],
  [0.06, 0.16, -0.12],
];
const cuts: [number, Stance][] = CUTS.flatMap(([up, round, low], n) => {
  const at = (n + 1) * EVERY;
  const own = (s: Stance) => (n % 2 ? mirrored(s) : s);
  return [
    [at - (n ? 0.26 : 0.3), own(plus(REARED, { armR: [0, up, 0], hips: [0, up / 2, 0] }))],
    [
      at - 0.145,
      own(
        plus(REARED, { armR: [0.02, up + 0.04, 0.08], chest: [-0.05, -0.05], pelvis: [0, -0.07] }),
      ),
    ],
    [at, own(plus(RAKED, { armR: [0, low, 0], chest: [0, round], hips: [0, low / 2, 0] }))],
    [at + 0.1, own(plus(PAST, { armR: [0, low, 0], chest: [0, round], hips: [0, low / 2, 0] }))],
  ] as [number, Stance][];
});

/** The four cuts, `u` seconds from the flurry's start: past its end the last one goes by, then he is `rest`. */
const raking = (stand: Stance, u: number, T: number, rest?: Stance): Stance => {
  const b = course(
    [[0, stand], ...cuts, [FLURRY_LONG + 0.9, rest ?? cuts[cuts.length - 1][1]]],
    u,
    0.015,
  );
  // Each arm that rises shakes with it; each cut's stop goes through him.
  const n = Math.min(FLURRY.cuts, Math.max(1, Math.ceil(u / EVERY)));
  const told = bump(u, n * EVERY - 0.34, n * EVERY - 0.04);
  const hit = knock(u, Math.max(1, Math.floor(u / EVERY)) * EVERY + 0.07, 0.3, 3);
  // The arm that rises goes up out and ahead of him, not through his own shoulder.
  const up = bump(u, (n - 1) * EVERY + 0.06, n * EVERY - 0.18);
  const out = u < FLURRY_LONG ? up : 0;
  const rises =
    n % 2 ? { armR: [0.24 * out, 0, -0.3 * out] } : { armL: [-0.24 * out, 0, -0.3 * out] };
  return plus(plus(strained(b, T, 0.7 * told), rises), {
    chest: [0.05 * hit, 0, 0],
    neck: [0.04 * hit, 0, 0],
    head: [0.08 * hit, 0, 0.04 * drift(T, 170, 2)],
  });
};
export const flurry: Scene = m => raking(m.stand, into(m, FLURRY_LONG), m.T);
/** Out of the flurry: the last cut lands as it ends. */
export const raked: Scene = m =>
  m.t < 0.9 ? raking(m.stand, FLURRY_LONG + m.t - carried(m), m.T, spent(m)) : spent(m);

/** Told: curled in on himself, his blades before his face; then thrown open, his throat to the sky. */
export const windHowl: Scene = m => {
  const u = into(m, HOWL.wind / TICK_HZ);
  const deep = plus(HOWL_IN, { hips: [0, -0.05, 0.02], chest: [0.06], head: [0.06] });
  const keys: [number, Stance][] = [
    [0, m.stand],
    [0.42, HOWL_IN],
    [HOWL.wind / TICK_HZ - 0.06, deep],
    [HOWL.wind / TICK_HZ, deep],
  ];
  // His legs give first, his pelvis after them.
  const b = { ...course(keys, u, 0.04), pelvis: course(keys, u - 0.1, 0.04).pelvis };
  return strained(b, m.T, 1.4 * eased(u, [0.2, 0.75]));
};
export const howl: Scene = m => {
  const long = HOWL.ticks / TICK_HZ;
  const u = into(m, long);
  const keys: [number, Stance][] = [
    [0, plus(HOWL_IN, { hips: [0, -0.05, 0.02], chest: [0.06], head: [0.06] })],
    [0.17, HOWLING],
    [
      0.62,
      plus(HOWLING, {
        chest: [-0.03, 0.05],
        armR: [0.03, 0.05, 0.03],
        armL: [-0.02, 0.07, 0.02],
      }),
    ],
    [long + 0.02, mixed(HOWLING, m.stand, 0.45)],
  ];
  const b = { ...course(keys, u, 0.03), pelvis: course(keys, u - 0.07, 0.03).pelvis };
  const k = eased(u, [0.06, 0.18]) * (1 - eased(u, [0.6, long]));
  return plus(strained(b, m.T, 1.7 * k), {
    pelvis: [
      0.14 * bump(u, 0.3, 0.75) - 0.08 * bump(u, 0, 0.26),
      0.16 * k * drift(m.T, 174, 1.3),
      0.08 * k * drift(m.T, 175, 1.1),
    ],
    chest: [-0.07 * bump(u, 0.06, 0.4), 0.05 * k * drift(m.T, 171, 1.6), 0],
    neck: [-0.06 * bump(u, 0.09, 0.44), 0, 0],
    head: [
      -0.08 * bump(u, 0.12, 0.5),
      0.16 * k * drift(m.T, 172, 1.9),
      0.1 * k * drift(m.T, 173, 1.7),
    ],
  });
};
