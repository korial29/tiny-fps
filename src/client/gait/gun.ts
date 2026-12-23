// A gunner at a bunker's laser gun as others see him (issue #963; the user, 2026-12-23: "review the
// posture of the characters in third person when they fire with this machine gun"): braced behind
// it over staggered feet, lower as the barrels go up and higher as they go down, his hips trailing the turn; and
// the gun's recoil, which goes up him from the hands to the head, each joint later than the last.
// Nothing on the wire says he fires: the gun's heat does, which rises with his bolts alone
// (shared/assault/gun.ts heatUp()). The eye's own body keeps its plain pose (build.ts). No DOM.
import { GUN_RATE } from '../../shared/assault/data';
import type { PlayerState } from '../../shared/types';
import type { Gunner } from '../assault/gun/rider';
import type { Vec3 } from '../mesh';
import { drift } from '../ready/life';
import { JOINT as J, axis, mul } from '../rig';
import type { Quat } from '../rig';
import { X, Y, Z, clamp, ease, lin, rnd } from './maths';
import { BRACE, FIRING, GUN_FIST, GUN_KNUCKLES, GUN_LIFE, KICK, SHOVE } from './data/gun';
import { damp, sway } from './spring';
import type { State } from './state';

/** What a gunner keeps between frames, one for a body, made with its state. */
export interface Gunnery {
  /** His gun's heat as last seen, and the gait's time until which its last rise has him firing. */
  warmth: number;
  till: number;
  /** The bolts since the burst began, a fraction of one with them, and the count it stopped at. */
  beat: number;
  end: number;
  /** The burst's shove on him, and the pitch his body follows the gun's with: springs [value, speed]. */
  push: number[];
  pitch: number[];
  /** The chest's, slower: it comes after the hips and the spine. */
  late: number[];
}

export const createGunnery = (): Gunnery => ({
  warmth: 0,
  till: -1,
  beat: 0,
  end: 0,
  push: [0, 0],
  pitch: [0, 0],
  late: [0, 0],
});

/** Moves gunner `me` on by `dt`, drawn as `p`; `on` the first frame he is on the gun. */
export const gunOn = (me: State, p: PlayerState, dt: number, on: boolean): void => {
  const g = me.gunnery;
  const warmth = (p as Gunner).warmth ?? 0;
  if (on) {
    [g.till, g.beat, g.end, g.push[0], g.push[1]] = [-1, 0, 0, 0, 0];
    [g.pitch[0], g.pitch[1], g.late[0], g.late[1]] = [p.pitch, 0, p.pitch, 0];
  } else if (warmth > g.warmth) {
    if (me.time > g.till) {
      [g.beat, g.end] = [0, Infinity];
    }
    g.till = me.time + FIRING.hold;
  } else if (warmth < g.warmth) {
    g.till = Math.min(g.till, me.time);
  }
  g.warmth = warmth;
  const fires = me.time < g.till;
  const seed = p.id * 11;
  g.beat += dt * GUN_RATE * (1 + FIRING.uneven * drift(me.time, seed, 1.3));
  if (!fires && g.end === Infinity) {
    g.end = Math.ceil(g.beat);
  }
  const shove = fires ? 1 + FIRING.wander[0] * drift(me.time, seed + 3, FIRING.wander[1]) : 0;
  sway(g.push, 0, shove, FIRING.spring[0], dt, FIRING.spring[1]);
  damp(g.pitch, 0, p.pitch, BRACE.follow[0], dt);
  damp(g.late, 0, p.pitch, BRACE.follow[1], dt);
};

/**
 * The bolts' kick, 0 to about 1, as a joint `lag` seconds up from the hands feels it: each bolt's of
 * a force and at a moment of its own (`seed` a joint's), sharp in and slower out.
 */
