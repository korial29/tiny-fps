// Steps on the ground and in the air.
import {
  AIR_ACCEL,
  AIR_SPEED,
  CROUCH_SPEED,
  HARD_SPEED,
  HARD_TICKS,
  LOW_H,
  ROLL_LOCK,
  ROLL_TICKS,
  SLIDE_DECEL,
  SLIDE_END_SPEED,
  SLIDE_MIN_SPEED,
  SLIDE_TICKS,
  STUMBLE_DRAG,
  STUMBLE_SPEED,
} from '../constants/movement';
import { PLAYER_H } from '../constants/core';
import { EV, KEY, MODE } from '../types';
import type { PlayerState } from '../types';
import type { World } from '../world';
import { DT, len } from './maths';
import { heightOf, enter } from './state';
import { canStand } from './collision';
import { landingSoon } from './probe';
import { cap, unwalled, steer, leap } from './control';
import type { Ctl } from './control';

/** On the floor: jump, crouch, slide, stand up, and the speed. */
export const onGround = (p: PlayerState, w: World, c: Ctl, burst: boolean): void => {
  const low = (c.keys & KEY.CROUCH) !== 0;
  if (p.mode === MODE.ROLL || p.mode === MODE.HARD) {
    land(p, w, c, low);
    return;
  }
  if (p.buffer > 0 && (p.mode === MODE.GROUND || canStand(p, w))) {
    p.ev |= p.mode === MODE.SLIDE ? EV.SLIDE_END : 0;
    enter(p, MODE.AIR);
    leap(p, c.kit.jump);
    return;
  }
  const speed = len(p.vx, p.vz);
  if (p.mode === MODE.GROUND && low) {
    // The xenomorph crouches at any speed: it never slides (the user, 2026-12-09).
    const slide = !c.kit.xeno && speed >= SLIDE_MIN_SPEED;
    enter(p, slide ? MODE.SLIDE : MODE.CROUCH);
    p.ev |= slide ? EV.SLIDE_START : 0;
  } else if (
    p.mode === MODE.SLIDE &&
    (p.t >= SLIDE_TICKS || speed < SLIDE_END_SPEED || c.stumble)
  ) {
    p.ev |= EV.SLIDE_END;
    enter(p, !low && canStand(p, w) ? MODE.GROUND : MODE.CROUCH);
  } else if (p.mode === MODE.SLIDE && !low && canStand(p, w)) {
    p.ev |= EV.SLIDE_END;
    enter(p, MODE.GROUND);
  } else if (p.mode === MODE.CROUCH && !low && canStand(p, w)) {
    enter(p, MODE.GROUND);
  }
  if (burst) {
    return;
  }
  if (c.stumble) {
    // Thrown back: the knock slides out at STUMBLE_DRAG, with no steering, then a slow walk.
    if (speed > STUMBLE_SPEED) {
      const k = Math.max(STUMBLE_SPEED, speed - STUMBLE_DRAG * DT) / speed;
      p.vx *= k;
      p.vz *= k;
    } else {
      steer(p, unwalled(p, w, c, heightOf(p)), STUMBLE_SPEED);
    }
  } else if (p.mode === MODE.SLIDE) {
    const k = Math.max(0, speed - SLIDE_DECEL * DT) / speed;
    p.vx *= k;
    p.vz *= k;
  } else if (p.mode === MODE.CROUCH) {
    // No faster low than up: survival's zombie walks under CROUCH_SPEED.
    steer(p, unwalled(p, w, c, LOW_H), Math.min(CROUCH_SPEED, c.kit.run));
  } else {
    const sprint = (c.keys & KEY.SPRINT) !== 0 && c.fwd;
    const run = c.kit.run * c.pace;
    steer(p, unwalled(p, w, c, PLAYER_H), sprint ? c.kit.sprint * c.pace : run, run, c.kit.accel);
  }
};

/** In the air: the extra jump, a jump just after an edge (coyote), and air control. */
export const air = (p: PlayerState, w: World, c: Ctl, burst: boolean): void => {
  if (p.buffer > 0) {
    if (p.coyote > 0) {
      leap(p, c.kit.jump);
    } else if (p.jumps > 0 && !landingSoon(p, w)) {
      p.jumps--;
      leap(p, c.kit.double);
      p.ev = (p.ev & ~EV.JUMP) | EV.DOUBLE;
    }
  }
  if (burst || (!c.wx && !c.wz)) {
    return;
  }
  const before = len(p.vx, p.vz);
  p.vx += c.wx * AIR_ACCEL * DT;
  p.vz += c.wz * AIR_ACCEL * DT;
  cap(p, Math.max(before, c.kit.zombie ? c.kit.run : AIR_SPEED));
};

/**
 * A big drop's landing (modes.ts big()): the roll carries its speed straight on, and is jumped out
 * of from ROLL_LOCK ticks on; the hard landing staggers at HARD_SPEED, with no jump. Neither dashes.
 * Then up, running, or low if crouch is held or there is no room to stand.
 */
const land = (p: PlayerState, w: World, c: Ctl, low: boolean): void => {
  const roll = p.mode === MODE.ROLL;
  if (roll && p.t >= ROLL_LOCK && p.buffer > 0 && canStand(p, w)) {
    enter(p, MODE.AIR);
    leap(p, c.kit.jump);
    return;
  }
  if (!roll) {
    steer(p, unwalled(p, w, c, PLAYER_H), HARD_SPEED);
  }
  if (p.t + 1 >= (roll ? ROLL_TICKS : HARD_TICKS)) {
    enter(p, !low && canStand(p, w) ? MODE.GROUND : MODE.CROUCH);
  }
};
