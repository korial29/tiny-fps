// Under a ceiling (MODE.CLING, SIDE.CEILING), the caves' brood's alone (Kit.ceiling; docs/CAVES.md "Walls and
// ceiling"): it comes there off a wall (mount.ts) and goes over the rock as over a floor, its steps taken.
import { PLAYER_H, STEP_H } from '../constants/core';
import { CEILING, CLING_LEAP } from '../constants/health';
import { WALL_KICK_SPEED } from '../constants/movement';
import { EV, KEY, MODE } from '../types';
import type { PlayerState } from '../types';
import type { World } from '../world';
import { clear } from './collision';
import type { CeilingMoves, Ctl } from './control';
import { fly } from './fly';
import { SKIN } from './maths';
import { mount, underside } from './mount';
import { enter } from './state';
import { crawlSpeed } from './wall';

/** Off it, straight down from rest or with the speed it has. */
const letGo = (p: PlayerState): void => {
  enter(p, MODE.AIR);
  p.coyote = 0;
  p.buffer = 0;
};

/**
 * The rock it holds at (x, z), `y` its height there now: up to STEP_H higher or lower, the step a floor's
 * stair is. Undefined past an edge.
 */
export const holdOver = (w: World, x: number, z: number, y: number): number | undefined => {
  const over = underside(w, x, z, y - STEP_H);
  return over !== undefined && over <= y + STEP_H + SKIN ? over : undefined;
};

/** Whether a body off it has its full height at (x, z) under `over`: it goes nowhere it could not drop from. */
export const roomUnder = (w: World, x: number, z: number, over: number): boolean =>
  clear(w, x, z, over - PLAYER_H + SKIN, over - SKIN);

/**
 * One step under it: the keys go as on a floor, by the look's heading, at a wall's speeds. A jump
 * leaps where the look points, down at least at WALL_KICK_SPEED / 2; crouch, its death or an edge let it
 * fall.
 */
export const hangUnder = (p: PlayerState, w: World, c: Ctl): void => {
  const top = p.y + CEILING.H;
  if (c.keys & KEY.CROUCH || p.down || holdOver(w, p.x, p.z, top) === undefined) {
    letGo(p);
    return;
  }
  if (c.jump) {
    const flat = Math.cos(p.pitch) * CLING_LEAP;
    letGo(p);
    [p.vx, p.vz] = [c.fx * flat, c.fz * flat];
    p.vy = -Math.max(-Math.sin(p.pitch) * CLING_LEAP, WALL_KICK_SPEED / 2);
    p.ev |= EV.JUMP;
    return;
  }
  const v = c.wx || c.wz ? crawlSpeed(p, c) : 0;
  const [x, y, z] = [p.x, p.y, p.z];
  [p.vx, p.vy, p.vz] = v ? [c.wx * v, 0, c.wz * v] : [0, 0, 0];
  // A step's height lower, what hangs down by no more than one does not stop it.
  p.y -= STEP_H;
  fly(p, w, CEILING.H, 0, false, c.bodies);
  p.y = y;
  const over = holdOver(w, p.x, p.z, top);
  if (over === undefined) {
    letGo(p);
  } else if (roomUnder(w, p.x, p.z, over)) {
    p.y = over - CEILING.H;
  } else {
    [p.x, p.z, p.vx, p.vz] = [x, z, 0, 0];
  }
};

/** Kit.ceiling of the caves' brood. */
export const HANG: CeilingMoves = { mount, hang: hangUnder };
