// The open Landfall's ground, drawn (gen/open/beach/): the clearing's sand, trodden along its ways,
// grass on its gardens and toward the jungle; a bank of sand over the walls that stop a body along the
// water and the edge; the beds of its waters, the strand and the sea's floor on one side, the jungle's
// hills on the others; and the water over them, one level sheet that knows its depth (../water.ts).
import type { OpenDef } from '../../../shared/gen/open/types';
import { SURF } from '../../../shared/gen/open/types';
import { clamp } from '../../../shared/maths/clamp';
import { hash } from '../../../shared/maths/hash';
import { noise } from '../../../shared/maths/noise';
import { TEX } from '../../../shared/types';
import { LEAF } from '../../foliage/layers';
import { unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Field } from '../../open/field';
import { beyond, rings } from '../../open/rings';
import type { Corner } from '../../open/rings';
import { ease } from '../../shape/ease';
import { lerp } from '../../shape/vec';
import { LIFT, SAND, SEA, TURF_BAND } from '../data';
import {
  APRON,
  BANK,
  BED,
  CLOSED,
  COAST,
  GRASS,
  GROUND_TILE,
  HILLS,
  RINGS,
  SAND_TONE,
  SEEK,
  STRAY,
} from './data';

/** The palette's sand and litter. */
export type Pale = [number[], number[]];

/** The waterline past the map's edge on the sea's side, x: it wanders along the shore. */
const coast = (z: number) => -COAST.off - COAST.wander * (noise(z * 0.021 + 7, 3, 61) - 0.35);
/** How much of the jungle's side a point is, 0 on the strand to 1. */
export const inland = (x: number, z: number) =>
  ease(
    (x - coast(z) - COAST.land[0] - COAST.fray * (noise(x * 0.05, z * 0.05, 81) - 0.5)) /
      COAST.land[1],
  );

/** How much grass is on the sand at (x, z), 0 to 1. */
export const grass = (f: Field, x: number, z: number) => {
  const d = f.past(x, z);
  const n = noise(x * 0.13, z * 0.13, 63);
  const wild = inland(x, z);
  // Along the outline, wider and narrower; none by the sea.
  const near = ease(1.8 * wild) * GRASS.thick * ease(1 + (d + 1) / (GRASS.edge * (0.35 + 0.9 * n)));
  const [from, to] = GRASS.stray;
  const stray = 0.8 * ease((noise(x * 0.06, z * 0.06, 65) - from) / (to - from));
  const garden = GRASS.garden * ease(1.5 * f.share(SURF.GARDEN, x, z));
  return clamp(Math.max(near, stray, garden) * (1 - ease(1.8 * f.share(SURF.AVENUE, x, z))));
};

/** The sand's colour at (x, z): patches of ten metres, the ways trodden, the jungle's litter. */
const colour = (f: Field, [pale, litter]: Pale, x: number, z: number) => {
  const k = SAND_TONE.mean + SAND_TONE.patch * noise(x / 11, z / 11, 5);
  const way = ease(1.5 * f.share(SURF.AVENUE, x, z));
  const t = Math.max(SAND_TONE.litter * way, 0.8 * inland(x, z) * ease(beyond(f, x, z) / 8));
  return pale.map((v, m) => (v + (litter[m] - v) * t) * k * lerp(1, SAND_TONE.way, way));
};

const put = (o: number[], p: Vec3, n: Vec3, c: number[], turf: number) =>
  o.push(...p, ...n, c[0], c[1], SAND + TURF_BAND * turf, c[2]);

/** The level sand into `o`, in tiles on the world's grid. */
export const level = (o: number[], open: OpenDef, f: Field, pale: Pale) => {
  const T = GROUND_TILE;
  for (const { q, h, top } of open.floors) {
    if (top !== TEX.STONE) {
      continue;
    }
    const y = open.ground + h;
    for (let z = Math.floor(q[1] / T) * T; z < q[3]; z += T) {
      for (let x = Math.floor(q[0] / T) * T; x < q[2]; x += T) {
        const [x0, z0] = [Math.max(q[0], x), Math.max(q[1], z)];
        const [x1, z1] = [Math.min(q[2], x + T), Math.min(q[3], z + T)];
        const p = [
          [x0, z0],
          [x1, z0],
          [x1, z1],
          [x0, z1],
        ].map(([u, v]) => [u, v, ...colour(f, pale, u, v), grass(f, u, v)]);
        for (const k of [0, 1, 2, 0, 2, 3]) {
          const [u, v, r, g, b, t] = p[k];
          put(o, [u, y, v], [0, 1, 0], [r, g, b], t);
        }
      }
    }
  }
};

