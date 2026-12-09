// The vault over a low obstacle in the third person (clip/vault.ts), and the hands' plant on its
// top that the first person reads too (body/vault.ts). The obstacle is found once in the world
// as the vault starts (shared/physics/vault.ts hurdle()); the clip is played on the way through
// it, then on time after the touchdown, laid over the whole pose at the end of build(). The body
// sinks under the feet the sim lifts (clip/sink.ts), the legs stay over the top and the hands
// close on it. Visual only.
import { PLAYER_R } from '../../shared/constants/core';
import { VAULT_CLEAR } from '../../shared/constants/movement';
import { TOWARD, floorAt } from '../../shared/physics';
import { hurdle } from '../../shared/physics/vault';
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import type { World } from '../../shared/world';
import { length, sample } from '../clip/clip';
import { LEAP_W } from '../clip/data';
import { sink, sinkOn } from '../clip/sink';
import type { Sink } from '../clip/sink';
import {
  GRIP,
  GRIP_AT,
  HIP,
  FLEX,
  HIP_OVER,
  LEG_AHEAD,
  LIFT_FALL,
  PAD,
  PLANT_ROUNDS,
  LEG_SKIN,
  DEEP_RUN,
  SINK_GO,
  STAND,
  U_AFTER,
  U_CATCH,
  VAULT_BODY,
  VAULT_SIDE,
  VAULT_U,
  VIEW_GRIP,
} from '../clip/vault';
import { inv } from '../body/constants';
import { arc, ik, reach } from '../body/reach';
import { EXTEND, FLEX as BACKHAND, RADIAL, ULNAR } from '../body/data/wrist';
import { add, cross, dot, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, axis, mul, slerp, solve, turn } from '../rig';
import type { Quat } from '../rig';
import { ease as smooth, span } from '../shape/ease';
import { X, Y, Z, clamp, ease } from './maths';
import { FK, fk } from './moves';
import type { State } from './state';

/** A vault under way, as the body and the first-person arms read it. */
export interface Vault {
  /** Whether its clip plays: the obstacle was found. */
  on: boolean;
  /**
   * The way: the axis it goes along (0 x, 2 z) and its sign, the obstacle's near and far faces
   * on it, the line's coordinate across it, the top, the floor beyond, and whether the body ends
   * on the top (a deep one).
   */
  a: number;
  sign: number;
  near: number;
  far: number;
  co: number;
  top: number;
  land: number;
  deep: boolean;
  /** Metres past the near face it started at. */
  s0: number;
  /** The pelvis's height before the vault (NaN until its first pose), and the legs' lift now, m. */
  hip0: number;
  lift: number;
  /** The last frame's seconds. */
  dt: number;
  /** The clip's play head (VAULT_BODY's units), and seconds since the touchdown (-1 before). */
  u: number;
  after: number;
  sink: Sink;
  /** Where the right hand goes on the top, in the world, how far it is on it, and how far the
   * first person's is (it comes into the view sooner: VIEW_GRIP). */
  hand: Vec3;
  grip: number;
  view: number;
}

export const createVault = (): Vault => ({
  on: false,
  a: 0,
  sign: 1,
  near: 0,
  far: 0,
  co: 0,
  top: 0,
  land: 0,
  deep: false,
  s0: 0,
  hip0: NaN,
  lift: 0,
  dt: 0,
  u: 0,
  after: -1,
  sink: sink(),
  hand: [0, 0, 0],
  grip: 0,
  view: 0,
});

