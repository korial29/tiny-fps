// Where the landing barges are drawn (docs/ASSAULT.md "The barges"): a function of the round's clock
// alone, as the shared carry (shared/assault bargeSpot()) is, so that the drawn deck runs under the
// bodies it carries on every screen. A wave's barge runs in on its lane, rolling a little on the
// swell (drawn only: within DECK_SLACK of the carried feet), grounds, drops its ramp, waits, raises
// it and backs off, turns out to sea and comes round to be the next wave but one: the barge of a
// lane is never seen to appear or vanish after the round's first wave. No DOM, no state.
import { RUN, WAVE } from '../../../shared/assault/data';
import type { BargeLane } from '../../../shared/assault/types';
import { TICK_HZ } from '../../../shared/constants/core';
import { TAU } from '../../../shared/physics/maths';
import { back, ease, span } from '../../shape/ease';
import {
  AWAY,
  BANK,
  BANK_MOST,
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
 * turn forward from upright, and whether it is running in (the wave's riders aboard).
 */
export interface BargePose {
  lane: number;
  at: [number, number, number];
  yaw: number;
  pitch: number;
  roll: number;
  ramp: number;
  running: boolean;
}

/** A keyframe of the way off (data.ts AWAY): seconds, along, across, heading, speed along and across. */
type Key = [number, number, number, number, number, number];

/** The ramp raised, and lowered on the sand. */
const UP = RAMP.lean;
const DOWN = Math.PI / 2 - RAMP.down;

/** The swell's roll and pitch at `s` seconds into the round on lane `k`. */
const swell = (s: number, k: number): [number, number] => [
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

/** The way off's keys on a lane `run` m long: AWAY, then the pose of the next wave but one setting out. */
const keysOf = (run: number): Key[] => [
  ...(AWAY as Key[]),
  [2 * WAVE - RUN, -run - PIVOT, 0, TAU, run / RUN, 0],
];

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
    // On past the last key at its speed: the next wave's run.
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

/** The ramp's turn `tau` seconds after the grounding: slammed down with a bounce, raised before the way off. */
const rampAt = (tau: number) =>
  UP + (DOWN - UP) * (back(span(tau, DROP[0], DROP[1]), 4) - ease(span(tau, RAISE[0], RAISE[1])));

/** A barge `tau` seconds after its grounding on lane `k`, `s` seconds into the round. */
const landed = (
  lane: BargeLane,
  k: number,
  keys: Key[],
  tau: number,
  s: number,
  run: number,
): BargePose => {
  const [a, c, psi] = away(keys, tau);
  // Its speed and turn, from a step either side: the trim and the lean into the turn.
  const [a0, c0, p0] = away(keys, tau - 0.05);
  const [a1, c1, p1] = away(keys, tau + 0.05);
  const v = Math.hypot(a1 - a0, c1 - c0) / 0.1;
  const turn = (p1 - p0) / 0.1;
  // On the sand the swell dies out, and comes back as it floats off.
  const free = ease(span(tau, keys[0][0], keys[0][0] + 1.5));
  const calm = Math.exp(-tau / SETTLE);
  const [roll, pitch] = swell(s, k);
  const jolt = JOLT * Math.sin((Math.PI * tau) / SETTLE) * calm;
  const lean = Math.max(-BANK_MOST, Math.min(BANK_MOST, BANK * turn * v));
  return {
    ...place(lane, a, c, psi, k),
    pitch: (pitch + TRIM) * Math.max(calm, free * Math.min(1, v / (run / RUN))) + jolt,
    roll: roll * Math.max(calm, free) + lean,
    ramp: rampAt(tau),
    running: false,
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
 * The barges drawn at the round's tick `t` (fractional): on each lane the wave's, running in or
 * grounded, and from the second wave on the last wave's on its way off. None before the round.
 */
export const barges = (lanes: readonly BargeLane[], t: number): BargePose[] => {
  if (!(t >= 0)) {
    return [];
  }
  const s = (t % (WAVE * TICK_HZ)) / TICK_HZ;
  const later = t >= WAVE * TICK_HZ;
  const round = t / TICK_HZ;
  return lanes.flatMap((lane, k) => {
    const run = Math.hypot(lane.to[0] - lane.from[0], lane.to[2] - lane.from[2]);
    const keys = keysOf(run);
    const out: BargePose[] = [];
    if (s < RUN) {
      const [roll, pitch] = swell(round, k);
      out.push({
        ...place(lane, -run * (1 - s / RUN) - PIVOT, 0, 0, k),
        pitch: pitch + TRIM,
        roll,
        ramp: UP,
        running: true,
      });
    } else {
      out.push(landed(lane, k, keys, s - RUN, round, run));
    }
    if (later) {
      out.push(landed(lane, k, keys, s + WAVE - RUN, round, run));
    }
    return out;
  });
};
