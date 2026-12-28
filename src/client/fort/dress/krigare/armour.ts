// The forged ribs a Krigare's log wall is held in, between its openings: a foot and two shells one upon the other, an
// engraved line, a mark on every other one.
import type { House } from '../../../../shared/fort/houses';
import type { Vec3 } from '../../../mesh';
import { buried, on, sidesOf } from '../../house';
import type { Stuff } from '../../stuff';
import { line, mark, plate, shield } from './alloy';
import type { To } from './alloy';

/** One, from `y0` to `y1`, `k` its size. */
export const rib = (s: Stuff, to: To, y0: number, y1: number, k: number, i: number) => {
  const y = (t: number) => y0 + (y1 - y0) * t;
  const c = 0.11 * k;
  plate(s, to, shield(0.36 * k, y0, y(0.25), 0.28 * k, c), { deep: 0.21, cut: 0.07 });
  plate(s, to, shield(0.27 * k, y(0.21), y(0.64), 0.23 * k, c), {
    deep: 0.17,
    cut: 0.06,
    light: 1.15,
  });
  plate(s, to, shield(0.32 * k, y(0.6), y1, 0.2 * k, c), { deep: 0.2, cut: 0.07 });
  const x = 0.09 * k * (i % 2 ? 1 : -1);
  line(
    s,
    to,
    [
      [0, y(0.28)],
      [0, y(0.46)],
      [x, y(0.49)],
      [x, y(0.57)],
    ],
    0.175,
  );
  if (i % 2) {
    mark(s, to, [0, y(0.75)], 0.4 * k, i >> 1, 0.205);
  } else {
    line(
      s,
      to,
      [
        [0, y(0.68)],
        [0, y(0.8)],
      ],
      0.205,
    );
  }
};

/** Ribs up a building's faces to `y`, `every` metres or more apart, clear of its openings and of `skip` (side, from, to). */
export const armour = (
  s: Stuff,
  h: House,
  y: number,
  { k = 1, every = 3, skip = [] as readonly (readonly [string, number, number])[] } = {},
) => {
  const y0 = h.ys[0];
  let i = 0;
  for (const [side, at, a, b] of sidesOf(h)) {
    if (buried(side, h)) {
      continue;
    }
    const cuts = [
      ...(h.holes[side] ?? []),
      ...skip.filter(q => q[0] === side).map(([, p, q]) => [p, q]),
    ];
    let last = -Infinity;
    for (let u = a + 0.7; u < b - 0.6; u += 0.25) {
      if (u - last >= every && !cuts.some(q => u > q[0] - 0.5 && u < q[1] + 0.5)) {
        const to = ([p, q, o]: Vec3): Vec3 => on(at, u + p, q, o);
        rib(s, to, y0, y, k, i++);
        last = u;
      }
    }
  }
};
