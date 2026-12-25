// FORTRESS (docs/DREADNOUGHT.md): it wakes, looks round, fires its gun, its missiles, stamps, and vents.
import { STOMP, VENT, WAKE } from '../../../shared/boss/dread/data';
import { TICK_HZ } from '../../../shared/constants/core';
import { bump, drift, eased, falling, knock } from '../../dictator/acts/life';
import { into, onward } from '../../boss/clock';
import { ease, span } from '../../shape/ease';
import type { Moment, Scene } from './moment';
import { over, plus, through } from './stance';
import type { Bits, Stance } from './stance';

const S = (ticks: number) => ticks / TICK_HZ;
/** What a servo takes to answer, seconds: a blow is sent that much ahead of its tick. */
export const LEAD = 0.07;

/** Between two attacks. */
export const fights: Scene = ({ stand, heat }) => ({
  // Hotter, its vents crack open.
  b: plus(stand, { vr: 3 * heat, vl: 5 * heat }),
});

/** Nobody to fight: its hull goes round after its head. */
export const looks: Scene = ({ stand, T, yaw }) => {
  const far = 34 * drift(T, 101, 0.42);
  return {
    b: plus(stand, { py: 0.04, ny: 0.6 * far, hr: -0.04 * far }),
    hull: yaw + (far * Math.PI) / 180,
  };
};

/** Shut down before the fight: sunk on its legs, everything hanging. */
const SLEEPS: Bits = {
  ...{ py: -0.6, pp: -8, hp: -13, nx: -11, hr: 2, rx: 20, rz: 3, ex: -44, lx: 22, lz: -5, fx: -4 },
  ...{
    wt: 0,
    fa: 14,
    fb: 10,
    fc: 17,
    ta: 4,
    tb: 0,
    tc: 7,
    dr: 0,
    dl: 0,
    vr: 0,
    vl: 0,
    kr: 0,
    kl: 0,
  },
};
/** The fight starts: its head first, the vents, the legs in two goes, the racks tried, the fist, the barrels. */
export const wakes: Scene = m => {
  const t = into(m, S(WAKE));
  const asleep = over(m.stand, SLEEPS);
  const half = over(m.stand, { py: -0.38, pp: -7, hp: -9, nx: 6, rx: 12, ex: -34, lx: 14, fx: 6 });
  const tall = over(m.stand, { py: -0.02, pp: 1, hp: 3, nx: 3, ex: -14, lz: -14, fx: 32 });
  const b = through(
    [
      [0.1, asleep],
      [0.46, half],
      [0.66, plus(half, { py: -0.05, hr: -3 })],
      [1.12, tall],
      [1.62, tall],
      [1.98, m.stand],
    ],
    t,
    ease,
  );
  const puff = bump(t, 0.24, 0.72);
  const rack = (late: number) => bump(t, 0.98 + late, 1.52 + late);
  const fist = bump(t, 1.18, 1.74);
  return {
    b: plus(b, {
      ...{ vr: 52 * puff, vl: 44 * puff, kr: 20 * rack(0), kl: 24 * rack(0.2) },
      ...{ dr: 62 * rack(0), dl: 70 * rack(0.2), nx: 9 * bump(t, 0.12, 0.4) },
      ...{
        fa: 24 * fist,
        fb: 24 * fist,
        fc: 22 * fist,
        ta: 24 * fist,
        tb: 26 * fist,
        wt: 60 * fist,
      },
    }),
    spin: 0.5 * bump(t, 1.24, 1.8),
    shake: 0.2 + 3 * bump(t, 0.05, 0.9) + 0.8 * span(t, 0.9, 1.4),
    feet: { stay: t < 0.9 },
  };
};

