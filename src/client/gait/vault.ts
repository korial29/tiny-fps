// The vault over a low obstacle in the third person (clip/vault.ts), and the hands' plant on its
// top that the first person reads too (body/vault.ts). The obstacle is found once in the world
// as the vault starts (shared/physics/vault.ts hurdle()); the clip is played on the way through
// it, then on time after the touchdown, laid over the whole pose at the end of build(). The body
// sinks under the feet the sim lifts (clip/sink.ts), the legs stay over the top and the hands
// close on it. Visual only.
import { PLAYER_R } from '../../shared/constants/core';
import { CLIMB_INSET, VAULT_CLEAR } from '../../shared/constants/movement';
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
  LEG_RAMP,
  LEG_SKIN,
  U_AFTER,
  VAULT_BODY,
  VAULT_U,
} from '../clip/vault';
import { inv } from '../body/constants';
import { reach } from '../body/reach';
import type { Vec3 } from '../mesh';
import { JOINT as J, axis, mul, slerp, solve, turn } from '../rig';
import { span } from '../shape/ease';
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
  /** The clip's play head (VAULT_BODY's units), and seconds since the touchdown (-1 before). */
  u: number;
  after: number;
  sink: Sink;
  /** Where the hands go on the top, in the world (left, right), and how far they are on it. */
  hands: [Vec3, Vec3];
  grip: number;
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
  u: 0,
  after: -1,
  sink: sink(),
  hands: [
    [0, 0, 0],
    [0, 0, 0],
  ],
  grip: 0,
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
  // The hands: in from the near face, to each side of the line.
  const [rx, rz] = [-nz, nx];
  const along = v.near + v.sign * Math.min(GRIP_AT[0], (h[1] - h[0]) / 2);
  for (const [i, sd] of [
    [0, -1],
    [1, 1],
  ]) {
    const cross = v.co + (v.a ? rx : rz) * sd * GRIP_AT[1];
    v.hands[i][0] = v.a ? cross : along;
    v.hands[i][1] = top + GRIP_AT[2];
    v.hands[i][2] = v.a ? along : cross;
  }
  return true;
};

/**
 * One frame on: the vault's start finds its obstacle (in `w`, when the caller has the world), its
 * way through moves the clip on, the touchdown starts its time. The sink follows the feet.
 */
