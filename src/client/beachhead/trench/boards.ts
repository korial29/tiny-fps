// The timber underfoot in the trenches: duckboards down the middles of the floors, and the fire steps over their
// own boxes (shared/beachhead/parapet.ts TREADS).
import { gy } from '../../../shared/beachhead/ground';
import { TREADS } from '../../../shared/beachhead/parapet';
import { COMMS, FRONT, RAMPS, ROUNDS, STEPS } from '../../../shared/beachhead/trenches';
import { hash } from '../../../shared/maths/hash';
import { blend } from '../../shape/vec';
import type { Vec3 } from '../../mesh';
import { flat } from '../paint';
import { DUCK, TIMBER } from './data';
import { bar, face, plank, timber, without } from './kit';
import type { Steps } from '../../render/detail/steps';

type P = [number, number];

/** A panel from `a` to `b` on the floor: two bearers and the slats across them. */
const panel = (o: Steps, a: P, b: P, s: number) => {
  const h = (k: number) => hash(s, k, 401);
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const turn = DUCK.yaw * (2 * h(0) - 1);
  const [ux, uz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  const [tx, tz] = [ux - uz * turn, uz + ux * turn];
  const off = 0.08 * (h(1) - 0.5);
  const [mx, mz] = [(a[0] + b[0]) / 2 - uz * off, (a[1] + b[1]) / 2 + ux * off];
  const at = (u: number, w: number, up: number): Vec3 => {
    const [x, z] = [mx + tx * u - tz * w, mz + tz * u + tx * w];
    return [x, gy(x, z) + up, z];
  };
  const tone = 0.85 + 0.3 * h(2);
  // Under the slats, seen up close alone.
  const under = without(o, 'far', 'rough');
  for (const w of [-0.3, 0.3]) {
    bar(under, at(-l / 2, w, 0.01), at(l / 2, w, 0.01), [0, 1, 0], 0.025, 0.03, flat(DUCK.mud), 0);
  }
  // From far off, one board.
  const all = [
    [-l / 2, -DUCK.half],
    [l / 2, -DUCK.half],
    [l / 2, DUCK.half],
    [-l / 2, DUCK.half],
  ].map(([u, w]) => at(u, w, DUCK.high));
  face(o.at(mx, mz).rough, all, [0, 1, 0], flat(DUCK.far.map(v => v * tone)));
  const n = Math.round(l / DUCK.pitch);
  for (let i = 0; i < n; i++) {
    const k = (c: number) => hash(s * 37 + i, c, 409);
    if (k(0) < DUCK.lost) {
      continue;
    }
    const u = -l / 2 + ((i + 0.5) * l) / n;
    const [w0, w1] = [-DUCK.half - 0.05 * k(1), DUCK.half + 0.05 * k(2)];
    const skew = 0.03 * (k(3) - 0.5);
    const rgb = blend(DUCK.mud, DUCK.rgb, 0.35 + 0.65 * k(4)).map(v => v * tone);
    bar(
      o,
      at(u - skew, w0, DUCK.high - 0.012),
      at(u + skew, w1, DUCK.high - 0.012),
      [tx, 0, tz],
      DUCK.slat / 2,
      0.012,
      flat(rgb),
      0,
      [0, 1, 0],
      false,
    );
  }
};

const inRound = ([x, z]: P) =>
  ROUNDS.some(({ at, r }) => Math.hypot(x - at[0], z - at[1]) < r - 0.4);

/** Down every trench and ramp: a panel at each corner, the others between. */
export const duckboards = (o: Steps) => {
  const done = new Set<string>();
  let s = 0;
  const lay = (a: P, b: P) => {
    s++;
    if (!inRound([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])) {
      panel(o, a, b, s);
    }
  };
  for (const line of [FRONT, ...COMMS, ...RAMPS] as P[][]) {
    line.slice(1).forEach((b, i) => {
      const a = line[i];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const [tx, tz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      const q = DUCK.half + 0.06;
      for (const c of [a, b]) {
        const k = `${c}`;
        if (!done.has(k)) {
          done.add(k);
          lay([c[0] - tx * q, c[1] - tz * q], [c[0] + tx * q, c[1] + tz * q]);
        }
      }
      const run = l - 2 * q - DUCK.gap;
      if (run < 0.5) {
        return;
      }
      const n = Math.max(1, Math.round(run / DUCK.long));
      for (let k = 0; k < n; k++) {
        const [u, v] = [q + DUCK.gap + (run * k) / n, q + (run * (k + 1)) / n];
        lay([a[0] + tx * u, a[1] + tz * u], [a[0] + tx * v, a[1] + tz * v]);
      }
    });
  }
};

/** The fire steps: three boards to stand on, a riser of three, a post at each end; a plain block from far off. */
export const firesteps = (steps: Steps) => {
  const [o, far] = [without(steps, 'rough'), without(steps, 'near', 'far')];
  TREADS.forEach(({ min, max }, k) => {
    // The side toward the floor: the one the step's wall is not on.
    const step = STEPS.find(
      ({ x, z }) =>
        (x === min[0] || x === max[0]) && min[2] >= z[0] - 1e-6 && max[2] <= z[1] + 1e-6,
    );
    const way = step?.way ?? 1;
    const front = way > 0 ? min[0] : max[0];
    const [top, wide] = [max[1], max[0] - min[0]];
    const floor = top - 0.6;
    const e = 0.012;
    const [mx, my] = [front + (way * wide) / 2, (top + floor) / 2 - 0.01];
    const [a, b]: Vec3[] = [
      [mx, my, min[2] + e],
      [mx, my, max[2] - e],
    ];
    bar(far, a, b, [1, 0, 0], wide / 2, 0.29, timber(a, b, TIMBER.step, k), 0);
    for (let i = 0; i < 3; i++) {
      const x = front + (way * wide * (i + 0.5)) / 3;
      const sag = 0.012 * hash(k, i, 419);
      plank(
        o,
        [x, top - 0.025 - sag, min[2] + e],
        [x, top - 0.025 - 0.012 * hash(k, i, 421), max[2] - e],
        [1, 0, 0],
        wide / 6 - 0.008,
        0.025,
        TIMBER.step * (0.85 + 0.3 * hash(k, i, 422)),
        k * 5 + i + 5000,
      );
      const y = floor + 0.1 + 0.185 * i;
      plank(
        o,
        [front + way * 0.03, y, min[2] + e],
        [front + way * 0.03, y, max[2] - e],
        [0, 1, 0],
        0.085,
        0.02,
        TIMBER.board * (0.85 + 0.3 * hash(k, i, 423)),
        k * 5 + i + 6000,
      );
    }
    // The ends closed where the floor falls away along it.
    for (const [z, out] of [
      [min[2], -1],
      [max[2], 1],
    ]) {
      for (const y of [floor + 0.1, floor + 0.285, floor + 0.47]) {
        plank(
          o,
          [front + way * 0.02, y, z - out * 0.02],
          [front + way * (wide - 0.01), y, z - out * 0.02],
          [0, 1, 0],
          0.085,
          0.015,
          TIMBER.board,
          k * 5 + Math.round(y * 10) + 6500,
          0.01,
          [0, 0, out],
          false,
        );
      }
    }
    for (const z of [min[2] + 0.12, max[2] - 0.12]) {
      plank(
        o,
        [front, floor - 0.2, z],
        [front, top - 0.05, z],
        [0, 0, 1],
        0.05,
        0.03,
        TIMBER.post,
        k + 7000,
      );
    }
  });
};
