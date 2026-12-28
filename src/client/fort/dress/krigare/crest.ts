// What says the hall from 25 m (2026-12-28: from outside the fort still read as a wooden village): a crest like one
// great blade with the biggest skull set in it, over the door and on each gable, and the two tall ribs that frame
// the door and close over the eave.
import type { Vec3 } from '../../../mesh';
import { facet, lamp } from '../../../yard/kit';
import type { Stuff } from '../../stuff';
import { blade, forged, line, mark } from './alloy';
import type { Pt, To } from './alloy';
import { GLOW } from './data';
import { skull } from './logs';

/** Half the crest's outline, from its lower point up to its tip, about the skull's middle. */
const EDGE: readonly Pt[] = [
  [0.12, -2.1],
  [0.95, -1.45],
  [1.45, -0.1],
  [1.5, 1.1],
  [0.95, 2.9],
  [0.62, 4.2],
  [0, 6.2],
];
/** Its flat's share of that width, how far it stands out of the edge, and the back's. */
const [FLAT, OUT, BACK] = [0.58, 0.34, 0.3];

/** One, `to` its frame, `k` its size, the skull `set` times as big again. */
export const crest = (s: Stuff, to: To, k: number, set = 3.9) => {
  const at = ([x, y, z]: Vec3) => to([x * k, y * k, z * k]);
  const [flat, edge, back] = [0.95, 1.6, 0.8].map(l => forged(s, l, at));
  for (let i = 0; i + 1 < EDGE.length; i++) {
    const [[a, y0], [b, y1]] = [EDGE[i], EDGE[i + 1]];
    const inside: Vec3 = [0, (y0 + y1) / 2, 0];
    const z = (w: number) => (w ? OUT : 0);
    facet(
      flat,
      [
        [-a * FLAT, y0, z(a)],
        [a * FLAT, y0, z(a)],
        [b * FLAT, y1, z(b)],
        [-b * FLAT, y1, z(b)],
      ].slice(0, b ? 4 : 3) as Vec3[],
      inside,
    );
    for (const e of [-1, 1]) {
      const [p, q]: Vec3[] = [
        [e * a, y0, 0],
        [e * b, y1, 0],
      ];
      const [f, g]: Vec3[] = [
        [e * a * FLAT, y0, z(a)],
        [e * b * FLAT, y1, z(b)],
      ];
      facet(edge, b ? [p, q, g, f] : [p, q, f], inside);
      facet(back, [p, q, [0, y1, b ? -BACK : 0], [0, y0, -BACK]], inside);
    }
  }
  for (const e of [-1, 1]) {
    // Two barbs a side, like his wrist's blades.
    for (const [y, l] of [
      [0.4, 1],
      [1.9, 0.72],
    ]) {
      const x = y < 1 ? 1.35 : 1.15;
      blade(
        edge,
        [
          [e * x, y, 0.05],
          [e * (x + 0.75 * l), y + 0.5 * l, 0.12],
          [e * (x + 1.15 * l), y + 1.7 * l, 0.02],
        ],
        [0.34 * l, 0.28 * l, 0],
        0.09,
        [0, 0, 1],
      );
    }
    const side: To = ([x, y, z]) => at([e * x, y, z]);
    line(
      s,
      side,
      [
        [0.42, 2.75],
        [0.26, 3.2],
        [0.26, 4.1],
        [0.07, 4.9],
      ],
      OUT + 0.012,
      0.09,
    );
    line(
      s,
      side,
      [
        [0.4, -1.42],
        [0.1, -1.75],
      ],
      OUT + 0.012,
      0.09,
    );
  }
  mark(s, at, [0, 2.45], 0.62, 1, OUT + 0.012);
  skull(s, ([x, y, z]) => at([x, y + 0.35, z + OUT - 0.06]), set);
};

/** A rib's way up from the ground, right of the door: across, up, out of the wall; half its width, half its depth. */
const RIB = [
  [2.14, 0, 0.17, 0.42, 0.2],
  [2.1, 1.3, 0.16, 0.36, 0.18],
  [1.98, 2.7, 0.18, 0.25, 0.18],
  [1.96, 4.3, 0.5, 0.26, 0.2],
  [2.12, 5.4, 1.4, 0.32, 0.22],
  [2.32, 6.3, 2.05, 0.38, 0.24],
  [2.55, 7.7, 2.25, 0.38, 0.22],
  [2.5, 9.3, 1.95, 0.3, 0.17],
  [2.05, 11.2, 1.3, 0, 0],
] as const;

/** Their long lines, a shade under the others. */
const DIM = GLOW.map(c => c * 0.8);

/** The two of them, a red line up each. */
export const mandibles = (s: Stuff, to: To) => {
  for (const e of [-1, 1]) {
    const [flat, edge] = [forged(s, 1, to), forged(s, 1.55, to)];
    const rows = RIB.map(([x, y, z, w, d]) => {
      const p = (a: number, b: number): Vec3 => [e * x + a * w, y, z + b * d];
      return [p(-1, -1), p(-1, 0.1), p(-0.5, 1), p(0.5, 1), p(1, 0.1), p(1, -1)];
    });
    for (let i = 0; i + 1 < rows.length; i++) {
      const [lo, hi] = [rows[i], rows[i + 1]];
      const inside = [0, 1, 2].map(j => (lo[0][j] + lo[3][j]) / 2) as Vec3;
      const tip = i + 2 === rows.length;
      for (let j = 0; j < 6; j++) {
        // Its back shows only where it is clear of the wall.
        if (j === 5 && i < 3) {
          continue;
        }
        const n = (j + 1) % 6;
        facet(
          j === 1 || j === 3 ? edge : flat,
          tip ? [lo[j], lo[n], hi[0]] : [lo[j], lo[n], hi[n], hi[j]],
          inside,
        );
      }
      if (i && !tip) {
        const m = (q: Vec3[], a: number): Vec3 => [
          (q[2][0] + q[3][0]) / 2 + a,
          q[2][1],
          q[2][2] + 0.012,
        ];
        lamp(flat.out, [m(lo, -0.05), m(lo, 0.05), m(hi, 0.05), m(hi, -0.05)], inside, DIM, to);
      }
    }
  }
};
