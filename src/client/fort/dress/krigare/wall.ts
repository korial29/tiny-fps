// The Krigare's curtain wall, its drums and its watchtowers: planks and logs on field stone, sharpened stakes over
// them. The lamps' heads and pivots stay the first fort's.
import type { Stretch } from '../../../../shared/fort/curtain';
import { DRUMS, TOWERS, WALL } from '../../../../shared/fort/data';
import type { Tower } from '../../../../shared/fort/towers';
import { towerTo } from '../../../../shared/fort/towers';
import { TEX } from '../../../../shared/types';
import type { Vec3 } from '../../../mesh';
import { arc, lid, ring, roundBox, swept, tube } from '../../../shape/rounded';
import type { Rim } from '../../../shape/rounded';
import { frame, rod } from '../../../yard/kit';
import { BACKS } from '../../curtain';
import { FOOT, ROUND } from '../../data';
import { pier } from '../../house';
import { chance } from '../../stuff';
import type { Stuff } from '../../stuff';
import { front, placed } from '../../towers';
import { TURF } from './data';
import { band, palisade, skull } from './logs';

export const stretch = (s: Stuff, { along, c, a, b, y }: Stretch) => {
  const x = along === 'x';
  const P = (d: number, h: number, off = 0): Vec3 => (x ? [d, h, c + off] : [c + off, h, d]);
  const { top } = WALL;
  // Two rails, then stakes side by side over the wall, uneven, sharpened.
  for (const e of [-1, 1]) {
    const line = [P(a, top - 0.2, 0.52 * e), P(b, top - 0.2, 0.52 * e)];
    tube(s.of('wood', 0.7), line, 0.14, 6);
  }
  for (let d = a + 0.24; d < b; d += 0.48) {
    const q = (k: number) => chance(d, c, k);
    const k = s.of('wood', 0.55 + 0.3 * q(1));
    const h = top + 0.55 + 0.3 * q(2);
    const lean = 0.12 * (q(3) - 0.5);
    rod(k, P(d, top - 0.4), P(d + lean, h, lean), 0.25, 6, 0.22);
    rod(k, P(d + lean, h, lean), P(d + lean, h + 0.55, lean), 0.22, 6, 0);
  }
  if (y !== 0) {
    return;
  }
  const plan = x
    ? roundBox(a - 0.02, b + 0.02, c - 0.5, c + 0.5, 0)
    : roundBox(c - 0.5, c + 0.5, a - 0.02, b + 0.02, 0);
  swept(
    s.of('bunker', 0.9),
    plan,
    FOOT.map(([o, h]) => [o, h * 1.5] as const),
  );
  const n = Math.max(1, Math.round((b - a) / 3.4));
  for (let i = 0; i < n; i++) {
    const u = a + ((b - a) * (i + 0.5)) / n;
    for (const way of [-1, 1] as const) {
      if (way * c < 0 && BACKS.some(q => q[0] === along && c < 0 && u > q[1] && u < q[2])) {
        continue;
      }
      pier(s.of('wood', 0.65), { x, f: c + way * 0.5, way }, u, 0, top - 0.1, 0.62);
      for (const h of [1.5, 4.4]) {
        const o = way * 0.66;
        tube(
          s.of('iron', 0.8, TEX.METAL),
          [P(u - 0.3, h, way * 0.5), P(u - 0.2, h, o), P(u + 0.2, h, o), P(u + 0.3, h, way * 0.5)],
          0.05,
          5,
        );
      }
    }
  }
};

