// Test helper for Seraphfall's passages: a runner put on the map and driven tick by tick through
// the real physics (test/pilot.ts), where a test sweeps a timing that a route's leg fixes.
import { Sim } from '../../../test/pilot';
import { FALL_SAFE } from '../constants/health';
import { EV, KEY, MODE } from '../types';
import type { PlayerState } from '../types';
import { build } from '../world';
import { SERAPH } from './level';

export const world = build(SERAPH);
export const { FORWARD, BACK, JUMP, SPRINT, DASH, CROUCH } = KEY;
export const RUN = FORWARD | SPRINT;

/** A runner standing still at (x, y, z), red's unless `team`. */
export const stand = (x: number, y: number, z: number, yaw = 0): Sim =>
  Sim.at(world).put(x, y, z, yaw);

/**
 * Drives the runner with the keys `keys` gives each tick (it may keep count in a closure) until
 * `done` holds or `max` ticks went by. Returns the ticks taken, -1 when `max` ran out.
 */
export const drive = (
  s: Sim,
  keys: (p: PlayerState, k: number) => number,
  yaw: number | ((p: PlayerState, k: number) => number),
  done: (p: PlayerState, k: number) => boolean,
  max = 600,
): number => {
  for (let k = 0; k < max; k++) {
    if (done(s.p, k)) {
      return k;
    }
    s.step(keys(s.p, k), typeof yaw === 'number' ? yaw : yaw(s.p, k));
  }
  return -1;
};

/** A press of JUMP on the first tick a condition holds since it last did not: a key down, not a hold. */
export const press = (when: (p: PlayerState) => boolean, key: number = JUMP) => {
  let was = false;
  return (p: PlayerState): number => {
    const now = when(p);
    const k = now && !was ? key : 0;
    was = now;
    return k;
  };
};

/** Whether the runner stands on a top at `y`, within the box given, never put back at a spawn nor hurt by a landing. */
export const landed = (
  s: Sim,
  y: number,
  [x0, z0, x1, z1]: [number, number, number, number],
): boolean =>
  s.p.ground &&
  s.p.mode === MODE.GROUND &&
  Math.abs(s.p.y - y) < 0.05 &&
  s.p.x >= x0 &&
  s.p.x <= x1 &&
  s.p.z >= z0 &&
  s.p.z <= z1 &&
  !(s.ev & EV.RESPAWN) &&
  s.hard <= FALL_SAFE;

/** Where the runner is, for a failed expectation's message. */
export const where = (s: Sim): string =>
  `at ${s.p.x.toFixed(2)}, ${s.p.y.toFixed(2)}, ${s.p.z.toFixed(2)}, mode ${s.p.mode}, landed at ${s.hard.toFixed(1)} m/s`;

/**
 * Jumps (the runner is at his take-off, running) and holds forward and the sprint, facing `yaw`:
 * each wall-run is kicked off after `kick(n)` ticks of it (n counts the runs from 1; undefined:
 * never), a ledge caught is climbed. Ends on a floor, or `under` a height. Returns the wall-runs.
 */
export const zigzag = (
  s: Sim,
  yaw: number,
  kick: (n: number) => number | undefined,
  under: number,
): number => {
  let runs = 0;
  let was: number = MODE.GROUND;
  drive(
    s,
    (p, k) => {
      runs += +(p.mode === MODE.WALLRUN && was !== MODE.WALLRUN);
      was = p.mode;
      return RUN | (k === 0 || (p.mode === MODE.WALLRUN && p.t === kick(runs)) ? JUMP : 0);
    },
    yaw,
    (p, k) => k > 3 && (p.ground || p.y < under),
    500,
  );
  return runs;
};

/**
 * Holds forward facing `yaw` and jumps once on every new floor: up a stair of ledges, each caught
 * from the jump and climbed, until `done` or `max` ticks. Returns the pull-ups.
 */
export const ladder = (
  s: Sim,
  yaw: number,
  done: (p: PlayerState) => boolean,
  max = 1500,
): number => {
  let last = NaN;
  let pulls = 0;
  let was: number = MODE.GROUND;
  drive(
    s,
    p => {
      pulls += +(p.mode === MODE.CLIMB && was !== MODE.CLIMB);
      was = p.mode;
      if (p.mode === MODE.GROUND && p.y !== last && p.t > 2) {
        last = p.y;
        return FORWARD | JUMP;
      }
      return FORWARD;
    },
    yaw,
    p => done(p) || p.y < SERAPH.floor + 5,
    max,
  );
  return pulls;
};
