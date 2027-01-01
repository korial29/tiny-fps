// The den's fence as drawn (docs/JARL.md), over the bounds of shared/den/level.ts: a wall of armour plates
// between spear-headed posts, niches in it for the clan's machines, and on the sea's side a low barrier, beams of energy
// between its segments, so that the sea is seen over it.
import { FENCE, FLOOR, GATE, PYRE } from '../../shared/den/data';
import { hash } from '../../shared/maths/hash';
import { gy } from '../hulk/common';
import type { V } from '../hulk/types';
import { BARRIER, NICHES, WALL } from './data';
import {
  DARK,
  STEEL,
  WORN,
  bolt,
  claws,
  cutRect,
  facing,
  flat,
  lamp,
  lit,
  moved,
  plate,
  plating,
  rect,
  run,
  sheet,
  spear,
} from './steel';
import type { Pt, To } from './steel';
import { niche } from './stores';

const [X0, Z0, X1, Z1] = FLOOR;
const { plate: FACE, back: BACK, light: LIGHT } = WALL;

/** A post on the line x: a heavy beam, its foot and its shoulder in a second plate, a lamp down it, a spear's head over it. */
const post = (to: To, x: number, H: number, s: number) => {
  plate(
    to,
    [
      [x - 0.27, -0.4],
      [x + 0.27, -0.4],
      [x + 0.27, H],
      [x + 0.16, H + 0.16],
      [x - 0.16, H + 0.16],
      [x - 0.27, H],
    ],
    { z: -0.75, deep: 0.79, back: true },
  );
  plate(to, cutRect(x - 0.34, -0.4, x + 0.34, 0.62, 0.1), { z: -0.1, deep: 0.18 });
  plate(to, cutRect(x - 0.34, H - 0.95, x + 0.34, H - 0.2, 0.14), { z: -0.1, deep: 0.18 });
  bolt(to, [x, H - 0.58], 0.08, 0.075);
  lamp(to, [x, 0.4 * H - 0.35], [x, 0.4 * H + 0.35], 0.046, 0.055, s % 3 ? 0.9 : 0.25);
  spear(to, x, H + 0.1, 0.8 + 0.2 * hash(s, 1, 313), 0.17, -0.35);
};