/** The hills' height over the jungle's floor, `b` metres past the site. */
const hills = (x: number, z: number, b: number) => {
  const { from, near, far, lump } = HILLS;
  const up = ease((b - from) / near[0]);
  const wide = ease((b - 45) / far[0]);
  return (
    near[1] * up +
    far[1] * wide * (0.35 + 1.3 * noise(x * 0.006 + 4, z * 0.006, 67)) +
    lump * up * (2 * noise(x * 0.16, z * 0.16, 69) - 1) +
    5 * wide * noise(x * 0.04, z * 0.04, 71)
  );
};

/** The height off the ground's edge at (x, z), over its level; the water lies `water` under it. */
export const under = (f: Field, x: number, z: number, water: number) => {
  const [d, b] = [f.past(x, z), beyond(f, x, z)];
  const bed =
    -0.2 -
    (BED.deep + 0.7 * noise(x * 0.12, z * 0.12, 73) - 0.4) * ease((d - 0.2) / BED.run + 0.12);
  // The strand and the sea's floor, by the way past the waterline.
  const c = x - coast(z);
  const strand =
    c > 0
      ? lerp(-water, -0.3, ease(c / COAST.strand))
      : Math.max(COAST.floor, -water + COAST.fall * c);
  const land = -0.3 + HILLS.swell * (noise(x * 0.09, z * 0.09, 75) - 0.5) + hills(x, z, b);
  const open = lerp(strand, land, inland(x, z));
  // An opening is one where the floor is farther than the map's side: a notch, a bay's mouth.
  const h = lerp(open, Math.min(bed, open), ease((d - b) / 2.5) * ease(1 - b / 14));
  // Under the bank's foot, so that no two faces lie in one place.
  return h - (d < 2.6 ? 0.06 + 0.7 * (2.6 - d) : 0);
};

/** Whether the jungle's crowns close over (x, z): how much, over 0.5 where they do. */
const closed = (f: Field, x: number, z: number) =>
  ease(1.6 * inland(x, z) - 0.6) *
  ease((beyond(f, x, z) - CLOSED + 5 * noise(x * 0.2, z * 0.2, 77)) / 5);

/** What lies past the ground's edge: the sand and the beds into `sand`, the jungle's crowns into `land`, the water into `sea`. */
export const past = (
  sand: number[],
  land: number[],
  sea: number[],
  open: OpenDef,
  f: Field,
  pale: Pale,
) => {
  const { ground } = open;
  const water = ground - open.water!;
  const leaf = ({ p: [x, y, z], n }: Corner) => {
    const lump = noise(x * 0.16, z * 0.16, 69);
    const t =
      (0.55 * lump + 0.45 * hash(Math.round(x * 4), Math.round(z * 4), 79)) *
      lerp(1, 0.55, ease(beyond(f, x, z) / 90));
    land.push(x, ground + y, z, ...n);
    land.push(0.02 + 0.07 * t, 0.06 + 0.15 * t, LEAF, 0.02 + 0.03 * t);
  };
  rings(
    f,
    RINGS,
    (g, x, z) => under(g, x, z, water),
    c => {
      const leafy = c.reduce((a, { p }) => a + closed(f, p[0], p[2]), 0) > 2;
      for (const k of [0, 1, 2, 0, 2, 3]) {
        const { p, n } = c[k];
        if (leafy) {
          leaf(c[k]);
          continue;
        }
        const [x, y, z] = p;
        const rgb = colour(f, pale, x, z).map(v => v * lerp(1, SAND_TONE.bed, clamp(-y / 3)));
        put(sand, [x, ground + y, z], n, rgb, y > -water + 0.5 ? grass(f, x, z) : 0);
      }
      if (c.some(({ p }) => p[1] < LIFT - water)) {
        for (const k of [0, 1, 2, 0, 2, 3]) {
          const [x, y, z] = c[k].p;
          sea.push(x, open.water! + LIFT, z, 0, 1, 0, LIFT - water - y, 0, SEA, 0);
        }
      }
    },
  );
};

