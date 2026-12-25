// What is flat on the yard's floor: the lane out of the bay and the ring round the middle in worn paint,
// and the robot's tracks, its three-toed feet pressed in the slabs, the fresh ones from the bay darker
// than those of its round. Drawn flush: nothing here is over a man's sole.
import { DECK } from '../../shared/yard/data';
import { TEX } from '../../shared/types';
import { hash } from '../../shared/maths/hash';
import { RING, TRACKS, WALK } from './data';
import { ink, laid } from './kit';
import type { Paint, Shop } from './kit';

/** One foot at (x, z) looking along the unit (dx, dz): its sole and three toes, cracks run out of it. */
const foot = (s: Shop, x: number, z: number, [dx, dz]: number[], paint: Paint, seed: number) => {
  const { size, up } = TRACKS;
  /** Across and ahead, in the foot's size. */
  const P = (a: number, b: number): [number, number] => [
    x + size * (-dz * a + dx * b),
    z + size * (dx * a + dz * b),
  ];
  const k = ink(s, s.full.bare, paint, 1, TEX.CONCRETE);
  laid(
    k,
    [P(-0.5, -0.75), P(0.5, -0.75), P(0.68, -0.4), P(0.6, 0.25), P(-0.6, 0.25), P(-0.68, -0.4)],
    DECK + up,
  );
  for (const a of [-0.55, 0, 0.55]) {
    const far = a ? 0.95 : 1.15;
    laid(
      k,
      [
        P(a * 0.75 - 0.17, 0.32),
        P(a * 0.75 + 0.17, 0.32),
        P(a * 1.25 + 0.17, far - 0.2),
        P(a * 1.25 + 0.08, far),
        P(a * 1.25 - 0.08, far),
        P(a * 1.25 - 0.17, far - 0.2),
      ],
      DECK + up,
    );
  }
  const crack = ink(s, s.full.near, 'print', 1, TEX.CONCRETE);
  for (let i = 0; i < 3; i++) {
    const h = (j: number) => hash(seed, i * 8 + j, 641);
    const a = 2 * Math.PI * ((i + 0.7 * h(0)) / 3);
    let [p, q] = [0.85 * Math.sin(a), 0.85 * Math.cos(a)];
    let t = a;
    for (let j = 0; j < 3; j++) {
      t += 1.3 * (h(j + 1) - 0.5);
      const l = 0.22 + 0.24 * h(j + 4);
      const [u, v] = [p + l * Math.sin(t), q + l * Math.cos(t)];
      const w = 0.05 * (1 - j / 3.2);
      laid(
        crack,
        [
          P(p - w * Math.cos(t), q + w * Math.sin(t)),
          P(p + w * Math.cos(t), q - w * Math.sin(t)),
          P(u, v),
        ],
        DECK + up + 0.003,
      );
      [p, q] = [u, v];
    }
  }
};

const tracks = (s: Shop) =>
  WALK.forEach((way, k) => {
    let side = 1;
    let n = 0;
    let rest = 0;
    for (let i = 0; i + 1 < way.length; i++) {
      const [[ax, az], [bx, bz]] = [way[i], way[i + 1]];
      const l = Math.hypot(bx - ax, bz - az);
      const [dx, dz] = [(bx - ax) / l, (bz - az) / l];
      for (let d = rest; d <= l; d += TRACKS.stride) {
        const j = 0.09 * (hash(n, k, 643) - 0.5);
        const g = side * TRACKS.gauge;
        foot(
          s,
          ax + dx * d - dz * g + j,
          az + dz * d + dx * g - j,
          [dx, dz],
          k ? 'worn' : 'print',
          100 * k + n,
        );
        side = -side;
        n++;
        rest = d + TRACKS.stride - l;
      }
    }
  });

/** Worn paint: a strip along z in pieces of uneven tone, some gone. */
const strip = (s: Shop, x: number, z0: number, z1: number, wide: number, seed: number) => {
  const n = Math.round((z1 - z0) / 0.9);
  for (let i = 0; i < n; i++) {
    const h = hash(i, seed, 647);
    if (h > 0.12) {
      const [a, b] = [z0 + (i * (z1 - z0)) / n, z0 + ((i + 1) * (z1 - z0)) / n];
      const w = wide / 2;
      laid(
        ink(s, s.full.bare, 'hazard', 0.62 + 0.25 * h),
        [
          [x - w, a],
          [x + w, a],
          [x + w, b],
          [x - w, b],
        ],
        DECK + 0.009,
      );
    }
  }
};

export const marks = (s: Shop) => {
  strip(s, 43.6, 100.3, 111.5, 0.16, 1);
  strip(s, 50.4, 100.3, 111.5, 0.16, 2);
  const { at, r, wide, n } = RING;
  const P = (q: number, k: number): [number, number] => {
    const a = (2 * Math.PI * k) / n;
    return [at[0] + q * Math.cos(a), at[1] + q * Math.sin(a)];
  };
  for (let i = 0; i < n; i++) {
    const h = hash(i, 5, 647);
    // A gap at each quarter, and where the paint is gone.
    if (i % (n / 4) > 1 && h > 0.08) {
      laid(
        ink(s, s.full.bare, 'cobalt', 0.9 + 0.3 * h),
        [P(r, i), P(r + wide, i), P(r + wide, i + 1), P(r, i + 1)],
        DECK + 0.009,
      );
      if (i % 2) {
        laid(
          ink(s, s.full.bare, 'plain', 0.85, TEX.PAINT),
          [P(r - 0.35, i), P(r - 0.22, i), P(r - 0.22, i + 1), P(r - 0.35, i + 1)],
          DECK + 0.009,
        );
      }
    }
  }
  tracks(s);
};
