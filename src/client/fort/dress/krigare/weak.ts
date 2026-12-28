// The Krigare's weak spots: logs split along their grain, a pane in horn and hide, a forged grate.
import type { Weak } from '../../../../shared/infiltration/types';
import { TEX } from '../../../../shared/types';
import type { Vec3 } from '../../../mesh';
import { patch, roundBox, swept } from '../../../shape/rounded';
import type { Ink } from '../../../yard/kit';
import { rod, slab } from '../../../yard/kit';
import { chance } from '../../stuff';
import type { Stuff } from '../../stuff';
import { tilted } from '../../tilted';
import { ribbons } from '../../weak/wall';
import type { Crack } from '../../weak/wall';
import type { Dress } from '../types';
import { forged } from './alloy';
import { PELT } from './data';
import { bone, pole } from './logs';
import { FOOTING, LOGS, STONE, log } from './wall';

/** Its logs: two on the stretch, their middles; the wall's own go on beside them. */
const N = 2;
const middles = ({ min, max }: Weak) =>
  Array.from({ length: N }, (_, i) => min[2] + ((max[2] - min[2]) * (i + 0.5)) / N);

/** How far a log's face stands out at `z`, over the stone or on it. */
const skin =
  (w: Weak) =>
  (y: number, z: number): number => {
    const d = Math.min(...middles(w).map(c => Math.abs(c - z)));
    const { r, inset } = LOGS;
    const bulge = Math.max(0, Math.sqrt(Math.max(0, r * r - d * d)) - inset);
    return y < STONE ? 0.16 : bulge + 0.004;
  };

/** Splits up the grain from the middle after `n` blows: long, a little crooked, off into each log and the stone. */
const splits = (w: Weak, n: number): Crack[] => {
  const out: Crack[] = [];
  const top = w.max[1];
  middles(w).forEach((c, i) => {
    const count = 3 + n;
    for (let j = 0; j < count; j++) {
      const q = (k: number) => chance(i * 9 + j, k, 91);
      let z = c + 0.52 * ((j + 0.5) / count - 0.5) + 0.06 * (q(1) - 0.5);
      // Up and down from about its middle, thinner to both ends.
      const y0 = 1.25 + 0.5 * q(2);
      for (const e of [-1, 1]) {
        const at: Crack['at'] = [[z, y0]];
        let y = y0;
        const steps = 5 + n;
        for (let k = 0; k < steps; k++) {
          y += e * (0.08 + 0.09 * chance(i * 9 + j, k + (e > 0 ? 20 : 0), 92));
          z += 0.05 * (chance(i * 9 + j, k, 93) - 0.5);
          if (y < STONE + 0.03 || y > top + 0.2) {
            break;
          }
          at.push([z, y]);
        }
        if (at.length > 2) {
          out.push({ at, w: 1 });
        }
      }
    }
  });
  return out;
};

/** A splinter: long, its end sharp. */
const splinter = (k: Ink, a: Vec3, b: Vec3, r: number) => rod(k, a, b, r, 4, 0);

const pale = (s: Stuff, light = 1.35) => s.of('sack', light, TEX.WOOD);