/** Finds the obstacle of the vault `p` has started in `w`: false when there is none. */
const find = (v: Vault, p: PlayerState, w: World): boolean => {
  const top = Math.fround(p.edge);
  const h = hurdle(p, w, p.wall, top);
  if (!h) {
    return false;
  }
  const [nx, nz] = TOWARD[p.wall];
  v.a = nx ? 0 : 2;
  v.sign = nx || nz;
  const c = v.a ? p.z : p.x;
  [v.near, v.far, v.co, v.top] = [c + v.sign * h[0], c + v.sign * h[1], v.a ? p.x : p.z, top];
  v.deep = h[1] - h[0] > 1;
  const s = h[1] + PLAYER_R;
  v.land = v.deep ? top : floorAt(w, p.x + nx * s, p.z + nz * s, top);
  v.s0 = Math.min(-h[0], VAULT_U[1] - 0.3);
  // The hand: in from the near face, to the right of the line.
  const along = v.near + v.sign * Math.min(GRIP_AT[0], (h[1] - h[0]) / 2);
  const cross = v.co + (v.a ? -nz : nx) * GRIP_AT[1];
  v.hand[0] = v.a ? cross : along;
  v.hand[1] = top + GRIP_AT[2];
  v.hand[2] = v.a ? along : cross;
  return true;
};

/**
 * One frame on: the vault's start finds its obstacle (in `w`, when the caller has the world), its
 * way through moves the clip on, the touchdown starts its time. The sink follows the feet.
 */
export const vaultOn = (me: State, p: PlayerState, dt: number, w?: World) => {
  const v = me.vault;
  v.dt = dt;
  sinkOn(v.sink, me.fresh ? undefined : p, dt);
  if (p.mode == MODE.VAULT) {
    if (me.fresh || me.q.mode != MODE.VAULT || !v.on) {
      v.on = !!w && find(v, p, w);
      [v.u, v.after, v.hip0, v.lift] = [0, -1, NaN, 0];
    }
    if (!v.on) {
      return;
    }
    const s = ((v.a ? p.z : p.x) - v.near) * v.sign;
    const d = (v.far - v.near) * v.sign;
    const [, plant, clear] = VAULT_U;
    let u =
      s < plant
        ? clamp((s - v.s0) / (plant - v.s0))
        : v.deep
          ? 1 + clamp((s - plant) / (DEEP_RUN - plant))
          : 1 + clamp((s - plant) / (d + clear - plant));
    if (!v.deep && s > d + clear) {
      u = 2 + clamp((v.top + VAULT_CLEAR - p.y) / Math.max(v.top + VAULT_CLEAR - v.land, 0.1));
    }
    v.u = Math.max(v.u, u);
  } else if (v.on && v.u < 3) {
    // Over before the clip's touchdown (on a deep top, the run's last steps): it catches up.
    v.u = Math.min(3, v.u + dt * U_CATCH);
  } else if (v.on) {
    v.after = v.after < 0 ? 0 : v.after + dt;
    v.u = Math.max(v.u, 3 + v.after * U_AFTER);
    v.on = v.u < length(VAULT_BODY);
  }
  if (v.on && v.deep) {
    // Onto a deep top the body stands up on it as the legs come under it.
    v.sink.s *= 1 - ease(span(v.u, SINK_GO[0], SINK_GO[1]));
  }
  const off = 1 - ease(span(v.u, GRIP[2], GRIP[3]));
  v.grip = v.on ? ease(span(v.u, GRIP[0], GRIP[1])) * off : 0;
  v.view = v.on ? ease(span(v.u, VIEW_GRIP[0], VIEW_GRIP[1])) * off : 0;
};

/** The row the clip is sampled into, kept between frames. */
const row = new Array<number>(LEAP_W + 3).fill(0);
const side = [0, 0, 0, 0];

/**
 * Lays the vault over the pose build() made: each part of the body by its weight, sunk under the
 * feet, lifted so that no leg goes into the obstacle, and the hands on its top. The eye's own body
 * takes the legs and the sink alone: its trunk and arms keep to the view (body/vault.ts).
 */
