// What stands in a forest seed's plaza and clearings, red's (the user, 2026-12-17: cover every few
// metres): broken walls, fallen blocks, stelae and low platforms of the temple's stone, palms with
// solid trunks and a few boulders; clear of the pyramid, of the routes' lines and of one another,
// and off the centre line, so that a piece and its mirror twin never meet. No DOM, no Node API.
import { MID } from '../../../beach/constants';
import type { Draw } from '../../random';
import type { P2, Rock } from '../types';
import {
  CLEAR_PALMS,
  CLEAR_ROCKS,
  CLEAR_ROCK_H,
  CLEAR_ROCK_R,
  ROUTE_CLEAR,
  RUINS,
  RUIN_GAP,
  RUIN_KINDS,
  TEMPLE_GAP,
  TERRACES,
  TERRACE_GAP,
  HOME_CORE,
} from './data';
import { span } from './temple';
import { terrace, type Terrace } from './terrace';
import type { Block, Layout, Quad } from './types';

type Ground = (x: number, z: number) => number;

/** Metres from a rectangle to the segment a to b, on points every half metre along it. */
const toSegment = ([x0, z0, x1, z1]: Quad, a: P2, b: P2): number => {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5);
  let m = Infinity;
  for (let k = 0; k <= n; k++) {
    const [x, z] = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
    m = Math.min(m, Math.hypot(Math.max(x0 - x, x - x1, 0), Math.max(z0 - z, z - z1, 0)));
  }
  return m;
};
const apart = (a: Quad, b: Quad, gap: number) =>
  a[0] - gap >= b[2] || b[0] - gap >= a[2] || a[1] - gap >= b[3] || b[1] - gap >= a[3];
const inside = (q: Quad, [x0, z0, x1, z1]: Quad) =>
  q[0] >= x0 && q[2] <= x1 && q[1] >= z0 && q[3] <= z1;

/** Whether a rectangle keeps off every route's line by `clear`. */
export const offRoutes = (lanes: P2[][], q: Quad, clear = ROUTE_CLEAR) =>
  lanes.every(l => l.slice(1).every((p, i) => toSegment(q, l[i], p) >= clear));

/** The terraces, ruins, palms and boulders of the plaza (but round the pyramid at `temple`) and the clearings. */
export const strew = (d: Draw, gy: Ground, lay: Layout, temple: Quad) => {
  const taken: Quad[] = [temple];
  const free = (q: Quad, gap: number) => taken.every((t, i) => apart(q, t, i ? gap : TEMPLE_GAP));
  // Red's side of the plaza and the clearings: each piece within one, off the line.
  const [p0, , p1, p3] = lay.plaza;
  // And the home (2026-12-18), round its flag, its spawns and its racks (HOME_CORE), which stay clear.
  const areas: Quad[] = [[p0, MID + 1, p1, p3], ...lay.clearings, lay.home];
  const [fx, fz] = lay.flag;
  const [cx, cz0, cz1] = HOME_CORE;
  taken.push([fx - cx, fz - cz0, fx + cx, fz + cz1]);
  const fits = (q: Quad, gap: number) =>
    areas.some(a => inside(q, a)) && offRoutes(lay.lanes, q) && free(q, gap);

  // The terraces first (the user, 2026-12-18: platforms at different heights): the ruins keep off them.
  const terraces: Terrace[] = [];
  const want = d.int(TERRACES);
  for (let tries = 0; terraces.length < want && tries < 16 * want; tries++) {
    const t = terrace(d, gy, d.pick(areas), q => fits(q, TERRACE_GAP));
    if (t) {
      terraces.push(t);
      taken.push(...t.quads);
    }
  }

  const ruins: Block[] = [];
  const weights = RUIN_KINDS.reduce((t, k) => t + k.weight, 0);
  const count = d.int(RUINS);
  for (let n = 0, tries = 0; n < count && tries < 8 * count; tries++) {
    let w = d.next() * weights;
    const kind = RUIN_KINDS.find(k => (w -= k.weight) < 0) ?? RUIN_KINDS[0];
    const [a, l, h] = [d.step(kind.w, 0.1), d.step(kind.l, 0.25), d.step(kind.h, 0.1)];
    const [sx, sz] = d.chance(0.5) ? [a, l] : [l, a];
    const area = d.pick(areas);
    const [x, z] = [d.step([area[0], area[2]], 0.25), d.step([area[1], area[3]], 0.25)];
    const q: Quad = [x - sx / 2, z - sz / 2, x + sx / 2, z + sz / 2];
    if (!fits(q, RUIN_GAP)) {
      continue;
    }
    const [hi, lo] = span(gy, ...q);
    ruins.push([q[0], lo - 0.5, q[1], q[2], Math.round((hi + h) * 8) / 8, q[3]]);
    taken.push(q);
    n++;
  }

  const palms: number[][] = [];
  const rocks: Rock[] = [];
  for (const c of lay.clearings) {
    const want = d.int(CLEAR_PALMS);
    for (let n = 0, tries = 0; n < want && tries < 10 * want; tries++) {
      const [x, z] = [d.step([c[0], c[2]], 0.25), d.step([c[1], c[3]], 0.25)];
      const q: Quad = [x - 0.6, z - 0.6, x + 0.6, z + 0.6];
      if (fits(q, 1.2)) {
        palms.push([x, z, 0.24 + 0.1 * d.next()]);
        taken.push(q);
        n++;
      }
    }
    const boulders = d.int(CLEAR_ROCKS);
    for (let n = 0, tries = 0; n < boulders && tries < 10 * boulders; tries++) {
      const R = d.step(CLEAR_ROCK_R, 0.1);
      const r = 1.25 * R;
      const [x, z] = [d.step([c[0], c[2]], 0.25), d.step([c[1], c[3]], 0.25)];
      const q: Quad = [x - r, z - r, x + r, z + r];
      if (fits(q, RUIN_GAP)) {
        rocks.push([x, z, R, d.step(CLEAR_ROCK_H, 0.1), d.int([1, 4000])]);
        taken.push(q);
        n++;
      }
    }
  }
  return { ruins, palms, rocks, terraces };
};
