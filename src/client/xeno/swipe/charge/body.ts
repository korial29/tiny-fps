// The xeno's charged swipe in the third person (data.ts): the rows swipe.ts lays over the prowl, coiled
// while held and uncoiled through the bound; the feet kept where the gait has them under the sunk
// hips, the head on the prey whatever the trunk does.
import { inv } from '../../../body/constants';
import { along, reach } from '../../../body/reach';
import { sample } from '../../../clip/clip';
import { basis, mix, sub, unit } from '../../../mesh';
import type { Vec3 } from '../../../mesh';
import { JOINT as J, axis, mul, slerp, solve, turn } from '../../../rig';
import type { Pose, Quat } from '../../../rig';
import { ease, span } from '../../../shape/ease';
import { SWIPE, SWIPE_END } from '../data';
import { STAGE, fullOf, powerOf, strain, sway, tremble } from './charge';
import type { Charge } from './charge';
import {
  BODY_COIL,
  BODY_END,
  BODY_FULL,
  BODY_HIT,
  BODY_LAND,
  BODY_SWAY,
  BODY_THRU,
  BODY_TREMBLE,
  FEET_COIL,
  FEET_FULL,
  FEET_HIT,
  FEET_LAND,
  FEET_THRU,
  HEAD_LIFE,
  KNEES,
  LAND_AT,
  LEFT_HAND,
  LEFT_TURN,
  LOOSED,
  STRIDE_OUT,
  THRU_AT,
  TOP,
  TRAIL,
  TRAIL_FROM,
} from './data';

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const X = [1, 0, 0] as const;
const FORWARD: Vec3 = [0, 0, -1];
const Z: Vec3 = [0, 0, 1];
const DOWN: Vec3 = [0, -1, 0];

/** Whether the stroke `c`, `t` seconds in, is still played out on the body. */
export const lasting = (c: Charge, t: number): boolean =>
  c.stage === STAGE.LOOSED
    ? c.loose < lerp(BODY_END[0], BODY_END[1], powerOf(c)) + STRIDE_OUT
    : c.stage === STAGE.PLAIN || c.stage === STAGE.TAPPED
      ? t < SWIPE_END
      : true;

/** SWIPE's channels, then the hips' sink and way ahead (metres) and the head's hold on the prey. */
export const CHANNELS = 23;
/** The channels turned about the body's upright or its length: the left's differ a little (LEFT_TURN). */
const TURNS = [0, 2, 4, 7, 8];

/** The row held at `t` into the swipe: its wind-up, stalled at its top, drawn on into the coil. */
const heldRow = (c: Charge, t: number, sd: number, clock: number, row: number[]) => {
  sample(SWIPE, t, row);
  row[20] = row[21] = row[22] = 0;
  const coil = c.stage === STAGE.TAPPED ? c.coil * (1 - ease(span(t, TOP, 0.083))) : c.coil;
  if (coil > 0) {
    const k = ease(powerOf(c)) * 0.92 + 0.08 * fullOf(c);
    const side = sd < 0 ? 1 : 0;
    const shake = strain(c);
    // The eyes go back to the prey first, then the body coils under them.
    const eyes = 1 - (1 - coil) ** 3;
    for (let i = 0; i < CHANNELS; i++) {
      const to =
        i < 20
          ? lerp(BODY_COIL[i], BODY_FULL[i], k)
          : lerp(FEET_COIL[i - 20], FEET_FULL[i - 20], k);
      row[i] = lerp(row[i], to, i == 22 ? eyes : coil);
    }
    if (side) {
      for (const i of TURNS) {
        row[i] *= lerp(1, LEFT_TURN, coil);
      }
      for (let i = 0; i < 3; i++) {
        row[9 + i] += LEFT_HAND[i] * coil;
      }
    }
    // Alive under the strain: the weight goes from foot to foot, the shoulder and the hand tremble.
    const [chest, clavicle, wrist, hand] = BODY_TREMBLE;
    const [turn, bend, lean] = BODY_SWAY;
    const ch = 5 * side;
    row[0] += coil * turn * sway(clock, ch);
    row[1] += coil * bend * 0.6 * sway(clock, ch + 1);
    row[2] += coil * turn * sway(clock - 0.13, ch) + chest * shake * tremble(clock, ch);
    row[3] += coil * bend * sway(clock - 0.1, ch + 1);
    row[4] += coil * lean * sway(clock, ch + 2) + chest * shake * tremble(clock, ch + 1);
    row[5] += coil * bend * sway(clock - 0.21, ch + 3);
    row[7] += clavicle * shake * tremble(clock, ch + 2);
    row[16] -= coil * 0.12 * (1 + sway(clock, ch + 4));
    row[18] += wrist * shake * tremble(clock, ch + 3);
    for (let i = 0; i < 3; i++) {
      row[9 + i] += hand * shake * tremble(clock, ch + 4 + i);
    }
    row[20] += coil * 0.012 * sway(clock, ch + 5);
  }
  if (c.share < 1) {
    // Dropped: what is left of it over the prowl. The hand's place stays, its weight goes.
    for (let i = 0; i < CHANNELS; i++) {
      row[i] *= i > 8 && i < 15 ? 1 : c.share;
    }
  }
};

