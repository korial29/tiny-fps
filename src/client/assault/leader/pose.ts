// The leader's whole body at any moment of the round (data.ts, gestures.ts): a pure function of its clock, so that it is the same on
// every screen, joined or not, and replays. Worked out in the barge's model frame (x to starboard, y up from the deck, z aft of
// the bow), where the deck and the rail stand still, then placed with the hull (placed()).
import { TICK_HZ } from '../../../shared/constants/core';
import { inv } from '../../body/constants';
import { FIST, ik, shrug } from '../../body/reach';
import { seat, wield } from '../../body/wield';
import { through } from '../../caves/cast/track';
import type { Key } from '../../caves/cast/track';
import { frame, kneePole, limb, perp, roll as onto } from '../../gait/maths';
import { add, mix, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { drift, jolting } from '../../ready/life';
import { JOINT as J, REST, axis, mul, rest, solve, turn } from '../../rig';
import type { Pose, Quat } from '../../rig';
import { ease, span } from '../../shape/ease';
import type { Leader } from '../../voice/leader/chief';
import { swell } from '../barge/motion';
import {
  SHOUT,
  DUCK,
  FACING,
  GROUNDS,
  HOLD,
  LAGS,
  PLACE,
  RIDE,
  SIDES,
  SLAPS,
  STANCE,
  STEP,
  STEPS,
  WHO,
} from './data';
import { GESTURES, LANDS } from './gestures';
import { beating, leftOf, sayAt, shouted, strongAt, timed } from './score';

const RAD = Math.PI / 180;
const Y: Vec3 = [0, 1, 0];

/** A shell in the water by the barge: the round's tick it bursts at, and the side of the hull, 1 starboard, -1 port. */
export interface Burst {
  tick: number;
  side: 1 | -1;
}

/** What his pose is worked out from. */
export interface Moment {
  faction: Leader;
  lane: number;
  /** The round's tick, fractional. */
  t: number;
  /** The tick his first word is said at; none while he says nothing. */
  from?: number;
  /** The tick he was cut short at. */
  cut?: number;
  /** The bursts near the hull (the approach's, once it tells them). */
  bursts?: readonly Burst[];
}

/** His own joints where his body is not the rig's (the Hunter's hunterPose()). */
export type Own = (s: ReturnType<typeof solve>, q: Pose) => Vec3[];

/** The side of the hull he stands on, 1 starboard. */
export const sideOf = (lane: number): number => SIDES[lane] ?? 1;

/** `i` places of a row of keys. */
const [HIPS, SPINE, CHEST, BOW, LEAN, LOOK, UP, DX, DY, DF] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/** His words' keys at the moment `m`, `lag` seconds late, then the landing's. */
const played = (m: Moment, words: readonly Key[], lands: readonly Key[], lag: number) => {
  const s = m.t / TICK_HZ - lag;
  const at = lands[0][0];
  // Before his words, or without any, he stands as their first key has him.
  const keys = timed(words, m.faction);
  const left = leftOf(m);
  const own = through(keys, sayAt(m) - lag).map(
    (v, i) => keys[0][i + 1] + (v - keys[0][i + 1]) * left,
  );
  const w = ease(span(s, at - 0.45, at));
  const on = through(lands, s);
  return own.map((v, i) => v + (on[i] - v) * w);
};

/** What each step turns his hips by, degrees: half the way of the pair it belongs to. */
const TURNS = STEPS.map(
  ([, , , to], i) => (to - (STEPS[i - (i % 2) - 1]?.[3] ?? FACING.troops)) / 2,
);
/** The facing of his hips at `s`, which go with the feet. */
const facingAt = (s: number): number =>
  STEPS.reduce(
    (yaw, [, a, b], i) => yaw + TURNS[i] * ease(span(s, a - 0.12, b + 0.1)),
    FACING.troops as number,
  );

/** A burst's flinch at `t`: how far down he is, 0 to 1, and the side it came from, by its own size. */
const flinchAt = (t: number, bursts: readonly Burst[]): [number, number] => {
  let [w, side] = [0, 0];
  for (const b of bursts) {
    const s = (t - b.tick) / TICK_HZ;
    const k = s <= 0 ? 0 : ease(s / DUCK.down) * (1 - ease(span(s, DUCK.down * 1.4, DUCK.up)));
    if (k > w) {
      [w, side] = [k, b.side];
    }
  }
  return [w, side];
};

/** How much of the swell is under the hull at `s`: none aground (barge/motion.ts landed()). */
const afloat = (s: number): number => (s < GROUNDS ? 1 : Math.exp(-(s - GROUNDS) / 0.32));

/** The pose of him at `m`, in the barge's model frame, and how closed his hands are, left and right. */
export const leading = (
  m: Moment,
  own?: Own,
): { pose: Pose; curls: [number, number]; free: number } => {
  const { faction, lane, t, bursts = [] } = m;
  const { build, id } = WHO[faction];
  const sd = sideOf(lane);
  const s = t / TICK_HZ;
  const seed = 900 - id + 17 * lane;
  const g = GESTURES[faction];
  const row = (lag: number) => played(m, g.body, LANDS.body, lag);
  const [now, spine, chest] = [row(0), row(LAGS.spine), row(LAGS.chest)];
  /** Drift over everything, slow, each its own. */
  const d = (n: number, by: number, hz: number) => by * drift(s, seed + 7 * n, hz);
  const calm = afloat(s);
  const say = sayAt(m);
  const left = leftOf(m);
  /** A breath, then the shout, as each part of him comes to it. */
  const temper = SHOUT.by[faction] * left;
  const voice = (part: keyof typeof SHOUT.in & keyof typeof SHOUT.out, lag: number): number => {
    const { breath, shout } = shouted(say - lag, faction);
    return temper * (SHOUT.in[part] * breath + SHOUT.out[part] * shout);
  };
  const beat = temper * beating(say - 0.03, g.beats, faction);
  const slap = jolting(s, seed + 3, SLAPS) * (0.35 + 0.65 * calm);
  const [duck, from1] = flinchAt(t, bursts);
  /** Away from the burst, to his free side when it is on his rail's. */
  const away = duck * (from1 * sd || 0);

  // The hull leans under him: he stays up over his feet, late.
  const lean = (lag: number) => swell(s - lag, lane).map(v => v * calm);
  const yaw0 = facingAt(s);
  const yaw = yaw0 + now[HIPS] + d(0, 2.6, 0.31);
  const q = rest([sd * PLACE.across, 0, PLACE.back], sd * yaw * RAD, build);
  /** A turn: toward his rail hand, bowed ahead, to his free side, degrees. */
  const bent = (turned: number, bow: number, side: number): Quat =>
    mul(
      axis(Y, sd * turned * RAD),
      mul(axis([0, 0, 1], -sd * side * RAD), axis([1, 0, 0], -bow * RAD)),
    );
  /** The hull's lean taken back, in his own frame. */
  const upright = (share: number, lag: number, face: number): Quat => {
    const [r, p] = lean(lag);
    const a = sd * face * RAD;
    const [c, n] = [Math.cos(a), Math.sin(a)];
    // Rolled to starboard about the bow's way, pitched up about the starboard's.
    const [bx, bz] = [-share * p, share * r];
    return mul(axis([1, 0, 0], bx * c - bz * n), axis([0, 0, 1], bx * n + bz * c));
  };
  const breath = Math.sin(1.63 * s + 0.4 * Math.sin(0.37 * s) + lane);
  q.rot[J.PELVIS] = mul(
    upright(RIDE.hips, RIDE.lag, yaw),
    bent(
      0,
      0.22 * now[BOW] +
        temper * SHOUT.out.hips * shouted(say, faction).shout +
        d(1, 1.8, 0.43) +
        2.5 * slap,
      0.3 * now[LEAN] - HOLD.leans + d(2, 2.2, 0.27),
    ),
  );
  q.rot[J.SPINE] = mul(
    upright(RIDE.spine, RIDE.lag + 0.09, yaw),
    bent(
      spine[SPINE] + d(3, 1.9, 0.37),
      0.42 * spine[BOW] +
        voice('spine', 0.05) +
        d(4, 1.6, 0.52) +
        0.55 * DUCK.bow * duck +
        1.6 * slap,
      0.4 * spine[LEAN] + d(5, 1.5, 0.33) + 0.4 * DUCK.away * away,
    ),
  );
  q.rot[J.CHEST] = mul(
    upright(RIDE.chest, RIDE.lag + 0.17, yaw),
    bent(
      chest[CHEST] + d(6, 1.7, 0.41),
      0.36 * chest[BOW] +
        voice('chest', 0.1) +
        SHOUT.beat.chest * beat +
        d(7, 1.4, 0.47) -
        0.9 * breath +
        0.45 * DUCK.bow * duck,
      0.3 * chest[LEAN] + d(8, 1.3, 0.38) + 0.6 * DUCK.away * away,
    ),
  );
  // His weight: to the hull's low side, on a leg then the other, down in his knees.
  const [rolled] = lean(RIDE.lag * 0.6);
  const [cy, sy] = [Math.cos(sd * yaw * RAD), Math.sin(sd * yaw * RAD)];
  const low = -RIDE.shift * rolled;
  q.hips = [
    sd * (now[DX] + d(9, 0.016, 0.23)) + low * cy + 0.02 * away * sd,
    now[DY] - HOLD.sinks + d(10, 0.006, 0.6) - 0.022 * slap - DUCK.hips * duck,
    -(now[DF] + voice('on', 0) + d(11, 0.012, 0.29)) + low * sy,
  ];

  planted(q, s, sd, yaw);

  // His eyes: where the keys say, the neck first, the head after; its beats are speech.ts's.
  const [neck, head] = [row(LAGS.neck), row(LAGS.head)];
  const body = solve(q);
  const gaze = (r: number[], n: number): Quat =>
    mul(
      axis(Y, sd * (r[LOOK] + d(12 + n, 3.4, 0.36 + 0.1 * n)) * RAD + (n ? 0.1 * away * sd : 0)),
      mul(
        axis(
          [1, 0, 0],
          (r[UP] +
            voice('chin', 0.06 + 0.05 * n) +
            n * SHOUT.beat.chin * beat +
            d(14 + n, 1.9, 0.44 + 0.13 * n) -
            DUCK.chin * duck) *
            RAD,
        ),
        axis([0, 0, 1], (d(16 + n, 2.3, 0.29 + 0.08 * n) - 3 * away) * RAD),
      ),
    );
  const nape = mul(inv(body.rot[J.CHEST]), gaze(neck, 0));
  const share = 0.44;
  q.rot[J.NECK] = shareOf(nape, share);
  q.rot[J.HEAD] = mul(inv(mul(body.rot[J.CHEST], q.rot[J.NECK])), gaze(head, 1));

  // His shoulders up at a burst.
  for (const [j, k] of [
    [J.CLAVICLE_L, -1],
    [J.CLAVICLE_R, 1],
  ] as const) {
    const up =
      DUCK.shrug * duck +
      voice('shoulders', k > 0 ? 0.04 : 0.09) +
      1.6 * breath +
      d(k > 0 ? 18 : 19, 1.4, 0.4);
    q.rot[j] = mul(axis(Y, d(k > 0 ? 20 : 21, 1.6, 0.35) * RAD), axis([0, 0, 1], k * up * RAD));
  }

  // The hands. The right does the strong gesture whichever it is (the Krigare's blades are on it).
  const [railJ, freeJ] = sd > 0 ? [J.ARM_L, J.ARM_R] : [J.ARM_R, J.ARM_L];
  const late = say - LAGS.hand;
  const { strong } = g;
  const [lets, back] = strong ? [strong.from, strong.to].map(at => strongAt(at, faction)) : [0, 0];
  const w = strong
    ? ease(span(say, lets, lets + 0.4)) * (1 - ease(span(say, back, back + 0.55))) * left
    : 0;
  const swapped = !!strong && sd < 0;
  let keys = played(m, g.hand, LANDS.hand, LAGS.hand);
  if (strong && !swapped && w > 0) {
    keys = keys.map((v, i) => v + (through(timed(strong.hand, faction), late)[i] - v) * w);
  }
  const loose = (n: number): number[] => [
    d(n, 0.02, 0.63) + 0.012 * slap,
    d(n + 1, 0.018, 0.71) + 0.05 * duck,
    d(n + 2, 0.02, 0.57) + 0.05 * duck,
    d(n + 3, 9, 0.83),
    d(n + 4, 6, 0.42),
    d(n + 5, 0.05, 0.6),
  ];
  const sum = (a: readonly number[], b: readonly number[]) => a.map((v, i) => v + b[i]);
  const curls: [number, number] = [0, 0];
  const at = (j: number) => (j === J.ARM_L ? 0 : 1);
  const freed = sum(keys, loose(30));
  waved(q, freeJ, freed);
  curls[at(freeJ)] = Math.min(Math.max(freed[5], 0), 1);
  // On the rail; its grip shifts as he turns and tightens as he braces.
  const moved = STEPS.reduce(
    (k, [, a, b]) => Math.max(k, Math.sin(Math.PI * span(s, a, b + 0.12))),
    0,
  );
  const grip: Vec3 = [
    sd * PLACE.rail.x,
    PLACE.rail.y,
    PLACE.rail.z + 0.05 * ease(span(s, 12.3, 13.2)) + d(24, 0.006, 0.12),
  ];
  if (!swapped || w < 1) {
    held(q, railJ, grip, span(yaw0, FACING.troops, FACING.ramp) + d(26, 0.2, 0.83), own);
  }
  // The forearm rolls a little under the skin while the hand keeps its grip.
  const along = unit(REST[railJ + 2]);
  const rolls = d(27, 8, 0.71) * RAD;
  q.rot[railJ + 1] = mul(q.rot[railJ + 1], axis(along, rolls));
  q.rot[railJ + 2] = mul(axis(along, -rolls), q.rot[railJ + 2]);
  curls[at(railJ)] = 0.94 - 0.12 * moved + 0.05 * ease(span(s, 13.2, 14.4)) + d(25, 0.02, 0.5);
  if (swapped && w > 0) {
    const on = q.rot.slice(railJ - 1, railJ + 3);
    const k = sum(through(timed(strong.hand, faction), late), loose(40));
    q.rot[railJ - 1] = axis(Y, 0);
    // From the rail to its gesture in the open, over its side; the hand opens off the rail joint by joint.
    waved(q, railJ, k, add(grip, [0, 0.1, 0]), w);
    const off = ease(span(w, 0, 0.8));
    on.forEach((o, i) => {
      q.rot[railJ - 1 + i] = between(o, q.rot[railJ - 1 + i], off);
    });
    curls[at(railJ)] += (Math.min(k[5], 1) - curls[at(railJ)]) * w;
  }
  return { pose: q, curls, free: freeJ };
};

/** A share of the turn `q` from none. */
const shareOf = (q: Quat, k: number): Quat => between([0, 0, 0, 1], q, k);
/** From `a` to `b`, `t` of the way, the short way round. */
const between = (a: Quat, b: Quat, t: number): Quat => {
  const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1;
  const r = a.map((v, i) => v * (1 - t) + s * b[i] * t) as Quat;
  const n = Math.hypot(...r);
  return r.map(v => v / n) as Quat;
};

/** Where a foot stands for the facing `yaw` (degrees), and the way its toes point, radians, in the model's frame. */
const footFor = (foot: 'rail' | 'free', yaw: number, sd: number): [Vec3, number] => {
  const { out, ahead, toes } = STANCE[foot];
  const a = sd * yaw * RAD;
  const [c, n] = [Math.cos(a), Math.sin(a)];
  // His right as he faces, and ahead.
  const r = sd * (foot === 'free' ? out : -out);
  return [
    [sd * PLACE.across + r * c - ahead * n, 0.06, PLACE.back - r * n - ahead * c],
    a + sd * (foot === 'free' ? -toes : toes) * RAD,
  ];
};

/** His legs under the hips of `q` at `s` seconds, each foot flat where it was put down, or on its way. */
const planted = (q: Pose, s: number, sd: number, yaw: number): void => {
  const at = solve(q);
  const across = turn(at.rot[J.PELVIS], [1, 0, 0]);
  for (const [foot, thigh, n] of [
    ['rail', sd > 0 ? J.THIGH_L : J.THIGH_R, sd > 0 ? -1 : 1],
    ['free', sd > 0 ? J.THIGH_R : J.THIGH_L, sd > 0 ? 1 : -1],
  ] as const) {
    let [to, fy] = footFor(foot, FACING.troops, sd);
    let tip = 0;
    for (const [which, a, b, face] of STEPS) {
      if (which !== foot || s <= a) {
        continue;
      }
      const u = ease(span(s, a, b));
      const [next, ny] = footFor(foot, face, sd);
      const k = Math.sin(Math.PI * u);
      to = add(mix(to, next, u), [0, STEP.up * k, 0]);
      fy += (ny - fy) * u;
      // Off on its ball, down on its heel.
      tip = STEP.toes * RAD * Math.sin(2 * Math.PI * u) * -1;
    }
    // The knees are never still under him, and the heel of the free foot eases as his weight leaves it.
    const [knee, heel] = [7 * drift(s, 81 + n, 0.61) * RAD, foot === 'free' ? 5 : 2.5];
    tip -= heel * Math.max(0, 0.5 + drift(s, 91 + n, 0.55)) * RAD;
    const [on, up] = onto(tip);
    const nose: Vec3 = [-Math.sin(fy), 0, -Math.cos(fy)];
    const ankle: Vec3 = [to[0] + nose[0] * on, to[1] + up, to[2] + nose[2] * on];
    const hip = at.pos[thigh];
    const [a, b] = limb(
      hip,
      ankle,
      turn(axis(Y, knee), kneePole(across, sd * yaw * RAD, fy, n, hip, ankle)),
    );
    q.rot[thigh] = mul(inv(at.rot[J.PELVIS]), a);
    q.rot[thigh + 1] = mul(inv(a), b);
    q.rot[thigh + 2] = mul(inv(b), mul(axis(Y, fy), axis([1, 0, 0], tip)));
    // The toes give under his weight as it moves.
    q.rot[thigh + 3] = axis(
      [1, 0, 0],
      Math.max(-tip, 0) + (1.6 + 1.6 * drift(s, 71 + n, 0.7)) * RAD,
    );
  }
};

/** The hand of the arm `j` where the keys `k` of gestures.ts have it, `w` of the way there from the place `out`. */
const waved = (q: Pose, j: number, k: readonly number[], out?: Vec3, w = 1): void => {
  const n = j === J.ARM_L ? -1 : 1;
  let s = solve(q);
  // The chest's facing, level.
  const f = turn(s.rot[J.CHEST], [0, 0, -1]);
  const a = Math.atan2(-f[0], -f[2]);
  const [c, sn] = [Math.cos(a), Math.sin(a)];
  const way = (o: number, u: number, h: number): Vec3 => [
    n * o * c - h * sn,
    u,
    -n * o * sn - h * c,
  ];
  const there = add(s.pos[J.CHEST], way(k[0], k[1], k[2]));
  const to = out ? mix(out, there, w) : there;
  shrug(q, s, j, to);
  s = solve(q);
  const root = s.pos[j];
  const [l1, l2] = [j, j + 1].map(i => Math.hypot(...sub(s.pos[i + 1], s.pos[i])));
  // The elbow down and out, further out and back as the hand rises.
  const high = Math.max(k[1], 0);
  const pole = way(0.55 + 0.9 * high, -1, -0.55 - 0.3 * high);
  const [e, end] = ik(root, to, pole, l1, l2, undefined, 0.985);
  const fore = unit(sub(end, e));
  // The back of the hand: up with the palm down, out with it inward, down with it up.
  const p = k[4] * RAD;
  const back = add(
    mix([0, 0, 0], way(0, 0.96, -0.45 * fore[1]), Math.cos(p)),
    mix([0, 0, 0], way(1, 0, 0.25), Math.sin(p)),
  );
  const flat = unit(perp(back, fore));
  const b = k[3] * RAD;
  const fingers = add(mix([0, 0, 0], fore, Math.cos(b)), mix([0, 0, 0], flat, Math.sin(b)));
  const x = unit(perp(back, fingers));
  const hand = frame(mix([0, 0, 0], x, n), fingers);
  seat(q, s.rot[j - 1], j, root, e, end, pole, hand);
};

/** The hand of the arm `j` closed on the rail at `at`, his own hand where he has his own joints. */
const held = (q: Pose, j: number, at: Vec3, turned: number, own?: Own): void => {
  const n = j === J.ARM_L ? -1 : 1;
  const s0 = solve(q);
  const f = turn(s0.rot[J.CHEST], [0, 0, -1]);
  const a = Math.atan2(-f[0], -f[2]);
  // The elbow out and behind him; the thumb toward the bow, the palm against the rail from inboard.
  const [out, up, behind] = HOLD.pole;
  const pole: Vec3 = [
    n * Math.cos(a) * out + behind * Math.sin(a),
    up,
    behind * Math.cos(a) - n * Math.sin(a) * out,
  ];
  const g: Vec3 = [0, 0, -1];
  const lies = HOLD.lies[0] + (HOLD.lies[1] - HOLD.lies[0]) * turned;
  let to = at;
  const was = q.rot.slice(j - 1, j + 3);
  for (let i = 0; i < (own ? 5 : 1); i++) {
    was.forEach((r, k) => (q.rot[j - 1 + k] = r));
    wield(
      q,
      solve(q),
      j,
      to,
      g,
      pole,
      undefined,
      undefined,
      [Math.sin(lies), Math.cos(lies)],
      false,
      true,
    );
    if (own) {
      const s = solve(q);
      const hand = own(s, q)[j + 2];
      // Where the grip of his own hand is, and what it misses the rail by.
      const palm = add(hand, turn(s.rot[j + 2], [n * -FIST[1], -FIST[0] * 1.1, 0]));
      to = add(to, sub(at, palm));
    }
  }
};

/** The pose `q` of the model's frame as the hull has it: `at` a point's place in the world, `hull` the frame's turn. */
export const placed = (q: Pose, at: (p: Vec3) => Vec3, hull: Quat): Pose => {
  const whole = mul(hull, axis(Y, q.yaw));
  const nose = turn(whole, [0, 0, -1]);
  const yaw = Math.atan2(-nose[0], -nose[2]);
  const off = mul(inv(axis(Y, yaw)), whole);
  // The pelvis from the feet, turned with the hull.
  const hips = turn(off, add(REST[0], q.hips));
  return {
    ...q,
    at: at(q.at),
    yaw,
    hips: sub(hips, REST[0]),
    rot: q.rot.map((v, j) => (j ? v : mul(off, v))),
  };
};