/** One bay's armour, between the posts at 0 and l. */
const armour = (to: To, l: number, H: number, s: number) => {
  const h = (k: number) => hash(s, k, 317);
  const [a, b, top] = [0.3, l - 0.3, H - 0.42];
  const k = LIGHT * (0.86 + 0.28 * h(0));
  const m = plating(k);
  const on = { z: -BACK, deep: BACK - FACE, cut: 0.05, m };
  const z = -FACE;
  flat(to, rect(0, -0.4, l, H), -BACK, plating(0.3));
  // The skirt, and over it a lamp broken in two or three.
  plate(to, cutRect(a, -0.4, b, 1.02, 0.1), { ...on, m: plating(k * 0.72) });
  const cut = a + (b - a) * (0.3 + 0.4 * h(1));
  for (const [p, q, j] of [
    [a + 0.1, cut - 0.12, 2],
    [cut + 0.12, b - 0.1, 3],
  ]) {
    lamp(to, [p, 1.16], [q, 1.16], 0.02 - BACK, 0.07, h(j) < 0.22 ? 0.12 : 1);
  }
  const y = 1.32;
  const kind = (2 * s) % 5;
  const corners = (x0: number, y0: number, x1: number, y1: number) => {
    for (const [u, v] of rect(x0 + 0.16, y0 + 0.16, x1 - 0.16, y1 - 0.16)) {
      bolt(to, [u, v], z, 0.045);
    }
  };
  if (kind === 0) {
    // One great plate, cut aslant, two ribs on it; the clan's claws on some.
    plate(to, cutRect(a, y, b, top, 0.32), on);
    corners(a + 0.14, y + 0.14, b - 0.14, top - 0.14);
    for (const u of [0.26, 0.74]) {
      const x = a + (b - a) * u;
      plate(to, cutRect(x - 0.07, y + 0.3, x + 0.07, top - 0.3, 0.05), {
        z,
        deep: 0.05,
        cut: 0.03,
      });
    }
  } else if (kind === 1) {
    // Two plates, one over the other like the lames of his belly.
    const mid = y + (top - y) * (0.42 + 0.16 * h(5));
    plate(to, cutRect(a, y, b, mid + 0.06, 0.1), { ...on, m: plating(k * 0.88) });
    plate(
      to,
      [
        [a, mid + 0.05],
        [a + 0.5, mid - 0.18],
        [b - 0.5, mid - 0.18],
        [b, mid + 0.05],
        [b, top],
        [a, top],
      ],
      { ...on, deep: BACK },
    );
    corners(a, mid + 0.1, b, top);
  } else if (kind === 2) {
    // A plate and a grille of slats.
    const x = a + (b - a) * 0.58;
    plate(to, cutRect(a, y, x - 0.05, top, 0.16), on);
    corners(a, y, x - 0.05, top);
    flat(to, rect(x, y, b, top), 0.01 - BACK, DARK);
    const n = Math.round((top - y) / 0.27);
    for (let i = 0; i < n; i++) {
      const v = y + ((top - y) * (i + 0.5)) / n;
      run(
        to,
        [
          [-BACK, v + 0.1],
          [-FACE - 0.02, v - 0.03],
          [-FACE - 0.02, v - 0.1],
          [-BACK, v - 0.02],
        ],
        x + 0.03,
        b - 0.03,
        j => (j === 3 ? undefined : j === 1 ? WORN : STEEL),
      );
    }
  } else {
    // A plate beaten in, burnt round the blow, or sound with the clan's claws across it.
    const beaten = kind === 3;
    const [cu, cv, r] = [0.3 + 0.4 * h(6), 0.35 + 0.35 * h(7), 0.36 + 0.14 * h(8)];
    if (beaten) {
      // The blow, pushed in between four battens.
      sheet(
        to,
        [a, y, b, top],
        [9, 9],
        (u, v) => {
          const d = Math.hypot(u - cu, v - cv) + 0.08 * (hash(u * 9, v * 9 + s, 319) - 0.5);
          const near = Math.max(0, 1 - d / r);
          return [z - 0.02 - 0.2 * near, k * (1 - 0.9 * Math.min(1, 1.7 * near))];
        },
        plating(1),
      );
      for (const q of [
        rect(a, y, a + 0.12, top),
        rect(b - 0.12, y, b, top),
        rect(a, y, b, y + 0.12),
        rect(a, top - 0.12, b, top),
      ]) {
        plate(to, q, { z: -BACK, deep: BACK - FACE + 0.03, cut: 0.03 });
      }
      corners(a - 0.1, y - 0.1, b + 0.1, top + 0.1);
    } else {
      plate(to, cutRect(a, y, b, top, 0.06), on);
      corners(a, y, b, top);
      if (h(4) < 0.6) {
        claws(to, [(a + b) / 2, (y + top) / 2], z + 0.01, 1.05, s);
      }
    }
  }
};

/**
 * The wall from (ax, az) to (bx, bz), its face on that line, `n` out of it to the floor, its top at `top` over y 0. It is
 * a row of bays; `seed` is its own.
 */
const rampart = (
  [ax, az]: readonly number[],
  [bx, bz]: readonly number[],
  n: V,
  top: number,
  seed: number,
) => {
  // From the left as it is seen.
  const swap = (bx - ax) * n[2] - (bz - az) * n[0] < 0;
  const [p, q] = swap
    ? [
        [bx, bz],
        [ax, az],
      ]
    : [
        [ax, az],
        [bx, bz],
      ];
  const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const bays = Math.max(1, Math.round(long / WALL.bay));
  const l = long / bays;
  const H = top - gy((ax + bx) / 2, (az + bz) / 2);
  const at = (i: number): To => {
    const t = i / bays;
    const [x, z] = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    return facing([x, top - H, z], n);
  };
  for (let i = 0; i <= bays; i++) {
    const to = at(i);
    post(to, 0, H, seed * 16 + i);
    if (i === bays) {
      break;
    }
    const what = NICHES[`${seed}:${i}`];
    if (what) {
      niche(to, l, H, what);
    } else {
      armour(to, l, H, seed * 16 + i);
    }
    // The coping over it, and its back.
    plate(to, rect(0.2, H - 0.34, l - 0.2, H - 0.02), { z: -0.62, deep: 0.58, back: true });
    flat(
      facing(
        to([l, 0, what ? -WALL.niche - 0.06 : -0.55]),
        n.map(v => -v),
      ),
      rect(0, -0.4, l, H),
      0,
      plating(0.4),
    );
  }
};

