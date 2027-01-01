// The great fire behind him (docs/JARL.md; the user, 2027-01-01): a reactor, a basin of armour plates with six claws
// of steel closing over a core at white heat, its coals round it. The brightest thing in the den.
import { FLOOR, PYRE } from '../../shared/den/data';
import { hash } from '../../shared/maths/hash';
import { face, gy, ink, mid, o } from '../hulk/common';
import type { V } from '../hulk/types';
import { CORE, EMBER, REACTOR, WALL } from './data';
import {
  DARK,
  STEEL,
  WORN,
  bolt,
  cutRect,
  facing,
  flat,
  lamp,
  plate,
  plating,
  rect,
  standing,
} from './steel';
import type { To } from './steel';

/** The core's outline: its radius at each height. */
const HEART: readonly (readonly [r: number, y: number])[] = [
  [0.05, 0.9],
  [0.72, 1.3],
  [1.02, 1.85],
  [1.08, 2.4],
  [0.86, 3.05],
  [0.46, 3.65],
  [0.02, 4.3],
];
/** A claw's line, out from the middle and up, and its half width and depth there. */
const CLAW: readonly (readonly [r: number, y: number, w: number, d: number])[] = [
  [2.3, 0.3, 0.26, 0.3],
  [2.4, 1.3, 0.22, 0.28],
  [2.2, 2.3, 0.18, 0.24],
  [1.75, 3.3, 0.14, 0.2],
  [1.2, 4.05, 0.1, 0.14],
  [0.72, 4.75, 0.015, 0.03],
];

const core = (at: To) => {
  const n = 12;
  const P = (i: number, j: number): V => {
    const [r, y] = HEART[i];
    const a = (2 * Math.PI * (j + 0.5 * (i % 2))) / n;
    return at([r * Math.cos(a), y, r * Math.sin(a)]);
  };
  const heat = (i: number, j: number) => {
    const t = Math.min(1, HEART[i][0] / 1.08) * (0.82 + 0.3 * hash(i, j % n, 343));
    return CORE[0].map((c, k) => c + (CORE[1][k] - c) * t);
  };
  for (let i = 0; i + 1 < HEART.length; i++) {
    for (let j = 0; j < n; j++) {
      const q = [
        [i, j],
        [i, j + 1],
        [i + 1, j + 1],
        [i + 1, j],
      ];
      const from = o.length;
      face(
        q.map(([a, b]) => P(a, b)),
        ink([1, 1, 1], 1, -2),
        at([0, 2.3, 0]),
      );
      // Each corner its own heat, in face()'s order.
      [0, 1, 2, 0, 2, 3].forEach((c, k) => {
        const rgb = heat(q[c][0], q[c][1]);
        [o[from + 10 * k + 6], o[from + 10 * k + 7], o[from + 10 * k + 9]] = rgb;
      });
    }
  }
};

const claw = (to: To) => {
  CLAW.slice(1).forEach(([r1, y1, w1, d1], i) => {
    const [r0, y0, w0, d0] = CLAW[i];
    // Across its width at a point of its line: the back's two corners cut, the flat toward the core.
    const ring = (r: number, y: number, w: number, d: number): V[] => [
      to([-w, y, r]),
      to([-0.55 * w, y + 0.25 * d, r + d]),
      to([0.55 * w, y + 0.25 * d, r + d]),
      to([w, y, r]),
      to([0.5 * w, y - 0.2 * d, r - 0.5 * d]),
      to([-0.5 * w, y - 0.2 * d, r - 0.5 * d]),
    ];
    const [a, b] = [ring(r0, y0, w0, d0), ring(r1, y1, w1, d1)];
    const c = mid(to([0, y0, r0]), to([0, y1, r1]));
    const hot = ink([0.5, 0.09, 0.03], 1, -2);
    a.forEach((_, j) => {
      const e = (j + 1) % 6;
      // Its flanks worn, its inner side lit by the core.
      face([a[j], a[e], b[e], b[j]], j === 1 ? STEEL : j === 4 ? hot : j % 2 ? STEEL : WORN, c);
    });
  });
};

