// The trenches' walls (trenches.ts): boxes on the relief's slope past the floors' edges, from under it
// to a bank over the ground, so that a trench has steep sides in spite of the lattice's 2 m; and the
// fire steps cut in them. No DOM, no Node API.
import { box, ghost } from '../beach/boxes';
import { WOOD } from '../beach/constants';
import { clamp } from '../maths/clamp';
import { TEX } from '../types';
import type { Brush } from '../world';
import { FLOORS, HALLS, RISES, RUNS, off, offTrench, type Rect } from './dig';
import { CASEMATE, BUNKERS, FRAME } from './frame';
import { gy, surface } from './ground';
import { DIG, RAMPS, ROUNDS, STEPS } from './trenches';
import { WIRES } from './wires';

/** What the walls are to a step or a bolt: stone's sound; a texture of their own, no rock's (client/beachhead/solid.test.ts). */
const EARTH = TEX.MOSS;

/**
 * Boxes of the walls are at most `long` m along z, their tops within `flat` m of the bank's; `out` m past a floor at
 * most. Up a ramp the bank comes down with the floor: whole by one `full` m deep, none left by one `none` m deep,
 * so that no end of it stands open at a mouth (the user, 2027-01-01: "empty holes").
 */
const WALL = {
  long: 4,
  flat: 0.12,
  dug: 0.04,
  out: 3.2,
  stand: 0.7,
  level: 2,
  none: 0.35,
  full: 1.7,
  buried: 0.25,
};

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
/** How deep a fire step of `treads` goes into the wall. */
const deep = (treads: number) => (treads - 1) * DIG.ledge[0] + DIG.ledge[1];
/** The fire steps' floors, every tread, cut into the walls. */
export const stepRects: Rect[] = STEPS.map(({ x, way, z, treads = 2 }) => {
  const back = x + way * deep(treads);
  return [Math.min(x, back), z[0], Math.max(x, back), z[1]];
});

/** The floors that stay level, whose banks are whole. */
const LEVEL = [...RUNS, ...HALLS];
/** How much of a bank stands at (x, z), 1 by a level floor, coming down along a ramp to 0. */
const bankOf = (x: number, z: number): number => {
  if (
    LEVEL.some(r => off(r, x, z) < WALL.out) ||
    ROUNDS.some(
      ({ at, r }) =>
        (x - at[0]) * (x - at[0]) + (z - at[1]) * (z - at[1]) < (r + WALL.out) * (r + WALL.out),
    )
  ) {
    return 1;
  }
  let share = 0;
  RAMPS.forEach(([[ax, az], [bx, bz]], k) => {
    if (off(RISES[k], x, z) < WALL.out) {
      const l = Math.abs(bx - ax) + Math.abs(bz - az);
      const t = ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (l * l);
      share = Math.max(share, (DIG.deep * (1 - t) - WALL.none) / (WALL.full - WALL.none));
    }
  });
  return Math.min(share, 1);
};

/** The bank's top over the cell `q`, `share` of a whole one. */
const topOf = (q: Rect, share: number): number => {
  const [x, z] = [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2];
  // Level over squares `level` m wide: the clifftop climbs, and on narrower steps a man had no room to pull himself
  // up. A strip by a floor too narrow to stand on is as high as the square behind it, for the same.
  const by = (d: number, wide: number, [u, v]: [number, number]) =>
    wide < WALL.stand ? d * Math.sign(offTrench(x + u, z + v) - offTrench(x - u, z - v)) : 0;
  const u = x + by(0.75, q[2] - q[0], [0.6, 0]);
  const v = z + by(0.75, q[3] - q[1], [0, 0.6]);
  const block = (w: number) => 0.5 + Math.floor((w - 0.5) / WALL.level) * WALL.level;
  // Along a ramp each metre its own, for the bank to come down evenly.
  const all = corners(
    share < 1 ? q : [block(u), block(v), block(u) + WALL.level, block(v) + WALL.level],
  );
  const top = Math.max(...all.map(([x, z]) => surface(x, z))) + DIG.bank * share;
  // By a floor, high enough to hide a man on it; a ramp's walls come down with it.
  if (share < 1 || offTrench(x, z) > 1.6 || RISES.some(r => off(r, x, z) < 1)) {
    return top;
  }
  const near = [-0.5, 0.5, 1.5, 2.5];
  const floor = Math.max(
    ...near
      .flatMap(i => near.map(k => [block(u) + i, block(v) + k]))
      .map(([a, b]) => (offTrench(a, b) ? -Infinity : gy(a, b))),
  );
  return Math.max(top, floor + DIG.cover);
};

/**
 * A bank's top a little under the top of a sloping strip of wire it buries is raised over it: the wire caught a bot there,
 * where its mesh, which takes the strip's height a metre at a time, still had a floor (the stuck one of 2027-01-01).
 */
