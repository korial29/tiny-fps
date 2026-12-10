// The ninja's arms with his yumi (the user, 2026-12-01), seen by the others: the bow in his left
// hand, flat before his hips at rest; raised, his trunk turned side-on and the right hand drawing
// the string to his cheek.
import { CHARGE_TICKS } from '../../shared/constants/guns';
import { inv } from '../body/constants';
import { reach } from '../body/reach';
import { rotate, wield } from '../body/wield';
import { add, basis, cross, dot, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, PARENT, axis, mul, slerp, solve, turn } from '../rig';
import type { Pose } from '../rig';
import { span } from '../gun/reload';
import { ease } from '../shape/ease';
import { BRACE, NOCK_BEND, YUMI } from './data/bow';
import {
  AIM_BEND,
  ARCHER,
  BEFORE,
  BEND,
  BOW_ELBOW,
  CHEEK,
  DRAW_ARM,
  DRAW_ELBOW,
  DRAW_PULL,
  DROP_RAISE,
  FROM_CHEEK,
  GRIP_DROP,
  HEAD_UP,
  LOCK,
  LOW,
  LOW_DOWN,
  LOW_TILT,
  LOW_ACROSS,
  NOCKING,
  OVERSHOOT,
  POLE,
  QUIVER,
  RAISED,
  REACH_DROP,
  TURNED,
  TURNED_HIPS,
  KNEE_AHEAD,
} from './data/pose';
import { ALONG, HOOK_DRAW } from './data/view';
import { kit } from '../classes/kit';

/** Where the bow is, and its axes [right, up, forward]. */
export interface Hold {
  at: Vec3;
  axes: [Vec3, Vec3, Vec3];
  /**
   * In the own first-person view (view.ts), the arrow drawn apart from the bow, thinner, where it
   * is (on the string or in the right hand), null with none; absent, the bow's own nocked arrow.
   */
  arrow?: Hold | null;
  /** In the own first-person view, the sight's bead in the bow's frame (view.ts SIGHT). */
  sight?: Vec3;
  /** In the own first-person view, how far the bow is drawn (0 to 1), when not the charge's own share. */
  draw?: number;
  /** In the own first-person view, how much larger than its own the bow is drawn (view.ts VIEW.size). */
  size?: number;
  /** Of an arrow drawn apart (`arrow`): how thick against its own, thinner seen from the eye. */
  width?: number;
}

/** An ease out that runs a little past 1 and comes back to it, at `x` 0 to 1 (an ease-out-back). */
export const settle = (x: number) => {
  const c = OVERSHOOT;
  const v = Math.min(Math.max(x, 0), 1) - 1;
  return 1 + (c + 1) * v ** 3 + c * v ** 2;
};

/**
 * `x` (0 to 1) gathering speed from rest, its speed 0 at 0 and 1 at 1: before settle(), whose own
 * start is at speed, a move leaves its stage smoothly (2026-12-10, the user: the own view's draw cycle
 * jerked at each stage's start).
 */
export const gather = (x: number) => {
  const u = Math.min(Math.max(x, 0), 1);
  return u * u * (2 - u);
};

/** The next arrow on its way to the string: `t` the nock's progress (0 to 1, 1 with none under way), `since` the seconds since the loose. */
export interface Nocking {
  t: number;
  since: number;
}

const at = (o: Vec3, ...terms: [Vec3, number][]): Vec3 =>
  terms.reduce<Vec3>((p, [v, k]) => add(p, v.map(c => c * k) as Vec3), o);

/** The axes of a weapon pointing along `fwd`, its up as near `up` as square to it. */
export const frameOf = (fwd: Vec3, up: Vec3): [Vec3, Vec3, Vec3] => {
  const f = unit(fwd);
  const u = unit(sub(up, f.map(v => v * dot(up, f)) as Vec3));
  return [cross(f, u), u, f];
};

/**
 * The trunk of `pose` turned by `angle` about the vertical, the head kept where `s0` had it: the
 * pelvis takes TURNED_HIPS of it over the planted feet (the knees turned with it),
 * the spine and the chest the rest (2026-12-09: the whole turn on the waist read a 63 degree twist,
 * past a man's 50).
 */
