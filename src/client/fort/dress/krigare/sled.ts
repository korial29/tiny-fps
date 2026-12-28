// The Krigare's hunting sled in a lorry's box: a forged hull that hovers over the mud, a beast's skull carried on it,
// the hunt's hides bound behind.
import type { Vec3 } from '../../../mesh';
import { block } from '../../../shape/rounded';
import { frame, rod, run, slab } from '../../../yard/kit';
import type { Piece } from '../../props/piece';
import { chance } from '../../stuff';
import type { Stuff } from '../../stuff';
import { turned } from '../walls';
import { blade, cable, forged, line, mark, plate } from './alloy';
import type { To } from './alloy';
import { PELT } from './data';
import { bone, pole, skull } from './logs';

export const sled = (_: number[], s: Stuff, { l, w, h, to, at }: Piece) => {
  const [a, b] = [l / 2, w / 2];
  const alloy = forged(s, 1.05, to);
  // Its keel in the dark, the hull, the deck's planks.
  slab({ ...s.of('soot', 0.4), to }, [-a + 0.5, 0.06, -b + 0.6], [a - 0.9, 0.4, b - 0.6], 0.05);
  run(
    alloy,
    [
      [-b + 0.32, 0.62],
      [-b + 0.42, 0.95],
      [b - 0.42, 0.95],
      [b - 0.32, 0.62],
      [b - 0.75, 0.24],
      [-b + 0.75, 0.24],
    ],
    0,
    -a + 0.15,
    a - 0.5,
    0.18,
  );
  slab({ ...s.of('wood', 0.8), to }, [-a + 0.3, 0.93, -b + 0.5], [a - 0.9, 1, b - 0.5], 0.03);
  for (const e of [-1, 1]) {
    // A pontoon on each side: a log in forged shells, its field's edge under it.
    const z = e * (b - 0.24);
    const P = (x: number, y: number, o = 0): Vec3 => [x, y, z + e * o];
    pole({ ...s.of('wood', 0.9), to }, [P(-a + 0.5, 0.42), P(a - 0.8, 0.42)], 0.2, 7);
    rod(alloy, P(-a + 0.02, 0.44), P(-a + 0.95, 0.42), 0.16, 7, 0.24);
    rod(alloy, P(-0.35, 0.42), P(0.35, 0.42), 0.235, 7);
    blade(
      alloy,
      [P(a - 1.5, 0.42), P(a - 0.6, 0.45), P(a + 0.02, 1.05)],
      [0.24, 0.2, 0],
      0.2,
      [0, 0, 1],
    );
    const side: To = turned(to, e, b - 0.02);
    line(
      s,
      side,
      [
        [-a + 1.1, 0.2],
        [a - 1.3, 0.2],
      ],
      0,
      0.05,
      0.8,
    );
    // Its flank's plate, cut with marks.
    const flank: To = turned(to, e, b - 0.36);
    plate(
      s,
      flank,
      [
        [-1.5, 0.62],
        [1.5, 0.62],
        [1.75, 0.95],
        [1.3, 1.3],
        [-1.3, 1.3],
        [-1.75, 0.95],
      ],
      { deep: 0.1, cut: 0.05, light: 1.1 },
    );
    line(
      s,
      flank,
      [
        [-1.35, 0.96],
        [-0.3, 0.96],
        [-0.2, 1.08],
        [0.35, 1.08],
      ],
      0.105,
    );
    mark(s, flank, [0.95, 0.96], 0.4, Math.floor(4 * chance(...at)) + e, 0.105);
    // The vanes it is steered by, at its stern.
    blade(
      alloy,
      [P(-a + 0.45, 0.7, -0.25), P(-a + 0.25, 1.35, -0.2), P(-a + 0.05, 2.05, -0.15)],
      [0.3, 0.26, 0],
      0.07,
      [0, 0, 1],
    );
    cable(s, to([a - 0.75, 1.05, e * 0.5]), to([a - 0.15, 0.62, e * 0.35]), 0.12, 0.03, 3);
  }
  // Its nose, a lens in it like the pod's on his mask.
  blade(
    alloy,
    [
      [a - 1.2, 0.72, 0],
      [a - 0.5, 0.75, 0],
      [a, 0.68, 0],
    ],
    [0.75, 0.6, 0],
    0.24,
    [0, 1, 0],
  );
  const dyed = chance(...at, 5) < 0.5;
  block(
    { ...s.of(dyed ? 'rust' : 'sack', 1.3, PELT), to },
    [-a + 0.55, 0.98, -b + 0.42],
    [0.35, h - 0.1, b - 0.42],
    0.4,
    0.55,
    3,
  );
  for (const x of [-a + 1.15, -0.5]) {
    const strap: Vec3[] = [
      [x, 1, -b + 0.4],
      [x, h - 0.6, -b + 0.4],
      [x, h - 0.07, -b + 0.95],
      [x, h - 0.07, b - 0.95],
      [x, h - 0.6, b - 0.4],
      [x, 1, b - 0.4],
    ];
    strap.slice(1).forEach((q, i) => rod(alloy, strap[i], q, 0.05, 4));
  }
  // The trophy, on a forged cradle, its spine's bones going back under the hides.
  slab(alloy, [0.7, 0.95, -0.55], [1.75, 1.15, 0.55], 0.08);
  rod(bone(s, 0.8, to), [0.2, 1.75, 0], [1.35, 1.75, 0], 0.26, 7, 0.3);
  const head = frame([1.35, 1.72, 0], -Math.PI / 2);
  skull(s, ([x, y, z]) => to(head([x, y, -z])), 1.75);
};
