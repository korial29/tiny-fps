// Hanging from a ledge, climbing it and grabbing it.
import {
  AIR_JUMPS,
  CLIMB_EXIT_SPEED,
  CLIMB_FWD_SPEED,
  CLIMB_MAX_TICKS,
  CLIMB_RISE,
  COYOTE_TICKS,
  HANG_H,
  HANG_MIN_TICKS,
  HANG_SLIDE_TICKS,
  HANG_SNAP,
  VAULT_SPEED,
  VAULT_UP,
} from '../constants/movement';
import { PLAYER_H } from '../constants/core';
import { EV, KEY, MODE, SIDE } from '../types';
import type { PlayerState } from '../types';
import type { World } from '../world';
import { clamp } from '../maths/clamp';
import { DT, f32, TOWARD } from './maths';
import { span } from './collision';
import { over } from './probe';
import type { Ledge } from './probe';
import { leap, surface } from './control';
import type { Ctl } from './control';
import { enter } from './state';

/** Hanging: let go, climb, vault, or settle at hanging height. */
export const hang = (p: PlayerState, w: World, c: Ctl): void => {
  const [nx, nz] = TOWARD[p.wall];
  const go = (mode: number): void => {
    enter(p, mode);
    p.edge = 0;
  };
  if (c.keys & (KEY.BACK | KEY.CROUCH)) {
    go(MODE.AIR);
    p.coyote = 0;
  } else if (c.jump && c.fx * nx + c.fz * nz < 0) {
    // Looking away from the ledge: a jump off it, backward.
    go(MODE.AIR);
    // As climb()'s: no faster than his own run.
    const back = Math.min(VAULT_SPEED, c.kit.run);
    p.vx = -nx * back;
    p.vz = -nz * back;
    leap(p, VAULT_UP);
  } else if (c.jump || (c.fwd && p.t >= HANG_MIN_TICKS)) {
    enter(p, MODE.CLIMB);
  } else if (p.t >= HANG_SLIDE_TICKS) {
    go(MODE.AIR);
    p.coyote = 0;
  } else {
    // Settle at HANG_H under the ledge, but not into the floor, nor deeper in the water than a
    // swimmer's feet: a low top over the sea is hung from afloat.
    const wet = w.def.water === undefined ? -Infinity : surface(w);
    const target = Math.max(p.edge - HANG_H, span(p, w, PLAYER_H)[0], wet);
    p.y += clamp(target - p.y, -HANG_SNAP * DT, HANG_SNAP * DT);
  }
};

/** Climbing: up to the top, then in from the edge, then standing on it. */
export const climb = (p: PlayerState, w: World, c: Ctl): void => {
  const [nx, nz] = TOWARD[p.wall];
  if (p.y < p.edge) {
    p.y = Math.min(p.edge, p.y + CLIMB_RISE * DT);
  } else {
    p.x += nx * CLIMB_FWD_SPEED * DT;
    p.z += nz * CLIMB_FWD_SPEED * DT;
  }
  if (p.y >= p.edge && over(p, w)) {
    enter(p, MODE.GROUND);
    // No faster than his own run: survival's zombie walks under it.
    const on = Math.min(CLIMB_EXIT_SPEED, c.kit.run);
    p.vx = nx * on;
    p.vz = nz * on;
    p.vy = 0;
    p.edge = 0;
    p.wall = SIDE.NONE;
    p.coyote = COYOTE_TICKS;
    p.ev |= EV.CLIMB;
  } else if (p.t >= CLIMB_MAX_TICKS) {
    // Never seen on the maps; ends it in the air rather than hang there for ever.
    enter(p, p.y >= p.edge ? MODE.GROUND : MODE.AIR);
    p.edge = 0;
    p.wall = SIDE.NONE;
  }
};

/** Takes hold of a ledge: hang there. */
export const grab = (p: PlayerState, l: Ledge, dashes: number): void => {
  enter(p, MODE.HANG);
  p.wall = l.side;
  p.edge = f32(l.top);
  if (l.side <= SIDE.WEST) {
    p.x = l.hang;
  } else {
    p.z = l.hang;
  }
  p.vx = p.vy = p.vz = 0;
  p.jumps = AIR_JUMPS;
  p.dashes = dashes;
  p.coyote = 0;
  p.buffer = 0;
  p.ev |= EV.GRAB;
};
