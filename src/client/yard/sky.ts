// What stands round the yard, over its walls: the tower crane on the Lowline's roof, its jib across the
// yard's corner with a container on its hook, and the landing pad on the terrace to the east.
import type { Vec3 } from '../mesh';
import { TEX } from '../../shared/types';
import { CRANE, LIGHTS, PAD } from './data';
import { frame, ink, laid, lampBox, rod, slab, stripes } from './kit';
import type { Paint, Shop } from './kit';

/** A square lattice boom along z from `a` to `b`, in the frame `to`: four chords, their braces by turns. */
const boom = (
  s: Shop,
  to: (p: Vec3) => Vec3,
  a: number,
  b: number,
  half: number,
  bay: number,
  thick = 0.09,
) => {
  const k = ink(s, s.flat.base, 'hazard', 0.95, undefined, to);
  const n = Math.max(1, Math.round((b - a) / bay));
  const ring = [
    [-half, -half],
    [half, -half],
    [half, half],
    [-half, half],
  ];
  ring.forEach(([x, y], c) => {
    rod(k, [x, y, a], [x, y, b], thick, 4);
    const [u, v] = ring[(c + 1) % 4];
    for (let i = 0; i < n; i++) {
      const [p, q] = [a + (i * (b - a)) / n, a + ((i + 1) * (b - a)) / n];
      const [f, g]: [Vec3, Vec3] =
        (i + c) % 2
          ? [
              [x, y, p],
              [u, v, q],
            ]
          : [
              [u, v, p],
              [x, y, q],
            ];
      rod(k, f, g, thick * 0.6, 4);
    }
  });
};

const crane = (s: Shop) => {
  const { foot, half, bay, jib, way, out, tail, hook, load } = CRANE;
  const [x, y, z] = foot;
  // The mast: the boom stood up.
  boom(s, ([a, b, d]) => [x + a, d, z + b], y, jib, half, bay, 0.11);
  slab(ink(s, s.full.base, 'plain', 0.9), [x - 1.8, y, z - 1.8], [x + 1.8, y + 0.8, z + 1.8], 0.12);
  // The jib along +z of its frame, over the yard; the tail and its weights behind.
  const f = frame([x, jib + 0.9, z], Math.atan2(way[0], way[1]));
  boom(s, f, 1.2, out, 0.55, 1.7, 0.075);
  boom(s, f, -tail, -1.2, 0.55, 1.7, 0.075);
  slab(
    ink(s, s.full.base, 'plain', 0.8, undefined, f),
    [-0.9, -2.2, -tail],
    [0.9, 0.5, -tail + 2.6],
    0.15,
  );
  slab(ink(s, s.full.base, 'gun', 1, undefined, f), [-1.1, -1, -1.3], [1.1, 0.3, 1.3], 0.1);
  // The cab, its glass, the head and its stays.
  slab(ink(s, s.full.base, 'cobalt', 1, undefined, f), [0.9, -2.4, 0.2], [2.5, -0.1, 2.3], 0.12);
  slab(ink(s, s.full.base, 'plain', 1, TEX.GLASS, f), [1.02, -1.7, 2.26], [2.38, -0.5, 2.36], 0.04);
  const stay = ink(s, s.flat.base, 'gun', 0.9, undefined, f);
  const head: Vec3 = [0, 6.4, 0];
  for (const e of [-1, 1]) {
    rod(ink(s, s.flat.base, 'hazard', 0.95, undefined, f), [e * 0.55, 0.3, 0.9], head, 0.09, 5);
    rod(ink(s, s.flat.base, 'hazard', 0.95, undefined, f), [e * 0.55, 0.3, -0.9], head, 0.09, 5);
  }
  rod(stay, head, [0, 0.55, out * 0.72], 0.05, 4);
  rod(stay, head, [0, 0.55, -tail + 1], 0.05, 4);
  lampBox(s.full.bare, [-0.15, 6.4, -0.15], [0.15, 6.75, 0.15], LIGHTS.red, f);
  lampBox(s.full.bare, [-0.13, 0.6, out - 0.2], [0.13, 0.9, out + 0.06], LIGHTS.red, f);
  // The trolley, the falls, the hook's block, the load on its slings.
  const low = load - jib - 0.9;
  slab(
    ink(s, s.full.base, 'gun', 1, undefined, f),
    [-0.7, -1, hook - 0.9],
    [0.7, -0.6, hook + 0.9],
    0.06,
  );
  for (const e of [-0.3, 0.3]) {
    rod(stay, [e, -1, hook], [e * 0.6, low + 5.4, hook], 0.035, 4);
  }
  slab(
    ink(s, s.full.base, 'hazard', 1, undefined, f),
    [-0.35, low + 4.7, hook - 0.25],
    [0.35, low + 5.5, hook + 0.25],
    0.08,
  );
  // The load hangs a little turned.
  const [hx, , hz] = f([0, 0, hook]);
  const g = frame([hx, load, hz], 0.35);
  for (const [a, b] of [
    [-1.15, -2.9],
    [1.15, -2.9],
    [1.15, 2.9],
    [-1.15, 2.9],
  ]) {
    rod(ink(s, s.flat.base, 'gun', 0.9, undefined, g), [0, 4.75, 0], [a, 2.6, b], 0.03, 4);
  }
  const box = ink(s, s.full.base, 'cobalt', 1, undefined, g);
  slab(box, [-1.2, 0, -3], [1.2, 2.6, 3], 0.06);
  for (let q = -2.7; q < 2.8; q += 0.6) {
    slab(box, [-1.27, 0.15, q - 0.14], [1.27, 2.45, q + 0.14], 0.05);
    slab(box, [-1.1, -0.06, q - 0.14], [1.1, 0.05, q + 0.14], 0.03);
  }
};

