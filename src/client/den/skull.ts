// The trophies left in the Jarl's den (docs/JARL.md): a horned beast's skull, into the vertices hulk/common.ts draws
// (setO()), its normals smooth.
import { hash } from '../../shared/maths/hash';
import { basis, place } from '../mesh';
import type { Vec3 } from '../mesh';
import { frames, section, skin } from '../shape/sweep';
import { cross, o, off, unit } from '../hulk/common';
import type { V } from '../hulk/types';
import { BONE, HORN, SOCKET } from './data';

/** A curved tapering tube through `path`, its radii `r`, painted `rgb`, darker or lighter to its tip. */
const tube = (out: number[], path: Vec3[], r: readonly number[], rgb: number[], tip: number) => {
  const last = path.length - 1;
  const rings = frames(path, [0, 1, 0], false, [1, 0, 0]).map(([, side, up], i) =>
    section(path[i], side, up, r[i], r[i], 6),
  );
  let from = out.length;
  skin(out, [...rings, [path[last]]], () => [rgb[0], rgb[1], -1, rgb[2]], true, true);
  for (; from < out.length; from += 10) {
    const p = [out[from], out[from + 1], out[from + 2]];
    const far = Math.hypot(...p.map((v, i) => v - path[0][i]));
    const all = Math.hypot(...path[last].map((v, i) => v - path[0][i]));
    const l = 1 + (tip - 1) * Math.min(far / all, 1);
    [out[from + 6], out[from + 7], out[from + 9]] = rgb.map(c => c * l);
  }
};

/** Skull rings: z (its face at -z), y, half width, half height. */
type Ring = readonly [number, number, number, number];
const bone = (p: Vec3, n: Vec3): number[] => {
  const k = (0.62 + 0.38 * Math.max(n[1], -0.2)) * (0.9 + 0.2 * hash(p[0] * 40, p[2] * 40, 7));
  return [BONE[0] * k, BONE[1] * k, -1, BONE[2] * k];
};
const braincase = (out: number[], rings: readonly Ring[], n: number) =>
  skin(
    out,
    rings.map(([z, y, a, b]) => section([0, y, z], [1, 0, 0], [0, 1, 0], a, b, n)),
    bone,
  );
/** A dark hollow: an uneven patch at `c` facing `n`, `w` by `h`, a hair proud. */
const hollow = (out: number[], c: Vec3, n: V, w: number, h: number) => {
  const f = unit(n);
  const x = unit(cross([0, 1, 0], f));
  const y = cross(f, x);
  const at = (i: number): V => {
    const a = (2 * Math.PI * i) / 6 + 0.5;
    return off(off(c, x, w * Math.cos(a)), y, h * Math.sin(a) * (Math.sin(a) > 0 ? 0.8 : 1.1));
  };
  for (let i = 0; i < 6; i++) {
    for (const p of [c, at(i), at(i + 1)] as V[]) {
      out.push(p[0], p[1], p[2], f[0], f[1], f[2], SOCKET[0], SOCKET[1], -1, SOCKET[2]);
    }
  }
};
/** A tooth: a three-sided spike from `c` down by `l`. */
const tooth = (out: number[], c: V, l: number, r: number) => {
  const tip = [c[0], c[1] - l, c[2] - 0.2 * l];
  const at = (i: number) => {
    const a = (2 * Math.PI * i) / 3;
    return [c[0] + r * Math.cos(a), c[1], c[2] + r * Math.sin(a)];
  };
  for (let i = 0; i < 3; i++) {
    const [p, q] = [at(i), at(i + 1)];
    const n = unit([p[0] + q[0] - 2 * c[0], 0.2 * r, p[2] + q[2] - 2 * c[2]]);
    for (const v of [p, tip, q]) {
      out.push(v[0], v[1], v[2], n[0], n[1], n[2], BONE[0], BONE[1], -1, BONE[2]);
    }
  }
};

/** A horned beast's skull, 1.1 m long, its foot at y 0, looking down -z. */
const BEAST = (() => {
  const out: number[] = [];
  braincase(
    out,
    [
      [0.46, 0.32, 0, 0],
      [0.42, 0.33, 0.16, 0.13],
      [0.26, 0.35, 0.29, 0.24],
      [0.04, 0.34, 0.32, 0.25],
      [-0.12, 0.29, 0.25, 0.2],
      [-0.34, 0.22, 0.16, 0.14],
      [-0.54, 0.17, 0.13, 0.11],
      [-0.64, 0.15, 0.08, 0.07],
      [-0.66, 0.15, 0, 0],
    ],
    10,
  );
  for (const s of [-1, 1]) {
    hollow(out, [s * 0.235, 0.36, -0.13], [s * 0.72, 0.25, -0.65], 0.115, 0.105);
    hollow(out, [s * 0.075, 0.245, -0.585], [s * 0.4, 0.5, -0.77], 0.035, 0.055);
    // The brow over each socket, then the horn: out, up and forward.
    tube(
      out,
      [
        [s * 0.06, 0.5, -0.16],
        [s * 0.2, 0.5, -0.15],
        [s * 0.32, 0.42, -0.06],
      ],
      [0.045, 0.06, 0.035],
      BONE,
      0.9,
    );
    tube(
      out,
      [
        [s * 0.22, 0.45, 0.12],
        [s * 0.46, 0.55, 0.15],
        [s * 0.7, 0.75, 0.1],
        [s * 0.78, 1.0, -0.04],
        [s * 0.7, 1.2, -0.16],
      ],
      [0.1, 0.09, 0.068, 0.042, 0.012],
      HORN,
      2.6,
    );
    [-0.2, -0.32, -0.43, -0.54].forEach((z, i) =>
      tooth(out, [s * (0.16 - 0.02 * i), 0.13, z], i === 3 ? 0.17 : 0.09, i === 3 ? 0.035 : 0.028),
    );
  }
  return out;
})();

/** A skull at `at` (its foot), looking along the yaw (a player's) and the pitch, `k` times its size. */
export const beast = (at: V, yaw: number, pitch: number, k: number, roll = 0) =>
  place(o, BEAST, at as Vec3, basis(yaw, pitch, roll), [0, 0, 0], k);
