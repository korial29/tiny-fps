// The beast's cage on the way to the hall, in a container's box: forged corners, a hide over its lid, a grid of
// energy for its sides, what they caught lying behind it.
import type { Vec3 } from '../../../mesh';
import { ring, swept } from '../../../shape/rounded';
import type { Ink } from '../../../yard/kit';
import { rod, slab } from '../../../yard/kit';
import type { Piece } from '../../props/piece';
import type { Stuff } from '../../stuff';
import { turned } from '../walls';
import { forged, line, mark, plate } from './alloy';
import type { To } from './alloy';
import { PELT } from './data';
import { skull } from './logs';

/** The grid: how far apart its bars, how wide each, how bright. */
const [GAP, BAR, LIT] = [0.42, 0.035, 0.85];

/** The beast, lying, its head up at the end `e`. */
const beast = (s: Stuff, to: To) => {
  const fur: Ink = s.of('sack', 1.5, PELT);
  // Its body along x: a barrel drawn in at the loins, its hump over the shoulders.
  swept(
    { ...fur, to: ([a, y, b]) => to([y, 0.95 + a * 0.95 + 0.16 * Math.sin(y * 1.3 + 0.6), b]) },
    ring(0, 0, 0.72, 9),
    [
      [-0.72, -1.95],
      [-0.2, -1.75],
      [0, -1.1],
      [-0.1, -0.2],
      [0.1, 0.8],
      [-0.12, 1.4],
      [-0.42, 1.8],
    ],
  );
  const k: Ink = { ...fur, to };
  rod(k, [1.5, 1.25, 0], [2.1, 1.55, 0.05], 0.42, 7, 0.27);
  for (const z of [-0.6, 0.6]) {
    rod(k, [1.1, 0.8, z], [1.45, 0.3, z * 1.15], 0.24, 6, 0.17);
    rod(k, [1.45, 0.3, z * 1.15], [2.1, 0.22, z * 1.1], 0.17, 6, 0.12);
    rod(k, [-1.3, 0.75, z], [-0.8, 0.35, z * 1.3], 0.32, 6, 0.18);
  }
  skull(s, ([x, y, z]) => to([2.15 + z, 1.62 + y, x]), 1.05);
};

export const den = (s: Stuff, { l, w, h, to }: Piece) => {
  const [a, b] = [l / 2, w / 2];
  const alloy = forged(s, 1.05, to);
  slab(alloy, [-a, 0, -b], [a, 0.3, b], 0.1);
  slab(alloy, [-a, h - 0.26, -b], [a, h, b], 0.1);
  slab(
    { ...s.of('rust', 1.35, PELT), to },
    [-a * 0.45, h - 0.42, -b - 0.02],
    [a * 0.35, h + 0.015, b + 0.02],
    0.04,
  );
  const faces: [To, number, number][] = [-1, 1].flatMap((e): [To, number, number][] => [
    [turned(to, e, b - 0.1), a, 2],
    [([x, y, z]) => to([e * (a - 0.1 + z), y, e * -x]), b, 1],
  ]);
  for (const [f, half, bays] of faces) {
    for (let i = 0; i <= bays; i++) {
      const x = -half + 0.14 + ((2 * half - 0.28) * i) / bays;
      slab({ ...alloy, to: f }, [x - 0.14, 0.2, -0.12], [x + 0.14, h - 0.2, 0.1], 0.05);
    }
    const n = Math.round((2 * half) / GAP);
    for (let i = 1; i < n; i++) {
      const x = -half + (2 * half * i) / n;
      line(
        s,
        f,
        [
          [x, 0.3],
          [x, h - 0.26],
        ],
        -0.02,
        BAR,
        LIT,
      );
    }
    for (const y of [0.7, 1.12, 1.54, 1.96]) {
      line(
        s,
        f,
        [
          [-half + 0.2, y],
          [half - 0.2, y],
        ],
        -0.015,
        BAR,
        LIT,
      );
    }
    if (bays === 2) {
      // What feeds it, on the middle post.
      plate(
        s,
        f,
        [
          [-0.26, 0.95],
          [0.26, 0.95],
          [0.32, 1.35],
          [0.2, 1.75],
          [-0.2, 1.75],
          [-0.32, 1.35],
        ],
        { z: 0.05, deep: 0.05 },
      );
      mark(s, f, [0, 1.35], 0.4, 0, 0.104);
    }
  }
  beast(s, ([x, y, z]: Vec3) => to([x * 0.95 - 0.2, y + 0.3, z]));
};
