// CORE (docs/DREADNOUGHT.md): its front torn off, it charges, pounds the floor and turns its laser round.
import { BEAM, RAM, SLAM } from '../../../shared/boss/dread/data';
import { TICK_HZ } from '../../../shared/constants/core';
import { bump, drift, eased, falling } from '../../dictator/acts/life';
import { into, onward } from '../../boss/clock';
import { ease, span } from '../../shape/ease';
import { LEAD } from './fortress';
import type { Scene } from './moment';
import { over, plus, through } from './stance';
import type { Bits, Stance } from './stance';

const S = (ticks: number) => ticks / TICK_HZ;

/** Coiled for the charge: down on its legs, its weight back, its fist cocked, its eye on the mark. */
const COILED: Bits = {
  ...{ py: -0.52, pz: 0.2, pp: -9, pr: 0, hp: -10, hr: -3, hy: -12, nx: 13, ny: 6 },
  ...{ rx: -22, rz: 16, ex: 8, lx: -30, lz: -20, fx: 84, wt: 60 },
  ...{ fa: 34, fb: 34, fc: 34, ta: 40, tb: 40, tc: 40 },
};
/** The charge: thrown ahead of its feet, its left shoulder and its forearm first. */
const CHARGES: Bits = {
  ...{ py: -0.3, pz: -0.06, pp: -13, pr: 0, hp: -12, hr: 2, hy: -17, nx: 13, ny: 14 },
  ...{ rx: -32, rz: 24, ex: 14, lx: 38, lz: -8, fx: 82, wt: 60 },
  ...{ fa: 36, fb: 36, fc: 36, ta: 42, tb: 42, tc: 42 },
};
export const coils: Scene = m => {
  const long = S(RAM.wind);
  const t = into(m, long);
  const b = through(
    [
      [0, m.stand],
      [0.14, over(m.stand, { py: -0.02, hp: 7, nx: 8, lx: 40, fx: 40, fa: -28, fb: -30, fc: -24 })],
      [0.42, over(m.stand, COILED)],
      [long - 0.12, plus(over(m.stand, COILED), { py: -0.07, pz: 0.06, hp: -2 })],
      [long, over(m.stand, CHARGES)],
    ],
    t,
    ease,
  );
  // Its right foot scrapes the floor, twice, the second time harder.
  const paw = (a: number, far: number) => {
    const u = span(t, a, a + 0.26);
    return [0.2 * Math.sin(Math.PI * Math.min(1, u * 1.6)) ** 2, -far * bump(t, a, a + 0.26)];
  };
  const [one, two] = [paw(0.2, 0.2), paw(0.5, 0.34)];
  return {
    b,
    hull: m.line,
    shake: 1.4 + 2.2 * t,
    feet: {
      stay: true,
      raise: [0, one[0] + two[0], one[1] + two[1], -0.8 * (one[0] + two[0]), 0],
    },
  };
};
export const charges: Scene = m => ({
  b: plus(over(m.stand, CHARGES), { hr: 3 * drift(m.T, 111, 2.3), ny: 4 * drift(m.T, 112, 3) }),
  hull: m.line,
  shake: 2.6,
});

