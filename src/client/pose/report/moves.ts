// The moves pose-report plays: where each starts in the yard (yard.ts), how fast, and the keys
// held each tick. The physics then does the move as in a match; the report reads its frames.
import { RUN_SPEED } from '../../../shared/constants/core';
import { SPRINT_SPEED } from '../../../shared/constants/movement';
import { KEY } from '../../../shared/types';

const { FORWARD, BACK, RIGHT, JUMP, SPRINT, CROUCH } = KEY;

/** Yaws: 0 faces -z (north), EAST faces +x. */
const NORTH = 0;
const EAST = (3 * Math.PI) / 2;

export interface Move {
  /** Seconds it is watched for at most (the frames asked for may cut it). */
  secs: number;
  /** Where it starts: x, y, z, the yaw, and the speed it already runs at along it. */
  at: [number, number, number];
  yaw: number;
  speed: number;
  /** The keys held at the physics tick `k` (from 0). */
  keys: (k: number) => number;
}

const hold = (keys: number) => (): number => keys;

/** Every move, by the name the command line takes. */
export const MOVES: Record<string, Move> = {
  idle: { secs: 4, at: [0, 0, 40], yaw: NORTH, speed: 0, keys: hold(0) },
  walk: { secs: 1, at: [-20, 0, 40], yaw: EAST, speed: 0, keys: hold(FORWARD) },
  run: { secs: 2, at: [-20, 0, 40], yaw: EAST, speed: RUN_SPEED, keys: hold(FORWARD) },
  sprint: {
    secs: 2,
    at: [-20, 0, 40],
    yaw: EAST,
    speed: SPRINT_SPEED,
    keys: hold(FORWARD | SPRINT),
  },
  back: { secs: 1.5, at: [0, 0, 40], yaw: NORTH, speed: 0, keys: hold(BACK) },
  strafe: { secs: 1.5, at: [0, 0, 40], yaw: NORTH, speed: 0, keys: hold(RIGHT) },
  crouch: { secs: 1.5, at: [0, 0, 40], yaw: NORTH, speed: 0, keys: hold(CROUCH) },
  crawl: { secs: 1.5, at: [-20, 0, 40], yaw: EAST, speed: 0, keys: hold(CROUCH | FORWARD) },
  slide: {
    secs: 1.5,
    at: [-20, 0, 40],
    yaw: EAST,
    speed: SPRINT_SPEED,
    keys: k => (k < 10 ? FORWARD | SPRINT : CROUCH | FORWARD),
  },
  jump: {
    secs: 1.5,
    at: [-20, 0, 40],
    yaw: EAST,
    speed: RUN_SPEED,
    keys: k => (k == 5 ? FORWARD | JUMP : FORWARD),
  },
  // Sprinting at the hurdle from 4 m: the vault (MODE.VAULT) and on beyond it.
  vault: {
    secs: 1.5,
    at: [6, 0, 0],
    yaw: EAST,
    speed: SPRINT_SPEED,
    keys: hold(FORWARD | SPRINT),
  },
  // Off the 5 m roof at a run, crouch held: the roll out of the big drop (MODE.ROLL).
  roll: {
    secs: 2.5,
    at: [157, 5, 0],
    yaw: EAST,
    speed: RUN_SPEED,
    keys: hold(FORWARD | CROUCH),
  },
  // The same drop with no crouch: the hard landing (MODE.HARD).
  land: { secs: 2.5, at: [157, 5, 0], yaw: EAST, speed: RUN_SPEED, keys: hold(FORWARD) },
  // Sprinting north along the wall, 0.45 m off it, and a jump: the wall-run (MODE.WALLRUN).
  wallrun: {
    secs: 1.5,
    at: [99.55, 0, 80],
    yaw: NORTH,
    speed: SPRINT_SPEED,
    keys: k => (k == 3 ? FORWARD | JUMP : FORWARD),
  },
  // A jump at the 2 m ledge from 1.5 m: the hang, then the climb (MODE.HANG, MODE.CLIMB).
  climb: {
    secs: 2.5,
    at: [48.5, 0, 20],
    yaw: EAST,
    speed: 0,
    keys: k => (k == 0 ? FORWARD | JUMP : FORWARD),
  },
};
