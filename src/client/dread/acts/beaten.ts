// The Dreadnought beaten (docs/DREADNOUGHT.md): down on its legs, stunned, executed, up again with its front
// torn off, dead.
import { grips, taking } from '../../boss/bite/bite';
import type { Bite } from '../../boss/bite/bite';
import { REACHES, SHAKES, TAKES } from '../data/bite';
import { ACT } from '../../../shared/boss/data';
import { KNEEL, RISE, RISE_SHOCK } from '../../../shared/boss/acts';
import { TICK_HZ } from '../../../shared/constants/core';
import { BLOWS as BEATS } from '../../boss/beats';
import { bump, drift, eased, falling, knock } from '../../dictator/acts/life';
import { into } from '../../boss/clock';
import { ease, span } from '../../shape/ease';
import { BLOWS } from '../data/pace';
import type { Scene } from './moment';
import { fit } from './servos';
import { over, plus, through } from './stance';
import type { Bits, Stance } from './stance';

/** Down: folded on its legs, one foot out behind and one ahead, its hull over them on its fist, the gun's nose on the floor. */
export const KNELT: Bits = {
  ...{ px: -0.04, py: -0.77, pz: 0.08, pp: -11, pr: 3, hp: -12, hr: 4, hy: -7, nx: -9, ny: -10 },
  ...{ rx: 20, ry: 0, rz: 10, ex: -44, ey: 0, lx: 40, ly: 0, lz: -10, fx: 24, wx: 0, wt: 0 },
  ...{ fa: 32, fb: 34, fc: 30, ta: 38, tb: 40, tc: 36, on: 1, gx: -1.42, gz: -1.02 },
  ...{ kr: 6, kl: -4, dr: 12, dl: 30, vr: 26, vl: 40 },
};
const SPLAYED = {
  off: [
    [0.05, 0],
    [-0.03, -0.03],
  ],
  brisk: 1.9,
} as const;

/** Its lights going and coming, its joints with them. */
const sparks = (T: number, k: number): Bits => ({
  ...{
    ny: 22 * k * fit(T, 0),
    nx: 12 * k * fit(T, 0.4),
    ex: 24 * k * fit(T, 1),
    hr: 4 * k * fit(T, 2),
  },
  ...{
    wt: 40 * k * fit(T, 1.3),
    kl: 9 * k * fit(T, 2.6),
    dl: 34 * k * fit(T, 1.7),
    vl: 22 * k * fit(T, 0.9),
  },
  ...{ fa: 24 * k * fit(T, 3), fc: 20 * k * fit(T, 3.2) },
});
/** Its weight going slowly from the fist to its legs and back. */
const sways = (T: number, k: number): Bits => ({
  ...{
    px: 0.07 * k * drift(T, 121, 0.5),
    py: 0.035 * k * drift(T, 122, 0.4),
    pr: 1.6 * k * drift(T, 123, 0.5),
  },
  ...{
    hp: 2 * k * drift(T, 124, 0.45),
    hr: -2 * k * drift(T - 0.4, 123, 0.5),
    rx: 3 * k * drift(T, 125, 0.6),
  },
});

/** Brought down: its legs go, it lands on its fist; it heaves, slips back, and gets up. */
export const kneels: Scene = m => {
  const long = KNEEL / TICK_HZ;
  const t = Number.isFinite(m.left) ? into(m, long) : Math.min(m.t, 1.7);
  // Off a wall it is thrown back on its feet first.
  const late = m.after === ACT.RAM ? 0.26 : 0;
  const down = over(m.stand, KNELT);
  const b = through(
    [
      [late, plus(m.stand, { hp: 6, hy: 10, nx: 8 })],
      [0.3 + 1.3 * late, down],
      [0.88, plus(down, { py: -0.04 })],
      [1.22, plus(down, { py: 0.24, hp: 7, pp: 4, nx: 9, ex: 12 })],
      [1.42, plus(down, { py: -0.05, hr: 3, hp: -2 })],
      [1.68, down],
      [2.5, m.stand],
    ],
    t,
    ease,
  );
  return {
    b: plus(plus(b, sparks(m.T, 1 - span(t, 1.6, 2))), {
      ...sways(m.T, 1),
      on: -eased(t, [1.92, 2.08]) * b.on,
    }),
    shake: 0.7 + 2.4 * bump(t, 0.86, 1.5) + 2.6 * bump(t, 1.8, 2.5),
    feet: t < 1.95 ? { ...SPLAYED, stay: t > 0.75 + late } : { brisk: 1.5 },
  };
};

