// The square before the leader's tower: its paving in rings round a round basin, what is left of the statue, its
// planters, and the cloths the revolt hung on the tower's foot. What stops a body is shared/revolt/data.ts's PLAZA.
import {
  BASIN,
  FALLEN,
  HALL,
  PLANTER,
  PICKETS,
  PLANTERS,
  PLINTH,
} from '../../../shared/revolt/data';
import { ARCH } from '../../highline/surface/ids';
import type { Vec3 } from '../../mesh';
import { block, lid, ring, swept, tube } from '../../shape/rounded';
import { laid, rod } from '../../yard/kit';
import { CHROME, LACQUER, dice, mottle, paint, pose } from '../kit';
import type { Rgb, Site, To } from '../kit';
import { cable, crate, drum } from '../props';
import { frontOf } from '../shops/frame';
import { cloth, papers } from '../shops/stuff';
import { hung } from './marks';
import { stones } from './riot';
import { body, boots, forearm, head } from './statue';

const { x, z, r, top } = BASIN;

/** Slabs in rings round the basin, a darker band each third ring. */
const paving = (s: Site) => {
  const inks = [0.66, 0.78, 0.9].map(l => s.of(ARCH.PODIUM, 'hall', l));
  const dark = [0.5, 0.6].map(l => s.of(ARCH.PODIUM, 'far', l + 0.5));
  const joint = paint(s.out, ([a, , b]) => {
    const k = 0.05 + 0.05 * mottle([a, 0, b], 0.3, 12);
    return [k * 1.15, k, k * 0.8];
  });
  const d = dice(77);
  const from = r + 0.3;
  const rings = 9;
  const step = 0.56;
  lid(
    joint,
    ring(x, z, from + rings * step + 0.05, 72)
      .slice(0, -1)
      .map(p => [p[0], p[1]]),
    0.0045,
  );
  for (let i = 0; i < rings; i++) {
    const [a, b] = [from + i * step + 0.012, from + (i + 1) * step - 0.012];
    const n = Math.round((2 * Math.PI * b) / ((i % 3 === 2 ? 0.5 : 0.95) * (s.coarse ? 2.5 : 1)));
    for (let j = 0; j < n; j++) {
      const ink = (i % 3 === 2 ? dark : inks)[Math.floor(d(0, i % 3 === 2 ? 2 : 3))];
      const at = (q: number, t: number) => {
        const e = (2 * Math.PI * (j + (i % 2) / 2 + t)) / n;
        return [x + q * Math.cos(e), z + q * Math.sin(e)] as const;
      };
      const g = 0.012 / ((2 * Math.PI * b) / n);
      // Some were pulled up to be thrown.
      if (d() > 0.972) {
        continue;
      }
      laid(ink, [at(a, g), at(b, g), at(b, 0.5), at(b, 1 - g), at(a, 1 - g), at(a, 0.5)], 0.0065);
    }
  }
};