/** The sea's barrier: segments of steel, between two of them three beams of energy. */
const barrier = () => {
  const [z0, z1] = BARRIER.z;
  const { long, high, gap, beams } = BARRIER;
  const n = Math.round((z1 - z0 + gap) / (long + gap));
  const step = (z1 - z0 + gap) / n;
  const L = step - gap;
  for (let i = 0; i < n; i++) {
    // Its x runs toward low z.
    const z = z0 + step * i + L;
    const to = facing([X0, gy(X0, z - L / 2), z], [1, 0, 0]);
    const h = (k: number) => hash(i, k, 323);
    const side: Pt[] = [
      [-1.15, -0.5],
      [-0.02, -0.5],
      [-0.02, 0.34],
      [-0.3, high - 0.07],
      [-0.37, high],
      [-0.68, high],
      [-0.75, high - 0.07],
      [-1.15, 0.34],
    ];
    const m = plating(LIGHT * (0.8 + 0.3 * h(0)));
    run(to, side, 0.1, L - 0.1, j => (j === 3 || j === 5 ? WORN : j === 4 ? STEEL : m));
    // Ribs over it, thicker at its ends, where the beams start.
    const rib = (x0: number, x1: number, o: number) =>
      run(
        to,
        side.map(([a, y]) => [-0.55 + (a + 0.55) * (1 + o), y > 0 ? y + o * 0.5 : y]),
        x0,
        x1,
        j => (j === 3 || j === 5 || j === 4 ? WORN : STEEL),
      );
    rib(0, 0.42, 0.07);
    rib(L - 0.42, L, 0.07);
    rib(L / 2 - 0.1, L / 2 + 0.1, 0.04);
    // Its slope, looked at square: a lamp down the middle of each half.
    const slant = (x: number): To => {
      const [dy, dz] = [high - 0.41, -0.28];
      const d = Math.hypot(dy, dz);
      return ([u, v, w]) =>
        to([x + u, 0.34 + (v * dy - w * dz) / d, -0.02 + (v * dz + w * dy) / d]);
    };
    for (const x of [0.3 * L, 0.7 * L]) {
      lamp(slant(x), [-0.45, 0.62], [0.45, 0.62], 0.01, 0.05, h(x) < 0.3 ? 0.15 : 0.9);
      for (const u of [-0.5, 0.5]) {
        bolt(slant(x), [u, 0.2], 0, 0.045);
      }
    }
    for (const x of [0.21, L - 0.21]) {
      spear(to, x, high, 0.36, 0.12, -0.52);
    }
    if (i) {
      // From this segment's far end to the last one's: x over L.
      for (const y of beams) {
        for (const x of [L, L + gap]) {
          plate(moved(to, [x, y, -0.52]), cutRect(-0.07, -0.1, 0.07, 0.1, 0.03), {
            z: -0.1,
            deep: 0.2,
            back: true,
          });
        }
        run(
          moved(to, [L + 0.07, y, -0.52]),
          [
            [-0.032, 0],
            [0, -0.032],
            [0.032, 0],
            [0, 0.032],
          ],
          0,
          gap - 0.14,
          () => lit(1.15),
        );
      }
    }
  }
};

/** The whole fence. The wall opens behind him, round the reactor. */
export const fence = () => {
  const { north, east, south } = FENCE;
  const [w, e] = [PYRE.x - PYRE.r - 0.3, PYRE.x + PYRE.r + 0.3];
  const back = PYRE.z - PYRE.r - 0.6;
  rampart([X0 + 3, Z0], [w, Z0], [0, 0, 1], north, 1);
  rampart([w, Z0], [w, back], [1, 0, 0], north, 2);
  rampart([w, back], [e, back], [0, 0, 1], north + 0.6, 3);
  rampart([e, back], [e, Z0], [-1, 0, 0], north, 4);
  rampart([e, Z0], [X1 - 3, Z0], [0, 0, 1], north, 5);
  rampart([X1, Z0 + 3], [X1, Z1 - 3], [-1, 0, 0], east, 6);
  rampart([X0 + 3, Z1], [GATE.x - GATE.half - 0.5, Z1], [0, 0, -1], south, 7);
  rampart([GATE.x + GATE.half + 0.5, Z1], [X1 - 3, Z1], [0, 0, -1], south, 8);
  barrier();
};
