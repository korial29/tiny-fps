// The caves' rock (map.data.ts has the numbers): over each square of the plan, the heights that are air; the
// boxes left of the rock round it are boxes.ts'. The page draws
// a skin of rock over them (client/caves/), never the boxes.
import type { Brush } from '../world';
import { boxesOf } from './boxes';
import {
  BLOCKS,
  BURROWS,
  CELL,
  DROP,
  FANGS,
  FLUES,
  SPOUT,
  HALLS,
  HOLES,
  LEDGES,
  PILLARS,
  RISE,
  ROCK,
  ROUGH,
  WAYS,
} from './map.data';
import type { Hall, Point } from './map.data';
import { ARCH, BANK, CLEFTS, CRAGS, GORGE, GROUND } from './outside.data';
import type { Crag } from './outside.data';
import { FLOWS, NICHES, SHELF, SOLID, highOf, kindOf } from './flow.data';

/** Heights of air or rock over a square, low then high, one after the other, going up. */
export type Spans = readonly (readonly [lo: number, hi: number])[];

const [X0, Z0] = [ROCK.x[0], ROCK.z[0]];
/** Squares of the plan along x and z. */
export const NX = (ROCK.x[1] - X0) / CELL;
export const NZ = (ROCK.z[1] - Z0) / CELL;
const SKY = ROCK.y[1];

/** A number from 0 to 1 for a whole point, the same everywhere: no sine, whose last bits differ. */
export const hash = (x: number, y: number, z = 0): number => {
  let h =
    Math.imul(x | 0, 0x5f356495) ^ Math.imul(y | 0, 0x3c6ef372) ^ Math.imul(z | 0, 0x1b873593);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};
/** A smooth noise from -1 to 1 over the plan, its bumps `size` metres apart. */
export const noise = (x: number, z: number, size: number, seed: number): number => {
  const [u, v] = [x / size, z / size];
  const [i, k] = [Math.floor(u), Math.floor(v)];
  const [f, g] = [u - i, v - k].map(t => t * t * (3 - 2 * t));
  const at = (a: number, b: number) => hash(i + a, k + b, seed);
  const lo = at(0, 0) + (at(1, 0) - at(0, 0)) * f;
  const hi = at(0, 1) + (at(1, 1) - at(0, 1)) * f;
  return 2 * (lo + (hi - lo) * g) - 1;
};
const step = (v: number, by: number) => Math.round(v / by) * by;

/** The nearest place of a chain to (x, z): how far it is, and the piece and share of it there. */
const nearest = (at: readonly (readonly number[])[], x: number, z: number) => {
  let best = { d: Infinity, i: 0, t: 0 };
  for (let i = 0; i + 1 < at.length; i++) {
    const [a, b] = [at[i], at[i + 1]];
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
    const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
    const d = Math.sqrt((x - a[0] - dx * t) ** 2 + (z - a[1] - dz * t) ** 2);
    if (d < best.d) {
      best = { d, i, t };
    }
  }
  return best;
};
const between = (at: readonly (readonly number[])[], i: number, t: number, k: number) =>
  at[i][k] + (at[i + 1][k] - at[i][k]) * t;

/** How far out (x, z) is in an oval: 0 in the middle, 1 at its outline. */
const share = ({ at, r }: { at: readonly number[]; r: readonly number[] }, x: number, z: number) =>
  Math.sqrt(((x - at[0]) / r[0]) ** 2 + ((z - at[1]) / r[1]) ** 2);
const shareOf = (h: Hall, x: number, z: number) =>
  share(h, x, z) + (h.rough ?? ROUGH) * noise(x, z, 3.5, 7);

const halls: Record<string, Hall> = HALLS;
const chained = (ways: Record<string, readonly Point[]>) =>
  Object.values(ways).map(at => {
    const w = Math.max(...at.map(p => p[3])) + 1;
    const box = [0, 1].map(k => [
      Math.min(...at.map(p => p[k])) - w,
      Math.max(...at.map(p => p[k])) + w,
    ]);
    return { at, box };
  });
const chains = chained(WAYS);
const burrows = chained(BURROWS);
/** The gorge and the clearing's clefts: open to the sky. */
const ravines = chained({ GORGE, ...CLEFTS });

/** The air of passages over (x, z). */
const passages = (of: typeof chains, x: number, z: number): [number, number][] => {
  const out: [number, number][] = [];
  for (const { at, box } of of) {
    if (x < box[0][0] || x > box[0][1] || z < box[1][0] || z > box[1][1]) {
      continue;
    }
    const { d, i, t } = nearest(at, x, z);
    const w = between(at, i, t, 3);
    // The walls come and go by a quarter of the width, never at a pinch; a pinch is a pinch.
    const s = d / (w * (1 + (w > 1.5 ? 0.28 : 0.06) * noise(x, z, 2.4, 5)));
    if (s < 1) {
      const y = between(at, i, t, 2);
      const h = between(at, i, t, 4);
      const vault = Math.max(2.5, h * (1 - 0.42 * s * s) + 0.7 * noise(x, z, 1.8, 9));
      out.push([step(y, RISE), step(y + vault, DROP)]);
    }
  }
  return out;
};