/** The basin: a coping one sits on, its wall, the water low and black between what was thrown in. */
const basin = (s: Site) => {
  const stone = s.of(ARCH.PODIUM, 'hall', 1.15);
  const rim = ring(x, z, r, 64);
  swept(stone, rim, [
    [0.09, 0],
    [0.09, 0.1],
    [-0.02, 0.16],
    [-0.04, 0.36],
    [0.05, 0.42],
    [0.07, 0.47],
    [0.03, top + 0.03],
    [-0.36, top + 0.03],
    [-0.4, top],
    [-0.4, top - 0.14],
  ]);
  // Joints across the coping, and dolphins' spouts reduced to rings round it.
  const joint = paint(s.out, [0.05, 0.048, 0.044]);
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    const p = (q: number, o: number): readonly [number, number] => [
      x + q * Math.cos(a) - o * Math.sin(a),
      z + q * Math.sin(a) + o * Math.cos(a),
    ];
    laid(
      joint,
      [p(r - 0.36, -0.006), p(r + 0.03, -0.006), p(r + 0.03, 0.006), p(r - 0.36, 0.006)],
      top + 0.032,
    );
  }
  const water = paint(
    s.out,
    ([a, , b]) => {
      const k = 0.5 + 0.5 * Math.sin(a * 5.1 + Math.sin(b * 3.7) * 1.4) * Math.sin(b * 4.3);
      return [0.012 + 0.014 * k, 0.02 + 0.02 * k, 0.026 + 0.026 * k];
    },
    LACQUER,
  );
  const level = top - 0.03;
  for (let i = 0; i < 48; i++) {
    const [a, b] = [(i * Math.PI) / 24, ((i + 1) * Math.PI) / 24];
    for (let j = 0; j < 4; j++) {
      const [p, q] = [
        PLINTH.r + ((r - 0.4 - PLINTH.r) * j) / 4,
        PLINTH.r + ((r - 0.4 - PLINTH.r) * (j + 1)) / 4,
      ];
      laid(
        water,
        [
          [x + p * Math.cos(a), z + p * Math.sin(a)],
          [x + q * Math.cos(a), z + q * Math.sin(a)],
          [x + q * Math.cos(b), z + q * Math.sin(b)],
          [x + p * Math.cos(b), z + p * Math.sin(b)],
        ],
        level,
      );
    }
  }
  // The drum: steps, a swelling foot, flutes, a wreath of bronze, a cap broken at one edge.
  const drumPlan = ring(x, z, PLINTH.r, 48);
  swept(stone, drumPlan, [
    [0.14, level],
    [0.14, 0.62],
    [0.05, 0.7],
    [0.05, 0.82],
    [-0.06, 0.94],
  ]);
  swept(
    stone,
    Array.from({ length: 145 }, (_, i) => {
      const a = (i * 2 * Math.PI) / 144;
      const q = PLINTH.r - 0.09 - 0.035 * (i % 6 === 0 ? 0 : Math.sin((Math.PI * (i % 6)) / 6));
      return [x + q * Math.cos(a), z + q * Math.sin(a), Math.cos(a), Math.sin(a)] as const;
    }),
    [
      [0, 0.94],
      [0, 2.45],
    ],
  );
  swept(
    stone,
    drumPlan,
    [
      [-0.06, 2.45],
      [0.02, 2.52],
      [0.02, 2.62],
      [0.1, 2.72],
      [0.12, 2.9],
      [0.07, 2.97],
      [-0.04, PLINTH.top],
    ],
    true,
  );
  const bronze = paint(s.out, [0.15, 0.13, 0.06], CHROME);
  for (const y of [1.02, 2.37]) {
    swept(bronze, drumPlan, [
      [-0.09, y - 0.03],
      [-0.03, y - 0.02],
      [-0.03, y + 0.02],
      [-0.09, y + 0.03],
    ]);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6 + 0.26;
    const c = (o: number, y: number, e = 0): Vec3 => [
      x + (PLINTH.r - 0.07 + o) * Math.cos(a + e),
      y,
      z + (PLINTH.r - 0.07 + o) * Math.sin(a + e),
    ];
    // Wreaths, every other one wrenched off.
    if (i % 2 || s.coarse) {
      continue;
    }
    tube(
      bronze,
      Array.from({ length: 13 }, (_, j) =>
        c(0.04, 1.72 + 0.24 * Math.cos((j * Math.PI) / 6), 0.16 * Math.sin((j * Math.PI) / 6)),
      ),
      0.034,
      6,
    );
  }
  boots(s, pose([x, PLINTH.top, z + 0.1], Math.PI));
};

/** The statue's pieces where they fell, the dents they made, the ropes. */
const fallen = (s: Site) => {
  const [[x0, , , , z0, z1], [h0, h1, , , g0, g1]] = FALLEN;
  const mid = (z0 + z1) / 2;
  const roll = pose([0, 0, 0], 0, 0.1);
  // On his back: up him runs along x, his face to the sky, turned a little to one who comes from the lane.
  const lie: To = p => {
    const [a, b, c] = roll(p);
    return [x0 - 0.36 + b, 0.42 - c, mid + a];
  };
  body(s, lie);
  const neck = pose([0, 3.1, 0.02], 0.35, 0.12);
  head(s, p => lie(neck(p)));
  forearm(s, pose([(h0 + h1) / 2 - 0.1, 0.16, (g0 + g1) / 2], 0.7));
  cable(s, [x0 + 2.9, 0.05, mid + 0.5], [x0 + 1.4, 0, mid + 3.2], 41, true, 0.022);
  stones(s, x0 - 0.3, x0 + 3.9, z0 - 0.7, z1 + 0.7, 26, 314, () => 0);
};