export const kickOf = (me: State, lag: number, seed: number): number => {
  const g = me.gunnery;
  const at = g.beat - lag * GUN_RATE;
  const n = Math.floor(at);
  if (n < 0 || n >= g.end) {
    return 0;
  }
  const u = at - n - FIRING.late * rnd(n, seed);
  const force = FIRING.force[0] + (FIRING.force[1] - FIRING.force[0]) * rnd(n, seed + 9);
  return u <= 0
    ? 0
    : force *
        (u < FIRING.rise ? u / FIRING.rise : 1 - ease((u - FIRING.rise) / (0.98 - FIRING.rise)));
};

/** The hand on the grip of side `s` (-1 left, 1 right): across it, and along its knuckles' line; turned about the handle (GUN_FIST). */
export const fistOn = (me: State, s: number, [r, u, f]: readonly Vec3[]): [Vec3, Vec3] => {
  const down = clamp(-me.gun!.pitch, -0.45, 0.8);
  const a = GUN_FIST.turn;
  const b = Math.asin(GUN_KNUCKLES[1]) + Math.max(0, GUN_FIST.tip[0] + GUN_FIST.tip[1] * down);
  const [c, n] = [Math.cos(a), s * Math.sin(a)];
  const ahead = lin(f, c, r, -n);
  return [lin(r, c, f, n), lin(u, Math.sin(b), ahead, Math.cos(b))];
};

/** How far heel `n` (0 left, 1 right) is off the floor, its foot's pitch: the back one up, easing down and up again. */
export const gunHeel = (me: State, n: number): number =>
  BRACE.heel[n] *
  (1 +
    GUN_LIFE.heel[0] * drift(me.time, me.q.id * 11 + 131 + n, GUN_LIFE.heel[1]) +
    KICK.heel * me.gunnery.push[0]);

/** The gunner's brace this frame, rewritten by braced(): its weight, and the hips' way right, back and down (metres). */
export const BRACED = { w: 0, x: 0, back: 0, drop: 0 };

/** How far `me` is braced at a gun, and where that has his hips, into BRACED; its weight 0 off a gun and for the own body. */
export const braced = (me: State): typeof BRACED => {
  const w = me.gun && !me.own ? me.mount : 0;
  BRACED.w = w > 0.002 ? w : 0;
  if (!BRACED.w) {
    BRACED.x = BRACED.back = BRACED.drop = 0;
    return BRACED;
  }
  const g = me.gunnery;
  const seed = me.q.id * 11;
  const down = clamp(-g.pitch[0], -0.45, 0.8);
  const push = g.push[0];
  const live = (k: number, [amp, hz]: readonly number[]) => amp * drift(me.time, seed + k, hz);
  // The hips stay behind over the feet as the body goes round the pivot.
  BRACED.x = w * (BRACE.carry * me.sp[me.TRAIL] + live(21, GUN_LIFE.side));
  BRACED.back =
    w *
    ((me.stance?.gun?.[1] ?? 0) +
      BRACE.back[0] +
      BRACE.back[1] * down +
      SHOVE.hips * push +
      KICK.hips[0] * kickOf(me, KICK.hips[1], 1) +
      live(22, GUN_LIFE.fore));
  BRACED.drop =
    w *
    ((me.stance?.gun?.[0] ?? 0) +
      Math.min(BRACE.drop[2], BRACE.drop[0] - BRACE.drop[1] * down) +
      SHOVE.sink * push +
      KICK.knees[0] * kickOf(me, KICK.knees[1], 2) +
      live(23, GUN_LIFE.sink));
  return BRACED;
};

/** The braced pelvis, before the legs are set under it: tipped into the gun, turned off it a little over the back foot. */
export const gunHips = (me: State, rot: Quat[]): void => {
  const { w } = BRACED;
  const seed = me.q.id * 11;
  const g = me.gunnery;
  rot[J.PELVIS] = mul(
    mul(axis(Y, -w * BRACE.turn), rot[J.PELVIS]),
    mul(
      axis(Z, w * GUN_LIFE.pelvis[0] * drift(me.time, seed + 31, GUN_LIFE.pelvis[1])),
      axis(X, -w * (BRACE.hips - SHOVE.pelvis * g.push[0])),
    ),
  );
};

