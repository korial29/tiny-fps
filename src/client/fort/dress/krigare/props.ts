// The Krigare's beast cages in the crates' boxes, some closed by a grid of energy; an energy brazier for a wall's
// lamp; and their red-leaved trees.
import { BARRACKS, HQ, RADIO } from '../../../../shared/fort/data';
import { TEX } from '../../../../shared/types';
import type { Vec3 } from '../../../mesh';
import { ring, swept } from '../../../shape/rounded';
import type { Ink } from '../../../yard/kit';
import { rod, slab } from '../../../yard/kit';
import type { Piece } from '../../props/piece';
import { chance } from '../../stuff';
import type { Stuff } from '../../stuff';
import { glowing, turned } from '../walls';
import { blade, forged, line } from './alloy';
import type { To } from './alloy';
import { COALS, FLAME, PELT } from './data';
import { trunk } from './chest';
import { within } from './machines';

/** A beast's cage in forged corners: closed by stakes or by a grid of energy, what is in it lost in the dark. In a room, a chest. */
export const cage = (out: number[], s: Stuff, p: Piece) => {
  if ([BARRACKS, RADIO, HQ].some(r => within(r, p.at))) {
    trunk(out, s, p);
    return;
  }
  const { l, w, h, to, at } = p;
  const [timber, alloy, dark]: Ink[] = [
    { ...s.of('wood', 0.85), to },
    forged(s, 1.05, to),
    { ...s.of('soot', 0.45), to },
  ];
  const [a, b] = [l / 2, w / 2];
  slab(dark, [-a + 0.16, 0.05, -b + 0.16], [a - 0.16, h - 0.1, b - 0.16], 0.04);
  slab(alloy, [-a, 0, -b], [a, 0.26, b], 0.09);
  slab(alloy, [-a, h - 0.24, -b], [a, h, b], 0.09);
  // Hide over its lid, lashed.
  const fur = chance(...at, 2) < 0.5 ? 'rust' : 'sack';
  slab(
    { ...s.of(fur, 1.35, PELT), to },
    [-a * 0.55, h - 0.36, -b - 0.015],
    [a * 0.6, h + 0.015, b + 0.015],
    0.04,
  );
  const lit = chance(...at, 4) < 0.62;
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      slab(
        alloy,
        [x * (a - 0.1) - 0.1, 0.2, z * (b - 0.1) - 0.1],
        [x * (a - 0.1) + 0.1, h - 0.2, z * (b - 0.1) + 0.1],
        0.05,
      );
    }
  }
  const faces: [To, number][] = [-1, 1].flatMap((e): [To, number][] => [
    [turned(to, e, b - 0.09), a - 0.2],
    [([x, y, z]) => to([e * (a - 0.09 + z), y, e * -x]), b - 0.2],
  ]);
  for (const [f, half] of faces) {
    const n = Math.max(3, Math.round((2 * half) / 0.34));
    for (let i = 1; i < n; i++) {
      const x = -half + (2 * half * i) / n;
      if (lit) {
        // A bar of the field, broken where it crosses the next.
        line(
          s,
          f,
          [
            [x, 0.28],
            [x, h - 0.26],
          ],
          0.02,
          0.025,
          0.6,
        );
      } else {
        rod({ ...timber, to: f }, [x, 0.2, 0], [x, h - 0.2, 0], 0.05, 5);
      }
    }
    if (lit) {
      for (const y of [0.36, 0.64]) {
        line(
          s,
          f,
          [
            [-half, h * y],
            [half, h * y],
          ],
          0.022,
          0.025,
          0.6,
        );
      }
    } else {
      slab({ ...alloy, to: f }, [-half, h * 0.5 - 0.06, -0.02], [half, h * 0.5 + 0.06, 0.06], 0.02);
    }
  }
};

/** An energy brazier: a cell that burns in the claws of a forged hand, round the lamp's own bulb. */
export const brazier = (_: number[], s: Stuff, to: (p: Vec3) => Vec3, back: number) => {
  const alloy = forged(s, 1.1, to);
  slab(alloy, [-0.15, -0.5, back - 0.07], [0.15, 0.34, back], 0.06);
  rod(alloy, [0, -0.36, back - 0.03], [0, -0.34, 0], 0.055, 6, 0.09);
  rod(alloy, [0, -0.4, 0], [0, -0.2, 0], 0.08, 6, 0.17);
  for (let i = 0; i < 5; i++) {
    const e = (i * 2 * Math.PI) / 5 + 0.3;
    const [c, q] = [Math.cos(e), Math.sin(e)];
    blade(
      alloy,
      [
        [0.13 * c, -0.26, 0.13 * q],
        [0.27 * c, -0.02, 0.27 * q],
        [0.25 * c, 0.22, 0.25 * q],
        [0.12 * c, 0.42, 0.12 * q],
      ],
      [0.05, 0.055, 0.04, 0],
      0.025,
      [c, 0, q],
    );
  }
  glowing(alloy, COALS, k => rod(k, [0, -0.2, 0], [0, -0.06, 0], 0.15, 6, 0.1));
  glowing(alloy, FLAME, k => {
    rod(k, [0, -0.06, 0], [0, 0.1, 0], 0.1, 6, 0.12);
    rod(k, [0, 0.1, 0], [0, 0.34, 0], 0.12, 6, 0);
  });
};

/** An old tree: a trunk that forks, clouds of red leaves. */
export const redleaf = (_: number[], s: Stuff, [x, y, z]: Vec3, h: number) => {
  const c = (k: number) => chance(x, z, k + 60);
  const bark = s.of('wood', 0.32);
  const fork: Vec3 = [x + h * 0.06 * (c(1) - 0.5), y + h * 0.42, z + h * 0.06 * (c(2) - 0.5)];
  rod(bark, [x, y - 0.5, z], fork, h * 0.05, 4, h * 0.03);
  // Seen from the strip and over the wall alone: two clouds.
  const near = y > -3;
  for (let i = 0; i < (near ? 2 : 1); i++) {
    const e = i * Math.PI + 6 * c(3);
    const d = h * (0.13 + 0.07 * c(4 + i));
    const o: Vec3 = [x + d * Math.cos(e), y + h * (0.6 + 0.2 * c(7 + i)), z + d * Math.sin(e)];
    rod(bark, fork, o, h * 0.026, 3, h * 0.012);
    const r = h * ((near ? 0.21 : 0.27) + 0.06 * c(10 + i));
    // A cloud of leaves, leaning its own way.
    const lean = 0.5 * (c(16 + i) - 0.5);
    const cloud: Ink = {
      ...s.of('rust', 0.95 + 0.4 * c(13 + i), TEX.STONE),
      to: ([a, b, q]) => [o[0] + a + lean * b, o[1] + b, o[2] + q],
    };
    swept(cloud, ring(0, 0, r, 6), [
      [-r, -0.5 * r],
      [0, 0],
      [-r, 0.7 * r],
    ]);
  }
};
