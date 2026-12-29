// What every mode step shares: the per-step controls, steering, the speed cap, the jump and the water line.
import { ACCEL, DECAY, FRICTION, GRIP, SPRINT_ACCEL } from '../constants/movement';
import { SWIM_DEPTH, PLAYER_R, RUN_SPEED } from '../constants/core';
import { EV } from '../types';
import type { PlayerState } from '../types';
import type { Kit } from '../kit';
import { waterAt } from '../water/pools';
import { near } from '../world';
import type { World } from '../world';
import { DT, EPS, TOUCH, len } from './maths';
import { blocks, gap } from './collision';
import type { Body } from './collision';

/** The moves under a ceiling (Kit.ceiling): up a wall onto it, and a step under it. */
export interface CeilingMoves {
  mount(p: PlayerState, w: World): void;
  hang(p: PlayerState, w: World, c: Ctl): void;
}

/** What one input asks for, worked out once per step. */
export interface Ctl {
  keys: number;
  /** Stumbling: the dash and jump presses are already dropped, and the speed is held down. */
  stumble: boolean;
  /** A press this step, not a hold. */
  jump: boolean;
  dash: boolean;
  /** Forward held (and not back). */
  fwd: boolean;
  /** The wished direction on the floor plane, a unit vector, or (0, 0). */
  wx: number;
  wz: number;
  /** Facing. */
  fx: number;
  fz: number;
  /** The rovers' bodies, where they stand for this step. */
  bodies: readonly Body[];
  /** The class's numbers (kit.ts). */
  kit: Kit;
  /** Caught in the landing's barbed wire (assault/wire.ts): held to WIRE_SPEED, nothing but a walk. */
  caught: boolean;
  /** Of his running speeds he keeps: the kit's `slow` with a gun in hand, else all. */
  pace: number;
}

/** Scales the horizontal speed to at most max. */
export const cap = (p: PlayerState, max: number): void => {
  const s = len(p.vx, p.vz);
  if (s > max) {
    p.vx *= max / s;
    p.vz *= max / s;
  }
};

/**
 * The wish without the part that pushes into a box the circle is touching: a player running at
 * a wall at an angle slides along it at the speed the wall leaves him, and at a corner into two
 * of them stops. Without it the speed built toward the wall would be cut by the wall every step.
 * Returns the wish, its length (0 to 1) not kept: the top speed is scaled by it.
 */
export const unwalled = (p: PlayerState, w: World, c: Ctl, h: number): [x: number, z: number] => {
  let [x, z] = [c.wx, c.wz];
  for (const i of near(w, p.x, p.z, PLAYER_R + TOUCH)) {
    const b = w.def.brushes[i];
    const [dx, dz] = gap(b, p.x, p.z);
    const d = len(dx, dz);
    // Touching the side of a box that blocks: the push is along the way back out.
    if (d > 0 && d <= PLAYER_R + TOUCH && blocks(b, p.y, h)) {
      const into = (-x * dx - z * dz) / d;
      if (into > 0) {
        x += (into * dx) / d;
        z += (into * dz) / d;
      }
    }
  }
  return [x, z];
};

/**
 * Ground control: speed toward the wished direction (a vector of length 0 to 1), up to `top` times
 * its length; friction with none.
 */
export const steer = (
  p: PlayerState,
  wish: [number, number],
  top: number,
  run = RUN_SPEED,
  accel = 1,
): void => {
  const m = len(wish[0], wish[1]);
  if (m < EPS) {
    const s = len(p.vx, p.vz);
    const k = s ? Math.max(0, s - FRICTION * DT) / s : 0;
    p.vx *= k;
    p.vz *= k;
    return;
  }
  const [wx, wz] = [wish[0] / m, wish[1] / m];
  // Along the wished direction it accelerates (slowly past RUN_SPEED: the sprint) or falls back to
  // the top speed; across it the speed is killed at GRIP.
  let par = p.vx * wx + p.vz * wz;
  let [px, pz] = [p.vx - par * wx, p.vz - par * wz];
  const across = len(px, pz);
  if (across) {
    const k = Math.max(0, across - GRIP * DT) / across;
    [px, pz] = [px * k, pz * k];
  }
  top *= m;
  par =
    par < top
      ? Math.min(top, par + (par >= run ? SPRINT_ACCEL : ACCEL) * accel * DT)
      : Math.max(top, par - DECAY * DT);
  p.vx = px + par * wx;
  p.vz = pz + par * wz;
};

/** A jump or a kick: the vertical speed, and the windows closed. */
export const leap = (p: PlayerState, up: number): void => {
  p.vy = up;
  p.coyote = 0;
  p.buffer = 0;
  p.ev |= EV.JUMP;
};

/**
 * A jump off the floor, a roll or an edge just left. A slowed body (Kit.pace under 1, a Heavy's)
 * takes off at its class's own speed: its ground speed alone drops, so it clears every gap its
 * class does (the user, 2026-12-24). Faster already (a dash), it gains nothing.
 */
export const takeOff = (p: PlayerState, kit: Kit): void => {
  const v = len(p.vx, p.vz);
  if (kit.pace !== undefined && kit.pace < 1 && v > 0) {
    const k = Math.min(v / kit.pace, Math.max(v, kit.sprint / kit.pace)) / v;
    p.vx *= k;
    p.vz *= k;
  }
  leap(p, kit.jump);
};

/** The feet level of a swimmer: SWIM_DEPTH under the water. */
export const surface = (w: World): number => (w.def.water ?? 0) - SWIM_DEPTH;

/** The feet level of a swimmer at (x, z): the sea's, else that of the water that lies there alone (WorldDef.pools); undefined where it is dry. */
export const levelAt = (w: World, x: number, z: number): number | undefined => {
  const water = waterAt(w.def, x, z);
  return water === undefined ? undefined : water - SWIM_DEPTH;
};
