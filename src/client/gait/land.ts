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
import { CHIN, CHIN_TUCK, HARD_BODY, ROLL_BODY, SKIN, TUMBLE } from '../clip/land';
import { JOINT as J, JOINTS, axis, mul, slerp, solve, turn } from '../rig';
import type { Vec3 } from '../mesh';
import { span } from '../shape/ease';
import { X, Y, Z, ease } from './maths';
import { FK, fk } from './moves';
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
 * One frame on: going into a roll or a hard landing starts its clip, which then plays out. A
 * weapon in the right hand puts the left down on a hard landing.
 */
export const landOn = (me: State, p: PlayerState, dt: number) => {
  const l = me.land;
  const was = me.fresh ? -1 : me.q.mode;
  const kind =
    p.mode == MODE.ROLL ? LANDING.ROLL : p.mode == MODE.HARD ? LANDING.HARD : LANDING.NONE;
  if (kind && p.mode != was) {
    [l.cue.t, l.kind] = [0, kind];
    l.side = kind == LANDING.HARD && me.armed ? -1 : 1;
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
  // eye: only its legs fold, and it is not drawn through the tumble (body/land.ts).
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
  const h = me.out.hips;
  h[0] += (row[13] - h[0]) * legs;
  h[1] += (row[0] - h[1]) * legs;
  h[2] += (row[12] - h[2]) * legs;
  if (me.own) {
    return;
  }
  // The chin down to the chest through the roll, a little on a hard landing.
  const t = l.cue.t;
  const chin =
    (l.kind == LANDING.ROLL ? 1 : 0.4) *
    ease(span(t, CHIN[0], CHIN[1])) *
    (1 - ease(span(t, CHIN[1], CHIN[2])));
  rot[J.NECK] = mul(rot[J.NECK], axis(X, -CHIN_TUCK[0] * chin));
  const away = l.kind == LANDING.ROLL ? CHIN_TUCK[2] * l.side * chin : 0;
  rot[J.HEAD] = mul(rot[J.HEAD], mul(axis(Y, away), axis(X, -CHIN_TUCK[1] * chin)));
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
};
