// The map the Krigare hunt by, in light: over a forged table, and hung on a wall.
import type { Vec3 } from '../../../mesh';
import { block } from '../../../shape/rounded';
import { rod, slab } from '../../../yard/kit';
import type { Ink } from '../../../yard/kit';
import type { Piece } from '../../props/piece';
import { chance } from '../../stuff';
import type { Stuff } from '../../stuff';
import { turned } from '../walls';
import { forged, line } from './alloy';
import type { Pt, To } from './alloy';
import { PELT } from './data';
import { skull } from './logs';

/** The map of the hunt in light over a forged table: the land's contours, the prey's mark, its beam. */
export const hologram = (s: Stuff, p: Piece) => {
  const { l, w, h, to } = p;
  slab(
    forged(s, 0.85, to),
    [-l / 2 + 0.2, 0, -w / 2 + 0.18],
    [l / 2 - 0.2, h - 0.2, w / 2 - 0.18],
    0.1,
  );
  block(forged(s, 1.1, to), [-l / 2, h - 0.22, -w / 2], [l / 2, h, w / 2], 0.12, 0.05, 2);
  for (const e of [-1, 1]) {
    // Hide over its ends, a tusk at each.
    slab(
      { ...s.of('sack', 1.4, PELT), to },
      [e * (l / 2 - 0.3) - 0.17, h - 0.34, -w / 2 - 0.015],
      [e * (l / 2 - 0.3) + 0.17, h + 0.015, w / 2 + 0.015],
      0.03,
    );
    line(
      s,
      turned(to, e, w / 2 - 0.18),
      [
        [-l / 2 + 0.6, 0.45],
        [l / 2 - 0.6, 0.45],
      ],
      0.005,
      0.035,
    );
  }
  const flat: To = ([x, y, z]) => to([x, h + z, y]);
  const [a, b] = [l / 2 - 0.62, w / 2 - 0.12];
  // Contours, each a step higher and smaller, off centre.
  for (let i = 0; i < 4; i++) {
    const k = 1 - 0.23 * i;
    const q = Array.from({ length: 10 }, (_, j): Pt => {
      const t = (j * 2 * Math.PI) / 9;
      const r = k * (0.82 + 0.2 * chance(p.at[0], j % 9, i));
      return [a * (0.14 * i + r * Math.cos(t) * (1 - 0.1 * i)), b * r * Math.sin(t)];
    });
    line(s, flat, q, 0.03 + 0.09 * i, 0.022, 1.1 - 0.12 * i);
  }
  line(
    s,
    ([x, y, z]) => to([a * 0.42 + x, h + y, z]),
    [
      [0, 0.3],
      [0, 0.55],
    ],
    0,
    0.03,
  );
  rod({ ...s.of('soot', 0.5), to }, [0, h, 0], [0, h + 0.012, 0], Math.min(a, b), 10);
};

/** A hunting map hung in light: a forged frame, contours, the way to the prey. */
export const chart = (s: Stuff, to: To, w: number, at: Vec3) => {
  const [a, b] = [w / 2, Math.min(0.72, w * 0.36)];
  const f: To = ([x, y, z]) => to([-x, y, -z]);
  const alloy: Ink = forged(s, 1.1, f);
  slab(forged(s, 0.5, f), [-a + 0.05, -b + 0.05, 0], [a - 0.05, b - 0.05, 0.03], 0.01);
  for (const e of [-1, 1]) {
    slab(alloy, [-a - 0.05, e * b - 0.05, 0], [a + 0.05, e * b + 0.05, 0.08], 0.03);
    slab(alloy, [e * a - 0.05, -b, 0], [e * a + 0.05, b, 0.08], 0.03);
    skull(s, ([x, y, z]) => f([e * a + x, b * 0.7 + y, z + 0.08]), 0.32);
  }
  for (let i = 0; i < 4; i++) {
    const k = 0.85 - 0.2 * i;
    const q = Array.from({ length: 9 }, (_, j): Pt => {
      const t = (j * 2 * Math.PI) / 8;
      const r = k * (0.85 + 0.25 * chance(at[0], j % 8, i));
      return [a * (0.12 * i + 0.95 * r * Math.cos(t)), b * r * Math.sin(t)];
    });
    line(s, f, q, 0.036, 0.018, 0.75);
  }
  line(
    s,
    f,
    [
      [-a * 0.75, -b * 0.7],
      [-a * 0.3, -b * 0.35],
      [-a * 0.05, -b * 0.4],
      [a * 0.32, 0],
    ],
    0.04,
    0.03,
  );
};