/** The air of the ways under the open sky over (x, z), their banks a step up. */
const gullies = (x: number, z: number): [number, number][] => {
  const out: [number, number][] = [];
  for (const { at, box } of ravines) {
    if (x < box[0][0] || x > box[0][1] || z < box[1][0] || z > box[1][1]) {
      continue;
    }
    const { d, i, t } = nearest(at, x, z);
    const s = d / (between(at, i, t, 3) * (1 + 0.2 * noise(x, z, 3.1, 25)));
    if (s < 1) {
      const y = step(between(at, i, t, 2), RISE);
      out.push([y + (s > BANK + 0.2 * noise(x, z, 2.7, 27) ? RISE : 0), SKY]);
    }
  }
  return out;
};

/** The air over (x, z) before what stands and hangs in it: each room's, floors and ceilings apart. */
const hollow = (x: number, z: number): [number, number][] => {
  const out: [number, number][] = [];
  for (const h of Object.values(halls)) {
    // Out of its reach whatever the noise says: nothing to work out.
    if (share(h, x, z) > 1 + (h.rough ?? ROUGH)) {
      continue;
    }
    const d = shareOf(h, x, z);
    if (d < 1) {
      const lift = h.open ? 0 : 0.8 * noise(x, z, 2.2, 3);
      // Hollows and low mounds, one step high, off the walls.
      const mounds = h.flat ? d > h.flat : d < 0.8;
      const y = h.y + (noise(x, z, 4, 11) > 0.42 && mounds ? RISE : 0);
      out.push([y, h.open ? SKY : step(h.y + h.eave + (h.h - h.eave) * (1 - d * d) + lift, DROP)]);
    }
  }
  out.push(...passages(chains, x, z), ...gullies(x, z));
  for (const [x0, x1, z0, z1, y0, y1] of [...Object.values(FLUES), SPOUT]) {
    if (x > x0 && x < x1 && z > z0 && z < z1) {
      out.push([y0, y1]);
    }
  }
  for (const [nx, nz, y0, y1, r, deep, ox, oz] of NICHES) {
    const [dx, dz] = [x - nx, z - nz];
    if (Math.abs(dx) + Math.abs(dz) > 4) {
      continue;
    }
    // Along the wall, and in it.
    const [u, v] = [(dx * oz - dz * ox) / r, -(dx * ox + dz * oz) / deep];
    const s = u * u + v * v;
    if (s < 1) {
      // A shelf at its back, for what grows in it: nobody stands among the crystals.
      out.push([v > 0.3 ? y0 + SHELF : y0, step(y1 - 0.8 * s, DROP)]);
    }
  }
  for (const h of HOLES) {
    if (share({ at: h.at, r: [h.r, h.r] }, x, z) + 0.12 * noise(x, z, 2, 13) < 1) {
      out.push([h.y, SKY]);
    }
  }
  return out;
};

/** Spans joined where they touch, in order. */
const joined = (spans: [number, number][]): [number, number][] => {
  const out: [number, number][] = [];
  for (const s of spans.sort((a, b) => a[0] - b[0])) {
    const last = out.at(-1);
    if (last && s[0] <= last[1]) {
      last[1] = Math.max(last[1], s[1]);
    } else {
      out.push([...s]);
    }
  }
  return out;
};
/** Spans less the heights from `lo` to `hi`. */
const less = (spans: [number, number][], lo: number, hi: number) =>
  spans.flatMap(([a, b]): [number, number][] =>
    hi <= a || lo >= b
      ? [[a, b]]
      : [
          ...(lo > a ? [[a, lo] as [number, number]] : []),
          ...(hi < b ? [[hi, b] as [number, number]] : []),
        ],
  );

/** An eased step, t from 0 to 1. */
const fade = (t: number): number => t * t * (3 - 2 * t);
/** The top over (x, z) of a rock of the clearing; undefined off it. */
const cragTop = (c: Crag, x: number, z: number): number | undefined => {
  const off = share(c, x, z);
  if (off > 1.12 || off + 0.12 * noise(x, z, 1.4, 19) >= 1) {
    return undefined;
  }
  // A blunt summit off its middle, then two broken drops and the shoulder between them, steep where the summit is near its
  // side and long where it is far.
  const d =
    share({ at: [c.at[0] + c.peak[0], c.at[1] + c.peak[1]], r: c.r }, x, z) +
    0.15 * noise(x, z, 1.6, 37);
  const drop = (from: number) => fade(Math.min(1, Math.max(0, (d - from) / 0.25)));
  const [low, high] = [GROUND + c.foot, c.top];
  const y =
    high -
    0.5 * d -
    (high - low - 0.5) * (0.45 * drop(0.35) + 0.55 * drop(0.75)) +
    0.7 * noise(x, z, 1.1, 31) * Math.min(1, 2 * Math.max(0, d));
  return step(Math.min(high, Math.max(low - RISE, y)), RISE);
};
/** Whether a rock of the clearing stands on the square (i, k): a bound to a body (CRAGS). */
const onCrag = (i: number, k: number): boolean => {
  const [x, z] = [X0 + (i + 0.5) * CELL, Z0 + (k + 0.5) * CELL];
  return CRAGS.some(c => cragTop(c, x, z) !== undefined);
};