const give = taking(TAKES);
/** A xeno's teeth in its eye (boss/bite/), over its stunned stance `b`. */
const underJaws = (b: Stance, bite: Bite): Stance =>
  bite.w ? plus(plus(b, REACHES, grips(bite).left), give(bite)) : b;

/** Out of it: down and slack, sagging further, fits running through it. */
const slack = (m: { T: number; stand: Stance; core: boolean }, k: number): Stance =>
  plus(plus(over(m.stand, KNELT), sparks(m.T, m.core ? 1.3 : 0.9)), {
    ...sways(m.T, 1),
    py: -0.05 * k + sways(m.T, 1).py!,
    ...{ nx: -3 * k, hr: 1.4 * k + 4 * fit(m.T, 2), ex: -8 * k, vl: 14 * k, dl: 20 * k },
  });
export const stunned: Scene = m => {
  const b = underJaws(slack(m, ease(m.t / 3)), m.bite);
  return {
    // From its feet it goes down as in kneels(); from its knee it is there.
    b:
      m.t < 0.3
        ? through(
            [
              [0, plus(m.stand, { hp: 8, nx: 10, hy: 12 })],
              [0.3, b],
            ],
            m.t,
            ease,
          )
        : b,
    shake: 0.35 + 0.8 * Math.max(0, drift(m.T, 126, 0.7)) + SHAKES * grips(m.bite).fights,
    feet: { ...SPLAYED, stay: m.t > 0.9 },
  };
};

const [CUT, LAST] = [BEATS.HOME, BEATS.LAST].map(k => k / TICK_HZ);
/** The execution: struck in its prow, thrown a little aside on the blow, its fist up against him, its breast struck open. */
export const executed: Scene = m => {
  const t = m.e / TICK_HZ;
  const base = slack(m, 1);
  const cut = plus(base, { hy: 3, hr: 4, hp: 7, pr: 3, nx: 14, ny: 18, py: -0.09, px: 0.01 });
  const guard = plus(cut, {
    hy: -4,
    hp: 5,
    py: 0.03,
    lx: 44,
    fx: 36,
    ny: -24,
    nx: -4,
    fa: -56,
    fb: -60,
    fc: -50,
    wt: 50,
  });
  const open = plus(base, {
    hp: 20,
    pp: 12,
    hy: -6,
    nx: 22,
    py: 0.05,
    lz: -30,
    rz: 24,
    ex: 20,
    lx: -10,
  });
  const b = through(
    [
      [CUT - 0.05, plus(base, { nx: 8 })],
      [CUT + 0.12, cut],
      [CUT + 0.32, cut],
      [LAST - 0.12, guard],
      [LAST + 0.02, guard],
      [LAST + 0.14, open],
      [LAST + 0.25, plus(base, { hp: 4 })],
    ],
    t,
    ease,
  );
  return {
    b: { ...b, on: 1 - eased(t, [CUT, CUT + 0.12]) },
    shake: 0.8 + 3 * Math.abs(knock(t, CUT)) + 5 * Math.abs(knock(t, LAST)),
    feet: { ...SPLAYED, stay: true },
  };
};

