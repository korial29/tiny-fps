// The Jarl's teeth (data/teeth.ts): two rows round the jaws' arc, each tooth a crown of its own kind: a flat incisor, a canine, a
// molar, its root in the steel. Ivory, matt: white in shade, no light of their own.
import { dot, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { mean, quad, vertex } from '../shape/emit';
import { gridNormals } from '../shape/normal';
import { tube } from '../shape/sweep';
import { along, pow } from '../shape/vec';
import type { Jaws } from './data/teeth';
import { IVORY, METAL, NECK, SKULL_BONE, SKULL_DEEP } from './data/paint';
import { dice } from './wrap';

/** Down a crown from its root: where, then each kind's width and thickness there, of its own: an incisor's, a canine's, a molar's. */
const DOWN = [0, 0.3, 0.6, 0.85, 0.97, 1];
const CROWN: [wide: number[], thick: number[]][] = [
  [
    [0.74, 0.88, 0.98, 1, 0.9, 0.5],
    [1, 1, 0.82, 0.55, 0.36, 0.1],
  ],
  [
    [0.8, 0.96, 0.94, 0.62, 0.28, 0.05],
    [1, 1.05, 0.9, 0.6, 0.3, 0.05],
  ],
  [
    [0.78, 0.92, 1, 0.98, 0.84, 0.4],
    [0.95, 1.05, 1.1, 1, 0.75, 0.3],
  ],
];
/** Fewer rings from further: which of them. */
const RINGS = [
  [0, 3, 5],
  [0, 2, 3, 5],
  [0, 1, 2, 3, 4, 5],
];

/**
 * A tooth from `root` to `tip`, facing `out`, `w` half its width and `d` half its thickness, `tint` from its neck's colour
 * (0) to ivory (1), `shade` of it.
 */
export const tooth = (
  o: number[],
  root: Vec3,
  tip: Vec3,
  out: Vec3,
  [w, d, kind]: [number, number, number],
  lod: number,
  tint = 1,
  shade = 1,
) => {
  const way = unit(sub(tip, root));
  const side = unit([-out[2], 0, out[0]]);
  const sides = lod > 2 ? 10 : lod ? 6 : 4;
  const rings = RINGS[lod > 2 ? 2 : lod ? 1 : 0];
  const [wide, thick] = CROWN[kind];
  const long = Math.hypot(...sub(tip, root));
  // Square in its section, more than an egg; the seam of its grid behind.
  const g = rings.map(k =>
    Array.from({ length: sides + 1 }, (_, j) => {
      const a = (2 * Math.PI * (j % sides)) / sides;
      const p = along(along(root, way, long * DOWN[k]), side, w * wide[k] * pow(Math.sin(a), 0.7));
      return along(p, out, -d * thick[k] * pow(Math.cos(a), 0.7));
    }),
  );
  let n = gridNormals(g);
  // Ahead's own normal tells which way they face.
  if (dot(n[0][sides >> 1], out) < 0) {
    n = n.map(r => r.map(v => v.map(c => -c) as Vec3));
  }
  for (let i = 1; i < rings.length; i++) {
    for (let j = 1; j <= sides; j++) {
      const at = [
        [i - 1, j - 1],
        [i - 1, j],
        [i, j],
        [i, j - 1],
      ];
      const m = at.map(([a, b]) => n[a][b]);
      quad(
        at.map(([a, b]) => g[a][b]),
        mean(m),
        k => {
          const [a, b] = at[k];
          const t = Math.min(1, DOWN[rings[a]] / 0.5);
          vertex(
            o,
            g[a][b],
            m[k],
            mix(NECK, IVORY, t * tint).map(c => c * shade),
            -1,
          );
        },
      );
    }
  }
};

/** The two rows of the jaws `m`, in the head's space. */
export const rows = (o: number[], m: Jaws, lod: number) => {
  const { z: front, wide: across, deep } = m.arc;
  m.rows.forEach((row, low) => {
    for (const s of [1, -1]) {
      let a = 0;
      const step = (by: number) => {
        // A turn of the arc for a length along it.
        for (let i = 0; i < 4; i++) {
          a += by / 4 / Math.hypot(across * Math.cos(a), deep * Math.sin(a));
        }
      };
      row.forEach(([wide, thick, root, tip, kind], i) => {
        step(wide / 2);
        const [x, z] = [across * Math.sin(a), front + deep * (1 - Math.cos(a))];
        const y = m.meet[low] + m.rise[low] * (a / 1.4) ** 2;
        const out = unit([deep * Math.sin(a), 0, -across * Math.cos(a)]);
        step(wide / 2);
        const luck = (k: number) => dice(i + 7 * low + (s > 0 ? 0 : 31), k) - 0.5;
        const up = low ? -1 : 1;
        const face: Vec3 = unit([s * out[0] + 0.14 * luck(1), 0, out[2]]);
        const at = (h: number, lean: number): Vec3 =>
          along(
            along([s * x, y + up * h, z], face, low ? -m.bite : 0),
            [-face[2], 0, face[0]],
            lean,
          );
        tooth(
          o,
          at(root, 0),
          at(tip + 0.003 * luck(2), 0.0022 * luck(3)),
          face,
          // A hair wider than its place: no light between two.
          [wide * (0.54 + 0.04 * luck(4)), thick, kind],
          lod,
          1 + 0.14 * (luck(5) - 0.5),
          m.shade,
        );
        if (m.roots && lod > 2) {
          // Its root, swelling in the dark steel of the gum.
          const { long, thick: fat, out: proud } = m.roots;
          tube(
            o,
            [-0.002, 0.3 * long, 0.7 * long, long].map(h => along(at(root + h, 0), face, proud)),
            k => [[1, 1, 0.8, 0.3][k] * fat],
            7,
            (_, k) => mix(SKULL_DEEP, SKULL_BONE, [0.02, 0.14, 0.3, 0.55][k]),
            face,
            false,
            METAL,
          );
        }
      });
    }
  });
};