const shut = (s: Stuff, w: Weak, n: number) => {
  const { min, max } = w;
  slab(s.of('soot', 0.4), [min[0] + 0.2, 0, min[2]], [max[0] - 0.24, max[1], max[2]], 0.01);
  swept(s.of('bunker', 0.95), roundBox(min[0], max[0], min[2], max[2], 0), FOOTING);
  slab(s.of('bunker', 0.8), [min[0] + 0.02, 0, min[2]], [max[0] - 0.02, STONE, max[2]], 0.01);
  middles(w).forEach((z, i) => {
    log(s, min[0], z, Math.PI, STONE - 0.12, max[1] + 0.02);
    if (n === 0 || i !== 1 || n < 2) {
      log(s, max[0], z, 0, STONE - 0.12, max[1] + 0.02, 0.86);
      return;
    }
    // Broken through its middle: a stump, a stub hanging from above.
    log(s, max[0], z, 0, STONE - 0.12, 1.32, 0.9);
    log(s, max[0], z, 0, 1.86, max[1] + 0.02, 0.9);
    for (let j = 0; j < 12; j++) {
      const q = (k: number) => chance(j, k, 95);
      const d = 0.6 * (q(1) - 0.5);
      const up = j % 2;
      const x = max[0] + 0.1 - 0.35 * Math.abs(d) - 0.2 * q(4);
      const y = up ? 1.9 : 1.28;
      splinter(
        pale(s, 1 + 0.4 * q(2)),
        [x, y, z + d],
        [x + 0.05 * q(3), y + (up ? -1 : 1) * (0.12 + 0.22 * q(5)), z + d + 0.04],
        0.05,
      );
    }
  });
  // Wood torn up where it was struck.
  for (let j = 0; j < 7 * n; j++) {
    const q = (k: number) => chance(j, k, 96);
    const z = min[2] + (max[2] - min[2]) * (0.15 + 0.7 * q(1));
    const y = 1.2 + 0.7 * q(2);
    const x = max[0] + skin(w)(y, z) - 0.02;
    splinter(
      pale(s, 1 + 0.45 * q(3)),
      [x, y, z],
      [x + 0.05 + 0.08 * q(4), y + 0.3 * (q(5) - 0.4), z + 0.1 * (q(6) - 0.5)],
      0.028,
    );
  }
  // Two bands that hold it, one already sprung.
  const iron = forged(s, 1.3);
  const line = (y: number, out: number): Vec3[] => [
    [max[0] + 0.18, y, min[2] - 0.12],
    [max[0] + 0.2 + out * 0.4, y - out * 0.2, min[2] + 0.55],
    [max[0] + 0.2 + out, y - out * 0.6, max[2] - 0.3],
  ];
  pole(iron, [...line(2.02, 0), [max[0] + 0.18, 2.02, max[2] + 0.12]], 0.035, 5);
  pole(iron, line(1.1, 0.12 + 0.1 * n), 0.035, 5);
  const dark = s.of('soot', 0.2, TEX.WALL);
  ribbons(
    w,
    n,
    0.008,
    0.034 + 0.012 * n,
    q =>
      patch(
        dark,
        q.map(p => [p, [1, 0, 0] as Vec3, 0.5, 0.5]),
      ),
    splits(w, n),
    skin(w),
  );
  chunks(s, w, 4 * n, 0.6);
};

/** Split pieces of log on the ground. */
const chunks = (s: Stuff, { min, max }: Weak, count: number, spread: number) => {
  for (let i = 0; i < count; i++) {
    const q = (k: number) => chance(i, k, 97);
    const x = spread < 1 ? max[0] + 0.3 + spread * q(1) : min[0] - 1 + 3 * q(1);
    const z = min[2] - 0.35 + (max[2] - min[2] + 0.7) * q(2);
    const off = Math.abs(z - (min[2] + max[2]) / 2);
    if (x > min[0] - 0.15 && x < max[0] + 0.15 && off > 0.6) {
      continue;
    }
    const r = 0.035 + 0.03 * q(3) + (off > 0.55 ? 0.05 * q(4) : 0);
    const l = 0.12 + 0.3 * q(5);
    const k = tilted(
      i % 3 ? s.of('wood', 0.8 + 0.4 * q(6)) : pale(s, 1.1),
      [x, r * 0.8, z],
      6 * q(7),
      0.12 * (q(8) - 0.5),
    );
    rod(k, [-l, 0, 0], [l, 0, 0], r, 6, r * 0.45);
  }
};

