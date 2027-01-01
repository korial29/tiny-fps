// The niches in the den's wall (docs/JARL.md): what the clan keeps there, a generator, axes on a rack, crates, all
// of it behind the wall's face, where nobody walks.
import { ink } from '../hulk/common';
import { rod } from '../hulk/shapes';
import { STUFF } from '../guards/data/stuff';
import { WALL } from './data';
import {
  DARK,
  STEEL,
  WORN,
  bolt,
  cutRect,
  flat,
  lamp,
  lit,
  moved,
  plate,
  plating,
  rect,
  run,
} from './steel';
import type { To } from './steel';

const D = WALL.niche;
const STAFF = ink(STUFF.staff);

/** A squat machine: its body, two drums on it, its lamps, its cables up the wall. */
const generator = (to: To) => {
  plate(to, cutRect(-0.95, 0, 0.95, 1.05, 0.14), { z: -0.95, deep: 0.72, m: plating(0.75) });
  plate(to, cutRect(-0.95, 0.95, 0.95, 1.12, 0.05), { z: -1, deep: 0.82 });
  for (const x of [-0.42, 0.42]) {
    rod(to([x, 1.1, -0.6]), to([x, 1.85, -0.6]), 0.62, STEEL, 10);
    for (const y of [1.3, 1.62]) {
      rod(to([x, y, -0.6]), to([x, y + 0.09, -0.6]), 0.68, WORN, 10);
    }
    rod(to([x, 1.85, -0.6]), to([x, 1.95, -0.6]), 0.4, DARK, 8);
    rod(to([x, 1.9, -0.6]), to([x * 1.6, 2.5, -1]), 0.1, DARK, 6);
    rod(to([x * 1.6, 2.5, -1]), to([x * 1.6, 4, -1.05]), 0.1, DARK, 6);
  }
  for (let i = 0; i < 4; i++) {
    lamp(to, [-0.6 + i * 0.16, 0.35], [-0.6 + i * 0.16, 0.75], -0.225, 0.05, i === 2 ? 0.2 : 1);
  }
  plate(to, cutRect(0.15, 0.25, 0.75, 0.85, 0.1), { z: -0.24, deep: 0.05, m: DARK });
  bolt(to, [0.45, 0.55], -0.19, 0.12);
};

/** One of their axes, its blade dead: the haft along y, the head at its top. */
const axe = (to: To) => {
  rod(to([0, 0.1, 0]), to([0, 2.35, 0]), 0.075, STAFF, 6);
  for (const y of [0.6, 1.35]) {
    rod(to([0, y, 0]), to([0, y + 0.22, 0]), 0.1, DARK, 6);
  }
  plate(
    to,
    [
      [-0.1, 1.85],
      [0.3, 1.7],
      [0.42, 2.02],
      [0.3, 2.34],
      [-0.1, 2.2],
    ],
    { z: -0.05, deep: 0.1, back: true },
  );
  lamp(to, [0.34, 1.78], [0.34, 2.26], 0.056, 0.04, 0.5);
};

/** Crates of steel, one over two. */
const crates = (to: To) => {
  for (const [x, y, w, h, z] of [
    [-0.6, 0, 1.05, 0.85, -0.25],
    [0.55, 0, 1.1, 0.75, -0.32],
    [-0.25, 0.86, 1.15, 0.7, -0.38],
  ]) {
    const at = moved(to, [x, y, z]);
    plate(at, cutRect(-w / 2, 0, w / 2, h, 0.08), { z: -0.7, deep: 0.7, m: plating(0.8) });
    for (const u of [-0.3, 0.3]) {
      plate(at, rect(u * w - 0.05, 0.02, u * w + 0.05, h - 0.02), { deep: 0.04, cut: 0.02 });
    }
    lamp(at, [-0.12, h * 0.6], [0.12, h * 0.6], 0.006, 0.045, 0.9);
  }
};

const KIND = {
  generator,
  axes: (to: To) => {
    plate(to, rect(-1.1, 1.5, 1.1, 1.64), { z: -0.95, deep: 0.16 });
    plate(to, rect(-1.1, 0.2, 1.1, 0.36), { z: -0.95, deep: 0.3 });
    [-0.85, -0.2, 0.45].forEach((x, i) => axe(moved(to, [x, 0.2, -0.7], 0.03 * (i - 1))));
  },
  crates,
};

/** A niche in the bay from 0 to l under the coping: its dark walls, its lintel and the light along it. */
export const niche = (to: To, l: number, H: number, what: keyof typeof KIND) => {
  const [a, b, top] = [0.27, l - 0.27, H - 0.3];
  const head = Math.min(top - 0.3, 3.1);
  const wall = plating(0.42);
  flat(to, rect(a, -0.4, b, top), -D, wall, [1, 1, 0.45, 0.45]);
  // Its two sides and its roof: the inside of a section run across it.
  const inside =
    (x: number, n: number): To =>
    ([u, v, w]) =>
      to([x + n * w, v, -D + u]);
  flat(inside(a, 1), rect(0, -0.4, D, top), 0, wall, 0.8);
  flat(inside(b, -1), rect(0, -0.4, D, top), 0, wall, 0.8);
  run(
    to,
    [
      [-D, head],
      [-0.06, head],
      [-0.06, top],
      [-D, top],
    ],
    a,
    b,
    i => (i === 2 ? undefined : i === 1 ? plating(WALL.light) : DARK),
  );
  plate(to, cutRect(a + 0.05, head - 0.06, b - 0.05, head + 0.2, 0.06), { z: -0.1, deep: 0.12 });
  lamp(to, [a + 0.3, head + 0.07], [b - 0.3, head + 0.07], 0.026, 0.055);
  // A tube of light along the back, over what stands there.
  run(
    moved(to, [a + 0.2, head - 0.14, 0.05 - D]),
    [
      [0, -0.03],
      [0.05, 0],
      [0, 0.03],
    ],
    0,
    b - a - 0.4,
    () => lit(0.8),
  );
  KIND[what](moved(to, [l / 2, 0, 0]));
};
