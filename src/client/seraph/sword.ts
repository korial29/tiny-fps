// Seraphfall's sword (docs/SERAPH.md): the guard a runner crosses the centre line on, the blade up
// from it into the sternum, and under the guard the grip and the pommel, which nobody reaches.
import { GILT, GLOSS, STRIDE, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Piece } from '../../shared/seraph/constants';
import { GOLD, GRIP, IRON, PALE_GOLD, STEEL } from './constants';
import { ball, tone } from './mesh';
import { blend } from '../shape/vec';
import { grid } from '../shape/grid';
import { ease } from '../shape/ease';
import { TAU } from '../../shared/physics';
import { tube } from '../shape/sweep';
import type { Vert } from './types';
import { slab } from './slab';
import { SWORD_EDGE as EDGE } from './data';

/** The guard: a bar of dark iron edged with gold, its underside sweeping down to the blade, a quillon curling under each end to a gold finial. */
export const guard = (o: number[], p: Piece) => {
  slab(o, p, {
    rgb: tone(IRON, 1.5),
    edge: GOLD,
    under: IRON,
    keel: 2.4,
    mottle: 0.35,
    grain: 0.8,
  });
  const x = (p.min[0] + p.max[0]) / 2;
  const y = p.max[1] - 0.45;
  for (const [z, s] of [
    [p.min[2], -1],
    [p.max[2], 1],
  ]) {
    // Under the ledge a hand takes: out past the end a little, down and back in under the bar.
    const path = Array.from({ length: 9 }, (_, i): Vec3 => {
      const a = -0.5 + (i / 8) * 4.4;
      const r = 1.5 - 0.08 * i;
      return [x, y - 2.35 + r * Math.cos(a), z - s * 0.3 + s * r * Math.sin(a)];
    });
    tube(
      o,
      path,
      i => [0.75 - 0.03 * i, 0.8 - 0.04 * i],
      8,
      (_, i, a) => blend(tone(IRON, 1.4), GOLD, ease((i - 5) / 3) + 0.25 * Math.cos(a * TAU) ** 8),
      [1, 0, 0],
      false,
      GILT,
    );
    ball(o, path[8], [0.75, 0.75, 0.75], 4, () => GOLD, undefined, GILT);
  }
};

/** A wrap of the grip at `y` and the turn `a` round it: 0 in a groove between two turns of hide, 1 on a turn. */
const wrap = (y: number, a: number) => Math.sin(Math.PI * (((y / 1.1 + a) % 1) + 1)) ** 2;

/**
 * A length of the blade over the box of `p`. Over the guard: its two flats the box's, a fuller
 * down each, a bevel from each flat to an edge past each side along z, and a narrow edge bevel that
 * catches the light; flat facets, sharp on purpose. Under the guard: the grip, bound in diagonal
 * turns of hide, and the pommel.
 */
export const blade = (o: number[], p: Piece, over: boolean) => {
  const { min: lo, max: hi } = p;
  const [cx, cz] = [(lo[0] + hi[0]) / 2, (lo[2] + hi[2]) / 2];
  if (!over) {
    const top = hi[1];
    const path = Array.from({ length: 23 }, (_, i): Vec3 => [cx, top - 0.5 * i, cz]);
    tube(
      o,
      path,
      () => [1],
      10,
      (q, _, a) => tone(GRIP, 0.75 + 0.55 * wrap(q[1], a)),
      [1, 0, 0],
    );
    // The turns of hide stand out: each vertex out by its wrap.
    for (let i = o.length - 22 * 10 * 6 * STRIDE; i < o.length; i += STRIDE) {
      const [dx, dz] = [o[i] - cx, o[i + 2] - cz];
      const a = (Math.atan2(dz, dx) / TAU + 1) % 1;
      const k = 0.88 + 0.12 * wrap(o[i + 1], a);
      o[i] = cx + dx * k;
      o[i + 2] = cz + dz * k;
    }
    ball(o, [cx, top - 0.3, cz], [1.5, 0.5, 1.5], 6, () => GOLD, undefined, GILT);
    // The pommel: a gold orb, a collar over it and a button under it.
    ball(
      o,
      [cx, top - 13, cz],
      [2.3, 1.7, 2.3],
      8,
      (_, m) => blend(GOLD, PALE_GOLD, m[1]),
      undefined,
      GILT,
    );
    ball(o, [cx, top - 11.3, cz], [1.4, 0.35, 1.4], 6, () => PALE_GOLD, undefined, GILT);
    ball(o, [cx, top - 14.9, cz], [0.6, 0.4, 0.6], 5, () => GOLD, undefined, GILT);
    return;
  }
  // Half the section, from the middle of a flat round to an edge, as [x off the middle, z off the middle]; the rest is its mirror.
  const [hx, hz] = [(hi[0] - lo[0]) / 2, (hi[2] - lo[2]) / 2];
  const quarter = [
    [hx, 0],
    [hx - 0.1, 0.35],
    [hx, 0.7],
    [hx, hz - 0.05],
    [0.28, hz + EDGE - 0.32],
    [0, hz + EDGE],
  ];
  // Round the section: x+ to the z+ edge, x- back, x- to the z- edge, x+ back.
  const ring: number[][] = [];
  for (const [sx, sz] of [
    [1, 1],
    [-1, -1],
  ]) {
    for (const [u, v] of quarter) {
      ring.push([sx * u, sz * v]);
    }
    for (const [u, v] of [...quarter].reverse().slice(1, -1)) {
      ring.push([-sx * u, sz * v]);
    }
  }
  // What each facet is: 0 the fuller, 1 the flat, 2 the bevel, 3 the edge bevel (by its place in the quarter).
  const kind = (k: number) => {
    const q = k % 10 < 5 ? k % 10 : 9 - (k % 10);
    return [0, 0, 1, 2, 3][q];
  };
  // Into the sternum over it, so that no end shows.
  const [y0, y1] = [lo[1], hi[1] + 0.6];
  ring.forEach((a, k) => {
    const b = ring[(k + 1) % ring.length];
    const m = unit([b[1] - a[1], 0, a[0] - b[0]]);
    const f = kind(k);
    const rgb = tone(STEEL, [0.5, 0.82, 1.02, 1.3][f]);
    const at = (t: number, y: number): Vert => [
      [cx + a[0] + (b[0] - a[0]) * t, y, cz + a[1] + (b[1] - a[1]) * t],
      m,
      tone(rgb, y > y0 ? 1 : 0.8),
    ];
    // Outward: the ring runs one way round, so a facet's normal is the turn of its span.
    grid(o, 1, 1, (i, j) => at(i, j ? y1 : y0), GLOSS);
  });
};