/** An outline's point brought to the walls' own face there, and the way out of the ground. */
export interface Foot {
  x: number;
  z: number;
  u: number;
  v: number;
  /** Whether the ground there is bare, at its level: not a platform nor a bridge. */
  on: boolean;
}

/**
 * The outline's points moved to the walls' faces: the softened line cuts the cells' corners, and what
 * was drawn along it stood before the wall there, in a body's way. Never inside of a face, half a
 * metre in from the floor's own edge.
 */
export const feet = (f: Field, line: [number, number][]): Foot[] => {
  const raw = line.map(([x, z]) => {
    const [u, v] = f.way(x, z);
    let t = -SEEK;
    while (t < SEEK && f.edge(x + u * t, z + v * t) < -0.5) {
      t += 0.1;
    }
    return { x, z, u, v, t };
  });
  const n = raw.length;
  const around = (i: number, k: (v: number[]) => number, of: number[]) =>
    k([of[(i + n - 1) % n], of[i], of[(i + 1) % n]]);
  const most = raw.map((_, i) =>
    around(
      i,
      v => Math.max(...v),
      raw.map(r => r.t),
    ),
  );
  return raw.map(({ x, z, u, v }, i) => {
    const t = around(i, a => (a[0] + a[1] + a[2]) / 3, most);
    return { x: x + u * t, z: z + v * t, u, v, on: f.bare(x, z) };
  });
};

/** A bank of sand along `line` into `o`, over the wall, grass on its back toward the jungle. */
export const bank = (
  o: number[],
  open: OpenDef,
  f: Field,
  line: Foot[],
  pale: Pale,
  id: number,
) => {
  const ribs = line.map(({ x, z, u, v }, i) => {
    const up = 1 + STRAY.up * (2 * noise(x * 0.33, z * 0.33, 31) - 1);
    return BANK.map(([d, y], k): Vec3 => {
      const far =
        d + (k > 1 && k < BANK.length - 1 ? STRAY.out * (2 * hash(i, k, 37 + id) - 1) : 0);
      return [x + u * far, open.ground + (y > 0.3 ? y * up : y), z + v * far];
    });
  });
  const n = line.length;
  const normal = (i: number, k: number): Vec3 => {
    if (!k) {
      return [0, 1, 0];
    }
    const { u, v } = line[i];
    const [a, b] = [ribs[i][k - 1], ribs[i][Math.min(BANK.length - 1, k + 1)]];
    const [run, rise] = [(b[0] - a[0]) * u + (b[2] - a[2]) * v, b[1] - a[1]];
    const lean = 0.25 * (hash(i, k, 41 + id) - 0.5);
    const m = Math.hypot(run, rise) || 1;
    return unit([(-rise / m) * u - lean * v, run / m, (-rise / m) * v + lean * u]);
  };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    if (!line[i].on && !line[j].on) {
      continue;
    }
    for (let k = 0; k + 1 < BANK.length; k++) {
      for (const [a, b] of [
        [i, k],
        [j, k],
        [j, k + 1],
        [i, k],
        [j, k + 1],
        [i, k + 1],
      ]) {
        const p = ribs[a][b];
        put(o, p, normal(a, b), colour(f, pale, p[0], p[2]), grass(f, p[0], p[2]));
      }
    }
  }
};

/** The sand between the ground's cells and a kerb's stones along `line` into `o`: the line cuts their corners. */
export const apron = (o: number[], open: OpenDef, f: Field, line: Foot[], pale: Pale) =>
  line.forEach((a, i) => {
    const b = line[(i + 1) % line.length];
    if (!a.on && !b.on) {
      return;
    }
    const at = ({ x, z, u, v }: Foot, d: number): Vec3 => [
      x + u * d,
      open.ground - 0.02,
      z + v * d,
    ];
    const [p, q] = [
      [at(a, APRON[0]), at(b, APRON[0])],
      [at(a, APRON[1]), at(b, APRON[1])],
    ];
    for (const c of [p[0], p[1], q[1], p[0], q[1], q[0]]) {
      put(o, c, [0, 1, 0], colour(f, pale, c[0], c[2]), grass(f, c[0], c[2]));
    }
  });