/** A row and its feet as one channel's value. */
const at = (row: readonly number[], feet: readonly number[], i: number) =>
  i < 20 ? row[i] : feet[i - 20];
/** Seconds each channel follows the hips by: the chest, then the shoulder, the arm, the head last. */
const LAG = SWIPE.lag!;

/** The stroke's row `t` seconds into it on side `sd`, by `clock`, into `row` (CHANNELS long). */
export const bodyRow = (c: Charge, t: number, sd: number, clock: number, row: number[]) => {
  if (c.stage !== STAGE.LOOSED) {
    heldRow(c, t, sd, clock, row);
    return;
  }
  const k = powerOf(c);
  heldRow(c, TOP, sd, clock, row);
  const thru = LOOSED + lerp(THRU_AT[0], THRU_AT[1], k) - 0.06;
  const land = lerp(LAND_AT[0], LAND_AT[1], k);
  const end = lerp(BODY_END[0], BODY_END[1], k);
  const most = 0.75 + 0.25 * k;
  for (let i = 0; i < CHANNELS; i++) {
    // The hips throw the body: they lead the hand by a frame at the release.
    const e = c.loose - (LAG[i] ?? 0) * (c.loose < LOOSED ? 0.6 : 1);
    const u = span(e, 0, LOOSED);
    let v = lerp(row[i], at(BODY_HIT, FEET_HIT, i), 1 - (1 - u) * (1 - u));
    v = lerp(v, at(BODY_THRU, FEET_THRU, i), ease(span(e, LOOSED, thru)));
    v = lerp(v, at(BODY_LAND, FEET_LAND, i), ease(span(e, thru, land)));
    // Out of it at the end; the hand's place stays as its weight goes.
    if (i < 9 || i > 14) {
      v *= 1 - ease(span(e, land - 0.04, end));
      v *= e > LOOSED && i != 15 ? lerp(1, most, ease(span(e, LOOSED, thru))) : 1;
    }
    row[i] = v;
  }
};

/** The head's way in the pelvis's parent: what heeded() keeps. */
const headOf = (rot: Quat[]): Quat =>
  mul(mul(mul(mul(rot[J.PELVIS], rot[J.SPINE]), rot[J.CHEST]), rot[J.NECK]), rot[J.HEAD]);

/**
 * `pose` with the rotations `rot` a charged stroke laid over it, its hips sunk and moved by `row`, the
 * head kept as it was on the prey; its legs are planted()'s.
 */
