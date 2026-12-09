// The landings of a big drop in third person (clip/land.ts): the roll (MODE.ROLL), a tumble over a
// shoulder, and the hard landing (MODE.HARD), a deep crouch with a hand on the floor. Started when
// the state goes into either mode (the others' snapshots carry no events), played on the frame's
// dt, laid over the whole pose at the end of build(); the floor stays under the skin. Visual only.
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { channel, cue, length, sample, tick } from '../clip/clip';
import type { Cue } from '../clip/clip';
import { LEAP_W } from '../clip/data';
import { EYE_ROLL } from '../clip/eye';
import {
  CHIN,
  CHIN_TUCK,
  HARD_BODY,
  PLANT,
  PLANT_AT,
  ROLL_BODY,
  SKIN,
  TUCK_TRUNK,
  TUMBLE,
} from '../clip/land';
import { inv } from '../body/constants';
import { reach } from '../body/reach';
import { JOINT as J, JOINTS, axis, mul, slerp, solve, turn } from '../rig';
import type { Vec3 } from '../mesh';
import type { Quat } from '../rig';
import { span } from '../shape/ease';
import { X, Y, Z, ease } from './maths';
import { FK, PELVIS_LEAN, fk } from './moves';
import { HIP_UP } from './data/floor';
import { mirror } from './leap';
import type { State } from './state';

/** Which landing: none, a roll, a hard one. */
export const LANDING = { NONE: 0, ROLL: 1, HARD: 2 } as const;

/** The landing of one runner, as the body and the first-person arms read it. */
export interface Land {
  /** The clip's play head, from the floor. */
  cue: Cue;
  /** LANDING: which clip plays. */
  kind: number;
  /** The side it goes to: 1 over the right shoulder, or the right hand down; -1 the left. */
  side: number;
}

export const createLand = (): Land => ({ cue: cue(), kind: LANDING.NONE, side: 1 });

/** The clip of a landing. */
const clipOf = (kind: number) => (kind == LANDING.ROLL ? ROLL_BODY : HARD_BODY);

/**
 * One frame on: going into a roll or a hard landing starts its clip, which then plays out. The
 * weapon is put away through both (body/motion.ts stowed(), the user, 2026-12-08), so the right
 * hand goes down on a hard landing, armed or not.
 */
export const landOn = (me: State, p: PlayerState, dt: number) => {
  const l = me.land;
  const was = me.fresh ? -1 : me.q.mode;
  const kind =
    p.mode == MODE.ROLL ? LANDING.ROLL : p.mode == MODE.HARD ? LANDING.HARD : LANDING.NONE;
  if (kind && p.mode != was) {
    [l.cue.t, l.kind] = [0, kind];
    l.side = 1;
  } else if (l.kind) {
    tick(l.cue, dt);
    if (l.cue.t >= length(clipOf(l.kind))) {
      [l.kind, l.cue.t] = [LANDING.NONE, Infinity];
    }
  }
};

/** The row the clip is sampled into, kept between frames. */
const row = new Array<number>(LEAP_W + 3).fill(0);

/** The share of a whole turn the roll's tumble has come at `t` (EYE_ROLL's spin), 0 when none. */
export const spinOf = (l: Readonly<Land>): number =>
  l.kind == LANDING.ROLL ? channel(EYE_ROLL, 0, l.cue.t) % 1 : 0;

/**
 * Lays the landing over the pose build() made: each part of the body by its weight, the tumble of
 * a roll about the body's middle, the chin tucked, and the body lifted or lowered so that the
 * floor (the feet origin's height) stays just under its skin.
 */
