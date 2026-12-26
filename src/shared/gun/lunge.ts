// The start of a cut that moves the body (gun.ts's step() runs it as a cut starts).
import {
  HEAVY_MAX,
  LEAP_SPEED,
  LUNGE_SPEED,
  STEP_ARC,
  STEP_FADE,
  STEP_IN,
  STEP_NEAR,
} from '../constants/blade';
import { STEP_H } from '../constants/core';
import { DASH_COOLDOWN, FRICTION } from '../constants/movement';
import { CLAW_HEAVY, CLAW_LUNGE, CLAW_SURGE } from '../constants/health';
import type { Kit } from '../kit';
import { f32, forward, len } from '../physics/maths';
import { pouncing } from '../tackle';
import type { Body } from '../physics';
import { clamp } from '../maths/clamp';
import { CUT, EV, MODE } from '../types';
import type { PlayerState } from '../types';
import { ray } from '../world';
import type { World } from '../world';

/**
 * The start of a cut that moves the body, from a floor only: the lunge throws him along the look at
 * LUNGE_SPEED for the burst of a dash, and spends the dash; the leap jumps him LEAP_SPEED up.
 */
export const launch = (p: PlayerState): void => {
  if (p.mode !== MODE.GROUND) {
    return;
  }
  if (p.cut === CUT.LUNGE) {
    const [fx, fz] = forward(p.yaw);
    p.vx = fx * LUNGE_SPEED;
    p.vz = fz * LUNGE_SPEED;
    p.dash = DASH_COOLDOWN;
    p.ev |= EV.DASH;
  } else if (p.cut === CUT.LEAP) {
    p.vy = LEAP_SPEED;
    p.ev |= EV.JUMP;
  }
};

/**
 * The step in of a plain cut of the katana that starts now (the user, 2026-12-26): from a floor, not
 * stumbling nor drawing back (`back`), toward the nearest foe before him (Body.foe), as far as
 * STEP_IN, STEP_NEAR, STEP_FADE and STEP_ARC say. A push along the floor to him, which the friction
 * stops; it adds nothing to a run that is as fast already, turns no look, and never leaves the floor
 * he stands on.
 */
export const stepIn = (p: PlayerState, w: World, bodies: readonly Body[], back: boolean): void => {
  if (p.mode !== MODE.GROUND || p.stun > 0 || back) {
    return;
  }
  const [fx, fz] = forward(p.yaw);
  let [near, far, ux, uz] = [Infinity, 0, 0, 0];
  for (const o of bodies) {
    const [dx, dz] = [o.a[0] - p.x, o.a[2] - p.z];
    const d = len(dx, dz);
    if (!o.foe || d >= near || d < 1e-6 || Math.abs(o.a[1] - p.y) > STEP_H) {
      continue;
    }
    const off = Math.acos(clamp((dx * fx + dz * fz) / d, -1, 1));
    const gap = d - STEP_NEAR;
    const go =
      clamp(gap, 0, STEP_IN) *
      clamp((STEP_IN + STEP_FADE - gap) / STEP_FADE, 0, 1) *
      clamp(2 - (2 * off) / STEP_ARC, 0, 1);
    if (go > 0) {
      [near, far, ux, uz] = [d, go, dx / d, dz / d];
    }
  }
  const to: [number, number, number] = [p.x + ux * far, p.y + STEP_H, p.z + uz * far];
  if (!far || ray(w, to, [0, -1, 0], 2 * STEP_H) >= 2 * STEP_H) {
    return;
  }
  const more = Math.sqrt(2 * FRICTION * far) - (p.vx * ux + p.vz * uz);
  if (more > 0) {
    [p.vx, p.vz] = [f32(p.vx + ux * more), f32(p.vz + uz * more)];
  }
};

/** The speed the claws' charge of `p` adds on the run, m/s (CLAW_SURGE): 0 under half a charge. */
const surgeOf = (p: PlayerState, kit: Kit): number => {
  const k = (2 * Math.min(p.charge ?? 0, HEAVY_MAX)) / HEAVY_MAX - 1;
  const { half, full } = CLAW_SURGE;
  return k < 0 ? 0 : kit.sprint * (half + (full - half) * k);
};

/**
 * The xeno's bound as its charged swipe is let go, by its `charge`: along the look on the floor
 * plane, from the ground only, and not while it stumbles. From a stand it is one push (CLAW_LUNGE),
 * which the floor's friction stops; on the run it adds to the speed it has ahead (CLAW_SURGE, kept
 * up and let down by surge()). It spends no dash and is none, so it pins no one.
 */
export const bound = (p: PlayerState, kit: Kit): void => {
  if (p.mode !== MODE.GROUND || p.stun > 0) {
    return;
  }
  const [fx, fz] = forward(p.yaw);
  const speed = len(p.vx, p.vz);
  const more = surgeOf(p, kit);
  const run = more && p.vx * fx + p.vz * fz > 0 ? Math.min(speed, kit.sprint) + more : 0;
  const v = Math.max(CLAW_LUNGE * Math.sqrt(Math.min(p.charge ?? 0, HEAVY_MAX) / HEAVY_MAX), run);
  if (speed < v) {
    // Rounded as move() leaves a speed: the snapshot carries what the host goes on from.
    [p.vx, p.vz] = [f32(fx * v), f32(fz * v)];
  }
};

/** How far under the surge's speed a step's steering leaves it, m/s: slower, he turned, let go or met a wall. */
const SLACK = 0.5;

/**
 * A step of the claws' charged swipe after its release, `e` ticks in: the speed a bound on the run
 * gave (CLAW_SURGE) held against the floor's slowing, then let down to the sprint's by the swing's
 * end, and the sprint's at once off the floor. A dash's burst is left alone.
 */
export const surge = (p: PlayerState, kit: Kit, e: number): void => {
  const more = surgeOf(p, kit);
  if (!more || pouncing(p)) {
    return;
  }
  const speed = len(p.vx, p.vz);
  const { hold } = CLAW_SURGE;
  const on = p.mode === MODE.GROUND && !p.stun;
  const left = on ? Math.min(1, (CLAW_HEAVY.ticks - e) / (CLAW_HEAVY.ticks - hold)) : 0;
  const top = kit.sprint + more * left;
  if (speed > top || (on && e < hold && speed > top - SLACK)) {
    [p.vx, p.vz] = [f32((p.vx * top) / speed), f32((p.vz * top) / speed)];
  }
};