const overWire = (q: Rect, top: number): number => {
  const [x, z] = [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2];
  const wire = Math.max(
    ...WIRES.map(({ a, b, half, high }) => {
      const [u, v] = [b[0] - a[0], b[2] - a[2]];
      const t = clamp(((x - a[0]) * u + (z - a[2]) * v) / (u * u + v * v), 0, 1);
      const far = Math.max(Math.abs(x - a[0] - t * u), Math.abs(z - a[2] - t * v));
      // On a level run both heights are the same.
      const slopes = Math.abs(b[1] - a[1]) > 0.1 * (Math.abs(u) + Math.abs(v));
      return slopes && far < half + 1 ? a[1] + t * (b[1] - a[1]) + high : -Infinity;
    }),
  );
  return top < wire + 0.05 && top > wire - WALL.buried ? wire + 0.05 : top;
};

const walls = (): Brush[] => {
  const open = new Map<string, { q: Rect; top: number }>();
  const out: { q: Rect; top: number }[] = [];
  const add = (q: Rect) => {
    const share = bankOf((q[0] + q[2]) / 2, (q[1] + q[3]) / 2);
    if (share <= 0) {
      return;
    }
    const top = overWire(q, topOf(q, share));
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
  // From half metre to half metre, as the floors' edges are.
  for (let z = 0.5; z < FRAME.wide; z++) {
    for (let x = x0 - 5.5; x < FRAME.plateau + 10; x++) {
      const q: Rect = [x, z, x + 1, z + 1];
      const [mx, mz] = [x + 0.5, z + 0.5];
      // By the bunkers' back walls the berm's own earth.
      const berm = BUNKERS.some(([, bz]) => Math.abs(mz - bz) < 8) && x < x0 - 0.5;
      const dug = corners(q).some(([u, v]) => surface(u, v) - gy(u, v) > WALL.dug);
      if (berm || !dug || offTrench(mx, mz) > WALL.out) {
        continue;
      }
      const near = ROUNDS.filter(
        ({ at, r }) => Math.abs(mx - at[0]) < r + 1 && Math.abs(mz - at[1]) < r + 1,
      );
      // Half as deep round a round, each strip cut to its chord; then what the other floors take of it.
      let rs: Rect[] = near.length
        ? [0, 0.5].flatMap(s =>
            near.reduce(
              (l, n) => {
                const c = chord(z + s, z + s + 0.5, n);
                return c ? l.flatMap(r => less(r, c)) : l;
              },
              [[x, z + s, x + 1, z + s + 0.5]] as Rect[],
            ),
          )
        : [q];
      for (const f of FLOORS) {
        rs = rs.flatMap(r => less(r, f));
      }
      rs.filter(r => r[2] - r[0] > 0.2 && r[3] - r[1] > 0.2).forEach(add);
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

/** The banks' boxes, a trench's walls: what is drawn over them is client/beachhead/trench/. */
export const BANKS: Brush[] = walls();

/** A tread of a fire step, 2 m long at most, level: its box's plan, its top, the side its wall is on, and what it rises from (the floor, the tread below). */
export interface Tread {
  q: Rect;
  top: number;
  way: 1 | -1;
  foot: number;
}
export const STAIRS: Tread[] = STEPS.flatMap(({ x, way, z: [z0, z1], treads = 2 }) => {
  const n = Math.ceil((z1 - z0) / 2);
  return Array.from({ length: n }, (_, i) => {
    const [u, v] = [z0 + ((z1 - z0) * i) / n, z0 + ((z1 - z0) * (i + 1)) / n];
    const floor = Math.max(gy(x - way * 0.1, u), gy(x - way * 0.1, v));
    // Facing up the slope the bank is higher: as far over it from the upper tread there too.
    const end = x + way * (deep(treads) + 0.3);
    const bank = Math.max(
      ...BANKS.filter(
        ({ min, max }) => end > min[0] && end < max[0] && max[2] > u && min[2] < v,
      ).map(b => b.max[1]),
    );
    const upper = Math.max(DIG.step[1], bank - floor - (DIG.bank + DIG.deep - DIG.step[1]));
    const high = (k: number) => Math.max(k ? 0 : DIG.step[0], (upper * (k + 1)) / treads);
    return Array.from({ length: treads }, (_, k): Tread => {
      const a = x + way * k * DIG.ledge[0];
      const b = a + way * DIG.ledge[k === treads - 1 ? 1 : 0];
      return {
        q: [Math.min(a, b), u, Math.max(a, b), v],
        top: floor + high(k),
        way,
        foot: k ? floor + high(k - 1) : floor,
      };
    });
  }).flat();
});

/** The fire steps' boxes. */
export const TREADS: Brush[] = STAIRS.map(({ q, top }) =>
  ghost(box(q[0], top - 2, q[1], q[2], top, q[3], WOOD)),
);
/** Every box of the trenches. */
export const PARAPETS: Brush[] = [...BANKS, ...TREADS];