export const vaultPose = (me: State) => {
  const v = me.vault;
  const h = me.out.hips;
  if (v.on && Number.isNaN(v.hip0)) {
    v.hip0 = solve(me.out).pos[J.PELVIS][1];
  }
  h[1] -= v.sink.s;
  if (!v.on) {
    return;
  }
  sample(VAULT_BODY, v.u, row);
  // On a deep top the feet stand on it in the end: the run's legs take it back, and what kept
  // them off it goes.
  const stand = v.deep ? 1 - ease(span(v.u, STAND[0], STAND[1])) : 1;
  const [legs, trunk, arms] = [0, 1, 2].map(
    i => Math.min(row[LEAP_W + i], 1) * +(!me.own || !i) * (i ? 1 : stand),
  );
  const { rot } = me.out;
  const to = fk(row);
  for (const j of FK) {
    const w = j == J.PELVIS || j >= J.THIGH_L ? legs : j == J.SPINE || j == J.CHEST ? trunk : arms;
    rot[j] = slerp(rot[j], to[j], w);
  }
  h[0] += (row[13] - h[0]) * legs;
  h[1] += row[0] * legs;
  h[2] += (row[12] - h[2]) * legs;
  // Sideways: the pelvis rolls and turns over the planted arm, the legs out to the left with it;
  // the chest takes part of it back, the head the rest (kept level, the eyes on the way).
  sample(VAULT_SIDE, v.u, side);
  const [roll, yaw, keep, out] = side;
  rot[J.PELVIS] = mul(mul(axis(Y, yaw * legs), axis(Z, roll * legs)), rot[J.PELVIS]);
  if (!me.own) {
    const back = keep * trunk;
    rot[J.SPINE] = mul(mul(axis(Z, -roll * back), axis(Y, -yaw * back)), rot[J.SPINE]);
    const rest = (1 - back) * trunk;
    rot[J.NECK] = mul(mul(axis(Z, -roll * rest), axis(X, 0.5 * row[1] * trunk)), rot[J.NECK]);
    rot[J.ARM_L] = mul(axis(Z, -out * arms), rot[J.ARM_L]);
  }
  // The hips go from the run's height over the top as the legs pass to the side, the feet
  // drawn up (no toe down); the body is lifted where a leg would go into the obstacle, and
  // comes down from it no faster than LIFT_FALL.
  const k = 1 - ease(v.deep ? span(v.u, SINK_GO[0], SINK_GO[1]) : span(v.u, HIP[2], HIP[3]));
  for (const j of [J.FOOT_L, J.FOOT_R]) {
    rot[j] = mul(rot[j], axis(X, FLEX * k));
  }
  const { pos } = solve(me.out);
  const y = v.hip0 + (v.top + HIP_OVER - v.hip0) * ease(span(v.u, HIP[0], HIP[1]));
  const up = (y - pos[J.PELVIS][1]) * k;
  v.lift = Math.max(clearance(v, pos, up) * stand, v.lift - LIFT_FALL * v.dt);
  h[1] += up + v.lift;
  if (!me.own && v.grip * arms > 0.002) {
    grip(me, v, v.grip * arms);
  }
};

/** Points along each bone of the legs where the clearance is checked: thigh, shin, foot. */
const BONES = [
  [J.THIGH_L, J.SHIN_L],
  [J.SHIN_L, J.FOOT_L],
  [J.FOOT_L, J.TOE_L],
  [J.THIGH_R, J.SHIN_R],
  [J.SHIN_R, J.FOOT_R],
  [J.FOOT_R, J.TOE_R],
];
const STEPS = 4;

/**
 * How far (m) the body must go up, its joints at `pos` raised by `up` already, so that no point of
 * a leg's bones is within LEG_SKIN of the obstacle's top over it or of its faces under it. Over
 * LEG_AHEAD before a face the need eases in, so that it is whole as the leg reaches it.
 */