const open = (s: Stuff, w: Weak) => {
  const { min, max } = w;
  const mid = (min[0] + max[0]) / 2;
  const half = (max[0] - min[0]) / 2;
  // Its sides: the wall's next logs, their broken edges; over it the logs' stubs.
  for (const way of [1, -1]) {
    const z = way > 0 ? min[2] : max[2];
    slab(
      s.of('wood', 0.7),
      [mid - half, 0, Math.min(z, z - way * 0.1)],
      [mid + half, max[1], Math.max(z, z - way * 0.1)],
      0.02,
    );
    for (let i = 0; i < 16; i++) {
      const q = (k: number) => chance(i, k + way, 98);
      const [x, y] = [mid - half + 2 * half * q(1), 0.15 + 1.9 * q(2)];
      splinter(
        y < STONE ? s.of('wood', 0.7) : pale(s, 0.9 + 0.5 * q(3)),
        [x, y, z - way * 0.03],
        [x + 0.06 * (q(4) - 0.5), y + 0.35 * (q(5) - 0.35), z + way * (0.05 + 0.1 * q(6))],
        0.05,
      );
    }
    // Stones left at its foot.
    for (let i = 0; i < 3; i++) {
      const k = tilted(s.of('bunker', 0.8 + 0.1 * i), [mid - half + 0.2 + 0.3 * i, 0, z], 0, 0);
      slab(
        k,
        [-0.16, 0, way > 0 ? -0.1 : -0.12],
        [0.16, 0.5 + 0.14 * ((i * 2) % 3), way > 0 ? 0.12 : 0.1],
        0.05,
      );
    }
  }
  for (let i = 0; i < 22; i++) {
    const q = (k: number) => chance(i, k, 99);
    const z = min[2] + (max[2] - min[2]) * ((i + 0.5) / 22);
    const x = mid - half + 2 * half * q(1);
    splinter(
      pale(s, 0.9 + 0.5 * q(3)),
      [x, max[1] + 0.04, z],
      [x, max[1] - 0.06 - 0.16 * q(4), z + 0.05 * (q(5) - 0.5)],
      0.055,
    );
  }
  slab(s.of('wood', 0.6), [min[0], max[1] - 0.01, min[2]], [max[0], max[1] + 0.06, max[2]], 0.01);
  // The sprung bands.
  const iron = forged(s, 1.3);
  pole(
    iron,
    [
      [max[0] + 0.14, 2.02, max[2] + 0.12],
      [max[0] + 0.3, 1.9, max[2] - 0.02],
      [max[0] + 0.42, 1.5, max[2] + 0.05],
    ],
    0.035,
    5,
  );
  pole(
    iron,
    [
      [max[0] + 0.14, 1.1, min[2] - 0.12],
      [max[0] + 0.32, 1.02, min[2] - 0.04],
      [max[0] + 0.45, 0.7, min[2] - 0.12],
    ],
    0.035,
    5,
  );
  chunks(s, w, 30, 3);
};

export const WEAK: Dress['weak'] = {
  wall: {
    shut,
    open,
    gleam: (w, n, put) => ribbons(w, n, 0.014, 0.036 + 0.01 * n, put, splits(w, n), skin(w)),
  },
  window: {
    z: 1,
    y: 2,
    t: 0.026,
    // Horns for its uprights, a hide rolled round its head.
    more: (s, { min, max }) => {
      const horn = bone(s, 0.62, p => p);
      const x = min[0] - 0.05;
      for (const [z, e] of [
        [min[2] - 0.06, -1],
        [max[2] + 0.06, 1],
      ]) {
        const path: Vec3[] = [
          [x, min[1], z],
          [x - 0.02, min[1] + 0.4, z + e * 0.05],
          [x - 0.03, max[1] - 0.15, z + e * 0.05],
          [x - 0.06, max[1] + 0.12, z - e * 0.04],
        ];
        path
          .slice(1)
          .forEach((q, i) => rod(horn, path[i], q, 0.075 - 0.015 * i, 7, 0.06 - 0.017 * i));
      }
      const hide = s.of('sack', 1.6, PELT);
      pole(
        hide,
        [
          [x, max[1] + 0.07, min[2] - 0.16],
          [x, max[1] + 0.07, max[2] + 0.16],
        ],
        0.075,
        7,
      );
    },
  },
  // Forged: a hoop of iron over the bars, points on it, two straps crossed.
  grate: (k, h, w) => {
    const q: Vec3[][] = [
      [
        [-0.05, h * 0.12, -w * 0.94],
        [-0.055, h * 0.5, 0],
        [-0.05, h * 0.88, w * 0.94],
      ],
      [
        [-0.05, h * 0.12, w * 0.94],
        [-0.055, h * 0.5, 0],
        [-0.05, h * 0.88, -w * 0.94],
      ],
    ];
    q.forEach(path => pole(k, path, 0.03, 5));
    for (let i = 0; i < 7; i++) {
      const z = w * (-0.86 + (1.72 * i) / 6);
      rod(k, [-0.045, h * 0.5, z], [-0.15, h * 0.5 + 0.02, z], 0.035, 5, 0);
    }
  },
  chips: { wall: [0.38, 0.27, 0.17], grate: [0.14, 0.13, 0.13] },
};