export const turned = (pose: Pose, s0: ReturnType<typeof solve>, angle: number) => {
  const hips = TURNED_HIPS * angle;
  const was = solve(pose);
  const spin = axis([0, 1, 0], -hips);
  pose.rot[J.PELVIS] = mul(spin, pose.rot[J.PELVIS]);
  // The feet stay planted and flat, the knees turned with the hips over them.
  for (const j of [J.THIGH_L, J.THIGH_R]) {
    const [hip, knee, foot] = [was.pos[j], was.pos[j + 1], was.pos[j + 2]];
    const ahead = turn(solve(pose).rot[J.PELVIS], [0, 0, -KNEE_AHEAD]);
    reach(pose, solve(pose), j, foot, add(turn(spin, sub(knee, mix(hip, foot, 0.5))), ahead));
    pose.rot[j + 2] = mul(inv(solve(pose).rot[j + 1]), was.rot[j + 2]);
  }
  for (const [j, k] of [
    [J.SPINE, TURNED[0]],
    [J.CHEST, TURNED[1]],
  ]) {
    const up = solve(pose).rot[PARENT[j]];
    pose.rot[j] = mul(inv(up), mul(axis([0, 1, 0], -k * (angle - hips)), mul(up, pose.rot[j])));
  }
  pose.rot[J.NECK] = mul(inv(solve(pose).rot[J.CHEST]), s0.rot[J.NECK]);
};

/**
 * The trunk of `pose` bent by `angle` about the world axis `side` (the look's right: forward and
 * down as he aims down), the spine and the chest sharing it, the head kept where `s0` had it: side-on,
 * the shoulders' line tips with the arrow's, as an archer bends at the waist to keep his T.
 */
export const bowed = (pose: Pose, s0: ReturnType<typeof solve>, side: Vec3, angle: number) => {
  for (const [j, k] of [
    [J.SPINE, TURNED[0]],
    [J.CHEST, TURNED[1]],
  ]) {
    const up = solve(pose).rot[PARENT[j]];
    pose.rot[j] = mul(inv(up), mul(axis(side, k * angle), mul(up, pose.rot[j])));
  }
  pose.rot[J.NECK] = mul(inv(solve(pose).rot[J.CHEST]), s0.rot[J.NECK]);
};

/**
 * The right collarbone of `q` lifted and drawn back `k` of DRAW_ARM's as the draw elbow comes up
 * level with the shoulder; the shoulder's new place.
 */
export const lifted = (q: Pose, k: number): Vec3 => {
  const sc = solve(q);
  const sh = sc.pos[J.ARM_R];
  if (k <= 0) {
    return sh;
  }
  const W: Vec3 = [0, 1, 0];
  const up = sc.rot[PARENT[J.CLAVICLE_R]];
  const c = sc.pos[J.CLAVICLE_R];
  const out = sub(sh, c);
  const w = mul(axis(W, -DRAW_ARM.back * k), axis(unit(cross(out, W)), DRAW_ARM.lift * k));
  q.rot[J.CLAVICLE_R] = mul(inv(up), mul(w, mul(up, q.rot[J.CLAVICLE_R])));
  return add(c, turn(w, out));
};

/**
 * The yumi raised `k` of the way (0 low in the left hand before his hip), drawn by `draw` (0 to 1),
 * the right hand on the string while an arrow is nocked: the arrow from his right cheek along the
 * look, the bow at arm's length. While the next arrow comes (`nk`, as in the own view, view.ts):
 * the bow drops a little and cants over, the trunk turns after the right hand as it reaches back to
 * the quiver at his right hip, brings the arrow up to the string by the grip and lays it there.
 */
