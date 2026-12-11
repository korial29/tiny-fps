// A bump's stagger on his feet (the user, 2026-12-11): a partial ragdoll. An enemy's dash or slide
// into him (shared/tackle.ts, `bump` and `stun` set, thrown along vx, vz) strikes the trunk's
// spring once (spring.ts sway(), exact at any dt): the pelvis, the spine and the chest lean along
// the push one after the other, a little past upright on the way back; the head lags and finds the
// look again; the arms fly out for balance and come down. Each joint is kept inside the ragdoll's
// limits (ragdoll/limits.ts). The legs take the stride's quick catching steps on the knock's speed
// (update.ts). All of it is gone by STAGGER_END, the stumble's end: he has his footing back. The
// stumble of a tackle or a shock keeps its own reel (build.ts). No allocation per frame.
import type { PlayerState } from '../../shared/types';
import { TICK_HZ } from '../../shared/constants/core';
import { STUMBLE_TICKS } from '../../shared/constants/movement';
import { JOINT as J, axis, mul, slerp } from '../rig';
import { limit } from '../ragdoll/limits';
import { back, ease } from '../shape/ease';
import { X, Y, Z } from './maths';
import { sway } from './spring';
import type { State } from './state';
import {
  ARMS_AHEAD,
  ARMS_BEND,
  ARMS_FLUTTER,
  ARMS_LAG,
  ARMS_OUT,
  STAGGER_END,
  STAGGER_HEAD,
  STAGGER_HOLD,
  STAGGER_LEAN,
  STAGGER_RISE,
  STAGGER_SPRING,
} from './data/stagger';

/** The stagger under way: seconds since the bump (-1: none), the push's way in his frame (ahead, right), the stun last seen. */
export interface Stagger {
  t: number;
  a: number;
  r: number;
  stun: number;
}

export const createStagger = (): Stagger => ({ t: -1, a: 0, r: 0, stun: 0 });

const [SW, SZ] = STAGGER_SPRING;
/** The spring's first peak, struck at unit speed: its swing is given as a share of it. */
const PEAK = (() => {
  const [a, d] = [SZ * SW, SW * Math.sqrt(1 - SZ * SZ)];
  const t = Math.atan2(d, a) / d;
  return (Math.exp(-a * t) * Math.sin(d * t)) / d;
})();
const S = [0, 0];

/** The trunk's swing `t` s after the hit: 0 before it, 1 at its peak, a little past 0 after, then still. */
export const swing = (t: number): number => {
  if (t <= 0) {
    return 0;
  }
  [S[0], S[1]] = [0, 1];
  return sway(S, 0, 0, SW, t, SZ) / PEAK;
};

/** The weight of the balance `t` s after the hit: up (a little past 1) by STAGGER_RISE, held, out by STAGGER_END. */
export const balance = (t: number): number =>
  t < 0 || t >= STAGGER_END
    ? 0
    : back(t / STAGGER_RISE) * (1 - ease((t - STAGGER_HOLD) / (STAGGER_END - STAGGER_HOLD)));

/** The balance of a stagger as it stands now (0 with none under way). */
export const balanceOf = (g: Readonly<Stagger>): number => (g.t < 0 ? 0 : balance(g.t));

/**
 * Moves the stagger on `dt` s: started by a bump (a stun set again with `bump`), at its point in
 * the stumble (a runner first seen in it starts part way), the push read off his speed in the
 * frame of the body's `yaw`. Over at STAGGER_END, or when he goes down or another stumble takes it over.
 */
export const staggerOn = (g: Stagger, p: PlayerState, yaw: number, dt: number) => {
  if (p.bump && p.stun > g.stun) {
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
    const n = Math.hypot(p.vx, p.vz) || 1;
    [g.a, g.r] = [-(p.vx * s + p.vz * c) / n, (p.vx * c - p.vz * s) / n];
    g.t = (STUMBLE_TICKS - p.stun) / TICK_HZ;
  } else if (g.t >= 0) {
    g.t += dt;
  }
  if (g.t >= STAGGER_END || p.down || (p.stun > 0 && !p.bump)) {
    g.t = -1;
  }
  g.stun = p.bump ? p.stun : 0;
};

/** Turns joint `j` by `k` radians along the push (its own frame), inside its limits. */
const lean = (me: State, j: number, k: number) => {
  const { a, r } = me.stagger;
  const rot = me.out.rot;
  rot[j] = limit(j, mul(rot[j], mul(axis(Z, -k * r), axis(X, -k * a))));
};

/** The pelvis's share of the lean, laid before the legs are set on it (build.ts): the hips lead. */
export const staggerHips = (me: State) => {
  const g = me.stagger;
  if (g.t >= 0) {
    const [lag, k] = STAGGER_LEAN[0];
    lean(me, J.PELVIS, k * swing(g.t - lag));
  }
};

/** The spine's, the chest's and the arms' (after the stride and the moves). Returns the balance. */
export const staggerTrunk = (me: State): number => {
  const g = me.stagger;
  if (g.t < 0) {
    return 0;
  }
  const rot = me.out.rot;
  [J.SPINE, J.CHEST].forEach((j, i) => {
    const [lag, k] = STAGGER_LEAN[i + 1];
    lean(me, j, k * swing(g.t - lag));
  });
  // The arms out to the sides, a little forward or back with the push, the elbows soft, fluttering.
  const w = balance(g.t - ARMS_LAG);
  const [f, rate] = ARMS_FLUTTER;
  [-1, 1].forEach(s => {
    const [arm, fore] = s < 0 ? [J.ARM_L, J.FOREARM_L] : [J.ARM_R, J.FOREARM_R];
    // `s * g.r` is 1 on the side he is thrown to: that arm reaches less high than the other.
    const out = ARMS_OUT[0] - ARMS_OUT[1] * s * g.r + f * Math.sin(rate * me.time + s);
    const ahead = ARMS_AHEAD * g.a + 0.5 * f * Math.sin(rate * 0.8 * me.time - s);
    const to = mul(axis(Z, s * out), axis(X, ahead));
    rot[arm] = limit(arm, slerp(rot[arm], to, w));
    rot[fore] = limit(fore, slerp(rot[fore], axis(X, ARMS_BEND), w));
  });
  // A small twist of the chest toward the side he is thrown to.
  rot[J.CHEST] = limit(J.CHEST, mul(rot[J.CHEST], axis(Y, -0.15 * g.r * swing(g.t - 0.05))));
  return balance(g.t);
};

/**
 * The share of the head's hold on the look the stagger lets go (build.ts): the trunk carries the
 * head at the hit, and it finds the look again.
 */
export const staggerLoose = (me: State): number => {
  const g = me.stagger;
  return g.t < 0
    ? 0
    : STAGGER_HEAD[2] *
        ease((g.t - STAGGER_LEAN[2][0]) / STAGGER_RISE) *
        (1 - ease((g.t - STAGGER_HEAD[0]) / 0.4));
};

/** The head after the look's hold: it lags the chest's swing, then passes it a little. */
export const staggerHead = (me: State) => {
  const g = me.stagger;
  if (g.t >= 0) {
    const [lag, k] = STAGGER_HEAD;
    lean(me, J.HEAD, k * (swing(g.t - lag) - swing(g.t - STAGGER_LEAN[2][0])));
  }
};