export const vaultOn = (me: State, p: PlayerState, dt: number, w?: World) => {
  const v = me.vault;
  sinkOn(v.sink, me.fresh ? undefined : p, dt);
  if (p.mode == MODE.VAULT) {
    if (me.fresh || me.q.mode != MODE.VAULT || !v.on) {
      v.on = !!w && find(v, p, w);
      [v.u, v.after] = [0, -1];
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
          ? 1 + 2 * clamp((s - plant) / (CLIMB_INSET - plant))
          : 1 + clamp((s - plant) / (d + clear - plant));
    if (!v.deep && s > d + clear) {
      u = 2 + clamp((v.top + VAULT_CLEAR - p.y) / Math.max(v.top + VAULT_CLEAR - v.land, 0.1));
    }
    v.u = Math.max(v.u, u);
  } else if (v.on) {
    v.after = v.after < 0 ? 0 : v.after + dt;
    v.u = Math.max(v.u, 3 + v.after * U_AFTER);
    v.on = v.u < length(VAULT_BODY);
  }
  v.grip = v.on ? ease(span(v.u, GRIP[0], GRIP[1])) * (1 - ease(span(v.u, GRIP[2], GRIP[3]))) : 0;
};

/** The row the clip is sampled into, kept between frames. */
const row = new Array<number>(LEAP_W + 3).fill(0);

/**
 * Lays the vault over the pose build() made: each part of the body by its weight, sunk under the
 * feet, lifted so that no leg goes into the obstacle, and the hands on its top. The eye's own body
 * takes the legs and the sink alone: its trunk and arms keep to the view (body/vault.ts).
 */
export const vaultPose = (me: State) => {
  const v = me.vault;
  const h = me.out.hips;
  h[1] -= v.sink.s;
  if (!v.on) {
    return;
  }
  sample(VAULT_BODY, v.u, row);
  const [legs, trunk, arms] = [0, 1, 2].map(i => Math.min(row[LEAP_W + i], 1) * +(!me.own || !i));
  if (legs + trunk + arms < 0.006) {
    return;
  }
  const { rot } = me.out;
  const to = fk(row);
  for (const j of FK) {
    const w = j == J.PELVIS || j >= J.THIGH_L ? legs : j == J.SPINE || j == J.CHEST ? trunk : arms;
    rot[j] = slerp(rot[j], to[j], w);
  }
  h[0] += (row[13] - h[0]) * legs;
  h[1] += row[0] * legs;
  h[2] += (row[12] - h[2]) * legs;
  if (!me.own) {
    // The head up over the lean, the eyes on the way.
    const up = axis(X, 0.5 * row[1] * trunk);
    rot[J.NECK] = mul(rot[J.NECK], up);
  }
  // The hips drawn over the top as the knees tuck under them, the feet drawn up (no toe down).
  const k = legs * ease(span(v.u, HIP[0], HIP[1])) * (1 - ease(span(v.u, HIP[2], HIP[3])));
  for (const j of [J.FOOT_L, J.FOOT_R]) {
    rot[j] = mul(rot[j], axis(X, FLEX * k));
  }
  const { pos } = solve(me.out);
  const up = (v.top + HIP_OVER - pos[J.PELVIS][1]) * k;
  h[1] += up;
  // No leg into the obstacle: over its top, each joint stands its skin off it, coming in as
  // the joint crosses the near face.
  const d = (v.far - v.near) * v.sign;
  let lift = 0;
  for (const [i, ...js] of [
    [0, J.SHIN_L, J.SHIN_R],
    [1, J.FOOT_L, J.FOOT_R],
    [2, J.TOE_L, J.TOE_R],
  ]) {
    for (const j of js) {
      const s = (pos[j][v.a] - v.near) * v.sign;
      if (s > -LEG_SKIN[i] && s < d + LEG_SKIN[i]) {
        const ramp = Math.min(
          span(s, -LEG_SKIN[i], LEG_RAMP),
          span(s, d + LEG_SKIN[i], d - LEG_RAMP),
        );
        lift = Math.max(lift, (v.top + LEG_SKIN[i] - pos[j][1] - up) * ramp);
      }
    }
  }
  h[1] += lift;
  if (!me.own && v.grip * arms > 0.002) {
    for (const sd of [-1, 1]) {
      grip(me, v, sd, v.grip * arms);
    }
  }
};

/** The hand of side `sd` (-1 the left) onto its place on the top, `k` of the way, the palm flat on it. */
const grip = (me: State, v: Vault, sd: number, k: number) => {
  const q = me.out;
  const s = solve(q);
  const arm = sd > 0 ? J.ARM_R : J.ARM_L;
  const to = v.hands[sd > 0 ? 1 : 0];
  const hand = s.pos[arm + 2];
  const own = q.rot[arm + 2];
  const yaw = axis(Y, q.yaw);
  // The elbows out and back.
  const [r, f] = [turn(yaw, [sd, 0, 0]), turn(yaw, [0, 0, -1])];
  reach(
    q,
    s,
    arm,
    [
      hand[0] + (to[0] - hand[0]) * k,
      hand[1] + (to[1] - hand[1]) * k,
      hand[2] + (to[2] - hand[2]) * k,
    ],
    [r[0] - f[0], 0, r[2] - f[2]],
  );
  // The palm down, the fingers ahead: the hand's turn in the world, under its forearm's.
  const flat = mul(yaw, mul(axis(Z, (sd * Math.PI) / 2), axis(X, Math.PI / 2)));
  const fore = solve(q).rot[arm + 1];
  q.rot[arm + 2] = slerp(own, mul(inv(fore), flat), k);
};