export const landPose = (me: State) => {
  const l = me.land;
  if (!l.kind) {
    return;
  }
  sample(clipOf(l.kind), l.cue.t, row);
  if (l.side < 0) {
    mirror(row);
  }
  // The eye's own body keeps its trunk and arms to the view (body/pose.ts) and its head at the
  // eye: only its legs fold on a hard landing, and none of it in a roll, whose tucked knees would
  // come up between the planted hands (it is not drawn through the tumble, body/land.ts).
  const mine = (i: number) => !me.own || (!i && l.kind == LANDING.HARD);
  const [legs, trunk, arms] = [0, 1, 2].map(i => Math.min(row[LEAP_W + i], 1) * +mine(i));
  if (legs + trunk + arms < 0.006) {
    return;
  }
  const { rot } = me.out;
  const to = fk(row);
  tuck(to, row);
  for (const j of FK) {
    const w = j == J.PELVIS || j >= J.THIGH_L ? legs : j == J.SPINE || j == J.CHEST ? trunk : arms;
    rot[j] = slerp(rot[j], to[j], w);
  }
  const h = me.out.hips;
  h[0] += (row[13] - h[0]) * legs;
  h[1] += (row[0] - h[1]) * legs;
  h[2] += (row[12] - h[2]) * legs;
  if (me.own) {
    return;
  }
  // The chin down to the chest through the roll; on a hard landing the head up instead, the eyes
  // ahead over the leaning chest.
  const t = l.cue.t;
  const chin =
    (l.kind == LANDING.ROLL ? 1 : HARD_LOOK) *
    ease(span(t, CHIN[0], CHIN[1])) *
    (1 - ease(span(t, CHIN[1], CHIN[2])));
  // The head kept level over the chest's lean to the side (moves.ts fk: a whole turn of row[2]).
  const level = axis(Z, -0.5 * row[2] * trunk);
  rot[J.NECK] = mul(mul(rot[J.NECK], level), axis(X, -CHIN_TUCK[0] * chin));
  const away = l.kind == LANDING.ROLL ? CHIN_TUCK[2] * l.side * chin : 0;
  rot[J.HEAD] = mul(mul(rot[J.HEAD], level), mul(axis(Y, away), axis(X, -CHIN_TUCK[1] * chin)));
  const spin = spinOf(l);
  if (spin > 0) {
    // About an axis across the body turned toward the shoulder it goes over, the top going
    // forward (yaw 0 faces -z), that shoulder banked down first; about the middle of the tucked
    // body, between the pelvis and the chest.
    const a = -TUMBLE[0] * l.side;
    const T = mul(
      mul(axis(Y, a), axis(X, -2 * Math.PI * spin)),
      mul(axis(Y, -a), axis(Z, l.side * TUMBLE[1] * Math.sin(Math.PI * Math.sqrt(spin)))),
    );
    const pel: Vec3 = [me.REST[0][0] + h[0], me.REST[0][1] + h[1], me.REST[0][2] + h[2]];
    const mid = turn(rot[J.PELVIS], [0, 0.4, 0]);
    const c: Vec3 = [pel[0] + mid[0], pel[1] + mid[1], pel[2] + mid[2]];
    const o = turn(T, [pel[0] - c[0], pel[1] - c[1], pel[2] - c[2]]);
    rot[J.PELVIS] = mul(T, rot[J.PELVIS]);
    [h[0], h[1], h[2]] = [
      c[0] + o[0] - me.REST[0][0],
      c[1] + o[1] - me.REST[0][1],
      c[2] + o[2] - me.REST[0][2],
    ];
  }
  // The floor just under the skin: the lowest joint, less its skin, onto the feet origin's height.
  const { pos } = solve(me.out);
  let low = Infinity;
  for (let j = 0; j < JOINTS; j++) {
    const limb = j > J.HEAD && j != J.CLAVICLE_L && j != J.CLAVICLE_R;
    low = Math.min(
      low,
      pos[j][1] - SKIN[j == J.HEAD ? 3 : j == J.TOE_L || j == J.TOE_R ? 2 : +limb],
    );
  }
  h[1] += (me.at[1] - low) * legs;
  if (l.kind == LANDING.HARD) {
    plant(me, l, arms);
  }
};

/**
 * The hips folded no further than they go (HIP_UP): fk() puts a share of the lean in the pelvis,
 * tipped forward, which took the tucked thigh 30 degrees past it. The pelvis tips back instead,
 * the lower back rounding over it as far as the trunk bends (TUCK_TRUNK), the chest where it
 * was; what is still past the hip comes off the thigh.
 */
const tuck = (to: Quat[], c: number[]) => {
  const fold = c[1] * PELVIS_LEAN;
  const over = Math.max(c[3], c[5]) + fold - HIP_UP;
  if (over <= 0) {
    return;
  }
  const d = Math.min(over, Math.max(0, TUCK_TRUNK - c[1] * (1 - PELVIS_LEAN)));
  to[J.PELVIS] = mul(to[J.PELVIS], axis(X, d));
  to[J.SPINE] = mul(to[J.SPINE], axis(X, -d));
  to[J.THIGH_L] = axis(X, Math.min(c[3] + fold - d, HIP_UP));
  to[J.THIGH_R] = axis(X, Math.min(c[5] + fold - d, HIP_UP));
};

/** The hard landing's head, as a share of the roll's chin tuck: up, not down. */
const HARD_LOOK = -1.1;

/**
 * The hard landing's hand on the floor: the arm of its side (the right: the weapon is put away)
 * reaches beside the front foot, the palm flat, fingers ahead; `w` the arms' weight.
 */
const plant = (me: State, l: Land, w: number) => {
  const t = l.cue.t;
  const k = w * ease(span(t, PLANT[0], PLANT[1])) * (1 - ease(span(t, PLANT[2], PLANT[3])));
  if (k < 0.002) {
    return;
  }
  const q = me.out;
  const s = solve(q);
  const yaw = axis(Y, q.yaw);
  const [r, f] = [turn(yaw, [l.side, 0, 0]), turn(yaw, [0, 0, -1])];
  const [arm, foot] = l.side > 0 ? [J.ARM_R, J.FOOT_R] : [J.ARM_L, J.FOOT_L];
  const a = s.pos[foot];
  const to: Vec3 = [
    a[0] + r[0] * PLANT_AT[0] + f[0] * PLANT_AT[1],
    me.at[1] + PLANT_AT[2],
    a[2] + r[2] * PLANT_AT[0] + f[2] * PLANT_AT[1],
  ];
  const hand = s.pos[arm + 2];
  const own = [q.rot[arm], q.rot[arm + 1], q.rot[arm + 2]];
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
  const flat = mul(yaw, mul(axis(Z, (l.side * Math.PI) / 2), axis(X, Math.PI / 2)));
  const fore = solve(q).rot[arm + 1];
  q.rot[arm + 2] = slerp(own[2], mul(inv(fore), flat), k);
};
