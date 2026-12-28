// The landmark (2026-12-28: one tall mark over the roofs, seen from everywhere, not to be climbed): a forged mast
// on the drum of the east wall, by the hall, out of any reach; a claw of petals listens on its head, bones and hides
// hang from its yard.
import type { Vec3 } from '../../../mesh';
import { cross, unit } from '../../../mesh';
import { patch, ring, swept } from '../../../shape/rounded';
import { facet, lamp, rod } from '../../../yard/kit';
import type { Stuff } from '../../stuff';
import { blade, facing, forged, line, mark, plate, shield } from './alloy';
import type { To } from './alloy';
import { GLOW, PELT } from './data';
import { bone, skull } from './logs';

/** The drum it stands on (DRUMS.at), its foot and its head over the yard. */
export const MAST = { x: 34.5, z: -6.5, y0: 5.9, y1: 15.4 } as const;
/** The dish: how big against its own drawing, where it listens: over the yard, toward the gate. */
const [SIZE, WAY]: [number, Vec3] = [2.1, [-0.78, 0.3, 0.42]];
const R = 1.35;

export const mast = (s: Stuff) => {
  const { x, z, y0, y1 } = MAST;
  const alloy = forged(s, 1.1);
  swept(alloy, ring(x, z, 0.5, 6), [
    [1.5, y0],
    [0.9, y0 + 0.5],
    [0.12, y0 + 1.3],
    [0.02, y0 + 4],
    [0.12, y0 + 4.15],
    [0.12, y0 + 4.5],
    [-0.08, y0 + 4.65],
    [-0.2, y1],
  ]);
  for (let i = 0; i < 4; i++) {
    const e = (i * Math.PI) / 2 + Math.PI / 4;
    const [c, d] = [Math.cos(e), Math.sin(e)];
    const P = (r: number, y: number): Vec3 => [x + r * c, y, z + r * d];
    blade(alloy, [P(1.9, y0 + 0.2), P(1.75, y0 + 1.6), P(0.6, y0 + 3.9)], [0.5, 0.4, 0], 0.14, [
      -d,
      0,
      c,
    ]);
  }
  // Toward the yard and out: a plate with its line and its mark.
  for (const way of [-1, 1]) {
    const to = facing([x + way * 0.4, 0, z], [way, 0]);
    plate(s, to, shield(0.4, y0 + 1.5, y0 + 4, 0.32), { deep: 0.2, cut: 0.07 });
    line(
      s,
      to,
      [
        [0, y0 + 1.8],
        [0, y0 + 3.6],
      ],
      0.212,
      0.12,
    );
    line(
      s,
      to,
      [
        [0, y0 + 4.8],
        [0, y1 - 1.2],
      ],
      0.05,
      0.1,
    );
    mark(s, to, [0, y0 + 4.32], 0.4, 1, 0.24);
  }
  // Its yard, along the wall: tusks at the ends, a skull and hides hung from it.
  const h = y0 + 5.6;
  rod(alloy, [x, h, z - 2.1], [x, h, z + 2.1], 0.12, 6);
  const white = bone(s, 1.15, p => p);
  for (const e of [-1, 1]) {
    const q: Vec3[] = [
      [x, h - 0.1, z + e * 1.9],
      [x, h + 0.5, z + e * 2.7],
      [x, h + 1.7, z + e * 2.8],
    ];
    rod(white, q[0], q[1], 0.19, 6, 0.14);
    rod(white, q[1], q[2], 0.14, 6, 0.02);
    for (const side of [-1, 1]) {
      const v = (a: number, y: number, u: number) =>
        [[x + side * 0.02, y, z + e * a] as Vec3, [side, 0, 0] as Vec3, a, u] as const;
      patch(s.of('rust', 1.5, PELT), [
        v(0.75, h - 0.05, 0),
        v(1.75, h - 0.05, 0),
        v(1.6, h - 1.9, 1.9),
        v(1.05, h - 2.4, 2.4),
      ]);
    }
  }
  const face = facing([x - 0.42, h, z], [-1, 0]);
  skull(s, face, 1.7);
  dish(s);
};

const dish = (s: Stuff) => {
  const { x: mx, z: mz, y1 } = MAST;
  const z = unit(WAY);
  const x = unit(cross([0, 1, 0], z));
  const y = cross(z, x);
  const o: Vec3 = [mx - 0.5, y1 + 0.5, mz + 0.27];
  const to: To = ([a, b, c]) =>
    [0, 1, 2].map(i => o[i] + SIZE * (a * x[i] + b * y[i] + c * z[i])) as Vec3;
  const [inner, outer] = [forged(s, 1.9, to), forged(s, 0.75, to)];
  const n = 8;
  const P = (i: number, r: number, c: number): Vec3 => {
    const t = (i * 2 * Math.PI) / n;
    return [r * Math.cos(t), r * Math.sin(t), c];
  };
  for (let i = 0; i < n; i++) {
    for (const [r0, c0, r1, c1] of [
      [0.16, 0, 0.75, 0.16],
      [0.75, 0.16, R, 0.55],
    ]) {
      const q = [P(i, r0, c0), P(i + 1, r0, c0), P(i + 1, r1, c1), P(i, r1, c1)];
      facet(inner, q, [0, 0, -9]);
      // Its back a hand behind: on one plane the two would shimmer.
      facet(
        outer,
        q.map(([a, b, c]): Vec3 => [a, b, c - 0.07]),
        [0, 0, 9],
      );
    }
    // A ring of light round it, broken between the petals.
    const [p, q] = [P(i + 0.12, 0.86, 0.25), P(i + 0.88, 0.86, 0.25)];
    const [u, v] = [P(i + 0.88, 0.93, 0.3), P(i + 0.12, 0.93, 0.3)];
    lamp(outer.out, [p, q, u, v], [0, 0, -9], GLOW, to);
    if (i % 2) {
      continue;
    }
    // Four claws over its rim.
    const t = ((i + 0.5) * 2 * Math.PI) / n;
    const [c, d] = [Math.cos(t), Math.sin(t)];
    blade(
      outer,
      [
        [R * 0.84 * c, R * 0.84 * d, 0.44],
        [R * 1.16 * c, R * 1.16 * d, 0.85],
        [R * 1.12 * c, R * 1.12 * d, 1.5],
      ],
      [0.36, 0.26, 0],
      0.06,
      [c, d, -0.6],
    );
  }
  rod(inner, [0, 0, 0], [0, 0, 1], 0.06, 5, 0.03);
  rod(outer, [0, 0, -0.5], [0, 0, 0.02], 0.24, 7, 0.3);
  rod(forged(s, 1), to([0, 0, -0.4]), [mx, y1 - 0.4, mz], 0.24, 6);
};
