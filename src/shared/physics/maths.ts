// Units, tolerances and the small maths the other pieces share.
import { TICK_HZ } from '../constants/core';
import type { PlayerState } from '../types';

export const DT = 1 / TICK_HZ;

export type Pos = Pick<PlayerState, 'x' | 'y' | 'z'>;

export const TAU = Math.PI * 2;

/** Overlaps smaller than this are rounding noise, not contact. */
export const EPS = 1e-6;

/**
 * Feet this close below a floor still stand on it (rounding of y must not sink a player into
 * the floor or flip a step test), and a fall that ends this close above a floor
 * lands on it.
 */
export const SKIN = 0.01;

/**
 * A circle this close to a box (1 mm) is touching it: a push leaves it exactly PLAYER_R away, and
 * the float32 position it is rounded to is a few micrometres off.
 */
export const TOUCH = 1e-3;

/** An angle in [0, 2π). */
export const norm = (a: number): number => ((a % TAU) + TAU) % TAU;

/** Unit vector the player faces at yaw, on the floor plane: yaw 0 looks toward -z. */
export const forward = (yaw: number): [x: number, z: number] => [-Math.sin(yaw), -Math.cos(yaw)];

export const f32 = Math.fround;

export const sqrt = Math.sqrt;

export const clamp = (v: number, lo: number, hi: number): number => Math.min(Math.max(v, lo), hi);

/** The length of (x, z). */
export const len = (x: number, z: number): number => sqrt(x * x + z * z);

/** The unit vector from a player toward a wall or a ledge on each SIDE. */
export const TOWARD = [
  [0, 0],
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
