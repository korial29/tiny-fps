// What the body tests (src/client/body/*.test.ts) share: a player on the spot, a body that has
// watched him, the camera's view and the vertices drawn.
import { dye } from '../src/client/fatigues/fatigues';
import { expect } from 'vitest';
import { DASH_COOLDOWN, LOW_EYE } from '../src/shared/constants/movement';
import { EYE } from '../src/shared/constants/core';
import { STILL } from '../src/shared/physics';
import { MODE, SIDE } from '../src/shared/types';
import type { PlayerState } from '../src/shared/types';
import { FINGER_SIDES } from '../src/client/body/fingers';
import { createBody } from '../src/client/body/create';
import type { Body } from '../src/client/body/types';
import { STRIDE, basis } from '../src/client/mesh';
import type { Vec3 } from '../src/client/mesh';
import { JOINT as J } from '../src/client/rig';
import { CUFF_SIDES } from '../src/client/skin/lofts';
import { palette } from '../src/client/skin/head';

export const DT = 1 / 60;
export const TEAM = [0.1, 0.8, 0.2];
const COLORS = palette(TEAM);
// Without armour he wears the uniform's own trousers and boots (fatigues/).
dye(COLORS);
export const [JACKET, , PANTS, FLESH, HAIR, UPPER, SOLE, GLOVE, SHADES] = COLORS;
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
/** A body that has run `n` frames along -z at speed v, a step of v / 60 a frame. */
export const run = (v: number, n: number, body = createBody()) => {
  const p = man({ vz: -v });
  for (let i = 0; i < n; i++) {
    p.z -= v * DT;
    body.update(p, DT);
  }
  return { body, p };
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
/** The hands, wrists in the camera's space. */
export const hands = (p: PlayerState, body: Body, pitch = 0) => {
  const s = pose(body, p, pitch);
  return [J.HAND_L, J.HAND_R].map(j => local(p, s.pos[j], pitch));
};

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
/**
 * Vertices of the hand, in the order drawn: the palm, a skin of the cuff's sides and 8 rings (the
 * user, 2026-11-26: a more real hand, its palm with a man's flesh on it); each finger, one of
 * FINGER_SIDES and 18 rings from where it leaves the palm (two round the knuckle, four round each
 * bend, the glove's edge, two round the tip), then a fan, and its nail; the weld from the palm's
 * last ring to the fingers' roots (the user, 2026-11-09: one piece), the palm's 24 and the roots'
 * outline zipped (28 steps: the webs take the sides of the roots that face a neighbour); the three
 * webs between the fingers, six strips each; the thumb, 13 rings from the bend of its first joint,
 * and its nail; its mound, twice as fine round as the thumb and five strips from the palm; the
 * glove's gear (the knuckles' shell, the back's plate and its stitching, the strap and its buckle).
 */
export const [PALM, FINGER, THUMB, NAIL, WELD, WEBS, MOUND, GEAR] = [
  42 * CUFF_SIDES,
  990,
  690,
  24,
  (CUFF_SIDES + 28) * 3,
  3 * 6 * 12,
  2 * FINGER_SIDES * 5 * 6,
  // 1764 until the fingers' round tips (2026-11-18): the knuckles' shell went from 10 sides to 8, the plate lost its middle ring.
  1470 + 18 * CUFF_SIDES,
];
export const HAND = PALM + 4 * (FINGER + NAIL) + WELD + WEBS + THUMB + NAIL + MOUND + GEAR;
export const away = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