/** The braced trunk and shoulders over it, and the recoil through them. The hands go on the grips in reach.ts. */
export const gunTrunk = (me: State, rot: Quat[]): void => {
  const { w } = BRACED;
  const g = me.gunnery;
  const seed = me.q.id * 11;
  const push = g.push[0];
  const down = clamp(-g.pitch[0], -0.45, 0.8);
  const late = clamp(-g.late[0], -0.45, 0.8);
  const live = (k: number, [amp, hz]: readonly number[]) => amp * drift(me.time, seed + k, hz);
  // Two breaths' waves that never meet.
  const air =
    GUN_LIFE.breath * (Math.sin(1.93 * me.time + seed) + 0.4 * Math.sin(3.17 * me.time + 2 * seed));
  const bends = [
    [J.SPINE, BRACE.share, down, SHOVE.spine, KICK.spine, 41, 0.4, 1],
    [J.CHEST, 1 - BRACE.share, late, SHOVE.chest, KICK.chest, 51, 1, -1],
  ] as const;
  for (const [j, share, d, shove, [amp, lag], k, breath, first] of bends) {
    rot[j] = mul(
      rot[j],
      mul(
        mul(
          axis(
            Y,
            w *
              (share * BRACE.turn +
                first * BRACE.lag * me.sp[me.TRAIL + 1] +
                live(k, GUN_LIFE.twist) +
                amp * 0.7 * (kickOf(me, lag, k) - 0.3) * push),
          ),
          axis(Z, w * live(k + 1, GUN_LIFE.roll)),
        ),
        axis(
          X,
          w *
            (-share * (BRACE.lean[0] + BRACE.lean[1] * d) +
              shove * push +
              amp * kickOf(me, lag, k + 2) +
              breath * air +
              live(k + 3, GUN_LIFE.bend)),
        ),
      ),
    );
  }
  for (const s of [-1, 1]) {
    const k = s < 0 ? 61 : 71;
    const kick = kickOf(me, KICK.shoulder[1] + (s < 0 ? 0.006 : 0), k);
    rot[s < 0 ? J.CLAVICLE_L : J.CLAVICLE_R] = mul(
      axis(
        Y,
        s *
          w *
          (BRACE.reach[s < 0 ? 0 : 1] -
            SHOVE.shoulder * push -
            KICK.shoulder[0] * kick +
            live(k, GUN_LIFE.shoulder)),
      ),
      axis(
        Z,
        s *
          w *
          (BRACE.sink[1] * down -
            BRACE.sink[0] +
            KICK.shrug * kick +
            0.5 * air +
            live(k + 1, GUN_LIFE.shoulder)),
      ),
    );
  }
};

/** The head low behind the barrels, a cheek toward them, rocked last by the recoil: over the look build() gave it. */
export const gunHead = (me: State, rot: Quat[]): void => {
  const { w } = BRACED;
  const seed = me.q.id * 11;
  const live = (k: number, [amp, hz]: readonly number[]) => amp * drift(me.time, seed + k, hz);
  rot[J.NECK] = mul(
    rot[J.NECK],
    axis(
      X,
      -w * (BRACE.crane + KICK.neck[0] * kickOf(me, KICK.neck[1], 81) + live(81, GUN_LIFE.neck)),
    ),
  );
  rot[J.HEAD] = mul(
    rot[J.HEAD],
    mul(
      axis(
        X,
        w * (BRACE.crane + KICK.head[0] * kickOf(me, KICK.head[1], 91) + live(91, GUN_LIFE.head)),
      ),
      axis(Z, w * (BRACE.tilt + live(92, GUN_LIFE.head))),
    ),
  );
};