export const braced = (pose: Pose, rot: Quat[], row: readonly number[], clock: number): Pose => {
  const [sink, ahead, heed] = [row[20], row[21], row[22]];
  const trunk = mul(mul(rot[J.PELVIS], rot[J.SPINE]), rot[J.CHEST]);
  const both = mul(inv(trunk), headOf(pose.rot));
  // The neck takes most of it, more or less and dips, so that the head is low and still looks ahead.
  const half = slerp(rot[J.NECK], mul(both, inv(rot[J.HEAD])), 0.8 + 0.12 * sway(0.7 * clock, 24));
  const [dip, nod, tilt] = HEAD_LIFE;
  const neck = mul(half, axis([...X], -dip * heed * (1 + 0.6 * sway(clock - 0.3, 21))));
  // Not a turret's: it noses about its prey, tilted a little, a beat behind the body's sway.
  const nose = mul(
    axis([...X], nod * sway(1.31 * clock, 22)),
    axis(Z, tilt * sway(0.83 * clock, 23)),
  );
  rot[J.HEAD] = slerp(rot[J.HEAD], mul(mul(inv(neck), both), nose), heed);
  rot[J.NECK] = slerp(rot[J.NECK], neck, heed);
  const [hx, hy, hz] = pose.hips;
  return { ...pose, rot, hips: [hx, hy - sink, hz - ahead] };
};

/** Reins in the thighs `rot` that trail past TRAIL_FROM, after the release of `c`. */
export const reined = (rot: Quat[], c: Charge) => {
  if (c.stage !== STAGE.LOOSED) {
    return;
  }
  const end = lerp(BODY_END[0], BODY_END[1], powerOf(c)) + STRIDE_OUT;
  const w = ease(span(c.loose, 0, LOOSED)) * (1 - ease(span(c.loose, end - 0.12, end)));
  for (const thigh of [J.THIGH_L, J.THIGH_R]) {
    const d = turn(rot[thigh], DOWN);
    const over = Math.atan2(d[2], -d[1]) - TRAIL_FROM;
    if (over > 0) {
      const room = TRAIL - TRAIL_FROM;
      const kept = room * (1 - Math.exp(-over / room));
      rot[thigh] = mul(axis([...X], w * (over - kept)), rot[thigh]);
    }
  }
};

/**
 * The braced pose `q` with its hips at `hip`, its feet back where `pose` stands and its knees bent
 * over them, `w` of the way; on the `run` the knees bend as the gait's.
 */
export const planted = (pose: Pose, q: Pose, hip: number, w: number, run: number): Pose => {
  q.hips[1] = hip;
  const { rot } = q;
  const stood = solve(pose);
  const s = solve(q);
  const [r, , f] = basis(pose.yaw, 0);
  // The way the knees bend: with the turned hips'.
  const hipped = turn(s.rot[J.PELVIS], FORWARD);
  const way = mix(f, [hipped[0], 0, hipped[2]], KNEES[0]);
  for (const thigh of [J.THIGH_L, J.THIGH_R]) {
    const [was, shin, foot] = [rot[thigh], rot[thigh + 1], rot[thigh + 2]];
    // The knees ahead and apart, over the feet, as a crouch bends them; the gait's own on the run.
    const apart = along(way, r, thigh === J.THIGH_L ? -KNEES[1] : KNEES[1]);
    const own = sub(stood.pos[thigh + 1], mix(stood.pos[thigh], stood.pos[thigh + 2], 0.5));
    reach(
      q,
      s,
      thigh,
      stood.pos[thigh + 2],
      mix(unit(apart), unit(along(own, f, 0.04)), 0.6 * run),
    );
    const under = mul(mul(s.rot[J.PELVIS], rot[thigh]), rot[thigh + 1]);
    rot[thigh + 2] = slerp(foot, mul(inv(under), stood.rot[thigh + 2]), w);
    rot[thigh] = slerp(was, rot[thigh], w);
    rot[thigh + 1] = slerp(shin, rot[thigh + 1], w);
  }
  return q;
};
