// Where the flowstone stands (shapes: melt.ts): on the masses the rock is cut to, round the pillars and the blocks, and
// in curtains down the walls; and the taller tufts along the lawns' edges.
import { FLOWS, highOf, kindOf } from '../../../shared/caves/flow.data';
import { hash, spanAt } from '../../../shared/caves/layout';
import { BLOCKS, PILLARS } from '../../../shared/caves/map.data';
import type { Vec3 } from '../../mesh';
import { HUE } from '../data';
import { outdoors } from '../day/data';
import { tuft } from '../day/plants';
import { LAWNS } from '../dress/lawn.data';
import { add } from '../dress/shapes';
import { walled } from '../dress/spot';
import type { Spot } from '../dress/spot';
import { curtains } from './curtain';
import { EDGE } from './data';
import { basin, candles, column, skirt, tiers } from './melt';
import { basinOf, huesAt } from './stretch';

interface Rock {
  at: Float32Array;
  n: Float32Array;
  light: Float32Array;
}
type SpotAt = (p: Vec3, up: Vec3, l: number, seed: number) => Spot;
const UP: Vec3 = [0, 1, 0];

/** The rock's own light round a place, so that a piece is no lighter than the wall it runs down. */
const lights = ({ at, light }: Rock) => {
  const cells = new Map<number, [number, number]>();
  const key = (x: number, y: number, z: number) =>
    (Math.floor(x / 2) + 50) * 1e4 + (Math.floor(y / 2) + 20) * 100 + Math.floor(z / 2) + 50;
  for (let i = 0; i < light.length; i++) {
    const k = key(at[i * 3], at[i * 3 + 1], at[i * 3 + 2]);
    const c = cells.get(k);
    if (c) {
      c[0] += light[i];
      c[1]++;
    } else {
      cells.set(k, [light[i], 1]);
    }
  }
  return ([x, y, z]: Vec3) => {
    let [sum, n] = [0, 0];
    for (const [a, b, c] of [
      [0, 0, 0],
      [1, 0, 0],
      [-1, 0, 0],
      [0, 0, 1],
      [0, 0, -1],
      [0, 1, 0],
    ]) {
      const v = cells.get(key(x + a, y + b, z + c));
      sum += v?.[0] ?? 0;
      n += v?.[1] ?? 0;
    }
    return n ? Math.min(1.9, (1.12 * sum) / n) : 1;
  };
};

/** How far from (x, z) the solid stone about it ends at the height `y`, by the angle. */
const edgeOf = (x: number, y: number, z: number, most: number) => {
  const N = 28;
  const d = Array.from({ length: N }, (_, i) => {
    const e = (2 * Math.PI * i) / N;
    let r = 0.2;
    while (r < most && !spanAt(x + Math.cos(e) * r, y, z + Math.sin(e) * r)) {
      r += 0.1;
    }
    return r;
  });
  // The squares' corners off.
  const even = d.map((v, i) => (v + d[(i + 1) % N] + d[(i + N - 1) % N]) / 3);
  return (e: number) => {
    const t = (e / (2 * Math.PI)) * N;
    const i = Math.floor(t);
    return even[i % N] + (even[(i + 1) % N] - even[i % N]) * (t - i);
  };
};

const masses = (spot: SpotAt, lightAt: (p: Vec3) => number) =>
  FLOWS.forEach(([x, z, y, r, room, ox, oz], i) => {
    const p: Vec3 = [x, y, z];
    const s = spot(p, [ox, 0, oz], lightAt(add(p, UP, 0.6)), 20000 + i);
    const kind = kindOf(i);
    if (kind === 'tiers') {
      tiers(s, r, highOf(i), r > 1.5 ? 7 : 5);
    } else if (kind === 'candles') {
      candles(s, r, highOf(i));
    } else {
      column(s, room, () => r * 0.98);
    }
    const o = basinOf(i);
    const floor = o && spanAt(o.p[0], y + 0.6, o.p[2])?.[0];
    if (o && floor !== undefined && Math.abs(floor - y) < 0.6) {
      const at: Vec3 = [o.p[0], floor, o.p[2]];
      basin(spot(at, UP, s.l, 20500 + i), o.r, HUE[huesAt(o.p)[0]] as Vec3);
    }
  });

const pillars = (spot: SpotAt, lightAt: (p: Vec3) => number) =>
  PILLARS.forEach(({ at: [x, z], r, y }, i) => {
    // Its floor and its roof, seen from beside it.
    const span = Array.from({ length: 8 }, (_, a) =>
      spanAt(x + (r + 0.8) * Math.cos(a * 0.785), y[0] + 2.4, z + (r + 0.8) * Math.sin(a * 0.785)),
    ).filter(v => v !== undefined);
    if (span.length) {
      const lo = Math.min(...span.map(v => v[0]));
      const h = Math.max(...span.map(v => v[1])) - lo;
      const p: Vec3 = [x, lo, z];
      const edge = edgeOf(x, lo + Math.min(2, h / 2), z, r + 0.8);
      column(spot(p, UP, lightAt(add(p, UP, 1.5)), 21000 + i), h, edge, 0.3);
    }
  });

const blocks = (spot: SpotAt, lightAt: (p: Vec3) => number) =>
  BLOCKS.forEach(({ at: [x, z], r, top, slope = 0 }, i) => {
    const y = top - 0.8 * slope;
    const p: Vec3 = [x, y, z];
    if (outdoors(p)) {
      return;
    }
    const low = spanAt(x + r[0] + 0.7, top, z)?.[0] ?? top - 1;
    const h = Math.max(0.4, y - low);
    const edge = edgeOf(x, y - 0.3, z, Math.max(...r) + 0.8);
    skirt(spot(p, UP, lightAt(p), 21100 + i), edge, h);
  });

/** The taller tufts of a lawn, at the foot of its walls. */
const edges = (spot: SpotAt) =>
  LAWNS.forEach(({ at: [x, y, z], r }, i) => {
    for (let j = 0; j < 12 * EDGE.each * r; j++) {
      const [e, d] = [j * 2.4, r * (0.55 + 0.55 * hash(j, i, 57))];
      const [a, b] = [x + Math.cos(e) * d, z + Math.sin(e) * d];
      const p: Vec3 = [a, spanAt(a, y + 1, b)?.[0] ?? -99, b];
      if (p[1] > -90 && walled(p, EDGE.wall)) {
        tuft(spot(p, UP, 1.9, 21300 + 600 * i + j), EDGE.high[0] + EDGE.high[1] * hash(j, i, 58));
      }
    }
  });

export function* flowstone(spot: SpotAt, rock: Rock): Generator<undefined, void, undefined> {
  const lightAt = lights(rock);
  yield;
  masses(spot, lightAt);
  yield;
  pillars(spot, lightAt);
  blocks(spot, lightAt);
  edges(spot);
  yield;
  yield* curtains(spot, rock);
}
