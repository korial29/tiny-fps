// The pieces a burst crawler flies into (splash.ts), each built once, about a metre across, placed and
// scaled every frame: shards of its ribbed plates, lengths of its legs. Both lie flat along x and z.
import { rng } from '../../../shared/maths/rng';
import type { Vec3 } from '../../mesh';
import { FLESH, LEG_R, PLATE, SINEW, SWELL } from '../crawler/data';
import { limb } from '../crawler/shape';
import { SHARD_CUP, SHARD_THICK } from './data';

/** A broken plate: 5 to 7 uneven corners round a raised middle, its back dark, its underside fleshy. */
const shard = (seed: number): number[] => {
  const next = rng(seed);
  const n = 5 + (seed % 3);
  const rim = Array.from({ length: n }, (_, i): Vec3 => {
    const a = ((i + 0.6 * next()) / n) * 2 * Math.PI;
    const r = 0.5 + 0.5 * next();
    // Longer than wide, as a plate torn across.
    return [Math.cos(a) * r * 0.7, -SHARD_CUP * r, Math.sin(a) * r];
  });
  const out: number[] = [];
  const face = (a: Vec3, b: Vec3, c: Vec3, rgb: number[]) => {
    const [u, v] = [a.map((x, i) => b[i] - x), a.map((x, i) => c[i] - x)];
    const m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...m) || 1;
    for (const p of [a, b, c]) {
      out.push(...p, m[0] / l, m[1] / l, m[2] / l, rgb[0], rgb[1], -1, rgb[2]);
    }
  };
  const under = (p: Vec3): Vec3 => [p[0], p[1] - SHARD_THICK, p[2]];
  const top: Vec3 = [0, 0, 0];
  rim.forEach((p, i) => {
    const q = rim[(i + 1) % n];
    face(top, q, p, PLATE);
    face(under(top), under(p), under(q), FLESH);
    face(p, q, under(q), SINEW);
    face(p, under(q), under(p), SINEW);
  });
  return out;
};

/** A length of leg `r0` to `r1` thick (of a piece a metre long), bent at its joint by `bend`, its end a claw or a torn stump. */
const leg = (r0: number, r1: number, bend: number, claw: boolean): number[] => {
  const out: number[] = [];
  const pts: Vec3[] = [
    [0, 0, 0.5],
    [bend, 0, 0.05],
    [bend * 0.5, 0, -0.3],
    [-bend * 0.4, 0, -0.5],
  ];
  const radii = [r0, r0 * 1.1, (r0 + r1) / 2, r1];
  limb(out, 0, pts, radii, 1, FLESH, SINEW, SWELL, claw ? 2 : Infinity, SINEW);
  return out;
};

/** The thickness of the crawler's leg over the length of a piece, thicker than life to read from afar. */
const THICK = (1.6 * LEG_R[1]) / 0.2;

export const SHARD_SHAPES = [3, 7, 11, 20].map(shard);
export const LEG_SHAPES = [
  leg(THICK, THICK * 0.2, 0.22, true),
  leg(THICK, THICK * 0.7, 0.3, false),
  leg(THICK * 0.8, THICK * 0.1, 0.12, true),
];
