// The electric katana: a curved steel blade whose edge glows cyan, a round guard and a wrapped grip,
// built from rings, and the hands that cut with it: where the grip goes in each of the three cuts.
// Model space has the right hand's grip at the origin, x right, y up, the point toward -z (like
// gun.ts); place() carries it to the world. No DOM.
import { glow as lit } from '../flag';
import type { Vec3 } from '../mesh';
import { BASE, TALL, TIP } from './constants';
import { circ, loft } from './loft';
import { bend } from './maths';

/** [share of the blade, half height, half thickness] from the root: it tapers to a point, the thickness too. */
const STATIONS = [
  [0, TALL, 0.0041],
  [0.07, TALL, 0.0041],
  [0.17, 0.0188, 0.0041],
  [0.31, 0.0183, 0.004],
  [0.44, 0.0178, 0.0039],
  [0.58, 0.0172, 0.0036],
  [0.71, 0.0166, 0.0034],
  [0.82, 0.016, 0.0031],
  [0.9, 0.015, 0.0026],
  [0.96, 0.0122, 0.0019],
  [0.984, 0.0074, 0.001],
  [1, 0, 0],
].map(([t, b, a]) => [BASE + (TIP - BASE) * t, b, a]);

const STEEL = [
  [0.7, 0.78, 0.9],
  [0.16, 0.2, 0.3],
  [0.07, 0.09, 0.14],
];
const GLOW = [0.5, 1.9, 2.3];
const WRAP = [
  [0.26, 0.09, 0.5],
  [0.06, 0.04, 0.12],
];
const IRON = [0.1, 0.09, 0.14];
const BRASS = [0.5, 0.4, 0.16];
const built: number[][] = [];

/**
 * The katana at a level of detail (0 far, 1 near), built once, in the vertex format of mesh.ts: the
 * blade (bevelled edge, a ridge, a spine, a point), a thin cyan glow along its edge, a collar, a
 * rounded-square guard, a grip wrapped in a violet check and a pommel with a glowing bead.
 */
export const katana = (lod: number): number[] => {
  if (built[lod]) {
    return built[lod];
  }
  const out: number[] = [];
  const st = STATIONS.filter((_, i) => lod || i % 2 == 0 || i == STATIONS.length - 1);
  // The blade's section: edge, ridge, spine, spine, ridge. Where it narrows its middle rises.
  const ring = ([f, b, a]: number[]): Vec3[] => {
    const y = bend(f) + (TALL - b) / 2;
    return [
      [0, y - b, -f],
      [a, y + 0.15 * b, -f],
      [0.6 * a, y + b, -f],
      [-0.6 * a, y + b, -f],
      [-a, y + 0.15 * b, -f],
    ];
  };
  loft(out, st.map(ring), (_, k) => STEEL[k % 4 == 0 ? 0 : k == 2 ? 2 : 1]);
  // The edge: a thin strip of light just under it.
  const from = out.length;
  loft(
    out,
    [
      ...st
        .slice(0, -1)
        .map(([f, b]) =>
          circ(f, 0, bend(f) + (TALL - b) / 2 - b - 0.0012, 0.0026, 0.0026, lod ? 5 : 3),
        ),
      [[0, bend(TIP) + TALL / 2, -TIP]],
    ],
    () => GLOW,
  );
  lit(out, from, 1);
  // Collar, guard, grip and pommel, each closed at both ends by a point.
  const cap = (f: number, y = 0): Vec3[] => [[0, y, -f]];
  const n = lod ? 8 : 5;
  loft(
    out,
    [
      cap(BASE - 0.026),
      ...[0.056, 0.066, 0.084].map(f => circ(f, 0, 0, 0.0066, 0.023, 6)),
      cap(0.084),
    ],
    () => BRASS,
  );
  const rim = (f: number, k: number) => circ(f, 0, 0, 0.038 * k, 0.038 * k, lod ? 16 : 8, 0.6);
  loft(
    out,
    [cap(0.05), rim(0.05, 0.9), rim(0.053, 1), rim(0.06, 1), rim(0.063, 0.9), cap(0.063)],
    () => IRON,
  );
  const rings = lod ? 20 : 9;
  loft(
    out,
    [
      cap(0.052),
      ...Array.from({ length: rings }, (_, i) => {
        const t = i / (rings - 1);
        // A little fuller in the middle than at its ends.
        const k = 1 + 0.1 * Math.sin(Math.PI * t);
        return circ(0.052 - 0.262 * t, 0, 0, 0.0114 * k, 0.0136 * k, n);
      }),
    ],
    (i, k) => WRAP[(i + k) & 1],
  );
  const pommel = (f: number) => circ(f, 0, 0, 0.013, 0.0154, n);
  loft(out, [cap(-0.202), pommel(-0.206), pommel(-0.218), cap(-0.22)], () => IRON);
  const bead = out.length;
  loft(out, [cap(-0.22), circ(-0.222, 0, 0, 0.006, 0.006, 5), cap(-0.23)], () => GLOW);
  lit(out, bead, 1);
  return (built[lod] = out);
};
