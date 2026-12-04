// The ninja's hand on his bombs (the user, 2026-12-04): the fingers closed round the shell, the palm
// turned up and in so that it shows, and the two throws, in his own view (OWN) and as the others see
// him (SEEN): the explosive one lobbed overhand, cocked behind the ear and whipped over the shoulder,
// the smoke bomb tossed underhand. Each follows through, then goes down to the sash for the next one
// and brings it up: it is back in its hold as the reload ends (BOMB_RELOAD).
import { BOMB_RELOAD, BOMB_WIND } from '../../../shared/ninja/constants';
import { TICK_HZ } from '../../../shared/constants/core';
import { unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { AT, PACE } from '../motion';
import type { Motion } from '../motion';

/**
 * The hand round a shell of 9 cm: the curl that lays the fingers on it, its middle from the wrist
 * along the fingers and toward the palm (wield()'s FIST), and the thumb's way across it (hand
 * space: x the thumb, y the back, z the fingers).
 */
export const BALL = {
  curl: 0.35,
  at: [0.078, 0.06] as [number, number],
  thumb: unit([0.02, -1, 0.15]),
  push: 1,
};

/** The way the fuse points from the shell in the hand: out between the thumb and the index. */
export const FUSE_OUT = { palm: 0.8, thumb: 0.5, fing: 0.05 };

/** The own hold: where the shell is, the fingers' way and the thumb's (camera space). */
export const HOLD = {
  at: [0.1, -0.15, 0.36] as Vec3,
  fing: unit([-0.3, 0.6, 0.74]),
  g: unit([0.6, 0.65, -0.3]),
};

/** The hand at the sash: down by the right hip, the fingers into it. */
const SASH = {
  at: [0.25, -0.52, 0.12] as Vec3,
  g: unit([0.1, 0.95, 0.3]),
  fing: unit([-0.2, -0.35, 0.9]),
};
const HIP = {
  at: [0.25, -0.6, -0.08] as Vec3,
  g: unit([0.2, 0.75, 0.6]),
  fing: unit([-0.45, -0.7, 0.55]),
};
const POLE: Vec3 = [0.6, -0.8, -0.4];

/** The whole of the throw of a bomb, from the click to the next in hand (s): the release, a tick, the reload. */
const CYCLE = (BOMB_WIND + 1 + BOMB_RELOAD) / TICK_HZ;

export const OWN: { BOMB: Motion; SMOKE: Motion } = {
  BOMB: {
    keys: [
      [0, HOLD.at, POLE, HOLD.g, PACE.IO, HOLD.fing],
      // Gathered in and up, the hips already turning away.
      [0.08, [0.2, -0.1, 0.33], POLE, unit([-0.1, 0.9, -0.3]), PACE.IN, unit([0, 0.5, 0.6])],
      // Cocked by the ear, at the right edge of the view, the palm forward under the shell.
      [0.16, [0.27, 0.03, 0.22], POLE, unit([-0.95, 0.2, 0]), PACE.OUT, unit([0.1, 0.9, -0.4])],
      [0.19, [0.272, 0.035, 0.215], POLE, unit([-0.95, 0.2, 0]), PACE.IO, unit([0.1, 0.9, -0.43])],
      // Let go out ahead, over the shoulder.
      [AT.BOMB, [0.14, 0, 0.5], POLE, unit([-1, 0.05, 0]), PACE.IN, unit([-0.05, 0.45, 0.85])],
      // Followed through, down across the body.
      [0.36, [-0.02, -0.2, 0.54], POLE, unit([-0.9, 0.3, -0.2]), PACE.OUT, unit([-0.4, 0.05, 0.9])],
      [
        0.43,
        [-0.04, -0.27, 0.48],
        POLE,
        unit([-0.85, 0.3, -0.1]),
        PACE.IO,
        unit([-0.4, -0.15, 0.85]),
      ],
      [0.62, SASH.at, POLE, SASH.g, PACE.IO, SASH.fing],
      [0.7, [SASH.at[0], SASH.at[1] - 0.02, SASH.at[2]], POLE, SASH.g, PACE.IO, SASH.fing],
    ],
    in: 0.001,
    out: [0.7, CYCLE],
    release: AT.BOMB,
    grab: 0.66,
    fade: 0.04,
  },
  SMOKE: {
    keys: [
      [0, HOLD.at, POLE, HOLD.g, PACE.IO, HOLD.fing],
      // Swung back low by the hip, where the one bomb goes back for the other.
      [0.1, [0.18, -0.36, 0.22], POLE, unit([0.9, 0.3, 0]), PACE.IN, unit([0, -0.5, 0.8])],
      [0.18, [0.24, -0.56, 0], POLE, unit([1, 0, 0]), PACE.OUT, unit([0, -1, -0.2])],
      [0.21, [0.24, -0.57, -0.01], POLE, unit([1, 0, 0]), PACE.IO, unit([0, -1, -0.25])],
      [AT.SMOKE, [0.1, -0.17, 0.46], POLE, unit([1, 0.1, 0]), PACE.IN, unit([-0.05, 0.3, 0.95])],
      [0.38, [0.06, -0.06, 0.52], POLE, unit([1, 0.1, 0]), PACE.OUT, unit([-0.1, 0.8, 0.55])],
      [0.45, [0.06, -0.08, 0.5], POLE, unit([1, 0.1, 0]), PACE.IO, unit([-0.1, 0.75, 0.6])],
      [0.64, SASH.at, POLE, SASH.g, PACE.IO, SASH.fing],
      [0.7, SASH.at, POLE, SASH.g, PACE.IO, SASH.fing],
    ],
    in: 0.001,
    out: [0.7, CYCLE],
    release: AT.SMOKE,
    grab: 0.67,
    fade: 0.04,
  },
};

/** When the smoke bomb takes the place of the explosive one in the hand: low by the hip, out of his view. */
export const SWITCH = 0.17;

export const SEEN: { BOMB: Motion; SMOKE: Motion } = {
  BOMB: {
    keys: [
      [0, [0.26, -0.5, 0.2], POLE, unit([0.1, 0.8, 0.5]), PACE.IO, unit([0, -0.4, 0.9])],
      [0.08, [0.33, -0.14, 0.12], POLE, unit([-0.4, 0.8, 0.2]), PACE.IN, unit([0.15, 0.6, 0.4])],
      [0.16, [0.34, 0.1, -0.2], POLE, unit([-1, 0, 0]), PACE.OUT, unit([0.1, 0.75, -0.65])],
      [0.19, [0.34, 0.11, -0.22], POLE, unit([-1, 0, 0]), PACE.IO, unit([0.1, 0.72, -0.7])],
      [AT.BOMB, [0.14, 0.1, 0.55], POLE, unit([-1, 0, 0]), PACE.IN, unit([-0.05, 0.5, 0.85])],
      [
        0.36,
        [-0.12, -0.42, 0.42],
        POLE,
        unit([-0.9, 0.2, -0.3]),
        PACE.OUT,
        unit([-0.4, -0.7, 0.5]),
      ],
      [0.43, [-0.14, -0.52, 0.34], POLE, unit([-0.8, 0.2, -0.4]), PACE.IO, unit([-0.4, -0.8, 0.4])],
      [0.62, HIP.at, POLE, HIP.g, PACE.IO, HIP.fing],
      [0.7, HIP.at, POLE, HIP.g, PACE.IO, HIP.fing],
    ],
    in: 0.07,
    out: [0.7, CYCLE],
    release: AT.BOMB,
    grab: 0.66,
    fade: 0.04,
  },
  SMOKE: {
    keys: [
      [0, [0.26, -0.5, 0.16], POLE, unit([0.6, 0.3, 0.6]), PACE.IO, unit([0, -0.8, 0.5])],
      [0.1, [0.3, -0.62, 0], POLE, unit([0.9, 0, 0.2]), PACE.IN, unit([0, -1, 0])],
      [0.18, [0.32, -0.62, -0.22], POLE, unit([1, 0, 0]), PACE.OUT, unit([0, -0.85, -0.5])],
      [0.21, [0.32, -0.615, -0.24], POLE, unit([1, 0, 0]), PACE.IO, unit([0, -0.82, -0.55])],
      [AT.SMOKE, [0.12, -0.26, 0.5], POLE, unit([1, 0.1, 0]), PACE.IN, unit([-0.05, 0.2, 0.95])],
      [0.38, [0.06, 0, 0.46], POLE, unit([1, 0.1, 0]), PACE.OUT, unit([-0.1, 0.85, 0.5])],
      [0.45, [0.06, -0.03, 0.45], POLE, unit([1, 0.1, 0]), PACE.IO, unit([-0.1, 0.8, 0.55])],
      [0.64, HIP.at, POLE, HIP.g, PACE.IO, HIP.fing],
      [0.7, HIP.at, POLE, HIP.g, PACE.IO, HIP.fing],
    ],
    in: 0.07,
    out: [0.7, CYCLE],
    release: AT.SMOKE,
    grab: 0.67,
    fade: 0.04,
  },
};
