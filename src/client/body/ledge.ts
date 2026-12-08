// The first person's hands on a ledge (clip/ledge.ts): thrown up past the top and onto it, the left
// a beat before the right, open; on the hang the heels of the palms on the lip, the backs of the
// hands to the eye and the fingers straight ahead, the forearms coming up from the view's lower
// corners; pressed flat
// through the climb, held where they are on the top as the eye rises over them, so that they go
// down the view and out of it. They are held in the world, not the view: looking down, the hands
// stay on the top, the arm follows (its elbow down and out), and the wrist bends no further than
// a wrist can (WRIST_MAX).
import { GRAB_GAP } from '../../shared/constants/movement';
import { PLAYER_R } from '../../shared/constants/core';
import {
  CURL_HANG,
  CURL_PRESS,
  CURL_THROW,
  HAND_APART,
  HAND_IN,
  HAND_OFF,
  HAND_ON,
  OVER_EDGE,
  PRESS,
  SPLAY,
  VIEW_THROW,
  ROLL_MAX,
  WRIST_MAX,
} from '../clip/ledge';
import { frame } from '../gait/maths';
import { ease, span } from '../shape/ease';
import { mix, sub, unit } from '../mesh';
import { across } from './reach';
import type { Vec3 } from '../mesh';
import { mul, slerp, solve } from '../rig';
import type { Pose, Quat } from '../rig';
import { ID } from '../render/store';
import { LIP_OVER, LIP_SHORT } from './data/pose';
import { inv } from './constants';
import type { BodyState } from './state';

/** The share of the ledge's pose the hands take: whole from the grab, gone once over the top. */
export const ledgeShare = (st: BodyState): number => {
  const l = st.gait.ledge;
  // A ledge on no side (no wall's way) has no top to hold.
  return st.grip && (st.grip.dx || st.grip.dz)
    ? st.w.plant * (1 - ease(span(l.u, HAND_OFF[0], HAND_OFF[1])))
    : 0;
};

/** The way along the wall to the view's right, and the way into the top. */
const axes = (st: BodyState, r: Vec3): [Vec3, Vec3] => {
  const g = st.grip!;
  const t: Vec3 = [-g.dz, 0, g.dx];
  return [t[0] * r[0] + t[2] * r[2] < 0 ? [-t[0], 0, -t[2]] : t, [g.dx, 0, g.dz]];
};

/**
 * Where the hand of side `sd` goes in the view (right, up, ahead, the right hand's) from `h`, the
 * pose so far, and its fingers' curl; `view` turns a world offset from the eye into the view's.
 */
export const ledgeHand = (
  st: BodyState,
  sd: number,
  eye: Vec3,
  r: Vec3,
  view: (v: Vec3) => Vec3,
  h: Vec3,
): [Vec3, number] => {
  const g = st.grip!;
  const l = st.gait.ledge;
  const [t, n] = axes(st, r);
  // The wrist at the lip, the palm on the top, a little wider than the shoulders.
  const lip = PLAYER_R + GRAB_GAP - LIP_SHORT;
  const at: Vec3 = [
    g.x + n[0] * lip + t[0] * HAND_APART * sd,
    g.y + LIP_OVER,
    g.z + n[2] * lip + t[2] * HAND_APART * sd,
  ];
  const [px, py, pz] = view(sub(at, eye));
  const on: Vec3 = [px * sd, py, pz];
  // Thrown up past the top, then down onto it, the left hand first.
  const i = sd < 0 ? 0 : 1;
  const up = ease(span(l.t, 0, HAND_ON[i] - HAND_IN));
  const down = ease(span(l.t, HAND_ON[i] - HAND_IN, HAND_ON[i]));
  const thrown = mix(h, VIEW_THROW as Vec3, up);
  const curl =
    CURL_THROW +
    (CURL_HANG - CURL_THROW) * down +
    (CURL_PRESS - CURL_HANG) * ease(span(l.u, PRESS[0], PRESS[1]));
  return [mix(thrown, on, down), curl];
};

/** The elbow's way on a ledge, in the world: down, out along the wall and back from it. */
export const ledgeBend = (st: BodyState, sd: number, r: Vec3): Vec3 => {
  const [t, n] = axes(st, r);
  return unit([t[0] * sd * 0.7 - n[0] * 0.5, -1, t[2] * sd * 0.7 - n[2] * 0.5]);
};

/** The rotation `q` brought back toward none to `max` radians at most. */
const limit = (q: Quat, max: number): Quat => {
  const a = 2 * Math.acos(Math.min(1, Math.abs(q[3])));
  return a > max ? slerp(ID, q, max / a) : q;
};

/**
 * The hand of the arm `arm` (posed in `q`, side `sd`) on the top, the back of the hand up and
 * toward the eye and the fingers straight ahead into it, tipped up OVER_EDGE, `k` of the way (the
 * user, 2026-12-08: the fingers forward, the palms flat, not turned in). The hand's turn about the forearm's line goes to the forearm,
 * as the radius rolls over the ulna, rather than to the wrist; the wrist keeps only its bend off
 * the forearm, within WRIST_MAX.
 */
export const ledgeWrist = (st: BodyState, q: Pose, arm: number, sd: number, r: Vec3, k: number) => {
  const [t, n] = axes(st, r);
  // Along the line from the body's middle out to the hand (SPLAY of the way from the wall's way):
  // seen from the eye just behind that middle, a line into the top from the hand reads as
  // straight ahead, where the wall's own way ran in toward the view's middle.
  const out = SPLAY * HAND_APART * sd;
  const lip = PLAYER_R + GRAB_GAP - LIP_SHORT;
  const way = unit([n[0] * lip + t[0] * out, 0, n[2] * lip + t[2] * out]);
  // Laid flat for the press-out, the eye rising over the hands.
  const tip = OVER_EDGE * (1 - ease(span(st.gait.ledge.u, PRESS[0], PRESS[1])));
  const [c, d] = [Math.cos(tip), -Math.sin(tip)];
  const fingers: Vec3 = [way[0] * c, d, way[2] * c];
  const fore = solve(q).rot[arm + 1];
  // frame(the back of the hand's side, the fingers' line): the back of the right hand is its +x,
  // the left's its -x (the frames are mirrored), so up (square to the fingers) puts both backs up.
  const rel: Quat = mul(inv(fore), frame(unit(across([0, sd, 0], fingers)), fingers));
  // Its turn about the forearm's line (local y) apart from its bend off that line.
  const tw = Math.hypot(rel[1], rel[3]);
  const twist: Quat = tw > 1e-6 ? [0, rel[1] / tw, 0, rel[3] / tw] : ID;
  const turned = limit(twist, ROLL_MAX);
  const roll = slerp(ID, turned, k);
  q.rot[arm + 1] = mul(q.rot[arm + 1], roll);
  const bend = limit(mul(inv(turned), rel), WRIST_MAX);
  q.rot[arm + 2] = slerp(mul(inv(roll), q.rot[arm + 2]), bend, k);
};
