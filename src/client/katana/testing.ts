import { CUTS } from '../../shared/constants/blade';
import { BASE, TIP } from './constants';
import { katana } from './blade';
import { stroke } from './keys';
import { STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';
import { axis, mul } from '../rig';
import type { Quat } from '../rig';

export interface Vert {
  p: Vec3;
  n: Vec3;
  c: number[];
  layer: number;
}
export const verts = (v: number[]): Vert[] =>
  Array.from({ length: v.length / STRIDE }, (_, i) => {
    const k = i * STRIDE;
    return {
      p: [v[k], v[k + 1], v[k + 2]],
      n: [v[k + 3], v[k + 4], v[k + 5]],
      c: [v[k + 6], v[k + 7], v[k + 9]],
      layer: v[k + 8],
    };
  });
export const [near, far] = [verts(katana(1)), verts(katana(0))];
export const range = (v: Vert[], k: number) => [
  Math.min(...v.map(x => x.p[k])),
  Math.max(...v.map(x => x.p[k])),
];
export const mean = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length;
export const away = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** The place `t` of the way from the blade's root to its point, where the model has a ring. */
export const along = (t: number) => BASE + (TIP - BASE) * t;
/** A hand turned by a quaternion that is not the identity, at a place. */
export const Q: Quat = mul(axis([0, 1, 0], 0.7), axis([1, 0, 0], -0.4));

/** The point of the sword in camera space for a stroke at p: the grip and 81 cm along the blade. */
export const tipAt = (cut: number, p: number): Vec3 => {
  const k = stroke(cut, p);
  const l = Math.hypot(k[3], k[4], k[5]);
  return [0, 1, 2].map(i => k[i] + (TIP * k[3 + i]) / l) as Vec3;
};
export const strikeOf = (cut: number) => CUTS[cut].strike / CUTS[cut].ticks;
export const steps = (a: number, b: number, n = 40) =>
  Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
