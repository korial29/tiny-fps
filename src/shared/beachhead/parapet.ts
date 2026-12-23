// The trenches' walls (trenches.ts): boxes on the relief's slope past the floors' edges, from under it
// to a bank over the ground, so that a trench has steep sides in spite of the lattice's 2 m; and the
// fire steps cut in them. No DOM, no Node API.
import { box, ghost } from '../beach/boxes';
import { WOOD } from '../beach/constants';
import { TEX } from '../types';
import type { Brush } from '../world';
import { RISES, offTrench } from './dig';
import { CASEMATE, BUNKERS, FRAME } from './frame';
import { gy, surface } from './ground';
import { DIG, RAMPS, ROUNDS, STEPS } from './trenches';

/** What the walls are to a step or a bolt: stone's sound; a texture of their own, no rock's (client/beachhead/solid.test.ts). */
const EARTH = TEX.MOSS;

type Rect = [x0: number, z0: number, x1: number, z1: number];

/** Boxes of the walls are at most `long` m along z, their tops within `flat` m of the bank's. */
const WALL = { long: 4, flat: 0.12, dug: 0.04 };

/** `q` less `h`. */
const less = (q: Rect, h: Rect): Rect[] => {
  if (h[0] >= q[2] || h[2] <= q[0] || h[1] >= q[3] || h[3] <= q[1]) {
    return [q];
  }
  const [a, b] = [Math.max(q[1], h[1]), Math.min(q[3], h[3])];
  const all: Rect[] = [
    [q[0], q[1], q[2], a],
    [q[0], b, q[2], q[3]],
    [q[0], a, h[0], b],
    [h[2], a, q[2], b],
  ];
  return all.filter(r => r[2] - r[0] > 1e-6 && r[3] - r[1] > 1e-6);
};

const corners = ([x0, z0, x1, z1]: Rect): [number, number][] => [
  [x0, z0],
  [x1, z0],
  [x0, z1],
  [x1, z1],
  [(x0 + x1) / 2, (z0 + z1) / 2],
];
/** A round's chord over the strip z0 to z1, or nothing. */
const chord = (z0: number, z1: number, { at, r }: (typeof ROUNDS)[number]): Rect | undefined => {
  const d = (z0 + z1) / 2 - at[1];
  const h = r * r - d * d;
  return h > 0 ? [at[0] - Math.sqrt(h), z0, at[0] + Math.sqrt(h), z1] : undefined;
};
/** The fire steps' floors, cut into the walls. */
export const stepRects: Rect[] = STEPS.map(({ x, way, z }) => [
  Math.min(x, x + way * DIG.ledge),
  z[0],
  Math.max(x, x + way * DIG.ledge),
  z[1],
]);

/** The ground past a ramp's upper end, `out` m on, open: no bank across its mouth. */
const MOUTHS: Rect[] = RAMPS.map(([[ax, az], [bx, bz]]) => {
  const [dx, dz, out] = [Math.sign(bx - ax), Math.sign(bz - az), 3];
  const [ex, ez] = [bx + dx * out, bz + dz * out];
  const [wx, wz] = dx ? [0, DIG.half] : [DIG.half, 0];
  return [
    Math.min(bx, ex) - wx,
    Math.min(bz, ez) - wz,
    Math.max(bx, ex) + wx,
    Math.max(bz, ez) + wz,
  ];
});

/** The bank's top over the cell `q`. */
const topOf = (q: Rect): number => {
  const top = Math.max(...corners(q).map(([x, z]) => surface(x, z))) + DIG.bank;
  const [mx, mz] = [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2];
  // By a floor, high enough to hide a man on it; a ramp's walls come down with it.
  const ramp = RISES.some(r => mx > r[0] - 1 && mx < r[2] + 1 && mz > r[1] - 1 && mz < r[3] + 1);
  if (ramp || offTrench(mx, mz) > 1) {
    return top;
  }
  const floor = Math.max(
    ...[-1, 0, 1].flatMap(i =>
      [-1, 0, 1]
        .map(j => [mx + i, mz + j])
        .map(([x, z]) => (offTrench(x, z) ? -Infinity : gy(x, z))),
    ),
  );
  return Math.max(top, floor + DIG.cover);
};