export const archer = (
  from: Pose,
  s0: ReturnType<typeof solve>,
  yaw: number,
  pitch: number,
  k: number,
  draw: number,
  nocked: boolean,
  nk: Nocking = { t: 1, since: Infinity },
): { pose: Pose; hold: Hold } => {
  const pose = { ...from, rot: from.rot.slice() };
  const t = nocked ? 1 : nk.t;
  // Dropped and canted while the hand fetches the arrow, back as it nocks it.
  const N = NOCKING;
  const dn =
    t < 1
      ? ease(span(nk.since, N.drop[0], N.drop[1])) * (1 - ease(span(t, N.back[0], N.back[1])))
      : 0;
  const fetch = ease(span(t, N.fetch[0], N.fetch[1]));
  const bring = ease(span(t, N.bring[0], N.bring[1]));
  const lay = settle(span(t, N.lay[0], N.lay[1]));
  // How far back the right hand is reaching: the trunk turns and bends after it, the hips first.
  const reach = fetch * (1 - bring);
  k = ease(k) * (1 - DROP_RAISE * dn);
  turned(pose, s0, ARCHER.turn * k + ARCHER.back * reach);
  // Side-on, the trunk bends with the aim, as in the own view (AIM_BEND).
  bowed(pose, s0, basis(yaw, 0)[0], AIM_BEND * pitch * k);
  if (reach > 0) {
    // A little bend forward of the back as the hand goes down to the hip.
    const up = solve(pose).rot[PARENT[J.CHEST]];
    const side = basis(yaw, 0)[0];
    pose.rot[J.CHEST] = mul(inv(up), mul(axis(side, -BEND * reach), mul(up, pose.rot[J.CHEST])));
    pose.rot[J.NECK] = mul(inv(solve(pose).rot[J.CHEST]), s0.rot[J.NECK]);
  }
  const s = solve(pose);
  const [x, u, f] = basis(yaw, pitch);
  const [x0, , f0] = basis(yaw, 0);
  const W: Vec3 = [0, 1, 0];
  // Low: flat before his hips (the user, 2026-12-01), the top limb to his left, the arrow forward
  // and a little down, raised LOW_TILT toward his left shoulder (2026-12-09: held flat, the
  // bow hand was turned palm up past a man's range). Raised: upright at arm's length from the
  // cheek; canted over to his right while he nocks.
  const cheek = at(s.pos[J.HEAD], [u, CHEEK[0]], [x, CHEEK[1]]);
  const low = at(s.pos[J.PELVIS], [x0, LOW[0]], [f0, LOW[1]], [W, LOW[2]]);
  const grip = at(mix(low, at(cheek, [f, ARCHER.reach]), k), [W, -GRIP_DROP * dn]);
  const [bx, bu, bf] = frameOf(
    mix(at(f0, [W, -LOW_DOWN], [x0, -LOW_ACROSS]), f, k),
    at(mix(at(x0.map(v => -v) as Vec3, [W, LOW_TILT]), u, k), [x, ARCHER.cant * dn]),
  );
  // Raised, the bow arm locks nearly straight toward the mark, the shoulder after it (the user, 2026-12-06).
  // The fist leans along the grip as the arm does from the shoulder: the wrist straight.
  const lean = dot(unit(sub(grip, solve(pose).pos[J.ARM_L])), bu);
  wield(
    pose,
    solve(pose),
    J.ARM_L,
    grip,
    bu,
    at([0, 0, 0], [x0, BOW_ELBOW[0]], [W, BOW_ELBOW[1]]),
    undefined,
    undefined,
    [lean, Math.sqrt(1 - lean * lean)],
    false,
    k > 0.5,
    0,
    LOCK[0] + LOCK[1] * k,
  );
  // The nock, as far behind the grip as the draw pulls it (arms.ts yumi()).
  const back = YUMI.bend * (1 + NOCK_BEND * draw) + YUMI.pull * draw + BRACE;
  const nock = at(grip, [bf, -back], [bu, YUMI.nock]);
  const pole = at([0, 0, 0], [x0, POLE[0]], [f0, POLE[1]], [W, POLE[2] * k]);
  let arrow: Hold | undefined;
  // The hook on the string, as in the own view (view.ts DRAW, the user, 2026-12-09: the hand
  // gripped beside the arrow): the fingers on the forearm's line, the string across them in the
  // last joints' crease, the nock between the index above and the middle finger below. The
  // forearm comes from the elbow's way (DRAW_ELBOW), clear of his chest.
  const hook = (q: Pose) => {
    const elbow = at(
      nock,
      [x0, DRAW_ELBOW[0] * (1 - k)],
      [W, DRAW_ELBOW[1] * (1 - k)],
      [f0, DRAW_ELBOW[2] * (1 - k)],
      [bf, -DRAW_ELBOW[3] * k],
    );
    // Raised, the shoulder rises and draws back as the elbow comes up level with it (DRAW_ARM).
    const sh = lifted(q, k);
    // The hand canted about the arrow as the string comes back, the back of the hand turned up, the
    // more as he aims down (DRAW_ARM), late in the draw: canted early the wrist read bent 50 degrees
    // toward the little finger mid-draw (2026-12-09).
    const below = Math.max(0, -pitch);
    const roll = (DRAW_ARM.roll + DRAW_ARM.down * below) * k * draw ** 3;
    const g = rotate(bu, bf.map(v => -v * roll) as Vec3);
    // ALONG of the way onto the arrow's line, as in the own view.
    const fore = unit(mix(unit(sub(nock, elbow)), bf, ALONG));
    const lean = dot(fore, g);
    const hand = at(nock, [bu, -HOOK_DRAW.below]);
    // Raised, the forearm from the elbow's way (DRAW_ARM: under the shoulder on the string, out to
    // his right drawn), the wrist laying the hand along the arrow: along the arrow itself, the elbow
    // went up over the shoulder and the forearm read turned 170 degrees.
    const [ox, oy, oz] = at(mix(DRAW_ARM.from, DRAW_ARM.out, draw), [DRAW_ARM.ahead, below]);
    const way = at(
      sh,
      [x, ox * DRAW_ARM.upper],
      [u, oy * DRAW_ARM.upper],
      [f, oz * DRAW_ARM.upper],
    );
    const line = unit(mix(fore, unit(sub(hand, way)), k));
    wield(
      q,
      solve(q),
      J.ARM_R,
      hand,
      g,
      pole,
      fore,
      HOOK_DRAW.at,
      [lean, Math.sqrt(1 - lean * lean)],
      false,
      false,
      0,
      undefined,
      line,
    );
  };
  if (nocked) {
    hook(pose);
  } else if (t < 1) {
    // From the cheek where the loose left it, to the quiver at the right hip, up before the chest
    // with the arrow, onto the string; the arrow's head forward and up, then along the bow.
    const hip = at(s.pos[J.PELVIS], [x0, QUIVER[0]], [f0, QUIVER[1]], [W, QUIVER[2]]);
    const before = at(grip, [bf, BEFORE[0]], [W, BEFORE[1]]);
    const hand = mix(mix(mix(at(cheek, [f0, FROM_CHEEK]), hip, fetch), before, bring), nock, lay);
    wield(
      pose,
      solve(pose),
      J.ARM_R,
      hand,
      mix(at([0, 0, 0], [W, -1]), bu, bring),
      at(pole, [W, -REACH_DROP * reach]),
    );
    if (lay > 0) {
      // Laying the arrow on the string, the hand turns into the hook it draws with, so that the
      // nock does not snap the arm into it.
      const on = { ...pose, rot: pose.rot.slice() };
      hook(on);
      for (let j = J.ARM_R - 1; j <= J.ARM_R + 2; j++) {
        pose.rot[j] = slerp(pose.rot[j], on.rot[j], Math.min(1, lay));
      }
    }
    if (t > N.shows) {
      const [rx, , rz] = kit.ninja.rested(back);
      const laid = at([0, 0, 0], [bx, rx], [bf, -rz]);
      arrow = { at: hand, axes: frameOf(mix(at(f0, [W, HEAD_UP]), laid, bring), bu) };
    }
  }
  return { pose, hold: { at: grip, axes: [bx, bu, bf], ...(arrow ? { arrow } : {}) } };
};

