// The leader's whole body at any moment of the round (data.ts, gestures.ts): a pure function of its clock, so that it is the same on
// every screen, joined or not, and replays. Worked out in the barge's model frame (x to starboard, y up from the deck, z aft of
// the bow), where the deck and the rail stand still, then placed with the hull (placed()).
import { TICK_HZ } from '../../../shared/constants/core';
import { inv } from '../../body/constants';
import { through } from '../../caves/cast/track';
import type { Key } from '../../caves/cast/track';
import { add, sub, unit } from '../../mesh';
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
  STEPS,
  WHO,
} from './data';
import { planted } from './feet';
import { GESTURES, LANDS } from './gestures';
import { between, held, shareOf, waved } from './hands';
import type { Own } from './hands';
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