const pad = (s: Shop) => {
  const { at, r, y, thick, sides } = PAD;
  const [x, z] = at;
  const P = (q: number, k: number, h: number): Vec3 => {
    const a = (2 * Math.PI * (k + 0.5)) / sides;
    return [x + q * Math.cos(a), h, z + q * Math.sin(a)];
  };
  // The deck: a drum of flats, its lip striped, a lamp at each corner.
  rod(ink(s, s.full.base, 'gun', 1), [x, y - thick, z], [x, y, z], r, sides);
  for (let k = 0; k < sides; k++) {
    const [p, q] = [P(r, k, y - thick + 0.05), P(r, k + 1, y - thick + 0.05)];
    const a = (2 * Math.PI * (k + 1)) / sides;
    const n: Vec3 = [Math.cos(a), 0, Math.sin(a)];
    const e = p.map((v, i) => v + 0.012 * n[i]) as Vec3;
    stripes(s, s.full.base, e, [q[0] - p[0], 0, q[2] - p[2]], [0, thick - 0.1, 0], n, 0.7);
    const l = P(r - 0.2, k, y);
    lampBox(
      s.full.bare,
      [l[0] - 0.09, y, l[2] - 0.09],
      [l[0] + 0.09, y + 0.2, l[2] + 0.09],
      LIGHTS.pad,
    );
    // Its legs, and the trusses between.
    if (k % 2 === 0) {
      const foot = P(r - 2.4, k, 14.5);
      const under = P(r - 0.7, k, y - thick);
      rod(ink(s, s.flat.base, 'gun', 0.8), foot, under, 0.14, 6);
      rod(ink(s, s.flat.base, 'gun', 0.8), foot, P(r - 3.4, k + 2, y - thick), 0.08, 5);
    }
  }
  // Its paint: a ring, and the arrow to land by.
  const mark = (paint: Paint, q: [number, number][]) =>
    laid(ink(s, s.full.bare, paint, 1, TEX.PAINT), q, y + 0.03);
  for (let k = 0; k < sides; k++) {
    const [a, b, c, d] = [
      P(r - 2.4, k, y),
      P(r - 1.9, k, y),
      P(r - 1.9, k + 1, y),
      P(r - 2.4, k + 1, y),
    ];
    mark(
      'hazard',
      [a, b, c, d].map(([u, , v]) => [u, v]),
    );
  }
  for (const e of [-1, 1]) {
    mark('cobalt', [
      [x - 4.5, z],
      [x - 2.4, z],
      [x + 3.4, z + e * 3.6],
      [x + 1.2, z + e * 4.2],
    ]);
  }
  // A windsock on its pole, at the pad's near edge.
  const w = P(r + 0.4, 9, y);
  rod(
    ink(s, s.flat.base, 'plain', 0.9, TEX.STEEL),
    [w[0], 14.5, w[2]],
    [w[0], y + 5, w[2]],
    0.06,
    6,
  );
  for (let i = 0; i < 4; i++) {
    rod(
      ink(s, s.full.base, i % 2 ? 'plain' : 'hazard', 1, TEX.PAINT),
      [w[0] + 0.05 * i, y + 4.8 - 0.09 * i, w[2] + 0.55 * i],
      [w[0] + 0.05 * (i + 1), y + 4.71 - 0.09 * i, w[2] + 0.55 * (i + 1)],
      0.34 - 0.05 * i,
      8,
      0.29 - 0.05 * i,
    );
  }
};

export const around = (s: Shop) => {
  crane(s);
  pad(s);
};