/** The bow's raise for a charge of `charge` ticks and `aim` (Runner.aim): up as soon as he draws. */
export const raise = (aim: number, charge: number) => Math.max(aim, Math.min(1, charge / RAISED));

/**
 * The bow's draw (0 to 1, a little past it as it settles) for a charge of `charge` ticks, fractional
 * between ticks (eased.ts): the string's speed rises smoothly from rest over `take` of the charge,
 * holds steady to `steady`, falls smoothly to the anchor at `home`, then the hand goes `over` past
 * it and settles back by full charge, its speed never jumping (DRAW_PULL). Display only: the shot's
 * power is the charge's.
 */
export const drawn = (charge: number) => {
  const x = Math.min(1, Math.max(0, charge / CHARGE_TICKS));
  const { take: a, steady: b, home: e, over } = DRAW_PULL;
  // Distance under a smoothstep speed (3u^2 - 2u^3) from 0 to u: u^3 - u^4 / 2.
  const up = (u: number) => u ** 3 - u ** 4 / 2;
  const v = 1 / (a / 2 + (b - a) + (e - b) / 2);
  if (x < a) {
    return v * a * up(x / a);
  }
  if (x < b) {
    return v * (a / 2 + x - a);
  }
  if (x < e) {
    const u = (x - b) / (e - b);
    return v * (a / 2 + b - a + (e - b) * (u - up(u)));
  }
  const u = (x - e) / (1 - e);
  return 1 + over * 16 * u * u * (1 - u) * (1 - u);
};