export const reactor = () => {
  const { x, z } = PYRE;
  const { rim, claws } = REACTOR;
  const N = 8;
  const half = Math.tan(Math.PI / N);
  for (let i = 0; i < N; i++) {
    const to = standing(x, z, (2 * Math.PI * i) / N);
    // A side of the basin: its skirt, its armour leaning in, its lip; a slot of light in it.
    const skirt = 2.72 * half;
    plate(to, rect(-skirt, -0.4, skirt, 0.28), { z: 2.3, deep: 0.42, cut: 0.05 });
    const lean: To = ([u, v, w]) => to([u * (1 - 0.1 * v), 0.28 + v * (rim - 0.28), w - 0.34 * v]);
    plate(lean, rect(-2.55 * half, 0, 2.55 * half, 1), {
      z: 2.2,
      deep: 0.35,
      cut: 0.05,
      m: plating(WALL.light),
    });
    flat(
      ([u, v, w]) => to([u * (v / 2.26), rim, w + v]),
      [
        [-2.26 * half, 1.8],
        [2.26 * half, 1.8],
        [2.26 * half, 2.26],
        [-2.26 * half, 2.26],
      ],
      0,
      WORN,
    );
    lamp(lean, [-0.55, 0.55], [0.55, 0.55], 2.56, 0.12, 1.1);
    for (const u of [-0.8, 0.8]) {
      bolt(lean, [u, 0.55], 2.55, 0.07);
    }
  }
  const at = facing([x, gy(x, z), z], [0, 0, 1]);
  // The pit, its coals, the heart.
  const disc = (r: number, y: number, c: number[], k: number) =>
    flat(
      ([u, v]) => at([u, y, v]),
      Array.from({ length: 16 }, (_, i): [number, number] => [
        r * Math.cos((Math.PI * i) / 8),
        r * Math.sin((Math.PI * i) / 8),
      ]),
      0,
      ink(c, k, -2),
    );
  disc(1.98, rim - 0.06, EMBER, 0.5);
  for (let i = 0; i < 22; i++) {
    const h = (k: number) => hash(i, k, 341);
    const [a, d, r] = [2.4 * i, 0.9 + 0.95 * h(0), 0.1 + 0.15 * h(1)];
    const y = rim - 0.02 + 0.12 * h(2);
    face(
      [0, 1, 2, 3, 4].map(k => {
        const t = a + (2 * Math.PI * k) / 5;
        return at([
          d * Math.cos(a) + r * Math.cos(t),
          y + 0.06 * hash(k, i, 345),
          d * Math.sin(a) + r * Math.sin(t),
        ]);
      }),
      h(3) < 0.35 ? DARK : ink(EMBER, 0.7 + 0.7 * h(4), -2),
      at([0, -9, 0]),
    );
  }
  core(at);
  for (let i = 0; i < claws; i++) {
    claw(standing(x, z, (2 * Math.PI * (i + 0.5)) / claws));
  }
  // The kerb across the way in, where the wall's bound is: low, the fire over it.
  const kerb = facing([x, gy(x, FLOOR[1]), FLOOR[1]], [0, 0, 1]);
  const wide = PYRE.r + 0.05;
  plate(kerb, cutRect(-wide, -0.4, wide, 0.62, 0.12), { z: -0.42, deep: 0.4, cut: 0.07 });
  for (const u of [-2, 0, 2]) {
    plate(kerb, cutRect(u - 0.8, 0.02, u + 0.8, 0.5, 0.1), {
      z: -0.05,
      deep: 0.08,
      m: plating(WALL.light),
    });
    lamp(kerb, [u - 0.5, 0.26], [u + 0.5, 0.26], 0.035, 0.06);
  }
};
