// The timber underfoot in the trenches: duckboards down the middles of the floors, and the fire steps over their
// own boxes (shared/beachhead/parapet.ts STAIRS).
import { gy } from '../../../shared/beachhead/ground';
import { STAIRS } from '../../../shared/beachhead/parapet';
import { COMMS, FRONT, RAMPS, ROUNDS } from '../../../shared/beachhead/trenches';
import { hash } from '../../../shared/maths/hash';
import { blend } from '../../shape/vec';
import type { Vec3 } from '../../mesh';
import { flat } from '../paint';
import { DUCK, TIMBER } from './data';
import { dug } from './mud';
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
    // One end and one side deeper in the mud than the other.
    const sunk = DUCK.sink * (0.5 + 0.5 * ((h(3) - 0.5) * u + (h(4) - 0.5) * w * 2));
    return [x, gy(x, z) + up - sunk, z];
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
    const m: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    // Up a ramp they stop where its slope comes out of the mud: none floats over the sand at its mouth.
    if (!inRound(m) && Math.min(dug(...a), dug(...b)) > DUCK.deep) {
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

/** The fire steps, two treads each: two boards to stand on, a riser of two, a post at each end; a plain block from far off. */
export const firesteps = (steps: Steps) => {
  const [o, far] = [without(steps, 'rough'), without(steps, 'near', 'far')];
  STAIRS.forEach(({ q: [x0, z0, x1, z1], top, way, foot }, k) => {
    const [front, wide] = [way > 0 ? x0 : x1, x1 - x0];
    const high = top - foot;
    const e = 0.012;
    const [mx, my] = [front + (way * wide) / 2, (top + foot) / 2 - 0.01];
    const [a, b]: Vec3[] = [
      [mx, my, z0 + e],
      [mx, my, z1 - e],
    ];
    bar(far, a, b, [1, 0, 0], wide / 2, high / 2 - 0.01, timber(a, b, TIMBER.step, k), 0);
    for (let i = 0; i < 2; i++) {
      const x = front + (way * wide * (i + 0.5)) / 2;
      const sag = (c: number) => 0.012 * hash(k, i, c);
      plank(
        o,
        [x, top - 0.025 - sag(419), z0 + e],
        [x, top - 0.025 - sag(421), z1 - e],
        [1, 0, 0],
        wide / 4 - 0.008,
        0.025,
        TIMBER.step * (0.85 + 0.3 * hash(k, i, 422)),
        k * 5 + i + 5000,
        undefined,
        [0, 1, 0],
        false,
      );
      const y = foot + (high - 0.05) * (0.25 + 0.5 * i);
      // Muddy from the boots: the lower the darker.
      const light = TIMBER.board * (0.7 + 0.2 * i + 0.25 * hash(k, i, 423));
      plank(
        o,
        [front + way * 0.03, y, z0 + e],
        [front + way * 0.03, y, z1 - e],
        [0, 1, 0],
        (high - 0.05) / 4 - 0.008,
        0.02,
        light,
        k * 5 + i + 6000,
        undefined,
        [-way, 0, 0],
        false,
      );
      // The ends closed where the next step is lower, not against the wall.
      for (const [z, out] of [
        [z0, -1],
        [z1, 1],
      ]) {
        if (!STAIRS.some(t => t.q[0] === x0 && (out < 0 ? t.q[3] : t.q[1]) === z && t.top < top)) {
          continue;
        }
        plank(
          o,
          [front + way * 0.02, y, z - out * 0.02],
          [front + way * (wide - 0.01), y, z - out * 0.02],
          [0, 1, 0],
          (high - 0.05) / 4 - 0.008,
          0.015,
          light,
          k * 5 + i + 6500,
          0.01,
          [0, 0, out],
          false,
        );
      }
    }
    for (const z of [z0 + 0.12, z1 - 0.12]) {
      plank(
        o,
        [front, foot - 0.2, z],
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