/** Behind its gun: the right foot back, low, the gun level and in to its line, the fist out against it. */
const BRACED: Bits = {
  ...{ py: -0.3, px: 0.06, pp: -2, hp: -4, hr: -1.5, nx: -1, ny: 0 },
  ...{ rx: 9, ry: 6, rz: 3, ex: -3, ey: 1.5 },
  ...{ lx: 26, lz: -27, fx: 46, wx: -10, wt: 40, fa: 22, fb: 18, fc: 26 },
};
const BRACE = {
  off: [
    [0.1, 0.34],
    [-0.08, -0.3],
  ],
  brisk: 1.25,
} as const;
/** The gun told: down and away, up to its line, its barrels turning up. */
export const spins: Scene = m => {
  const t = into(m, 1);
  const away = over(m.stand, {
    py: -0.2,
    hy: -13,
    hp: 2,
    rx: -16,
    ex: -34,
    rz: 11,
    lx: 20,
    fx: 30,
  });
  const b = through(
    [
      [0, m.stand],
      [0.24, away],
      [0.62, over(m.stand, BRACED)],
    ],
    t,
    ease,
  );
  return { b, hull: m.line, spin: ease(span(t, 0.18, 0.95)), shake: 1 + t, feet: BRACE };
};
/** The burst: it leans into it, thrown back shot after shot (deed.ts), the gun walking up. */
export const sprays: Scene = m => {
  const climbs = 1.6 * drift(m.T, 104, 1.9) + 1.5 * span(m.t, 0.2, 2.8);
  return {
    b: plus(over(m.stand, BRACED), {
      ...{ ex: climbs, hp: -2.5 * span(m.t, 0, 0.5), py: -0.04 * span(m.t, 0, 1.2) },
      ...{ pz: 0.05 * ease(m.t / 0.4), nx: -2, fx: 5 * drift(m.T, 105, 1.3) },
    }),
    hull: m.line,
    spin: 1,
    shake: 2.4,
    feet: BRACE,
  };
};

/** Its racks up and open, squat under them, its arms down and out: the six go off in ripple (deed.ts). */
const LAUNCHES: Bits = {
  ...{ py: -0.46, pp: 3, hp: 5, nx: 9, ny: 0 },
  ...{ rx: -16, rz: 19, ex: -26, lx: -8, lz: -34, fx: 8, fa: -20, fb: -24, fc: -16, ta: 0, tb: 0 },
  ...{ kr: 40, kl: 37, dr: 108, dl: 104 },
};
export const launches: Scene = m => {
  const t = into(m, 1.2);
  const dip = over(m.stand, { py: -0.06, hp: -7, nx: -6, kr: -4, kl: -4 });
  const b = through(
    [
      [0, m.stand],
      [0.1, dip],
      [0.26, over(m.stand, LAUNCHES)],
      [1.1, plus(over(m.stand, LAUNCHES), { py: 0.06, kr: -4, kl: -3 })],
      [1.2, plus(over(m.stand, LAUNCHES), { py: 0.12, dr: -40, dl: -30, kr: -14, kl: -9 })],
    ],
    t,
    ease,
  );
  return {
    b,
    shake: 1.7,
    feet: {
      off: [
        [0.05, 0.08],
        [-0.05, -0.04],
      ],
      brisk: 1.4,
    },
  };
};