/** The air over (x, z). */
const airOver = (x: number, z: number): [number, number][] => {
  let air = joined(hollow(x, z));
  /** The room at the height `y`. */
  const room = (y: number) => air.find(([lo, hi]) => y >= lo && y <= hi);
  for (const l of LEDGES) {
    const h = halls[l.hall];
    const { d, i, t } = nearest(l.at, x, z);
    if (d > l.near + 0.6 || (l.from && shareOf(h, x, z) < l.from)) {
      continue;
    }
    const d2 = d + 0.6 * noise(x, z, 2.6, 17);
    if (d2 < l.near) {
      air = less(air, h.y - 1, step(between(l.at, i, t, 2), RISE));
    }
  }
  for (const b of BLOCKS) {
    const off = share(b, x, z);
    const s = off < 1.12 ? off + 0.12 * noise(x, z, 1.4, 19) : off;
    if (s < 1) {
      const top = step(b.top - (b.slope ?? 0) * s * s, RISE);
      const r = room(b.top);
      if (r) {
        air = less(air, r[0], top);
      }
    }
  }
  for (const c of CRAGS) {
    const top = cragTop(c, x, z);
    const r = top !== undefined && room(GROUND + 1);
    if (r) {
      air = less(air, r[0], top!);
    }
  }
  for (const p of PILLARS) {
    const [lo, hi] = p.y;
    const off = share({ at: p.at, r: [p.r, p.r] }, x, z);
    if (off < 1.12 && off + 0.12 * noise(x, z, 1.4, 23) < 1) {
      air = less(air, lo, hi);
    }
  }
  {
    const [dx, dz] = [x - ARCH.at[0], z - ARCH.at[1]];
    const [c, s] = [Math.cos(ARCH.way), Math.sin(ARCH.way)];
    const [along, off] = [dx * c + dz * s, (dz * c - dx * s) / ARCH.wide];
    if (Math.abs(off) < 1.5 && Math.abs(along) < ARCH.half + 0.5 * noise(x, z, 1.7, 29)) {
      air = less(air, step(ARCH.under - ARCH.drop * off * off, DROP), SKY);
    }
  }
  FLOWS.forEach(([fx, fz, y, r], i) => {
    const s = share({ at: [fx, fz], r: [r * SOLID.r, r * SOLID.r] }, x, z);
    const over = s < 1 && room(y + 0.3);
    if (over) {
      const h = highOf(i);
      const top =
        kindOf(i) === 'column' ? over[1] : step(y + h * SOLID.h * (1 - 0.6 * s * s), RISE);
      air = less(air, over[0], top);
    }
  });
  for (const f of FANGS) {
    const s = share({ at: f.at, r: [f.r, f.r] }, x, z);
    const r = room(f.tip);
    if (s < 1 && r) {
      const tip = step(f.tip + s * Math.min(3, r[1] - f.tip), DROP);
      air = less(air, tip, r[1]);
    }
  }
  const holes = passages(burrows, x, z);
  if (holes.length) {
    air = joined([...air, ...holes]);
  }
  // A crack too low for anything to be in is rock.
  return air.filter(([lo, hi]) => hi - lo >= 1);
};

/** What is cut of the rock, made once at first use: no page pays for it before a match in the caves. */
export interface Carving {
  /** The air over each square, `iz * NX + ix`. */
  air: Spans[];
  brushes: Brush[];
}

const carve = (): Carving => {
  const air: Spans[] = [];
  for (let k = 0; k < NZ; k++) {
    for (let i = 0; i < NX; i++) {
      const edge = i < 2 || k < 2 || i >= NX - 2 || k >= NZ - 2;
      air.push(edge ? [] : airOver(X0 + (i + 0.5) * CELL, Z0 + (k + 0.5) * CELL));
    }
  }
  return { air, brushes: boxesOf(air, NX, NZ, onCrag) };
};

let made: Carving | undefined;
export const carving = (): Carving => (made ??= carve());

/** The air a point is in: its floor and its ceiling. */
export const spanAt = (x: number, y: number, z: number): readonly [number, number] | undefined => {
  const [i, k] = [Math.floor((x - X0) / CELL), Math.floor((z - Z0) / CELL)];
  return carving().air[k * NX + i]?.find(([lo, hi]) => y >= lo - 1e-3 && y <= hi + 1e-3);
};
