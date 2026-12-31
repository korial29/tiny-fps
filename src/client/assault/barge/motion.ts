// Where the landing barges are drawn (docs/ASSAULT.md "The barges"): from the round's clock
// and each lane's times (shared/assault/lanes.ts), as the shared carry (shared/assault/barge.ts) is, so
// that the drawn deck runs under the bodies it carries on every screen. A wave's barge runs in on its lane, rolling a little on the
// swell (drawn only: within DECK_SLACK of the carried feet), grounds, drops its ramp, waits for
// its last rider to get off, raises it and backs off, turns out to sea and is gone out there. One
// that someone waits for (LaneState.next) is seen coming before it sets out. No DOM, no state.
import { LEAD_TICKS } from '../../../shared/assault';
import { LEAD, RUN } from '../../../shared/assault/data';
import { OFF } from '../../../shared/assault/hull';
import { usualLanes } from '../../../shared/assault/lanes';
import type { LaneState } from '../../../shared/assault/lanes';
import type { BargeLane } from '../../../shared/assault/types';
import { TICK_HZ } from '../../../shared/constants/core';
import { TAU } from '../../../shared/physics/maths';
import { burstsOf, rock } from '../approach/schedule';
import { back, ease, span } from '../../shape/ease';
import {
  AWAY,
  BANK,
  BANK_MOST,
  COMING,
  DROP,
  JOLT,
  PITCH,
  PITCH_T,
  PIVOT,
  RAISE,
  RAMP,
  ROLL,
  ROLL_T,
  SETTLE,
  TRIM,
} from './data';

/**
 * A barge as drawn: its turning point (PIVOT m behind the bow on the deck's line) in the world,
 * its heading, pitch (bow up) and roll (to the right) as mesh.ts basis() takes them, the ramp's
 * turn forward from upright, whether it is running in (the wave's riders aboard), the seconds since
 * it grounded (negative: before; unknown but long past for the barge before) and since it backed
 * off (negative: before; -Infinity while no one knows when), the round's tick it set out, and its
 * place on its lane: 0 the last to set out, 1 the one before it, 2 the one to come.
 */
export interface BargePose {
  lane: number;
  at: [number, number, number];
  yaw: number;
  pitch: number;
  roll: number;
  ramp: number;
  running: boolean;
  since: number;
  out: number;
  start: number;
  nth: 0 | 1 | 2;
}

/** A keyframe of the way off (data.ts AWAY): seconds, along, across, heading, speed along and across. */
type Key = [number, number, number, number, number, number];

/** The ramp raised, and lowered on the sand. */
const UP = RAMP.lean;
const DOWN = Math.PI / 2 - RAMP.down;

/** The swell's roll and pitch at `s` seconds into the round on lane `k`. */
export const swell = (s: number, k: number): [number, number] => [
  ROLL * Math.sin((TAU * s) / ROLL_T + 1.9 * k),
  PITCH * Math.sin((TAU * s) / PITCH_T + 0.7 * k),
];

/** Cubic Hermite between `a` and `b` (values and rates) over `d` seconds at `u` in [0, 1]. */
const hermite = (a: number, ra: number, b: number, rb: number, d: number, u: number) => {
  const [u2, u3] = [u * u, u * u * u];
  return (
    (2 * u3 - 3 * u2 + 1) * a +
    (u3 - 2 * u2 + u) * d * ra +
    (-2 * u3 + 3 * u2) * b +
    (u3 - u2) * d * rb
  );
};

const KEYS = AWAY as Key[];
/** Seconds after its grounding, had it backed off at once, from which a barge is out of sight. */
const GONE = KEYS[KEYS.length - 1][0];

/** The heading's rate at key `i`: from its neighbours, none at the ends nor where it holds a heading. */
const rate = (keys: Key[], i: number) =>
  i <= 0 || i >= keys.length - 1 || keys[i][3] == keys[i - 1][3] || keys[i][3] == keys[i + 1][3]
    ? 0
    : (keys[i + 1][3] - keys[i - 1][3]) / (keys[i + 1][0] - keys[i - 1][0]);

/** The turning point and heading on the way off, `tau` seconds after the grounding: [along, across, heading]. */
export const away = (keys: Key[], tau: number): [number, number, number] => {
  if (tau <= keys[0][0]) {
    return [keys[0][1], keys[0][2], keys[0][3]];
  }
  const end = keys[keys.length - 1];
  if (tau >= end[0]) {
    // On past the last key at its speed.
    return [end[1] + end[4] * (tau - end[0]), end[2] + end[5] * (tau - end[0]), end[3]];
  }
  let i = 0;
  while (i < keys.length - 2 && tau > keys[i + 1][0]) {
    i++;
  }
  const [a, b] = [keys[i], keys[i + 1]];
  const d = b[0] - a[0];
  const u = Math.min(1, (tau - a[0]) / d);
  return [
    hermite(a[1], a[4], b[1], b[4], d, u),
    hermite(a[2], a[5], b[2], b[5], d, u),
    hermite(a[3], rate(keys, i), b[3], rate(keys, i + 1), d, u),
  ];
};

