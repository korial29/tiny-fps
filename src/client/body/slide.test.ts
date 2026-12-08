import { describe, expect, it } from 'vitest';
import { LOW_EYE } from '../../shared/constants/movement';
import { STILL } from '../../shared/physics';
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { createBody } from './create';
import { kindOf } from '../gun/kinds';
import { foregrip, grip } from '../gun/reload';
import { STRIDE, basis } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J } from '../rig';
import { palette } from '../skin/head';

const DT = 1 / 60;
const TEAM = [0.1, 0.8, 0.2];
const [JACKET] = palette(TEAM);
/** How far from an arm's bones the jacket is its sleeve, metres. */
const SLEEVE = 0.09;

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Whether the line from the eye (the origin) to `h` passes through the triangle `t` before `h`. */
const crosses = (h: Vec3, [a, b, c]: Vec3[]): boolean => {
  const [e1, e2] = [sub(b, a), sub(c, a)];
  const pv = cross(h, e2);
  const det = dot(e1, pv);
  if (Math.abs(det) < 1e-12) {
    return false;
  }
  const tv = sub([0, 0, 0], a);
  const u = dot(tv, pv) / det;
  const qv = cross(tv, e1);
  const v = dot(h, qv) / det;
  const t = dot(e2, qv) / det;
  return u >= 0 && v >= 0 && u + v <= 1 && t > 0 && t < 1;
};

const slider = (o: Partial<PlayerState>): PlayerState => ({
  id: 1,
  x: 0,
  y: 0,
  z: 0,
  vy: 0,
  yaw: 0,
  pitch: 0,
  ground: true,
  ...STILL,
  mode: MODE.SLIDE,
  vz: -8,
  fists: false,
  ammo: 12,
  ...o,
});

describe('the own body in a slide', () => {
  // The user, 2026-12-08: the weapon stays in hand through a slide, but it sank into the chest,
  // which lies back under the eye. The grip the hand that shows holds (the pistol's, a long gun's
  // front one) now stays in front of the jacket's trunk; the sleeves may cross it.
  for (const [name, o] of [
    ['the pistol', {}],
    ['the rifle', { rifled: true }],
    ['the flak shotgun', { flaked: true }],
    ['the rocket launcher', { rocketed: true }],
  ] as [string, Partial<PlayerState>][]) {
    it(`keeps the grip of ${name} in sight over the chest, looking ahead`, () => {
      const p = slider(o);
      const body = createBody();
      for (let i = 0; i < 40; i++) {
        body.update(p, DT);
      }
      const eye: Vec3 = [p.x, p.y + LOW_EYE, p.z];
      const axes = basis(p.yaw, 0);
      const local = (w: ArrayLike<number>, i = 0): Vec3 =>
        axes.map(a => a.reduce((s, v, k) => s + v * (w[i + k] - eye[k]), 0)) as Vec3;
      const s = body.pose(eye, p.yaw, 0)!;
      const kind = kindOf(p);
      const [at, q] = [s.pos[J.HAND_R], s.rot[J.HAND_R]];
      const h = local(kind >= 2 ? foregrip(at, q, kind)[0] : grip(at, q, kind));
      /** How far a point is from the bones of an arm (from its shoulder, `j`, to its wrist). */
      const sleeve = (w: Vec3, j: number) =>
        Math.min(
          ...[0, 1].map(b => {
            const [a, c] = [s.pos[j + b], s.pos[j + b + 1]];
            const d = [0, 1, 2].map(k => c[k] - a[k]);
            const t = Math.min(
              1,
              Math.max(
                0,
                d.reduce((n, v, k) => n + v * (w[k] - a[k]), 0) / d.reduce((n, v) => n + v * v, 0),
              ),
            );
            return Math.hypot(...[0, 1, 2].map(k => w[k] - a[k] - t * d[k]));
          }),
        );
      const out: number[] = [];
      body.draw(out, eye, p.yaw, 0, 0, TEAM);
      // The jacket's trunk triangles crossed by the line from the eye to the grip.
      let hiding = 0;
      for (let i = 0; i < out.length; i += 3 * STRIDE) {
        const tri = [0, 1, 2].map(k => local(out, i + k * STRIDE));
        const trunk = [0, 1, 2].every(k => {
          const j = i + k * STRIDE;
          const w: Vec3 = [out[j], out[j + 1], out[j + 2]];
          return (
            [6, 7, 9].every((c, n) => out[j + c] == JACKET[n]) &&
            Math.min(sleeve(w, J.ARM_L), sleeve(w, J.ARM_R)) >= SLEEVE
          );
        });
        hiding += +(trunk && crosses(h, tri));
      }
      expect(hiding).toBe(0);
    });
  }
});
