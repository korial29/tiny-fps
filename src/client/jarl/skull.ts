// The skulls the Jarl carries: one sculpted head of bone (field.ts), its jaw gone, in its own space
// (a man's size: the crown up, the face -z, the middle of the brain at 0), placed where it hangs.
import { STRIDE, add, mix } from '../mesh';
import type { Vec3 } from '../mesh';
import { axis, mul, turn } from '../rig';
import { clamp } from '../../shared/maths/clamp';
import { ease } from '../shape/ease';
import { BONE, BONE_DARK, SOCKET } from './data/paint';
import { BITE, HOLES, SKULL } from './data/skull';
import { carve, mass, net } from './field';
import type { Field } from './field';

const bone = mass(SKULL);
const holes = HOLES.map(h => mass([h]));
const field: Field = (px, y, z) => {
  const x = Math.abs(px);
  let d = bone(x, y, z);
  for (const h of holes) {
    d = carve(d, h(x, y, z), 0.008);
  }
  return d;
};

const made = new Map<number, number[]>();
/** The skull `cell` fine, as STRIDE vertices. */
const skull = (cell: number): number[] => {
  let o = made.get(cell);
  if (o) {
    return o;
  }
  const m = net(field, [0, -0.12, -0.13], [0.09, 0.09, 0.11], cell);
  made.set(cell, (o = []));
  const tints = m.p.map(([px, y, z]) => {
    const x = Math.abs(px);
    const deep = Math.min(...holes.map(h => h(x, y, z)));
    const dirt = ease((-y - 0.01) / 0.08) * 0.5 + 0.25 * clamp(z / 0.08);
    return mix(mix(BONE, BONE_DARK, dirt), SOCKET, ease((0.006 - deep) / 0.008));
  });
  for (const i of m.t) {
    const c = tints[i];
    o.push(...m.p[i], ...m.n[i], c[0], c[1], -1, c[2]);
  }
  // The upper teeth, a row of pegs under the cheeks.
  const [n, r, y0, y1, zc] = BITE;
  for (let i = 0; i < n && cell < 0.02; i++) {
    const a = (i / (n - 1) - 0.5) * 2.1;
    const c: Vec3 = [r * Math.sin(a), 0, zc - r * Math.cos(a)];
    for (let k = 0; k < 4; k++) {
      const [b, e] = [(k * Math.PI) / 2 + a, ((k + 1) * Math.PI) / 2 + a];
      const w = 0.0062;
      const q: Vec3[] = [
        [c[0] + w * Math.cos(b), y0, c[2] + w * Math.sin(b)],
        [c[0] + w * Math.cos(e), y0, c[2] + w * Math.sin(e)],
        [c[0], y1, c[2]],
      ];
      const m1: Vec3 = [Math.cos((b + e) / 2), 0, Math.sin((b + e) / 2)];
      for (const p of q) {
        o.push(...p, ...m1, BONE[0], BONE[1], -1, BONE[2]);
      }
    }
  }
  return o;
};

/** A skull at `at`, `k` its size, turned by `x` then `y` then `z`, as he is sculpted. */
export const skullAt = (at: Vec3, k: number, [x, y, z]: Vec3, lod: number): number[] => {
  const v = skull((lod > 2 ? 0.0105 : lod ? 0.016 : 0.028) * Math.min(1.4, Math.max(0.8, 1.2 / k)));
  const q = mul(axis([0, 1, 0], y), mul(axis([1, 0, 0], x), axis([0, 0, 1], z)));
  const o: number[] = [];
  for (let i = 0; i < v.length; i += STRIDE) {
    const p = turn(q, [v[i] * k, v[i + 1] * k, v[i + 2] * k]);
    const n = turn(q, [v[i + 3], v[i + 4], v[i + 5]]);
    o.push(...add(p, at), ...n, v[i + 6], v[i + 7], v[i + 8], v[i + 9]);
  }
  return o;
};