/** The ramp's turn `since` the grounding: slammed down with a bounce, raised before the way off (`tau`, as away() counts). */
const rampAt = (since: number, tau: number) =>
  UP + (DOWN - UP) * (back(span(since, DROP[0], DROP[1]), 4) - ease(span(tau, RAISE[0], RAISE[1])));

/**
 * A barge `since` seconds after its grounding on lane `k`, `out` seconds after it backed off (OFF
 * seconds into the keys), `s` seconds into the round.
 */
const landed = (
  lane: BargeLane,
  k: number,
  since: number,
  out: number,
  s: number,
  run: number,
): Omit<BargePose, 'start' | 'nth'> => {
  const [tau, keys] = [OFF + out, KEYS];
  const [a, c, psi] = away(keys, tau);
  // Its speed and turn, from a step either side: the trim and the lean into the turn.
  const [a0, c0, p0] = away(keys, tau - 0.05);
  const [a1, c1, p1] = away(keys, tau + 0.05);
  const v = Math.hypot(a1 - a0, c1 - c0) / 0.1;
  const turn = (p1 - p0) / 0.1;
  // On the sand the swell dies out, and comes back as it floats off.
  const free = ease(span(tau, keys[0][0], keys[0][0] + 1.5));
  const calm = Math.exp(-since / SETTLE);
  const [roll, pitch] = swell(s, k);
  const jolt = JOLT * Math.sin((Math.PI * since) / SETTLE) * calm;
  const lean = Math.max(-BANK_MOST, Math.min(BANK_MOST, BANK * turn * v));
  return {
    ...place(lane, a, c, psi, k),
    pitch: (pitch + TRIM) * Math.max(calm, free * Math.min(1, v / (run / RUN))) + jolt,
    roll: roll * Math.max(calm, free) + lean,
    ramp: rampAt(since, tau),
    running: false,
    since,
    out,
  };
};

/** The world place and heading of a point `a` along lane `k` from its end, `c` to its right, heading `psi` to the right of it. */
const place = (lane: BargeLane, a: number, c: number, psi: number, k: number) => {
  const [from, to] = [lane.from, lane.to];
  const d = Math.hypot(to[0] - from[0], to[2] - from[2]) || 1;
  const [hx, hz] = [(to[0] - from[0]) / d, (to[2] - from[2]) / d];
  // The right of the heading (hx, hz) is (-hz, hx), as the carry has it.
  const [rx, rz] = [-hz, hx];
  const [dx, dz] = [
    hx * Math.cos(psi) + rx * Math.sin(psi),
    hz * Math.cos(psi) + rz * Math.sin(psi),
  ];
  return {
    lane: k,
    at: [to[0] + hx * a + rx * c, to[1], to[2] + hz * a + rz * c] as [number, number, number],
    yaw: Math.atan2(-dx, -dz),
  };
};

/**
 * The barges drawn at the round's tick `t` (fractional) with each lane's `times` (the usual waves by
 * default): on each lane the last to set out, running in, aground or on its way off, the one before
 * it on its way off, until it is gone, and the one to come. None before the round. `holder` holds the
 * hill: the shells of its round knock the first barges (approach/schedule.ts).
 */
export const barges = (
  lanes: readonly BargeLane[],
  t: number,
  times: readonly LaneState[] = usualLanes(lanes.length, t),
  holder?: number,
): BargePose[] => {
  if (!(t >= 0)) {
    return [];
  }
  const round = t / TICK_HZ;
  return lanes.flatMap((lane, k) => {
    const { start, off, was, next } = times[k] ?? { start: Infinity, off: 0, was: 0 };
    const run = Math.hypot(lane.to[0] - lane.from[0], lane.to[2] - lane.from[2]);
    const out: BargePose[] = [];
    const s = (t - start) / TICK_HZ;
    const seen = (gone: number) => OFF + gone < GONE;
    /** The barge `s` s after it set out (negative: before), on its way in. */
    const inward = (s: number, start: number, nth: 0 | 2) => {
      const [roll, pitch] = swell(round, k);
      const [knock, heave, left] = rock(burstsOf(lanes, k, nth ? undefined : times[k], holder), t);
      const at = place(lane, -run * (1 - s / RUN) - PIVOT, 0, 0, k);
      at.at[1] += heave;
      out.push({
        ...at,
        pitch: pitch * left + TRIM,
        roll: roll * left + knock,
        ramp: UP,
        running: true,
        since: s - RUN,
        out: -Infinity,
        start,
        nth,
      });
    };
    // The round's first are at sea since its start.
    if (s >= (start === LEAD_TICKS ? -LEAD : 0) && s < RUN) {
      inward(s, start, 0);
    } else if (s >= RUN) {
      const gone = off ? (t - off) / TICK_HZ : -Infinity;
      if (seen(gone)) {
        out.push({ ...landed(lane, k, s - RUN, gone, round, run), start, nth: 0 });
      }
    }
    if (was) {
      const gone = (t - was) / TICK_HZ;
      if (seen(gone)) {
        out.push({
          ...landed(lane, k, Math.max(OFF, OFF + gone), gone, round, run),
          start: -1,
          nth: 1,
        });
      }
    }
    if (next !== undefined && t < next && t >= next - COMING * TICK_HZ) {
      inward((t - next) / TICK_HZ, next, 2);
    }
    return out;
  });
};
