// The casemates' paints: concrete cast in boards, its edges chipped, and painted steel gone to rust.
import { clamp } from '../../../shared/maths/clamp';
import { hash } from '../../../shared/maths/hash';
import { noise } from '../../../shared/maths/noise';
import { TEX } from '../../../shared/types';
import { STRIDE } from '../../mesh';
import type { Paint } from '../../shape/sweep';
import { CAST, CHIP, PAINTED, RUSTED } from './data';

/**
 * Casts what `o` has from the float `from` on: its edges broken here and there, in from where they were,
 * and the boards' texture (texture.ts) level along each triangle's plane from the floor `f` up, a panel in
 * CAST.stained with its rust. `inside`: whether a place is in the dark room.
 */
export const cast = (
  o: number[],
  from: number,
  f: number,
  inside: (x: number, y: number, z: number) => boolean,
) => {
  for (let i = from; i < o.length; i += STRIDE) {
    const [x, y, z] = [o[i], o[i + 1], o[i + 2]];
    const n = [o[i + 3], o[i + 4], o[i + 5]];
    const edge = clamp((0.95 - Math.max(...n.map(Math.abs))) * 6);
    const bite = edge * clamp(3.4 * noise((x + z) / CHIP.each, (y + x - z) / CHIP.each, 351) - 2);
    for (let k = 0; k < 3; k++) {
      o[i + k] -= n[k] * CHIP.deep * bite;
    }
    const foot = CAST.foot + (1 - CAST.foot) * clamp((y - f + 0.2) / 0.8);
    const wash = 0.86 + 0.28 * noise((x + z) / 1.9, y / 2.3, 353);
    o[i + 9] = (inside(x, y, z) ? CAST.in : CAST.out) * foot * wash * (1 + 0.22 * bite);
  }
  for (let t = from; t < o.length; t += 3 * STRIDE) {
    const at = [t, t + STRIDE, t + 2 * STRIDE];
    const n = [3, 4, 5].map(k => Math.abs(at.reduce((s, i) => s + o[i + k], 0)));
    // A bevel goes whole with its wall, not one triangle in two with the top.
    const way = n[1] > 2.2 * Math.max(n[0], n[2]) ? 1 : n[0] > n[2] ? 0 : 2;
    const u = (i: number) => (way === 0 ? o[i + 2] : o[i]) / CAST.panel;
    const cell = Math.floor((u(at[0]) + u(at[1]) + u(at[2])) / 3);
    // Boards on the walls and under the ceiling; what looks up was trowelled.
    const up = way === 1 && o[t + 4] > 0;
    const layer = up
      ? TEX.CONCRETE
      : way !== 1 && hash(cell, way, 355) < CAST.stained
        ? TEX.MOSS
        : TEX.BRICK;
    for (const i of at) {
      const v = way === 1 ? o[i + 2] : o[i + 1] - f;
      // Two units of u a tile (render/constants.ts TILE).
      [o[i + 6], o[i + 7], o[i + 8]] = [2 * u(i), (2 * v) / CAST.panel, layer];
      if (up) {
        o[i + 9] *= CAST.top / CAST.out;
      }
    }
  }
};

/**
 * Drops what nobody sees of `o` from the float `from` on: the triangles whose three points, and the places just out
 * of them, are all `under` the earth or in the concrete.
 */
export const bury = (
  o: number[],
  from: number,
  under: (x: number, y: number, z: number) => boolean,
) => {
  let w = from;
  for (let t = from; t < o.length; t += 3 * STRIDE) {
    const gone = [0, 1, 2].every(k => {
      const i = t + k * STRIDE;
      return [0, 0.15].every(d =>
        under(o[i] + d * o[i + 3], o[i + 1] + d * o[i + 4], o[i + 2] + d * o[i + 5]),
      );
    });
    if (!gone) {
      o.copyWithin(w, t, t + 3 * STRIDE);
      w += 3 * STRIDE;
    }
  }
  o.length = w;
};

/** Steel in a dull green paint, the rust through it in patches. */
export const steel: Paint = ([x, y, z]) => {
  const t = clamp(3.4 * noise((x + z) / 0.23, y / 0.23 + x, 357) - 1.5);
  const k = 0.85 + 0.3 * noise(x / 0.1 + z / 0.1, y / 0.1, 359);
  const c = PAINTED.map((p, i) => (p + (RUSTED[i] - p) * t) * k);
  return [c[0], c[1], -1, c[2]];
};
