// The war mask on the den's gate and pylons (docs/JARL.md): a skull of steel as the Jarl's own, with its net (jarl/field.ts)
// and its steel, but numbers of its own (data.ts SKULL), to read from across the den. Red eyes, pale teeth, no horns.
import { SHINE, mix } from '../mesh';
import type { Vec3 } from '../mesh';
import { carve, mass, net } from '../jarl/field';
import type { Field } from '../jarl/field';
import { EDGE, IRON } from '../jarl/data/paint';
import { ease } from '../shape/ease';
import { face, ink, o, setO } from '../hulk/common';
import type { V } from '../hulk/types';
import { GAZE, GLOW, HOLES, IVORY, SHUT, SKULL, TEETH } from './data';

/** Its cells, a head's size: four times that as it stands. */
const CELL = 0.0125;

let made: number[] | undefined;
/** Its vertices, a head's size, looking along -z: made once. */
export const skullOfSteel = (): number[] => {
  if (made) {
    return made;
  }
  const out: number[] = [];
  const [solid, holes] = [mass(SKULL), mass(HOLES.map(h => ({ ...h, k: 0.001 })))];
  const f: Field = (px, y, z) => {
    const x = Math.abs(px);
    return carve(solid(x, y, z), holes(x, y, z), 0.004);
  };
  const m = net(f, [0, -0.08, -0.25], [0.18, 0.44, 0.22], CELL);
  const tint = m.p.map(([x, y, z], i) => {
    const [a, b, c] = m.n[i];
    if (holes(Math.abs(x), y, z) < 0.006) {
      return [...SHUT, -1];
    }
    // Worn bright where it is bent the most.
    const bent = (f(x - a * 0.012, y - b * 0.012, z - c * 0.012) + 0.012) / 0.012;
    return [...mix(IRON, EDGE, 0.5 + 0.5 * ease(bent * 1.5)), SHINE];
  });
  for (const i of m.t) {
    const [r, g, b, l] = tint[i];
    out.push(...m.p[i], ...m.n[i], r, g, l, b);
  }
  const was = o;
  setO(out);
  const [a, b, w] = GAZE;
  for (const s of [-1, 1]) {
    // The eye: a shard of light, six-sided, slanting up and out.
    const at = (t: number, up: number): V => [
      s * (a[0] + (b[0] - a[0]) * t),
      a[1] + (b[1] - a[1]) * t + up * w,
      a[2] + (b[2] - a[2]) * t - 0.012,
    ];
    face(
      [at(0, 0), at(0.2, 0.7), at(0.75, 1), at(1, 0.6), at(0.8, -0.8), at(0.2, -0.9)],
      ink(GLOW, 1.4, -2),
      [0, 0.19, 0.2],
    );
    for (const [x, root, tip, half] of TEETH) {
      const z = -0.196 + 0.62 * x;
      const mid = (root + tip) / 2;
      const turn = 0.62 * half;
      // A peg: a flat front, its flanks turned back, narrower at its tip.
      const ring = (y: number, k: number): Vec3[] =>
        [
          [-1, 0.008],
          [-0.55, -0.002],
          [0.55, -0.002],
          [1, 0.008],
        ].map(([u, d]) => [s * (x + u * half * k), y, z + d + u * turn * k]);
      const [p, q, r] = [ring(root, 1), ring(mid, 0.95), ring(tip, 0.45)];
      const inside = [s * x * 0.5, mid, 0.1];
      for (let i = 0; i < 3; i++) {
        face([p[i], p[i + 1], q[i + 1], q[i]], ink(IVORY, i === 1 ? 0.8 : 0.5, -2), inside);
        face([q[i], q[i + 1], r[i + 1], r[i]], ink(IVORY, i === 1 ? 1 : 0.62, -2), inside);
      }
    }
  }
  setO(was);
  return (made = out);
};
