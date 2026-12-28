// Wall-runs and clinging to a wall.
import {
  AIR_JUMPS,
  CLIMB_INSET,
  COYOTE_TICKS,
  DECAY,
  SPRINT_ACCEL,
  WALLRUN_DRAG,
  WALLRUN_KEEP_SPEED,
  WALLRUN_LIFT,
  WALLRUN_MIN_SPEED,
  WALLRUN_VY_MAX,
  WALL_AWAY,
  WALL_KICK_BOOST,
  WALL_KICK_SPEED,
  WALL_KICK_UP,
  WALL_PARALLEL,
  WALL_PULL,
  WALL_REACH,
  WALL_TURN_KEEP,
} from '../constants/movement';
import { PLAYER_H } from '../constants/core';
import { CLING_FACING, CLING_HOLD, CLING_LEAP, CLING_WALK } from '../constants/health';
import { EV, KEY, MODE, SIDE } from '../types';
import type { PlayerState } from '../types';
import type { World } from '../world';
import { clamp } from '../maths/clamp';
import { DT, EPS, SKIN, f32, len, TOWARD } from './maths';
import { clear } from './collision';
import { along, wallGap, holdAt } from './probe';
import { leap } from './control';
import type { Ctl } from './control';
import { mount } from './mount';
import { enter } from './state';
import { fly } from './fly';

/** Running along a wall: kick off it, or keep going, or end the run. */
export const run = (p: PlayerState, w: World, c: Ctl): void => {
  const [nx, nz] = TOWARD[p.wall];
  const into = p.vx * nx + p.vz * nz;
  const [tx, tz] = [p.vx - into * nx, p.vz - into * nz];
  const s = len(tx, tz);
  if (c.jump) {
    enter(p, MODE.AIR);
    const b = s > 0 ? 1 + WALL_KICK_BOOST / s : 1;
    p.vx = tx * b - nx * WALL_KICK_SPEED;
    p.vz = tz * b - nz * WALL_KICK_SPEED;
    leap(p, WALL_KICK_UP);
    p.jumps = AIR_JUMPS;
    p.dashes = c.kit.dashes;
    p.ev |= EV.WALLRUN_END;
  } else {
    const gap = wallGap(p, w, p.wall);
    if (gap === undefined || !c.fwd || s < WALLRUN_KEEP_SPEED || p.t >= c.kit.wallrun) {
      enter(p, MODE.AIR);
      p.ev |= EV.WALLRUN_END;
      return;
    }
    const k = Math.max(0, s - WALLRUN_DRAG * DT) / s;
    p.vx = tx * k;
    p.vz = tz * k;
    // A start up to WALL_REACH away draws the body in to the wall, so it runs along its side.
    const pull = Math.min(gap, WALL_PULL * DT);
    p.x += nx * pull;
    p.z += nz * pull;
  }
};

/**
 * Starts a wall-run if the player, in the air with forward held, runs at least WALLRUN_MIN_SPEED
 * toward or along a wall within reach: at most WALL_PARALLEL of the speed into it (about 49
 * degrees off the wall) and at most WALL_AWAY of it away. The velocity is turned along the wall,
 * keeping WALL_TURN_KEEP of the speed (all of it from a parallel run), with a small lift.
 */
export const startRun = (p: PlayerState, w: World, c: Ctl): void => {
  if (!c.fwd || c.kit.zombie) {
    return;
  }
  const s = len(p.vx, p.vz);
  if (s < WALLRUN_MIN_SPEED) {
    return;
  }
  for (let side = 1; side <= 4; side++) {
    const [nx, nz] = TOWARD[side];
    const into = p.vx * nx + p.vz * nz;
    const [tx, tz] = [p.vx - into * nx, p.vz - into * nz];
    if (
      side !== p.wall &&
      into <= WALL_PARALLEL * s &&
      into >= -WALL_AWAY * s &&
      wallGap(p, w, side) !== undefined
    ) {
      const t = len(tx, tz);
      const k = Math.max(t, WALL_TURN_KEEP * s) / t;
      enter(p, MODE.WALLRUN);
      p.wall = side;
      [p.vx, p.vz] = [tx * k, tz * k];
      p.vy = clamp(p.vy, WALLRUN_LIFT, WALLRUN_VY_MAX);
      p.jumps = AIR_JUMPS;
      p.dashes = c.kit.dashes;
      p.coyote = 0;
      p.ev |= EV.WALLRUN_START;
      return;
    }
  }
};

/**
 * The xeno takes hold of a wall it faces with forward and the sprint held (the user,
 * 2026-11-16: running into a wall, not walking): in the air within WALL_REACH, on a floor touching
 * it, a wall from the knees to the head (wallGap). Not the side it just kicked off.
 */