/** The fist over its head, the hull back under it. */
const HEAVED: Bits = {
  ...{ py: -0.05, pz: 0.1, pp: 7, pr: 2, hp: 9, hr: 4, hy: 18, nx: -8, ny: -12 },
  ...{ rx: -20, rz: 26, ex: -16, lx: 106, lz: -14, fx: 52, wx: -20, wt: 0 },
  ...{ fa: 36, fb: 36, fc: 36, ta: 44, tb: 44, tc: 44 },
};
/** Its whole weight on the fist, through the floor ahead of its left foot. */
export const POUNDED: Bits = {
  ...{ py: -0.68, pz: -0.02, px: -0.06, pp: -14, pr: 2, hp: -14, hr: 4, hy: -12, nx: -6, ny: 6 },
  ...{ rx: -26, rz: 32, ex: -4, lx: 62, lz: -6, fx: 22, wx: 0, wt: 0, on: 1, gx: -1.3, gz: -1.3 },
  ...{ fa: 38, fb: 38, fc: 38, ta: 46, tb: 46, tc: 46 },
};
const POUND = {
  off: [
    [0.06, -0.02],
    [-0.02, -0.08],
  ],
  brisk: 1.5,
} as const;
/** From `a` up over its head and down at `blow`, by `t`. */
const pounding = (a: Stance, stand: Stance, t: number, blow: number, from: number): Stance => {
  const up = over(stand, HEAVED);
  const w = falling(t, [blow - 0.18 - LEAD, blow - LEAD - 0.01], 1.7);
  const b = through(
    [
      [from, a],
      [from + 0.12, plus(a, { py: -0.12, hp: -4, lx: -12 })],
      [blow - 0.32, up],
      [blow - 0.2, plus(up, { hp: 2, py: 0.05 })],
    ],
    t,
    ease,
  );
  const o = w
    ? through(
        [
          [0, b],
          [1, over(stand, POUNDED)],
        ],
        w,
        u => u,
      )
    : b;
  // On the floor at its blow, not before.
  return { ...o, on: eased(t, [blow - 0.12, blow - 0.03]), gx: POUNDED.gx!, gz: POUNDED.gz! };
};
export const heaves: Scene = m => {
  const long = S(SLAM.wind);
  return { b: pounding(m.stand, m.stand, into(m, long), long, 0), shake: 1.8, feet: POUND };
};
export const pounds: Scene = m => {
  const twice = m.began > S(SLAM.ticks) + 0.3;
  const long = S(SLAM.ticks + (twice ? SLAM.gap : 0));
  const t = onward(m, long);
  const down = over(m.stand, POUNDED);
  const gap = S(SLAM.gap);
  if (twice && t < gap) {
    const again = pounding(down, m.stand, t, gap, 0.1);
    // Off the floor again.
    const off = 1 - eased(t, [0.14, 0.26]);
    return { b: { ...again, on: Math.max(again.on, off) }, shake: 2, feet: POUND };
  }
  const u = twice ? t - gap : t;
  const b = through(
    [
      [0.16, down],
      [0.52, plus(m.stand, { py: -0.12, hp: -3, lx: 8 })],
    ],
    u,
    ease,
  );
  return {
    b: { ...b, on: 1 - eased(u, [0.17, 0.3]), gx: down.gx, gz: down.gz },
    shake: 2 - u,
    feet: POUND,
  };
};

/** Squat for the laser: the lens at its height (BEAM.y), the hull level, the arms out as it goes round. */
export const SQUAT: Bits = {
  ...{ px: 0, py: BEAM.y - 1.95, pz: 0, pp: 0, pr: 0, hp: 0, hr: 0, hy: 0, nx: 2, ny: 0 },
  ...{ rx: 8, ry: -8, rz: 34, ex: -12, ey: 0, lx: 14, ly: 8, lz: -50, fx: 40, wx: -14, wt: 20 },
  ...{ fa: -22, fb: -26, fc: -18, ta: 6, tb: 0, tc: 10, vr: 30, vl: 38 },
};
const WIDE = {
  off: [
    [0.06, -0.02],
    [-0.06, -0.14],
  ],
  brisk: 1.3,
} as const;
/** The laser told: it drops, wide on its feet, and its hull goes round to where the beam starts, against the way it then turns. */
export const aims: Scene = m => {
  const long = S(BEAM.wind);
  const t = into(m, long);
  const squat = over(m.stand, SQUAT);
  const off = Math.atan2(Math.sin(m.line - m.yaw), Math.cos(m.line - m.yaw));
  const round =
    Math.abs(off) > 2.6
      ? -m.way * (off * -m.way > 0 ? Math.abs(off) : 2 * Math.PI - Math.abs(off))
      : off;
  return {
    b: through(
      [
        [0, m.stand],
        [0.16, plus(m.stand, { py: 0.12, hp: 4, nx: 6, rz: -4, lz: 6 })],
        [0.5, plus(squat, { py: -0.05 })],
        [0.72, squat],
      ],
      t,
      ease,
    ),
    hull: m.yaw + round * ease(span(t, 0.12, long - 0.1)),
    shake: 1 + 1.4 * t,
    feet: WIDE,
  };
};
/** Its beam goes round: the hull with it, on its line, the arms trailing. */
export const turns: Scene = m => ({
  b: plus(over(m.stand, SQUAT), {
    ...{
      rz: 4 * drift(m.T, 113, 0.9),
      lz: -5 * drift(m.T, 114, 0.8),
      ry: -5 * m.way,
      ly: -7 * m.way,
    },
    ...{
      fx: 7 * drift(m.T, 115, 0.8),
      ny: 9 * m.way,
      vr: 9 * drift(m.T, 116, 1.7),
      vl: 9 * drift(m.T, 117, 1.9),
    },
  }),
  hull: m.line,
  shake: 0.7,
  feet: { ...WIDE, stay: true },
});
