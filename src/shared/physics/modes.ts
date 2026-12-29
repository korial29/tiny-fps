// Swimming, wading and the free-movement decision between the modes.
import {
  AIR_JUMPS,
  COYOTE_TICKS,
  DASH_COOLDOWN,
  DASH_TICKS,
  HARD_KEEP,
  ROLL_MIN_SPEED,
  SLIDE_MIN_SPEED,
  SPRINT_SPEED,
  WALLRUN_GRAVITY,
} from '../constants/movement';
import { WIRE_SPEED } from '../assault/data';
import { SWIM_RISE } from '../constants/core';

import { EV, KEY, MODE, SIDE } from '../types';
import type { PlayerState } from '../types';
import { DASH_GAP } from '../kit';
import type { World } from '../world';
import { DT, SKIN, TOWARD, f32, len } from './maths';
import { onFloor, heightOf, enter, big } from './state';
import { span } from './collision';
import { ledgeAt } from './probe';
import { cap, levelAt } from './control';
import type { Ctl } from './control';
import { fly } from './fly';
import { run, startRun, clingTo } from './wall';
import { grab } from './ledge';
import { onGround, air } from './ground';

/**
 * A body that sank (walked out along the bed, fell in, or the xeno climbed down a wall into
 * it) more than the margin under the swimming level starts to swim, put back on the level at once. The margin is above the one fly() takes
 * for a floor, so a swimmer over a bed that rises to the level lands and does not turn back.
 */
export const wade = (p: PlayerState, w: World): void => {
  const level = levelAt(w, p.x, p.z);
  if (
    level === undefined ||
    p.y >= level - 2 * SKIN ||
    !(
      p.mode === MODE.GROUND ||
      p.mode === MODE.AIR ||
      p.mode === MODE.CROUCH ||
      p.mode === MODE.SLIDE ||
      p.mode === MODE.WALLRUN ||
      p.mode === MODE.CLING
    )
  ) {
    return;
  }
  enter(p, MODE.SWIM);
  p.y = level;
  p.vy = 0;
  p.dash = 0;
  p.wall = SIDE.NONE;
};

/**
 * Afloat: slowly toward the wished direction, no jump, no dash, no gravity. With FORWARD or BACK
 * he swims where he looks, down when he looks down (a dive) and back up when he looks up, never
 * over the surface; with neither he drifts up to it. On the bed he rests, and where the bed
 * rises to the surface he is put on his feet. The class sets the pace (kit.swim, kit.stroke).
 */
export const swim = (p: PlayerState, w: World, c: Ctl): void => {
  const top = levelAt(w, p.x, p.z);
  if (top === undefined) {
    // Out of the water sideways: he falls.
    enter(p, MODE.AIR);
    return;
  }
  const k = Math.min(1, c.kit.stroke * DT);
  const pace = c.kit.swim;
  const f = (c.keys & KEY.FORWARD ? 1 : 0) - (c.keys & KEY.BACK ? 1 : 0);
  // Diving takes the pace sideways too; looking up at the surface does not slow him.
  const flat = f !== 0 && (p.pitch < 0 || p.y < top - SKIN) ? Math.cos(p.pitch) : 1;
  p.vx += (c.wx * pace * flat - p.vx) * k;
  p.vz += (c.wz * pace * flat - p.vz) * k;
  p.vy += ((f !== 0 ? f * Math.sin(p.pitch) * pace : SWIM_RISE) - p.vy) * k;
  if (c.caught) {
    cap(p, WIRE_SPEED);
  }
  const speed: [number, number, number] = [len(p.vx, p.vz), p.vx, p.vz];
  fly(p, w, heightOf(p), 0, false, c.bodies);
  // Near the surface, swimming forward against a top low enough (GRAB_MIN to GRAB_MAX over the
  // feet): he takes hold of it and pulls himself straight up onto it, from where he is (the user,
  // 2026-11-28).
  const ledge = c.fwd && p.y >= top - 0.3 ? ledgeAt(p, w, true) : undefined;
  if (ledge) {
    const [x, z] = [p.x, p.z];
    grab(p, ledge, c.kit.dashes);
    [p.x, p.z] = [x, z];
    // Taken by its corner: in front of the top, to climb straight onto it.
    if (ledge.across !== undefined) {
      if (TOWARD[ledge.side][0]) {
        p.z = f32(ledge.across);
      } else {
        p.x = f32(ledge.across);
      }
    }
    enter(p, MODE.CLIMB);
    return;
  }
  // The xeno takes hold of a wall too high to pull itself onto, as it does from a floor
  // (clingTo: forward and the sprint held), and climbs out up it (the user, 2026-12-06: the rocks
  // of the power-ups were out of its reach from the water).
  if (p.y >= top - 0.3 && clingTo(p, w, c, speed)) {
    return;
  }
  // Where the floor under him is at the surface's level or over it, he stands on it.
  if (span(p, w, heightOf(p), c.bodies)[0] >= top - SKIN) {
    p.y = Math.max(p.y, top);
    p.vy = 0;
    p.jumps = AIR_JUMPS;
    p.dashes = c.kit.dashes;
    enter(p, MODE.GROUND);
  } else if (p.y > top) {
    p.y = top;
    p.vy = Math.min(p.vy, 0);
  }
};