export const clearance = (v: Vault, pos: readonly Vec3[], up = 0): number => {
  const d = (v.far - v.near) * v.sign;
  let lift = 0;
  for (const [a, b] of BONES) {
    for (let i = 0; i <= STEPS; i++) {
      const t = i / STEPS;
      const s = (pos[a][v.a] + (pos[b][v.a] - pos[a][v.a]) * t - v.near) * v.sign;
      const y = pos[a][1] + (pos[b][1] - pos[a][1]) * t + up;
      const k = Math.min(
        span(s, -LEG_SKIN - LEG_AHEAD, -LEG_SKIN),
        span(s, d + LEG_SKIN + LEG_AHEAD, d + LEG_SKIN),
      );
      lift = Math.max(lift, (v.top + LEG_SKIN - y) * smooth(k));
    }
  }
  return lift;
};

/**
 * The planted hand's turn in the world (`flat`, its wrist at `at`) rolled forward onto its fingers
 * as the body passes over it, so that the wrist bends no further than a man's (body/data/wrist.ts):
 * with the palm flat under an arm leaning past it the wrist read 110 degrees back. The hand turns
 * about the fingers' pads (PAD), which stay on the top; the heel and the wrist rise. Returns the
 * wrist's place and the hand's turn.
 */
const planted = (shoulder: Vec3, at: Vec3, flat: Quat, pole: Vec3, l1: number, l2: number) => {
  let [h, w] = [flat, at];
  const fing = turn(flat, [0, -1, 0]);
  const pad = [0, 1, 2].map(i => at[i] + fing[i] * PAD) as Vec3;
  for (let n = 0; n < PLANT_ROUNDS; n++) {
    const a = unit(sub(ik(shoulder, w, pole, l1, l2)[0], w));
    // The forearm seen from the hand, as wrist.ts reads it: toward the back of the hand (`back`)
    // and toward the little finger (`side`) from the line back along the fingers (`up`).
    const [back, up] = [turn(h, [1, 0, 0]), turn(h, [0, 1, 0])];
    const side = cross(back, up);
    const [x, y, z] = [dot(a, back), dot(a, up), dot(a, side)];
    const [bend, tw] = [Math.atan2(x, y), Math.atan2(z, y)];
    const [b, t] = [clamp(bend, -BACKHAND, EXTEND), clamp(tw, -RADIAL, ULNAR)];
    if (b === bend && t === tw) {
      break;
    }
    const want = unit(
      add(add(mix([0, 0, 0], back, Math.tan(b)), up), mix([0, 0, 0], side, Math.tan(t))),
    );
    h = mul(arc(want, a), h);
    w = sub(pad, mix([0, 0, 0], turn(h, [0, -1, 0]), PAD));
  }
  return [w, h] as const;
};

/** The right hand onto its place on the top, `k` of the way, the palm flat on it. */
const grip = (me: State, v: Vault, k: number) => {
  const sd = 1;
  const q = me.out;
  const s = solve(q);
  const arm = J.ARM_R;
  const hand = s.pos[arm + 2];
  const own = q.rot[arm + 2];
  const yaw = axis(Y, q.yaw);
  // The elbows out and back.
  const [r, f] = [turn(yaw, [sd, 0, 0]), turn(yaw, [0, 0, -1])];
  const pole: Vec3 = [r[0] - f[0], 0, r[2] - f[2]];
  // The palm down, the fingers ahead, rolled onto the fingers as the arm leans past (planted()).
  const flat = mul(yaw, mul(axis(Z, (sd * Math.PI) / 2), axis(X, Math.PI / 2)));
  const bone = (j: number) => Math.hypot(...sub(s.pos[j + 1], s.pos[j]));
  const [to, held] = planted(s.pos[arm], v.hand, flat, pole, bone(arm), bone(arm + 1));
  reach(
    q,
    s,
    arm,
    [
      hand[0] + (to[0] - hand[0]) * k,
      hand[1] + (to[1] - hand[1]) * k,
      hand[2] + (to[2] - hand[2]) * k,
    ],
    pole,
  );
  // The hand's turn in the world, under its forearm's.
  const fore = solve(q).rot[arm + 1];
  q.rot[arm + 2] = slerp(own, mul(inv(fore), held), k);
};
