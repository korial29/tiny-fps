// The electric katana: a curved steel blade whose edge glows cyan, a round guard and a wrapped grip,
// built from rings, and the hands that cut with it: where the grip goes in each of the three cuts.
// Model space has the right hand's grip at the origin, x right, y up, the point toward -z (like
// gun.ts); place() carries it to the world. No DOM.
import { glow as lit } from '../flag/flag';
import type { Vec3 } from '../mesh';
import { BASE, TALL, TIP } from './constants';
import { facets as loft, section } from '../shape/sweep';
import {
  BRASS,
  EDGE_DROP,
  EDGE_FAR,
  EDGE_NEAR,
  EDGE_R,
  GLOW,
  GRIP_A,
  GRIP_B,
  GRIP_FAR,
  GRIP_FROM,
  GRIP_FULL,
  GRIP_LONG,
  GRIP_NEAR,
  GUARD_FAR,
  GUARD_NEAR,
  GUARD_R,
  GUARD_SQUARE,
  IRON,
  RIDGE,
  ROUND_FAR,
  ROUND_NEAR,
  SPINE,
  STATIONS,
  STEEL,
  WRAP,
} from './data';
import { bend } from './maths';

/** The blade's rings, [forward, half height, half thickness]. */
const BLADE = STATIONS.map(([t, b, a]) => [BASE + (TIP - BASE) * t, b, a]);
const built: number[][] = [];
/** A ring of `n` points round (x, y) at `f` ahead, a superellipse of exponent `e` (shape/sweep.ts section()). */
const circ = (f: number, x: number, y: number, a: number, b: number, n: number, e = 1) =>
  section([x, y, -f], [1, 0, 0], [0, 1, 0], a, b, n, e);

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
  const st = BLADE.filter((_, i) => lod || i % 2 == 0 || i == BLADE.length - 1);
  // The blade's section: edge, ridge, spine, spine, ridge. Where it narrows its middle rises.
  const ring = ([f, b, a]: number[]): Vec3[] => {
    const y = bend(f) + (TALL - b) / 2;
    return [
      [0, y - b, -f],
      [a, y + RIDGE * b, -f],
      [SPINE * a, y + b, -f],
      [-SPINE * a, y + b, -f],
      [-a, y + RIDGE * b, -f],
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
          circ(
            f,
            0,
            bend(f) + (TALL - b) / 2 - b - EDGE_DROP,
            EDGE_R,
            EDGE_R,
            lod ? EDGE_NEAR : EDGE_FAR,
          ),
        ),
      [[0, bend(TIP) + TALL / 2, -TIP]],
    ],
    () => GLOW,
  );
  lit(out, from, 1);
  // Collar, guard, grip and pommel, each closed at both ends by a point.
  const cap = (f: number, y = 0): Vec3[] => [[0, y, -f]];
  const n = lod ? ROUND_NEAR : ROUND_FAR;
  loft(
    out,
    [
      cap(BASE - 0.026),
      ...[0.056, 0.066, 0.084].map(f => circ(f, 0, 0, 0.0066, 0.023, 6)),
      cap(0.084),
    ],
    () => BRASS,
  );
  const rim = (f: number, k: number) =>
    circ(f, 0, 0, GUARD_R * k, GUARD_R * k, lod ? GUARD_NEAR : GUARD_FAR, GUARD_SQUARE);
  loft(
    out,
    [cap(0.05), rim(0.05, 0.9), rim(0.053, 1), rim(0.06, 1), rim(0.063, 0.9), cap(0.063)],
    () => IRON,
  );
  const rings = lod ? GRIP_NEAR : GRIP_FAR;
  loft(
    out,
    [
      cap(GRIP_FROM),
      ...Array.from({ length: rings }, (_, i) => {
        const t = i / (rings - 1);
        // A little fuller in the middle than at its ends.
        const k = 1 + GRIP_FULL * Math.sin(Math.PI * t);
        return circ(GRIP_FROM - GRIP_LONG * t, 0, 0, GRIP_A * k, GRIP_B * k, n);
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