/** Up again: its engine runs away, off its fist in two heaves, then the shock: its hull thrown open, its arms wide, every vent out. */
export const rises: Scene = m => {
  const long = RISE / TICK_HZ;
  const shock = long - RISE_SHOCK / TICK_HZ;
  const t = into(m, long);
  const down = over(m.stand, KNELT);
  const half = plus(down, { py: 0.4, hp: 5, pp: 4, nx: 12, hr: -5, ex: 16, lx: -10 });
  const coil = over(m.stand, {
    py: -0.4,
    pp: -10,
    hp: -13,
    nx: -6,
    rx: 24,
    ex: 10,
    lx: 40,
    lz: -4,
    fx: 80,
    fa: 36,
    fb: 36,
    fc: 36,
  });
  const wide = over(m.stand, {
    ...{ py: 0.02, pp: 9, hp: 11, nx: 13, rx: 6, rz: 52, ex: 22, lx: 20, lz: -56, fx: 44 },
    ...{
      fa: -32,
      fb: -34,
      fc: -30,
      ta: -18,
      tb: -22,
      tc: -16,
      vr: 73,
      vl: 72,
      kr: 14,
      kl: 18,
      dr: 60,
      dl: 74,
    },
  });
  const b = through(
    [
      [0.28, down],
      [0.62, half],
      [0.76, plus(half, { py: -0.12, hr: -3 })],
      [shock - 0.28, coil],
      [shock - 0.14, coil],
      [shock + 0.02, wide],
      [shock + 0.28, plus(wide, { hp: -2, rz: -6 })],
      [long, m.stand],
    ],
    t,
    ease,
  );
  const mad = span(t, 0, 0.4) * (1 - span(t, shock + 0.2, long));
  return {
    b: plus(
      { ...b, on: 1 - eased(t, [0.56, 0.72]) },
      {
        ny: 16 * mad * drift(m.T, 127, 3.4),
        vr: 16 * mad * (1 - span(t, shock - 0.2, shock)) * Math.abs(drift(m.T, 128, 4)),
      },
    ),
    shake: 1 + 4 * mad,
    spin: 0.8 * bump(t, 0.2, long),
    feet: t < 0.6 ? { ...SPLAYED, stay: true } : { brisk: 1.5 },
  };
};

/** Dead: its fist gives, the reactor throws it up once, and it comes down on its legs for good, aslant, everything hanging. */
export const dies: Scene = m => {
  const { t } = m;
  const base = over(m.stand, KNELT);
  const sag = plus(base, { py: -0.05, hr: 2, nx: -4, on: -1, lx: -14, fx: -18 });
  const wreck = over(base, {
    ...{ px: -0.07, py: -0.86, pp: -14, pr: 7, hp: -14, hr: 6, hy: -14, nx: -12, ny: 28, on: 0 },
    ...{
      rx: 28,
      rz: 12,
      ex: -52,
      lx: 30,
      lz: -8,
      fx: -6,
      wt: -60,
      wx: 12,
      fa: -14,
      fb: 6,
      fc: -24,
      ta: 10,
      tb: 24,
      tc: 4,
    },
    ...{ kr: 22, kl: -8, dr: 70, dl: 108, vr: 58, vl: 34 },
  });
  const up = plus(sag, {
    py: 0.3,
    hp: 14,
    pp: 12,
    nx: 24,
    rz: 26,
    lz: -34,
    ex: 40,
    fx: 40,
    vr: 40,
    vl: 30,
  });
  const b = through(
    [
      [0, base],
      [BLOWS - 0.08, sag],
      [BLOWS + 0.1, up],
    ],
    t,
    ease,
  );
  const w = falling(t, [BLOWS + 0.12, BLOWS + 0.46], 1.8);
  const o = w
    ? through(
        [
          [0, b],
          [1, wreck],
        ],
        w,
        u => u,
      )
    : b;
  // Its last fits, weaker and weaker.
  const last = Math.exp(-t / 1.1);
  return {
    b: plus(o, sparks(m.T, 1.2 * last)),
    shake: 3 * bump(t, BLOWS - 0.3, BLOWS + 0.7) * last,
    feet: { ...SPLAYED, stay: true },
  };
};
