// A climb's column (shared/beachhead/climb.ts) as rock broken out of the cliff: the cliffs' beds run
// through it, its corners are cut each its own way, a cleft runs down it, its edge is chipped and
// its top worn. Never further out of its box than COLUMN.out (solid.test.ts).
import { clamp } from '../../../shared/maths/clamp';
import { hash } from '../../../shared/maths/hash';
import { noise } from '../../../shared/maths/noise';
import { TEX } from '../../../shared/types';
import type { Column } from '../../../shared/beachhead/climb';
import { STRIDE, type Vec3 } from '../../mesh';
import { skin } from '../../shape/sweep';
import { lerp } from '../../shape/vec';
import { bedRows, relief, stony, trim } from './beds';
import { COLUMN, LIGHT } from './data';
import { thinned } from './thin';

/** A point of the outline: its place, and the way out of the rock there. */
type Rim = [x: number, z: number, nx: number, nz: number];

/** The outline of the box, its seaward corners cut, its back sunk in the wall: round from -z to +z by the sea's side. */
const outline = (c: Column, s: number): Rim[] => {
  const cut = (k: number) => {
    const u = (i: number) => COLUMN.cut[0] + (COLUMN.cut[1] - COLUMN.cut[0]) * hash(k, i, s);
    return [u(1), u(2)];
  };
  const [[ax, az], [bx, bz]] = [cut(1), cut(2)];
  const back = c.x1 + 0.35;
  const pts: [number, number][] = [
    [back, c.z0],
    [c.x0 + ax, c.z0],
    [c.x0, c.z0 + az],
    [c.x0, c.z1 - bz],
    [c.x0 + bx, c.z1],
    [back, c.z1],
  ];
  const out: Rim[] = [];
  for (let i = 1; i < pts.length; i++) {
    const [[x0, z0], [x1, z1]] = [pts[i - 1], pts[i]];
    const l = Math.hypot(x1 - x0, z1 - z0);
    const n = i % 2 ? COLUMN.side + 1 : 2;
    for (let k = i === 1 ? 0 : 1; k <= n; k++) {
      const t = k / n;
      out.push([x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, (z0 - z1) / l, (x1 - x0) / l]);
    }
  }
  return out.map(([x, z, nx, nz]) => [x, z, -Math.abs(nx) || 0, nz]);
};

export const column = (o: number[], c: Column, foot: number, seed: number) => {
  const from = o.length;
  const rim = outline(c, 500 + seed);
  const s = rim.map(([x, z]) => z + 0.35 * x - 32);
  const rows = bedRows(foot - 0.5, c.top, Math.min(...s), Math.max(...s));
  const beds = s.map(rows);
  // Where the cleft runs down, and how far its edge is broken at each point.
  const cleft = 4 + Math.floor(hash(1, seed, 503) * (rim.length - 9));
  // One of its two corners over the sea is broken off lower.
  const corner = hash(2, seed, 503) < 0.5 ? c.z0 : c.z1;
  const chip = rim.map(([x, z]) => {
    const bites = clamp(1.7 * noise((x + z) / 0.5, (x - z) / 0.5 + seed, 505) - 0.35);
    return (
      COLUMN.chip * bites + COLUMN.broken * clamp(1.3 - Math.hypot(x - c.x0, z - corner) / 0.8)
    );
  });
  const point = (k: number, y: number): Vec3 => {
    const [x, z, nx, nz] = rim[k];
    const r = relief(s[k], y);
    const split =
      Math.max(0, 1 - 0.6 * Math.abs(k - cleft)) *
      COLUMN.cleft *
      clamp(0.2 + noise(y / 1.1, seed, 507));
    const swell = y < foot + 0.5 ? 0.03 : 0;
    // Each side is broken back at its own height, and steps in there.
    const way = Math.round(2 * Math.atan2(nz, -nx));
    const at = foot + (c.top - foot) * (0.25 + 0.5 * hash(way, seed, 515));
    const back = COLUMN.step * hash(way, seed, 511) * clamp((y - at) / 0.25);
    const rough = COLUMN.rough * noise((x - z) / 0.75, y / 0.9 + seed, 513);
    const d = COLUMN.out + swell - (COLUMN.out + COLUMN.in) * r - split - back - rough;
    return [x + nx * d, y, z + nz * d];
  };
  const ring = (y: (k: number) => number) => rim.map((_, k) => point(k, y(k)));
  const edge = (k: number) => c.top - 0.07 - chip[k];
  const rings = beds[0].map((_, i) => ring(k => clamp(beds[k][i], foot - 0.5, edge(k))));
  const [cx, cz] = [(c.x0 + c.x1) / 2 + 0.2, (c.z0 + c.z1) / 2];
  const in2 = (t: number, lift: number) =>
    ring(edge).map(([x, , z], k): Vec3 => {
      const [px, pz] = [x + (cx - x) * t, z + (cz - z) * t];
      const worn = 0.05 * (noise(px / 0.6, pz / 0.6, 509 + seed) - 0.5);
      return [px, c.top + 0.01 + worn - lift * chip[k], pz];
    });
  skin(
    o,
    [
      ...thinned([ring(() => foot - 0.5), ...rings, ring(edge)], COLUMN.flat, 1),
      in2(0.07, 0.45),
      in2(0.24, 0.1),
      in2(0.6, 0),
      [[cx, c.top + 0.01, cz]],
    ],
    () => [0, 0, 0, 0],
    true,
    true,
  );
  trim(o, from);
  stony(o, from, LIGHT.worn, 4);
  // Its top, and its faces under the edge, worn pale (texture.ts), fading down; its foot as dark as the wall.
  const worn = (i: number) => clamp((o[i + 1] - c.top + LIGHT.way.down) / LIGHT.way.over);
  for (let t = from; t < o.length; t += 3 * STRIDE) {
    const at = [t, t + STRIDE, t + 2 * STRIDE];
    if (at.every(i => !worn(i))) {
      continue;
    }
    for (const i of at) {
      // The map's shader darkens what is steep in the stone's layer alone: here its light does.
      const [low, high] = o[i + 4] > 0.6 ? LIGHT.way.top : LIGHT.way.side;
      o[i + 8] = TEX.TILE;
      o[i + 9] = Math.min(o[i + 9] * lerp(low, high, worn(i)), 1.95);
    }
  }
};