const walls = (): Brush[] => {
  const open = new Map<string, { q: Rect; top: number }>();
  const out: { q: Rect; top: number }[] = [];
  const add = (q: Rect) => {
    const top = topOf(q);
    const key = `${q[0]} ${q[2]}`;
    const last = open.get(key);
    if (
      last &&
      Math.abs(last.q[3] - q[1]) < 1e-6 &&
      Math.abs(last.top - top) < WALL.flat &&
      q[3] - last.q[1] <= WALL.long
    ) {
      last.q[3] = q[3];
      last.top = Math.max(last.top, top);
      return;
    }
    const w = { q, top };
    open.set(key, w);
    out.push(w);
  };
  const x0 = BUNKERS[0][0] + CASEMATE.inside[1] + CASEMATE.side + 2;
  for (let z = 0; z < FRAME.wide; z++) {
    for (let x = x0 - 6; x < FRAME.plateau + 10; x++) {
      const q: Rect = [x, z, x + 1, z + 1];
      const [mx, mz] = [x + 0.5, z + 0.5];
      // By the bunkers' back walls the berm's own earth.
      const berm = BUNKERS.some(([, bz]) => Math.abs(mz - bz) < 8) && x < x0;
      const dug = corners(q).some(([u, v]) => surface(u, v) - gy(u, v) > WALL.dug);
      const mouth = MOUTHS.some(r => mx > r[0] && mx < r[2] && mz > r[1] && mz < r[3]);
      if (berm || mouth || !dug || offTrench(mx, mz) > 3.2) {
        continue;
      }
      const near = ROUNDS.filter(
        ({ at, r }) => Math.abs(mx - at[0]) < r + 1 && Math.abs(mz - at[1]) < r + 1,
      );
      const free = (r: Rect) => offTrench((r[0] + r[2]) / 2, (r[1] + r[3]) / 2) > 0;
      if (!near.length) {
        if (free(q)) {
          add(q);
        }
        continue;
      }
      // Half as deep round a round, each strip cut to its chord.
      for (const s of [0, 0.5]) {
        let rs: Rect[] = [[x, z + s, x + 1, z + s + 0.5]];
        for (const n of near) {
          const c = chord(z + s, z + s + 0.5, n);
          rs = c ? rs.flatMap(r => less(r, c)) : rs;
        }
        rs.filter(r => r[2] - r[0] > 0.1 && free(r)).forEach(add);
      }
    }
  }
  return out.flatMap(({ q, top }) =>
    stepRects
      .reduce((rs, h) => rs.flatMap(r => less(r, h)), [q])
      .map(r => {
        const low = Math.min(...corners(r).map(([x, z]) => gy(x, z)));
        return ghost(box(r[0], low - 0.4, r[1], r[2], top, r[3], EARTH));
      }),
  );
};

/** The fire steps, each on the floor beside it, 2 m long at most: level. */
const steps: Brush[] = STEPS.flatMap(({ x, way, z: [z0, z1] }, k) => {
  const n = Math.ceil((z1 - z0) / 2);
  const [a, , b] = stepRects[k];
  return Array.from({ length: n }, (_, i) => {
    const [u, v] = [z0 + ((z1 - z0) * i) / n, z0 + ((z1 - z0) * (i + 1)) / n];
    const floor = Math.max(gy(x - way * 0.1, u), gy(x - way * 0.1, v));
    return ghost(box(a, floor - 1, u, b, floor + DIG.step, v, WOOD));
  });
});

/** The banks' boxes, a trench's walls: what is drawn over them is client/beachhead/trench/. */
export const BANKS: Brush[] = walls();
/** The fire steps' boxes. */
export const TREADS: Brush[] = steps;
/** Every box of the trenches. */
export const PARAPETS: Brush[] = [...BANKS, ...TREADS];