/** A steep round roof of turf over shingles: its eave at `y`, `o` out, `h` high, its poles crossed over it. */
const cone = (
  s: Stuff,
  plan: Rim[],
  [cx, cz]: [number, number],
  y: number,
  o: number,
  h: number,
) => {
  swept(s.of('wood', 0.6), plan, [
    [-0.4, y + 0.2],
    [o, y - 0.06],
    [o + 0.03, y + 0.1],
    [o - 0.5, y + 0.42],
  ]);
  swept(s.own(TURF, 0.9, TEX.STONE), plan, [
    [o - 0.44, y + 0.36],
    [o - 0.5, y + 0.52],
    [o - 1.2, y + 0.4 + h * 0.34],
    [-1.4, y + 0.4 + h * 0.66],
    [-1.9, y + 0.4 + h],
  ]);
  for (let i = 0; i < 5; i++) {
    const e = (i * 2 * Math.PI) / 5 + 0.4;
    const [p, q] = [Math.cos(e), Math.sin(e)];
    rod(
      s.of('wood', 0.7),
      [cx + 0.75 * p, y + 0.45 + h * 0.62, cz + 0.75 * q],
      [cx - 0.4 * p, y + 1.35 + h, cz - 0.4 * q],
      0.075,
      5,
      0.04,
    );
  }
};

export const drum = (s: Stuff, { x, z, half }: { x: number; z: number; half?: boolean }) => {
  const { r, top } = DRUMS;
  const plan = half ? arc(x, z, r, Math.PI / 2, 1.5 * Math.PI, ROUND / 2) : ring(x, z, r, ROUND);
  swept(s.of('bunker', 0.85), plan, [
    [0.14, 0],
    [0.1, 0.8],
    [-0.02, 1.9],
    [-0.3, 2],
  ]);
  palisade(s, plan, { y0: 1.8, y1: top - 0.6, r: 0.24, inset: 0.18 });
  band(s, plan, 2.6, 0.07);
  band(s, plan, 5, 0.07);
  cone(s, plan, [x, z], top - 0.7, 0.5, 2.1);
};

/** A watchtower: upright logs on stone, a platform behind stakes, a steep roof, a skull on its front. */
export const tower = (s: Stuff, t: Tower) => {
  const { r, top, w, rail, thick, eaves } = TOWERS;
  const to = towerTo(t);
  const timber = s.of('wood', 0.7);
  const round = front(t, -r);
  swept(s.of('bunker', 0.85), round, [
    [0.14, 0],
    [0.12, 0.9],
    [0.04, 1.5],
    [-0.3, 1.6],
  ]);
  palisade(s, round, { y0: 1.4, y1: top - 0.35, r: 0.22, inset: 0.18 });
  band(s, round, 2.2, 0.05);
  band(s, round, 3.9, 0.05);
  // The floor's beams' ends under it.
  for (const [x, z, n, m] of paced(round)) {
    rod(
      timber,
      [x - n * 0.2, top - 0.24, z - m * 0.2],
      [x + n * 0.15, top - 0.24, z + m * 0.15],
      0.11,
      6,
    );
  }
  swept(timber, round, [
    [-0.1, top - 0.13],
    [0.06, top - 0.12],
    [0.06, top],
    [-0.1, top + 0.002],
  ]);
  lid(s.of('wood', 0.75), [...round, ...placed(t, [[-r, -r, 0, 0]])], top + 0.002);
  const wall = front(t, w - r);
  palisade(s, wall, { y0: top, y1: top + rail - 0.06, r: 0.15, inset: thick / 2, point: 0.2 });
  band(s, wall, top + 0.62, -0.01, 0.07);
  const p = r - thick / 2;
  for (const [a, b] of [
    [p * 0.81, p * 0.59],
    [-p * 0.81, p * 0.59],
    [p, -r + 0.2],
    [-p, -r + 0.2],
  ]) {
    tube(
      timber,
      [to([a, top + 0.7, b]), to([a * 1.02, (top + eaves) / 2, b * 1.02]), to([a, eaves + 0.2, b])],
      0.12,
      8,
    );
  }
  const [x, , z] = to([0, 0, 0]);
  cone(s, ring(x, z, r, 20), [x, z], eaves + 0.06, 0.55, 2.6);
  const f = to([0, top + 0.5, r + 0.02]);
  const face = frame(f, Math.atan2(t.b[0], t.b[1]) + Math.PI);
  skull(s, ([a, b, c]) => face([a, b, -c]), 1.15);
};
const paced = (plan: Rim[]) => plan.filter((_, i) => i % 2 === 0);
