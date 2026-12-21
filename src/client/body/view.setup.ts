import { dye } from '../fatigues/fatigues';
import { expect } from 'vitest';
import { DASH_COOLDOWN, LOW_EYE } from '../../shared/constants/movement';
import { EYE } from '../../shared/constants/core';
import { STILL } from '../../shared/physics';
import { MODE, SIDE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { createBody } from './create';
import type { Body } from './types';
import { STRIDE, basis } from '../mesh';
import type { Vec3 } from '../mesh';
import { palette } from '../skin/head';

export const DT = 1 / 60;
export const TEAM = [0.1, 0.8, 0.2];
const COLORS = palette(TEAM);
// Without armour he wears the uniform's own trousers and boots (fatigues/).
dye(COLORS);
export const [JACKET, , PANTS, , , UPPER, SOLE] = COLORS;
/** The vertical half of the field of view (70 degrees) and a wide screen. */
export const [TAN, ASPECT, NEAR] = [Math.tan((35 * Math.PI) / 180), 16 / 9, 0.1];

export const man = (o: Partial<PlayerState> = {}): PlayerState => ({
  id: 1,
  x: 0,
  y: 0,
  z: 0,
  vy: 0,
  yaw: 0,
  pitch: 0,
  ground: true,
  ...STILL,
  ...o,
});
export const eyeOf = (p: PlayerState): Vec3 => [
  p.x,
  p.y + (p.mode == MODE.SLIDE || p.mode == MODE.CROUCH ? LOW_EYE : EYE),
  p.z,
];
export const hang = man({
  mode: MODE.HANG,
  ground: false,
  y: 0.4,
  z: 5.43,
  wall: SIDE.NORTH,
  edge: 2.4,
});
export const slide = man({ mode: MODE.SLIDE, vz: -8 });
export const dash = man({
  mode: MODE.AIR,
  ground: false,
  y: 0.3,
  vz: -16,
  dash: DASH_COOLDOWN - 2,
});
export const wall = man({ mode: MODE.WALLRUN, ground: false, y: 1.2, vz: -8, wall: SIDE.EAST });

/** A body that has watched `n` frames of `p`. */
export const watch = (p: PlayerState, n: number, body = createBody()) => {
  for (let i = 0; i < n; i++) {
    body.update(p, DT);
  }
  return body;
};
export const pose = (body: Body, p: PlayerState, pitch = 0) => body.pose(eyeOf(p), p.yaw, pitch)!;
/** A world point in the camera's right, up, forward. */
export const local = (p: PlayerState, w: Vec3, pitch = 0): Vec3 => {
  const e = eyeOf(p);
  const d = [w[0] - e[0], w[1] - e[1], w[2] - e[2]];
  return basis(p.yaw, pitch).map(a => a[0] * d[0] + a[1] * d[1] + a[2] * d[2]) as Vec3;
};
/** Whether a point in camera space is on a wide screen, and how far from the camera it must be to be drawn. */
export const inside = ([x, y, z]: Vec3) =>
  z > 0 && Math.abs(x) < z * TAN * ASPECT && Math.abs(y) < z * TAN;
export const seen = (l: Vec3) => inside(l) && l[2] > NEAR;

export interface Vert {
  at: Vec3;
  n: Vec3;
  c: number[];
}
/** The vertices drawn for a camera at the player's eye. */
export const draw = (body: Body, p: PlayerState, pitch = 0, color = TEAM): Vert[] => {
  const out: number[] = [];
  body.draw(out, eyeOf(p), p.yaw, pitch, 0, color);
  expect(out.length % (3 * STRIDE)).toBe(0);
  return Array.from({ length: out.length / STRIDE }, (_, i) => {
    const v = out.slice(i * STRIDE, (i + 1) * STRIDE);
    return { at: [v[0], v[1], v[2]], n: [v[3], v[4], v[5]], c: [v[6], v[7], v[9]] };
  });
};
export const colored = (v: Vert[], c: number[]) => v.filter(q => c.every((n, i) => q.c[i] == n));
export const away = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