/** The modes that move freely: everything but the hang and the climb. */
export const free = (p: PlayerState, w: World, c: Ctl): void => {
  // A dash: on the ground, or once in the air (a wall-run ends in it). A chain (kit.dashes > 1)
  // counts the ground's too, and its next link is ready DASH_GAP ticks after the last one started;
  // on the ground a full cooldown gives the chain back.
  const ground = p.mode === MODE.GROUND;
  const chain = c.kit.dashes > 1;
  if (chain && ground && p.dash === 0) {
    p.dashes = c.kit.dashes;
  }
  if (
    c.dash &&
    (p.dash === 0 || (chain && p.dashes > 0 && p.dash <= DASH_COOLDOWN - DASH_GAP)) &&
    (ground
      ? !chain || p.dashes > 0
      : (p.mode === MODE.AIR || p.mode === MODE.WALLRUN) && p.dashes > 0)
  ) {
    const [dx, dz] = c.wx || c.wz ? [c.wx, c.wz] : [c.fx, c.fz];
    p.dashes -= +(ground && chain);
    if (!ground) {
      p.dashes--;
      p.vy = 0;
      if (p.mode === MODE.WALLRUN) {
        enter(p, MODE.AIR);
        p.ev |= EV.WALLRUN_END;
      }
    }
    p.vx = dx * c.kit.dash;
    p.vz = dz * c.kit.dash;
    p.dash = DASH_COOLDOWN;
    p.ev |= EV.DASH;
  }
  const burst = p.dash > DASH_COOLDOWN - DASH_TICKS;

  if (p.mode === MODE.WALLRUN) {
    run(p, w, c);
  }
  if (onFloor(p.mode)) {
    onGround(p, w, c, burst);
  }
  if (p.mode === MODE.AIR) {
    air(p, w, c, burst);
  }

  // In the barbed wire no key takes him past WIRE_SPEED, not for the step's own metres either.
  if (c.caught) {
    cap(p, WIRE_SPEED);
  }

  // A burst has no gravity, unless the dasher is rising (a jump out of a dash keeps its arc).
  const g = burst && p.vy <= 0 ? 0 : p.mode === MODE.WALLRUN ? WALLRUN_GRAVITY : 1;
  const was = p.mode;
  const speed: [number, number, number] = [len(p.vx, p.vz), p.vx, p.vz];
  const hit = fly(p, w, heightOf(p), g, onFloor(was), c.bodies);

  if (hit >= 0) {
    if (!onFloor(p.mode)) {
      // Landed, crouching if the key is held, and sliding if fast.
      p.ev |= EV.LAND | (p.mode === MODE.WALLRUN ? EV.WALLRUN_END : 0);
      p.fall = hit;
      p.jumps = AIR_JUMPS;
      p.dashes = c.kit.dashes;
      p.wall = SIDE.NONE;
      const tuck = (p.tuck ?? 0) > 0;
      p.tuck = 0;
      // The xeno never rolls nor slides and takes a big drop on its feet at once (the user,
      // 2026-12-09): it lands as from a small one.
      if (!c.kit.xeno && big(hit, w, c.kit.jump)) {
        // A big drop: rolled out with crouch pressed in time, the speed kept up to the sprint's and
        // at least ROLL_MIN_SPEED along the look; else taken on the feet, the speed cut.
        if (tuck) {
          cap(p, SPRINT_SPEED);
          if (len(p.vx, p.vz) < ROLL_MIN_SPEED) {
            [p.vx, p.vz] = [c.fx * ROLL_MIN_SPEED, c.fz * ROLL_MIN_SPEED];
          }
        } else {
          p.vx *= HARD_KEEP;
          p.vz *= HARD_KEEP;
        }
        enter(p, tuck ? MODE.ROLL : MODE.HARD);
        p.ev |= tuck ? EV.ROLL : EV.HARD;
        p.dash = Math.min(p.dash, DASH_COOLDOWN - DASH_TICKS);
      } else if (c.keys & KEY.CROUCH) {
        const slide = !c.kit.xeno && len(p.vx, p.vz) >= SLIDE_MIN_SPEED;
        enter(p, slide ? MODE.SLIDE : MODE.CROUCH);
        p.ev |= slide ? EV.SLIDE_START : 0;
      } else {
        enter(p, MODE.GROUND);
      }
    }
    p.coyote = COYOTE_TICKS;
  } else if (onFloor(p.mode)) {
    // Walked off an edge: the coyote window stays open.
    p.ev |= p.mode === MODE.SLIDE ? EV.SLIDE_END : 0;
    enter(p, MODE.AIR);
  }
  if ((p.mode === MODE.AIR || p.mode === MODE.GROUND) && clingTo(p, w, c, speed)) {
    return;
  }
  if (p.mode === MODE.AIR) {
    const ledge = ledgeAt(p, w);
    if (ledge) {
      grab(p, ledge, c.kit.dashes);
    } else {
      startRun(p, w, c);
    }
  }
};