/** On its left leg, the right one up, its hull thrown back over it, its arms out. */
const LIFTED: Bits = {
  ...{ px: -0.3, py: -0.06, pp: 4, pr: 5, hp: 7, hr: 4, hy: 9, nx: -11, ny: -8 },
  ...{
    rx: -6,
    rz: 34,
    ex: -8,
    lx: -14,
    lz: -46,
    fx: 34,
    fa: 24,
    fb: 24,
    fc: 24,
    ta: 34,
    tb: 30,
    tc: 38,
  },
};
/** The foot down through the roof. */
const STAMPED: Bits = {
  ...{ px: 0.1, py: -0.52, pp: -9, pr: -3, hp: -11, hr: -3, hy: -8, nx: -9 },
  ...{
    rx: 12,
    rz: 16,
    ex: -30,
    lx: 16,
    lz: -26,
    fx: 12,
    fa: -14,
    fb: -18,
    fc: -10,
    ta: 2,
    tb: -4,
    tc: 6,
  },
};
export const raises: Scene = m => {
  const long = S(STOMP.wind);
  const t = into(m, long);
  const b = through(
    [
      [0, m.stand],
      [0.12, over(m.stand, { px: 0.09, py: -0.26, pr: -2, hp: -4 })],
      [0.44, over(m.stand, LIFTED)],
      [0.62, plus(over(m.stand, LIFTED), { hp: 2, pr: 0.8, py: 0.03 })],
      // Falling on to it before it is down.
      [long - 0.12, plus(over(m.stand, LIFTED), { px: 0.34, pr: -6, hp: -4 })],
      [long - 0.02, over(m.stand, STAMPED)],
    ],
    t,
    ease,
  );
  const up = eased(t, [0.12, 0.48], 0, 4) * (1 - falling(t, [0.64, long], 2.2));
  const shaky = 0.03 * drift(m.T, 106, 3.1) * bump(t, 0.3, 0.72);
  return {
    b,
    shake: 1.6,
    feet: {
      stay: true,
      raise: [0, 0.7 * up + shaky * up, 0.3 * up, 0.3 * up - 0.2 * bump(t, 0.12, 0.4), -0.2 * up],
    },
  };
};
export const stamps: Scene = m => {
  const t = onward(m, S(STOMP.ticks));
  return {
    b: through(
      [
        [0.08, over(m.stand, STAMPED)],
        [0.4, plus(m.stand, { py: -0.06 })],
      ],
      t,
      ease,
    ),
    shake: 2 - 3 * Math.min(0.33, t),
    feet: { stay: t < 0.25 },
  };
};

/** Too hot: sunk forward over its knees, its back up, the arms let hang, vents wide. */
export const VENTED: Bits = {
  ...{ py: -0.54, pp: -10, hp: -13, nx: -10, ny: 0 },
  ...{ rx: 21, rz: 7, ex: -40, ry: 0, lx: 26, lz: -10, fx: 1, wx: 6, wt: 0 },
  ...{
    fa: -12,
    fb: -18,
    fc: -8,
    ta: 8,
    tb: 3,
    tc: 12,
    kr: 7,
    kl: 11,
    dr: 38,
    dl: 52,
    vr: 50,
    vl: 70,
  },
};
/** Its steam in puffs, never two alike: 0 to 1. */
const puffs = (T: number, late: number): number =>
  Math.max(0, Math.sin(2 * Math.PI * (0.83 * (T - late) + 0.3 * drift(T - late, 107, 0.6)))) ** 3;
export const vents: Scene = m => {
  const left = Number.isFinite(m.left) ? m.left : 9;
  const long = S(VENT);
  const sunk = over(m.stand, m.core ? { ...VENTED, pr: 4, hr: 4, dl: 80, vl: 71 } : VENTED);
  // It catches itself half way down, then the vents fly open.
  const hot = Math.exp(-m.t / (0.45 * long));
  const b = through(
    [
      [0, plus(m.stand, { hp: 4, nx: 6 })],
      [0.2, over(m.stand, { py: -0.34, hp: -8, vr: 46, vl: 74 })],
      [0.55, sunk],
    ],
    m.t,
    ease,
  );
  const p = puffs(m.T, 0) * (0.6 + 0.6 * hot);
  const q = puffs(m.T, 0.13) * (0.6 + 0.6 * hot);
  const up = ease(span(0.62 - left, 0, 0.5));
  const vented: Stance = plus(b, {
    ...{
      py: 0.028 * p,
      hp: 1.8 * q,
      pp: 0.7 * p,
      vr: 6 * p,
      vl: 8 * q,
      nx: -3 * q,
      rx: 2 * q,
      lx: -2.4 * p,
    },
    ...{ fx: 4 * q, dl: 7 * p, dr: 5 * q, ex: 4 * p, kr: 2 * p, kl: 3 * q },
  });
  // Shut with a clap, and up.
  return {
    b: up
      ? through(
          [
            [0, vented],
            [1, over(m.stand, { py: -0.04, vr: -2, vl: 0 })],
          ],
          up,
          u => u,
        )
      : vented,
    shake: 0.8 + 3.4 * hot + 1.4 * p + 0.6 * Math.abs(knock(-left, -0.4)),
    feet: {
      off: [
        [0.05, 0.02],
        [-0.05, -0.1],
      ],
    },
  };
};
export type { Moment };
