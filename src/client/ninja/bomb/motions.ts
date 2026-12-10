// The ninja's hand on his bombs (the user, 2026-12-04): the fingers closed round the shell, the palm
// turned up and in so that it shows, and the two throws, in his own view (OWN) and as the others see
// him (SEEN): the explosive one lobbed overhand, cocked behind the ear and whipped over the shoulder,
// the smoke bomb tossed underhand. Each follows through, then goes down to the sash for the next one
// and brings it up: it is back in its hold as the reload ends (BOMB_RELOAD).
import { BOMB_RELOAD, BOMB_WIND } from '../../../shared/ninja/constants';
import { TICK_HZ } from '../../../shared/constants/core';
import { unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { AT } from '../motion';
import type { Key, Motion } from '../motion';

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
/** The elbow's way as the others see it: hanging, led out behind, then driven ahead of the hand into the whip. */
const [HUNG, LED, DRIVEN]: Vec3[] = [
  [0.3, 0, -1],
  [0.8, -0.4, -0.5],
  [0.8, -0.2, 0.6],
];

/** A key of a motion that runs as one curve: when, the hand, the fingers' way, the thumb's, the elbow's. */
const key = (t: number, at: Vec3, fing: Vec3, thumb: Vec3, pole = POLE): Key => [
  t,
  at,
  pole,
  unit(thumb),
  undefined,
  unit(fing),
];
/** When the hand is at the sash, has the next bomb and starts back. */
const FETCH = [0.69, 0.73, 0.76];

/** The whole of the throw of a bomb, from the click to the next in hand (s): the release, a tick, the reload. */
const CYCLE = (BOMB_WIND + 1 + BOMB_RELOAD) / TICK_HZ;

/**
 * The bombs taken in hand (the user, 2026-12-10: a draw as slot 5 is chosen), as a throw's way back
 * for the next one: the hand drops to the sash empty, its fingers into it, closes on a bomb and
 * pulls it out, brings it up a little past the hold and settles there. In seconds.
 */
const DRAWING = { grab: 0.25, out: [0.42, 0.62] as [number, number] };
/** The others' view of the hand at the sash in a draw: reached from the side, the fingers down into it along the forearm. */
/** Its elbow's way bringing the bomb out: out to the side and back. */
const OUT: Vec3 = [0.6, -0.3, -0.7];
const SHEATH = {
  at: [0.25, -0.53, -0.08] as Vec3,
  fing: unit([-0.05, -0.9, -0.45]),
  g: unit([-0.3, 0.05, 0.95]),
};

export const OWN: { BOMB: Motion; SMOKE: Motion; DRAW: Motion } = {
  BOMB: {
    keys: [
      key(0, HOLD.at, HOLD.fing, HOLD.g),
      // Dropped under its weight, then swung out, up and over in one round way.
      key(0.07, [0.15, -0.23, 0.35], [0, 0.4, 0.8], [0.3, 0.85, -0.3]),
      key(0.15, [0.28, -0.19, 0.31], [0.25, 0.4, 0.6], [-0.4, 0.8, -0.3]),
      key(0.22, [0.35, -0.02, 0.25], [0.2, 0.9, 0], [-0.9, 0.3, 0]),
      key(0.28, [0.3, 0.1, 0.24], [0.1, 0.9, -0.4], [-0.95, 0.15, 0]),
      // Let go out ahead, over the shoulder.
      key(AT.BOMB, [0.14, 0.02, 0.5], [-0.05, 0.6, 0.75], [-1, 0.05, 0]),
      // Past it and across the body, down, then swung back by its own weight.
      key(0.41, [-0.04, -0.18, 0.55], [-0.4, 0, 0.9], [-0.9, 0.3, -0.2]),
      key(0.49, [-0.16, -0.26, 0.5], [-0.5, -0.4, 0.75], [-0.85, 0.3, -0.3]),
      key(0.57, [0.01, -0.35, 0.43], [-0.35, -0.3, 0.85], [-0.6, 0.7, 0]),
      key(FETCH[0], SASH.at, SASH.fing, SASH.g),
      key(FETCH[2], [SASH.at[0], SASH.at[1] - 0.02, SASH.at[2]], SASH.fing, SASH.g),
    ],
    in: 0.001,
    out: [FETCH[2], CYCLE],
    release: AT.BOMB,
    grab: FETCH[1],
    trail: 0.02,
    fade: 0.04,
  },
  SMOKE: {
    keys: [
      key(0, HOLD.at, HOLD.fing, HOLD.g),
      // Swung back low by the hip, where the one bomb goes back for the other.
      key(0.1, [0.19, -0.38, 0.22], [0, -0.5, 0.8], [0.9, 0.3, 0]),
      key(0.18, [0.25, -0.58, -0.02], [0, -1, -0.25], [1, 0, 0]),
      key(0.22, [0.22, -0.5, 0.12], [0, -0.85, 0.3], [1, 0, 0]),
      key(AT.SMOKE, [0.1, -0.17, 0.46], [-0.05, 0.3, 0.95], [1, 0.1, 0]),
      // Up after it, then down, loose, and past the hip.
      key(0.35, [0, 0.04, 0.5], [-0.15, 0.85, 0.5], [1, 0.1, 0]),
      key(0.44, [0.02, -0.14, 0.47], [-0.1, 0.5, 0.8], [0.9, 0.4, 0]),
      key(0.55, [0.16, -0.36, 0.34], [-0.1, -0.1, 0.95], [0.5, 0.85, 0.1]),
      key(FETCH[0], SASH.at, SASH.fing, SASH.g),
      key(FETCH[2], SASH.at, SASH.fing, SASH.g),
    ],
    in: 0.001,
    out: [FETCH[2], CYCLE],
    release: AT.SMOKE,
    grab: FETCH[1],
    trail: 0.02,
    fade: 0.04,
  },
  DRAW: {
    keys: [
      key(0, HOLD.at, HOLD.fing, HOLD.g),
      // Down out of the view, the fingers turning down to the sash.
      key(0.1, [0.19, -0.33, 0.27], [-0.1, -0.2, 0.95], [0.4, 0.9, 0]),
      key(0.2, SASH.at, SASH.fing, SASH.g),
      key(0.28, [SASH.at[0] + 0.01, SASH.at[1] - 0.025, SASH.at[2] - 0.01], SASH.fing, SASH.g),
      // Up with it, a little past the hold.
      key(0.37, [0.13, -0.2, 0.35], [-0.25, 0.45, 0.85], [0.55, 0.7, -0.25]),
      key(DRAWING.out[0], [0.095, -0.13, 0.37], [-0.32, 0.64, 0.7], [0.62, 0.63, -0.32]),
    ],
    in: 0.001,
    out: DRAWING.out,
    release: 0,
    grab: DRAWING.grab,
    trail: 0.025,
    fade: 0.04,
    draw: true,
  },
};

/** When the smoke bomb takes the place of the explosive one in the hand: low by the hip, out of his view. */
export const SWITCH = 0.17;

export const SEEN: { BOMB: Motion; SMOKE: Motion; DRAW: Motion } = {
  BOMB: {
    keys: [
      key(0, [0.28, -0.8, 0.08], [0, -0.95, 0.25], [-0.2, 0.2, 0.95], HUNG),
      // Down and back past the hip, up behind the shoulder, over the top.
      key(0.09, [0.34, -0.76, -0.2], [0.1, -0.85, -0.5], [-0.8, -0.1, 0.5], HUNG),
      key(0.17, [0.46, -0.4, -0.5], [0.3, -0.2, -0.9], [-0.9, 0.2, -0.2], LED),
      key(0.24, [0.42, 0.02, -0.34], [0.2, 0.7, -0.7], [-1, 0, 0], LED),
      key(0.29, [0.34, 0.16, -0.12], [0.1, 0.75, -0.65], [-1, 0, 0], DRIVEN),
      key(AT.BOMB, [0.15, 0.12, 0.54], [-0.05, 0.6, 0.75], [-1, 0, 0]),
      // Across the body, past the left hip, and swung back.
      key(0.41, [-0.1, -0.28, 0.52], [-0.4, -0.5, 0.75], [-0.9, 0.2, -0.3]),
      key(0.49, [-0.24, -0.58, 0.28], [-0.5, -0.85, 0.1], [-0.8, 0.3, -0.4]),
      key(0.57, [-0.08, -0.62, 0.26], [-0.2, -0.9, 0.3], [-0.5, 0.4, 0.4]),
      key(FETCH[0], HIP.at, HIP.fing, HIP.g),
      key(FETCH[2], HIP.at, HIP.fing, HIP.g),
    ],
    in: 0.09,
    out: [FETCH[2], CYCLE],
    release: AT.BOMB,
    grab: FETCH[1],
    trail: 0.02,
    fade: 0.04,
  },
  SMOKE: {
    keys: [
      key(0, [0.28, -0.8, 0.08], [0, -0.95, 0.25], [0.2, 0.2, 0.95], HUNG),
      key(0.1, [0.33, -0.76, -0.18], [0, -0.9, -0.4], [0.9, 0, 0.3], HUNG),
      key(0.17, [0.31, -0.74, -0.36], [0, -0.7, -0.7], [1, 0, 0], HUNG),
      key(0.21, [0.3, -0.76, -0.14], [0, -0.95, -0.3], [1, 0, 0], HUNG),
      key(AT.SMOKE, [0.13, -0.26, 0.5], [-0.05, 0.2, 0.95], [1, 0.1, 0]),
      key(0.35, [-0.04, 0.15, 0.36], [-0.15, 0.9, 0.4], [1, 0.1, 0]),
      key(0.44, [0, -0.12, 0.42], [-0.1, 0.6, 0.75], [0.9, 0.3, 0]),
      key(0.55, [0.18, -0.46, 0.32], [-0.1, -0.5, 0.85], [0.5, 0.7, 0.3]),
      key(FETCH[0], HIP.at, HIP.fing, HIP.g),
      key(FETCH[2], HIP.at, HIP.fing, HIP.g),
    ],
    in: 0.09,
    out: [FETCH[2], CYCLE],
    release: AT.SMOKE,
    grab: FETCH[1],
    trail: 0.02,
    fade: 0.04,
  },
  DRAW: {
    keys: [
      key(0, [0.29, -0.72, 0.06], [0, -0.95, 0.25], [-0.2, 0.2, 0.95], HUNG),
      // Up and back to the sash behind the hip, the elbow led out behind.
      key(0.11, [0.31, -0.68, -0.02], [0.1, -0.9, -0.3], [-0.45, 0.3, 0.75], LED),
      key(0.21, SHEATH.at, SHEATH.fing, SHEATH.g, LED),
      key(0.28, [0.27, -0.6, -0.1], SHEATH.fing, SHEATH.g, LED),
      // Out with it, swung round ahead of the hip a little past its hang, and back.
      key(0.36, [0.3, -0.64, 0.06], [0.05, -0.95, 0.3], [-0.3, 0.2, 0.9], OUT),
      key(DRAWING.out[0], [0.29, -0.67, 0.08], [0, -0.95, 0.3], [-0.2, 0.2, 0.95], OUT),
    ],
    in: 0.09,
    out: DRAWING.out,
    release: 0,
    grab: DRAWING.grab,
    trail: 0.025,
    fade: 0.04,
    draw: true,
  },
};