/** A round planter, its shrub dead or burnt. */
const planter = (s: Site, a: number, b: number, seed: number) => {
  const plan = ring(a, b, PLANTER.r, 36);
  swept(s.of(ARCH.PODIUM, 'hall', 1.05), plan, [
    [-0.06, 0],
    [-0.04, 0.08],
    [-0.1, 0.14],
    [-0.02, 0.4],
    [0.03, 0.5],
    [0.03, PLANTER.top - 0.03],
    [0, PLANTER.top],
    [-0.14, PLANTER.top],
    [-0.16, PLANTER.top - 0.12],
  ]);
  lid(
    paint(s.out, [0.035, 0.026, 0.018]),
    ring(a, b, PLANTER.r - 0.15, 24)
      .slice(0, -1)
      .map(p => [p[0], p[1]]),
    PLANTER.top - 0.07,
  );
  const d = dice(seed);
  const twig = paint(s.out, [0.07, 0.055, 0.036]);
  for (let i = 0; i < (s.coarse ? 10 : 34); i++) {
    const [t, e, l] = [d(0, 6.28), d(0.1, 0.75), d(0.5, 1.15)];
    const from: Vec3 = [a + 0.25 * Math.cos(t), PLANTER.top - 0.08, b + 0.25 * Math.sin(t)];
    const mid: Vec3 = [
      from[0] + e * 0.5 * l * Math.cos(t),
      from[1] + l * 0.6,
      from[2] + e * 0.5 * l * Math.sin(t),
    ];
    const end: Vec3 = [
      mid[0] + e * 0.6 * l * Math.cos(t + 0.5),
      mid[1] + l * 0.38,
      mid[2] + e * 0.6 * l * Math.sin(t + 0.5),
    ];
    tube(twig, [from, mid, end], 0.011, 4);
    for (const o of [-0.5, 0.6]) {
      rod(
        twig,
        mid,
        [mid[0] + 0.2 * Math.cos(t + o * 2), mid[1] + 0.22, mid[2] + 0.2 * Math.sin(t + o * 2)],
        0.007,
        3,
      );
    }
  }
};

const RED: Rgb = [0.4, 0.03, 0.03];

export const plaza = (s: Site) => {
  paving(s);
  basin(s);
  fallen(s);
  pickets(s);
  PLANTERS.forEach(([a, b], i) => planter(s, a, b, 30 + i));
  // The revolt's cloths on the tower over its door, and its braziers each side of the steps.
  const wall = frontOf({
    box: [HALL.x * -1, HALL.x, 0, HALL.top, HALL.z0, HALL.z1 - 0.55],
    face: [2, 1],
    bays: [],
  });
  hung(s, wall, 0, 15.2, 4.4, 6.2, RED, 'fist', 21);
  for (const e of [-1, 1]) {
    hung(s, wall, e * 5.6, 13.6, 2, 4.4, [0.03, 0.03, 0.034], 'flame', 23 + e);
  }
  const d = dice(501);
  for (let i = 0; i < 7; i++) {
    cloth(s, [d(-8, 8), 0, d(-5.4, 12)], [d(0.06, 0.4), d(0.05, 0.16), d(0.05, 0.2)], d);
  }
  papers(s, [-3, -5.6], [7, 1.6], 30, 78, () => 0);
};

/** What the leader's people keep on the tower's corners: a crate and its radio, a drum. */
const pickets = (s: Site) => {
  const [[a0, a1, , h, b0, b1], [c0, c1, , , d0, d1]] = PICKETS;
  const at = pose([(a0 + a1) / 2, 0, (b0 + b1) / 2]);
  crate(s, at, (a1 - a0) / 2, h, (b1 - b0) / 2, 9);
  block(
    paint(s.out, [0.07, 0.085, 0.04], LACQUER, at),
    [-0.24, h, -0.14],
    [0.16, h + 0.24, 0.12],
    0.03,
  );
  rod(
    paint(s.out, [0.1, 0.1, 0.1], CHROME, at),
    [0.1, h + 0.2, 0],
    [0.16, h + 1.1, 0.02],
    0.006,
    4,
  );
  drum(s, pose([(c0 + c1) / 2, 0, (d0 + d1) / 2]), [0.06, 0.13, 0.2], 3);
};
