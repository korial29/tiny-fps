// The Dreadnought before it fights (docs/DREADNOUGHT.md): dozing low on its legs, only its head awake, it hauls its fist up
// and points a finger at red, in goes that catch; then sinks back and follows the fight, till it wakes (fortress.ts wakes()).
import { ORDER } from '../../../shared/boss/wave';
import { ACT } from '../../../shared/boss/data';
import { TICK_HZ } from '../../../shared/constants/core';
import { hash } from '../../../shared/maths/hash';
import { into } from '../../boss/clock';
import { bump, drift, eased } from '../../dictator/acts/life';
import { ease } from '../../shape/ease';
import type { Moment, Scene } from './moment';
import { over, plus, through } from './stance';
import type { Bits, Stance } from './stance';

const LONG = ORDER / TICK_HZ;
const DEG = 180 / Math.PI;

/** Low on its legs to spare its reactor, the gun hanging, the head up. */
const DOZES: Bits = {
  ...{ py: -0.5, pp: -7, hp: -9, hr: 1.4, nx: 6, rx: 15, rz: 4, ex: -40, lx: 19, lz: -7, fx: 4 },
  ...{ wx: -4, wt: 6, fa: 13, fb: 9, fc: 16, ta: 6, tb: 3, tc: 10 },
  ...{ vr: 3, vl: 4, dr: 1, dl: 2 },
};
/** Gathered for it: the fist drawn in, the hull turned off. */
const GATHERS: Bits = {
  ...DOZES,
  ...{ py: -0.44, hp: -3, hy: -11, ny: 8, lx: 6, lz: -14, fx: 92, wt: 40, fb: 34, fc: 36 },
};
/** One finger at them, the arm level, the hull behind it. */
const POINTS: Bits = {
  ...{ py: -0.26, pz: -0.06, pp: -6, hp: -6, hy: 7, hr: -3, nx: 7, ny: -9 },
  ...{ rx: -6, rz: 9, ex: -30, lx: 74, lz: -30, fx: 4, wx: 2, wt: 22 },
  ...{ fa: -9, fb: 37, fc: 35, ta: 0, tb: 44, tc: 41, vr: 26, vl: 31 },
};
const keys = (m: Moment): [number, Stance][] => {
  const [dozes, gathers, points] = [DOZES, GATHERS, POINTS].map(b => over(m.stand, b));
  return [
    [0.04, dozes],
    [0.28, gathers],
    [0.36, gathers],
    [0.56, points],
    // A second go at it, a little further.
    [0.86, points],
    [0.96, plus(points, { lx: 4, hy: 3, fx: -4, nx: 3 })],
    [1.3, plus(points, { lx: 4, hy: 3, fx: -4, nx: 3 })],
    // Down in two goes.
    [1.72, over(dozes, { py: -0.34, lx: 42, fx: 30, hy: 5, fb: 24, fc: 26 })],
    [1.86, over(dozes, { py: -0.36, lx: 40, fx: 32, hy: 5, fb: 24, fc: 26 })],
    [2.5, dozes],
  ];
};
const alive = (m: Moment, k: number): Bits => {
  const { T } = m;
  /** Now and then, never at the same moment of its time. */
  const now = (c: number, every: number, long: number) => {
    const i = Math.floor(T / every);
    const from = (i + 0.1 + 0.6 * hash(i, c, 37)) * every;
    return k * bump(T, from, from + long) * (0.5 + 0.7 * hash(i, c + 1, 37));
  };
  const [puff, fist, heave] = [now(1, 6.1, 0.9), now(3, 7.7, 1.1), now(5, 9.3, 1.6)];
  // Its weight goes over to one leg, and stays there a while.
  const lean = k * Math.tanh(2.4 * drift(T, 601, 0.16));
  return {
    ...{ px: 0.05 * lean, pr: -1.1 * lean, hr: -1.2 * lean, py: 0.07 * heave },
    ...{ hp: 2.5 * heave + 1.5 * k * drift(T, 602, 0.3) },
    ...{
      vr: 34 * puff,
      vl: 27 * now(1, 6.1, 1.2),
      kr: 5 * puff,
      kl: 4 * heave + 2 * k * drift(T, 608, 0.3),
    },
    ...{ fa: 20 * fist, fb: 24 * fist, fc: 18 * fist, tb: 20 * fist, wt: 22 * fist, fx: 12 * fist },
    ...{ rx: 3 * k * drift(T, 603, 0.25) - 5 * heave, lx: 4 * k * drift(T, 604, 0.22) + 5 * heave },
    ...{
      ex: 4 * k * drift(T, 605, 0.3),
      rz: 1.5 * k * drift(T, 606, 0.24),
      lz: 2 * k * drift(T, 607, 0.27),
    },
  };
};
export const orders: Scene = m => {
  const t = into(m, LONG);
  return {
    b: plus(through(keys(m), t, ease), alive(m, 0.25)),
    shake: 0.8 + 1.6 * bump(t, 0.1, 1),
    feet: { stay: true },
  };
};
/** It looks on: the head on one of them, then another, the hull after it, as far as a doze lets it. */
export const watches: Scene = m => {
  // The end of the order is here (ORDER is the rules').
  const t = m.after === ACT.ORDER ? m.t + LONG : 9;
  const k = eased(t, [1.5, 2.6]);
  const [[hl, hu], , [tl]] = m.look;
  const b = plus(through(keys(m), t, ease), alive(m, k));
  return {
    b: plus(b, {
      ny: 0.5 * hl * DEG * k,
      nx: 0.6 * hu * DEG * k,
      hy: 0.26 * tl * DEG * k,
      hp: 2 * k * hu,
    }),
    shake: 0.45,
    spin: 0.1 * bump(m.T % 13.7, 4, 6.5),
    feet: { stay: true },
  };
};