export const clingTo = (
  p: PlayerState,
  w: World,
  c: Ctl,
  speed: [number, number, number],
): boolean => {
  // A zombie (survival/crawler/) has the xeno's claws, not its grip on a wall.
  // Nor does the barbed wire let go of one caught in it.
  if (!c.kit.xeno || c.kit.zombie || !c.fwd || !(c.keys & KEY.SPRINT) || c.stumble || c.caught) {
    return false;
  }
  const reach = p.mode === MODE.AIR ? WALL_REACH : 0.05;
  for (let side = 1; side <= 4; side++) {
    const [nx, nz] = TOWARD[side];
    const gap = wallGap(p, w, side, true);
    if (
      side !== p.wall &&
      c.fx * nx + c.fz * nz >= CLING_FACING &&
      gap !== undefined &&
      gap <= reach
    ) {
      enter(p, MODE.CLING);
      p.wall = side;
      // Its speed goes on up the wall: the share into it turned up, the share along it kept.
      const [tx, tz] = [-nz, nx];
      const k = Math.min(1, (c.kit.sprint * c.pace) / Math.max(speed[0], EPS));
      const a = (speed[1] * tx + speed[2] * tz) * k;
      p.vx = tx * a;
      p.vz = tz * a;
      p.vy = Math.sqrt(Math.max(0, (speed[0] * k) ** 2 - a * a));
      p.jumps = AIR_JUMPS;
      p.coyote = 0;
      p.ev |= EV.GRAB;
      return true;
    }
  }
  return false;
};

/**
 * How fast it goes on a wall or a ceiling this step: it walks, CLING_WALK of its run; with the sprint
 * key it runs as on a floor, its run at once and its sprint got to as there (the user, 2026-11-16).
 * Its speed there last step carries on.
 */
export const crawlSpeed = (p: PlayerState, c: Ctl): number => {
  const was = Math.sqrt(p.vx * p.vx + p.vy * p.vy + p.vz * p.vz);
  const runs = c.keys & KEY.SPRINT;
  const run = c.kit.run * c.pace * (runs ? 1 : CLING_WALK);
  const top = runs ? c.kit.sprint * c.pace : run;
  return was > top
    ? Math.max(top, was - DECAY * DT)
    : Math.min(top, Math.max(run, was + SPRINT_ACCEL * c.kit.accel * DT));
};

/**
 * On a wall, the wall is its floor (the user, 2026-11-16, to roam it freely): the look's heading
 * turned onto it is forward, so W climbs looking at the wall, goes along it looking along it and
 * down it looking away, S the other way, A and D across. Crouch lets go; a jump leaps where the
 * view turned over onto the wall looks. At a top under the head, climbing pulls
 * it up onto the top (MODE.CLIMB); down on a floor, it stands.
 */
export const cling = (p: PlayerState, w: World, c: Ctl): void => {
  const [nx, nz] = TOWARD[p.wall];
  const hold = holdAt(p, w, p.wall);
  // One of the caves' brood killed there falls (Kit.ceiling).
  if (c.keys & KEY.CROUCH || !hold || (c.kit.ceiling && p.down)) {
    enter(p, MODE.AIR);
    p.coyote = 0;
    return;
  }
  if (c.jump) {
    // Where the view looks, turned over onto the wall, its floor (the user, 2026-11-16; crawl.ts):
    // the look's heading on the wall is forward on it and its pitch out of it; off it at least
    // WALL_KICK_SPEED / 2.
    enter(p, MODE.AIR);
    const [cp, out] = [Math.cos(p.pitch) * CLING_LEAP, Math.sin(p.pitch) * CLING_LEAP];
    const [k, a] = [Math.max(out, WALL_KICK_SPEED / 2), (c.fz * nx - c.fx * nz) * cp];
    p.vx = -nx * k - nz * a;
    p.vz = -nz * k + nx * a;
    leap(p, (c.fx * nx + c.fz * nz) * cp);
    return;
  }
  const fw = (c.keys & KEY.FORWARD ? 1 : 0) - (c.keys & KEY.BACK ? 1 : 0);
  const s = (c.keys & KEY.RIGHT ? 1 : 0) - (c.keys & KEY.LEFT ? 1 : 0);
  // Along the wall to the right of one facing it; the look's heading on the wall is up by its
  // share toward the wall and along by its share along it, the side keys square to that.
  const [tx, tz] = [-nz, nx];
  const [hu, ha] = [c.fx * nx + c.fz * nz, c.fx * tx + c.fz * tz];
  const [wu, wa] = [fw * hu - s * ha, fw * ha + s * hu];
  // Two keys go no faster than one.
  const n = Math.sqrt(wu * wu + wa * wa);
  const sp = crawlSpeed(p, c);
  const v = n > 1 ? sp / n : sp;
  const up = wu > 0.05 ? 1 : wu < -0.05 ? -1 : 0;
  const k = wa * v;
  const { a, sign } = along(p, p.wall);
  if (up > 0 && hold.top < p.y + PLAYER_H) {
    // The top is under the head: up onto it, when there is room to stand there.
    const land = hold.face + sign * CLIMB_INSET;
    const [lx, lz] = a === 0 ? [land, p.z] : [p.x, land];
    if (clear(w, lx, lz, hold.top + SKIN, hold.top + PLAYER_H)) {
      enter(p, MODE.CLIMB);
      p.edge = f32(hold.top);
      p.vx = p.vy = p.vz = 0;
      return;
    }
  }
  p.vx = tx * k;
  p.vz = tz * k;
  p.vy = up > 0 && hold.top - p.y <= CLING_HOLD + 0.05 ? 0 : wu * v;
  const pull = Math.min(hold.gap, WALL_PULL * DT);
  p.x += nx * pull;
  p.z += nz * pull;
  if (fly(p, w, PLAYER_H, 0, false, c.bodies) >= 0 && up < 0) {
    enter(p, MODE.GROUND);
    p.wall = SIDE.NONE;
    p.coyote = COYOTE_TICKS;
    p.ev |= EV.LAND;
  } else if (c.kit.ceiling && up > 0) {
    mount(p, w);
  }
};
