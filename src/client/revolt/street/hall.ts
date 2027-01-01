// The leader's hall inside: a bank's great lobby the revolt moved into. Marble underfoot, round columns under a
// ribbed vault, arches of dead glass, two lifts, the desk; over them the cots, the crates, the cloths and a
// chandelier come down. What stops a body is shared/revolt/data.ts's LOBBY and COLUMNS.
import { COLUMN, COLUMNS, HALL, LOBBY } from '../../../shared/revolt/data';
import { ARCH } from '../../highline/surface/ids';
import type { Vec3 } from '../../mesh';
import { block, lid, ring, roundBox, swept, tube } from '../../shape/rounded';
import type { Rim } from '../../shape/rounded';
import { sheet } from '../../shape/sheet';
import { facet, laid, rod, slab } from '../../yard/kit';
import { CHROME, LACQUER, LIGHT, blend, clamp01, dice, mottle, paint, pose, scale } from '../kit';
import type { Dye, Rgb, Site } from '../kit';
import { cable, crate, drape } from '../props';
import { worn } from '../shops/front';
import { papers } from '../shops/stuff';
import { hung } from './marks';

const X = HALL.x - HALL.t;
const [Z0, Z1] = [HALL.z0 + HALL.t, HALL.z1 - HALL.t];
const TOP = HALL.top - 0.5;
/** Where the vault springs, and the cornice under it. */
const SPRING = 5.35;
const WAIST = 1.25;

const PLASTER: Rgb = [0.3, 0.27, 0.21];
const WALNUT: Rgb = [0.13, 0.065, 0.032];
const BRASS: Rgb = [0.42, 0.28, 0.09];

/** Marble: a cloud of one tone in another, a vein across it. */
const marble =
  (a: Rgb, b: Rgb, seed: number): Dye =>
  p => {
    const m = mottle(p, 0.8, seed);
    const vein = Math.exp(-(((mottle(p, 0.5, seed + 5) - 0.5) / 0.02) ** 2));
    return blend(blend(a, b, m), scale(b, 1.9), vein * 0.4);
  };

/** The walls' run from one side of the gate round to the other, facing in. */
const round = (): Rim[] => {
  const r = 0.55;
  const all = roundBox(-X, X, Z0, Z1, r, 6).map(([x, z, a, b]): Rim => [x, z, -a, -b]);
  // It starts on the corner (X, Z1), turns by x, and comes back to it: opened at the gate.
  const at = all.findIndex((p, i) => p[1] >= Z1 - 1e-6 && all[(i + 1) % all.length][0] < -X + 1);
  const loop = [...all.slice(at + 1, -1), ...all.slice(0, at + 1)];
  return [[-HALL.gate, Z1, 0, -1], ...loop, [HALL.gate, Z1, 0, -1]];
};

const walls = (s: Site) => {
  const plan = round();
  const wood = paint(s.out, worn(WALNUT, 12), LACQUER);
  const plaster = paint(s.out, p => scale(PLASTER, 0.72 + 0.45 * mottle(p, 1.3, 9)));
  const stone = s.of(ARCH.WALL, 'hall', 1);
  swept(wood, plan, [
    [0.05, 0],
    [0.05, 0.16],
    [0.02, 0.2],
    [0.02, WAIST - 0.1],
    [0.07, WAIST - 0.06],
    [0.07, WAIST],
    [0.012, WAIST + 0.02],
  ]);
  swept(plaster, plan, [
    [0.012, WAIST],
    [0.012, SPRING - 0.5],
  ]);
  swept(stone, plan, [
    [0.012, SPRING - 0.5],
    [0.05, SPRING - 0.44],
    [0.07, SPRING - 0.24],
    [0.2, SPRING - 0.14],
    [0.24, SPRING - 0.02],
    [0.2, SPRING + 0.05],
    [0, SPRING + 0.06],
  ]);
  // Over the gate.
  const lintel: Rim[] = [
    [HALL.gate, Z1, 0, -1],
    [-HALL.gate, Z1, 0, -1],
  ];
  swept(plaster, lintel, [
    [0.012, HALL.lintel],
    [0.012, SPRING - 0.5],
  ]);
  swept(stone, lintel, [
    [0.012, SPRING - 0.5],
    [0.05, SPRING - 0.44],
    [0.07, SPRING - 0.24],
    [0.2, SPRING - 0.14],
    [0.24, SPRING - 0.02],
    [0.2, SPRING + 0.05],
  ]);
  const brass = paint(s.out, BRASS, CHROME);
  tube(
    brass,
    [
      [-HALL.gate - 0.06, 0, Z1 - 0.04],
      [-HALL.gate - 0.06, HALL.lintel + 0.06, Z1 - 0.04],
      [HALL.gate + 0.06, HALL.lintel + 0.06, Z1 - 0.04],
      [HALL.gate + 0.06, 0, Z1 - 0.04],
    ],
    0.05,
    8,
  );
  // The panelling's raised fields.
  const field = paint(s.out, worn(scale(WALNUT, 1.35), 14), LACQUER);
  for (let z = Z0 + 1; z < Z1 - 0.9; z += 1.1) {
    for (const e of [-1, 1]) {
      const a = e * (X - 0.02);
      const b = e * (X - 0.045);
      slab(field, [Math.min(a, b), 0.3, z - 0.42], [Math.max(a, b), WAIST - 0.2, z + 0.42], 0.02);
    }
  }
  for (let x = -X + 1; x < X - 0.9; x += 1.1) {
    slab(field, [x - 0.42, 0.3, Z0 + 0.02], [x + 0.42, WAIST - 0.2, Z0 + 0.045], 0.02);
    if (Math.abs(x) > HALL.gate + 0.6) {
      slab(field, [x - 0.42, 0.3, Z1 - 0.045], [x + 0.42, WAIST - 0.2, Z1 - 0.02], 0.02);
    }
  }
};

/** An arch on a wall: its architrave, and a window's dead glass or a niche's dark in it. `at` takes (across, up, out of the wall). */
const arch = (s: Site, at: (o: number, y: number, e: number) => Vec3, w: number, lit: boolean) => {
  const [foot, spring] = [WAIST + 0.1, 3.7];
  const n = s.coarse ? 8 : 16;
  const head = (q: number, e: number): Vec3[] =>
    Array.from({ length: n + 1 }, (_, i) =>
      at(q * Math.cos((Math.PI * i) / n), spring + q * Math.sin((Math.PI * i) / n), e),
    );
  facet(
    lit
      ? paint(
          s.out,
          ([x, y, z]) => scale([0.16, 0.2, 0.34], 0.35 + 0.5 * mottle([x, y, z], 0.7, 6)),
          LIGHT,
        )
      : paint(s.out, [0.02, 0.024, 0.034], LACQUER),
    [at(-w, foot, 0.02), at(w, foot, 0.02), ...head(w, 0.02)],
    at(0, 2, -1),
  );
  const stone = s.of(ARCH.PODIUM, 'hall', 1.1);
  for (const [q, r, e] of [
    [w + 0.03, 0.07, 0.03],
    [w + 0.17, 0.05, 0.02],
  ]) {
    tube(stone, [at(-q, foot, e), ...head(q, e).reverse(), at(q, foot, e)], r, 7);
  }
  const bronze = paint(s.out, [0.14, 0.085, 0.04], CHROME);
  for (const o of [-0.34, 0, 0.34]) {
    rod(bronze, at(w * o, foot, 0.035), at(w * o, spring + w * (o ? 0.93 : 1), 0.035), 0.022, 5);
  }
  for (const y of [2.1, 2.9, spring]) {
    rod(bronze, at(-w, y, 0.035), at(w, y, 0.035), 0.022, 5);
  }
};

const columns = (s: Site) => {
  const shaft = paint(s.out, marble([0.1, 0.045, 0.032], [0.2, 0.1, 0.07], 3), LACQUER);
  const stone = s.of(ARCH.PODIUM, 'hall', 1.25);
  const brass = paint(s.out, BRASS, CHROME);
  const n = s.coarse ? 12 : 28;
  for (const [x, z] of COLUMNS) {
    const plan = ring(x, z, COLUMN, n);
    swept(stone, plan, [
      [0.1, 0],
      [0.1, 0.14],
      [0.02, 0.2],
      [0.06, 0.28],
      [0.02, 0.36],
      [-0.04, 0.4],
    ]);
    // Swelling a little, as a column does.
    swept(
      shaft,
      plan,
      Array.from(
        { length: 7 },
        (_, i) => [-0.045 - 0.05 * (i / 6) ** 2, 0.4 + (4.2 * i) / 6] as const,
      ),
    );
    for (const y of [0.42, 4.56]) {
      swept(brass, plan, [
        [-0.1, y - 0.03],
        [-0.02, y - 0.02],
        [-0.02, y + 0.03],
        [-0.1, y + 0.04],
      ]);
    }
    swept(stone, plan, [
      [-0.1, 4.6],
      [-0.02, 4.72],
      [0.03, 4.95],
      [0.16, 5.12],
      [0.2, 5.3],
      [0.2, 5.42],
      [0, 5.46],
    ]);
  }
};

/** The vault over the whole hall, its ribs from column to column, its coffers' rings. */
const vault = (s: Site) => {
  const rise = TOP - SPRING - 0.08;
  const at = (t: number, z: number, o = 0): Vec3 => {
    const a = Math.PI * t;
    return [-(X - o) * Math.cos(a), SPRING + 0.02 + (rise - o) * Math.sin(a) ** 0.8, z];
  };
  const [n, m] = s.coarse ? [12, 4] : [36, 16];
  const plaster = paint(s.out, p => scale([0.26, 0.235, 0.19], 0.6 + 0.55 * mottle(p, 1.7, 15)));
  sheet(plaster, n, m, (i, j) => at(i / n, Z0 + ((Z1 - Z0) * j) / m), { flip: true });
  const stone = s.of(ARCH.WALL, 'hall', 1.1);
  for (const z of [Z0 + 0.12, -16.4, -12.9, -9.4, Z1 - 0.12]) {
    tube(
      stone,
      Array.from({ length: n + 1 }, (_, i) => at(i / n, z, 0.05)),
      0.13,
      8,
    );
  }
  for (const t of [0.24, 0.5, 0.76]) {
    tube(
      stone,
      [0, 1, 2, 3, 4].map(i => at(t, Z0 + ((Z1 - Z0) * i) / 4, 0.04)),
      0.07,
      6,
    );
  }
  // Both ends closed over the cornice.
  for (const z of [Z0 + 0.02, Z1 - 0.02]) {
    facet(
      plaster,
      Array.from({ length: n + 1 }, (_, i) => at(i / n, z)),
      [0, 6, z < -12 ? z - 1 : z + 1],
    );
  }
};

/** The floor: slabs of marble in two tones, and a round inlay under where the light hung. */
const floor = (s: Site) => {
  const pale = paint(s.out, marble([0.2, 0.18, 0.14], [0.3, 0.27, 0.22], 7), LACQUER);
  const dark = paint(s.out, marble([0.045, 0.05, 0.05], [0.09, 0.1, 0.095], 8), LACQUER);
  const cell = s.coarse ? 1.64 : 0.82;
  const [nx, nz] = [Math.round((2 * X) / cell), Math.round((Z1 + 0.8 - Z0) / cell)];
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      const [x, z] = [-X + i * cell, Z0 + j * ((Z1 + 0.8 - Z0) / nz)];
      const l = (Z1 + 0.8 - Z0) / nz;
      laid(
        (i + j) % 2 ? pale : dark,
        [
          [x, z],
          [x + cell, z],
          [x + cell, z + l],
          [x, z + l],
        ],
        0.004,
      );
    }
  }
  const brass = paint(s.out, BRASS, CHROME);
  const c = [0, -12.9] as const;
  const disc = (r: number) =>
    ring(c[0], c[1], r, 48)
      .slice(0, -1)
      .map(p => [p[0], p[1]]);
  lid(dark, disc(2.5), 0.006);
  lid(brass, disc(2.36), 0.007);
  lid(pale, disc(2.3), 0.008);
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    const l = i % 2 ? 1.35 : 2.2;
    const p = (r: number, e: number) =>
      [c[0] + r * Math.cos(a + e), c[1] + r * Math.sin(a + e)] as const;
    laid(i % 2 ? brass : dark, [p(0.3, -0.5), p(l, 0), p(0.3, 0.5)], 0.0095);
  }
  lid(brass, disc(0.34), 0.011);
};

/** Two lifts in the back wall, one door forced, a fan of brass over each. */
const lifts = (s: Site) => {
  const brass = paint(s.out, BRASS, CHROME);
  const door = paint(s.out, worn([0.3, 0.2, 0.08], 31), CHROME);
  const z = Z0;
  for (const x of [-4.1, 4.1]) {
    facet(
      paint(s.out, [0.006, 0.006, 0.007]),
      [
        [x - 0.85, 0, z + 0.05],
        [x + 0.85, 0, z + 0.05],
        [x + 0.85, 2.5, z + 0.05],
        [x - 0.85, 2.5, z + 0.05],
      ],
      [x, 1, z - 1],
    );
    for (const e of [-1, 1]) {
      const gap = x > 0 ? 0.26 : 0.006;
      const [a, b] = [x + e * gap, x + e * (gap + 0.84)];
      slab(door, [Math.min(a, b), 0.02, z + 0.06], [Math.max(a, b), 2.48, z + 0.1], 0.015);
      for (const t of [0.25, 0.5, 0.75]) {
        const o = a + (b - a) * t;
        rod(brass, [o, 0.2, z + 0.105], [o, 2.3, z + 0.105], 0.012, 5);
      }
    }
    tube(
      s.of(ARCH.PODIUM, 'hall', 1.2),
      [
        [x - 1.02, 0, z + 0.06],
        [x - 1.02, 2.6, z + 0.06],
        ...Array.from({ length: 13 }, (_, i): Vec3 => {
          const a = Math.PI - (Math.PI * i) / 12;
          return [x + 1.02 * Math.cos(a), 2.6 + 0.75 * Math.sin(a), z + 0.06];
        }),
        [x + 1.02, 2.6, z + 0.06],
        [x + 1.02, 0, z + 0.06],
      ],
      0.1,
      8,
    );
    facet(
      paint(s.out, worn([0.08, 0.05, 0.03], 33)),
      Array.from({ length: 13 }, (_, i): Vec3 => {
        const a = (Math.PI * i) / 12;
        return [x + Math.cos(a), 2.55 + 0.72 * Math.sin(a), z + 0.05];
      }),
      [x, 2.7, z - 1],
    );
    for (let i = 1; i < 8; i++) {
      const a = (Math.PI * i) / 8;
      rod(
        brass,
        [x, 2.58, z + 0.07],
        [x + 0.9 * Math.cos(a), 2.58 + 0.62 * Math.sin(a), z + 0.07],
        0.01,
        4,
      );
    }
  }
};

/** The desk, curved, on it the radio that spoke to the three masts; a board with the city's plan behind. */
const desk = (s: Site) => {
  const [x0, x1, , h, z0, z1] = LOBBY.desk;
  const wood = paint(s.out, worn(scale(WALNUT, 1.3), 41), LACQUER);
  const plan = roundBox(x0, x1, z0, z1, 0.45, 8);
  swept(wood, plan, [
    [-0.06, 0],
    [-0.06, 0.12],
    [0, 0.18],
    [0, h - 0.2],
    [0.02, h - 0.12],
  ]);
  swept(
    paint(s.out, marble([0.045, 0.05, 0.05], [0.09, 0.1, 0.095], 8), LACQUER),
    plan,
    [
      [0.02, h - 0.1],
      [0.05, h - 0.08],
      [0.05, h - 0.02],
      [0.02, h],
    ],
    true,
  );
  const brass = paint(s.out, BRASS, CHROME);
  for (let x = x0 + 0.5; x < x1 - 0.3; x += 0.3) {
    rod(brass, [x, 0.22, z1 + 0.004], [x, h - 0.22, z1 + 0.004], 0.014, 5);
  }
  // Three sets, one for each relay, their needles lit; a lamp; cups; a telephone's handset hanging.
  const mid = (z0 + z1) / 2;
  for (const [i, x] of [-1.7, -0.6, 0.55].entries()) {
    const at = pose([x, h, mid - 0.08], 0.1 * (i - 1));
    block(
      paint(s.out, worn([0.08, 0.09, 0.075], i + 2), LACQUER, at),
      [-0.4, 0, -0.22],
      [0.4, 0.44 + 0.05 * i, 0.2],
      0.05,
    );
    for (const a of [-0.22, 0.05]) {
      rod(paint(s.out, [0.9, 0.62, 0.2], LIGHT, at), [a, 0.28, 0.2], [a, 0.28, 0.215], 0.075, 14);
    }
    for (let q = 0; q < 5; q++) {
      rod(
        paint(s.out, [0.2, 0.2, 0.2], CHROME, at),
        [-0.28 + q * 0.13, 0.1, 0.2],
        [-0.28 + q * 0.13, 0.1, 0.23],
        0.024,
        7,
      );
    }
  }
  const lamp: Vec3 = [1.65, h, mid];
  swept(brass, ring(lamp[0], lamp[2], 0.1, 14), [
    [0, h],
    [-0.02, h + 0.03],
    [-0.085, h + 0.05],
    [-0.085, h + 0.42],
  ]);
  swept(paint(s.out, [0.1, 0.55, 0.28], LIGHT), ring(lamp[0], lamp[2], 0.2, 16), [
    [0, h + 0.36],
    [-0.02, h + 0.46],
    [-0.14, h + 0.54],
  ]);
  papers(s, [x0 + 0.2, z0 + 0.1], [x1 - 0.2, z1 - 0.1], 14, 44, () => h);
  cable(s, [0.4, 0.02, z1 + 0.05], [6.4, 0, -14.8], 51);
  cable(s, [-1.6, 0.02, z1 + 0.05], [-3.4, 0, -8.2], 52, false);
};

/** What the revolt brought in: cots and blankets, crates, a sofa by the door; the chandelier it shot down. */
const camp = (s: Site) => {
  const d = dice(803);
  const [cx0, cx1, , ch, cz0, cz1] = LOBBY.cots;
  for (const [i, z] of [cz0 + 1.06, cz1 - 1.06].entries()) {
    const c = (cx0 + cx1) / 2 + 0.05;
    block(
      paint(s.out, worn([0.28, 0.26, 0.21], 61 + i)),
      [c - 0.6, 0.02, z - 0.98],
      [c + 0.6, 0.3, z + 0.98],
      0.12,
      0.08,
    );
    const rgb: Rgb = i ? [0.16, 0.22, 0.34] : [0.36, 0.17, 0.1];
    drape(paint(s.out, worn(rgb, 64)), s.coarse ? 6 : 14, s.coarse ? 6 : 16, (u, v) => [
      c - 0.66 + 1.32 * u,
      0.3 +
        (ch - 0.32) *
          Math.sin(Math.PI * u) ** 0.6 *
          (0.5 + 0.35 * Math.sin(v * 7 + u * 4)) *
          (v > 0.06 ? 1 : 0.3),
      z - 0.5 + 1.42 * v,
    ]);
    block(
      paint(s.out, [0.36, 0.34, 0.3]),
      [c - 0.36, 0.28, z - 0.92],
      [c + 0.36, 0.44, z - 0.56],
      0.08,
    );
  }
  const [x0, x1, , h, z0, z1] = LOBBY.crates;
  const l = (z1 - z0) / 2;
  for (const [z, y, tall, big] of [
    [z0 + l / 2, 0, 0.7, 1],
    [z1 - l / 2, 0, 0.62, 1],
    [z0 + l / 2 + 0.1, 0.7, h - 0.7, 0.86],
  ]) {
    crate(
      s,
      pose([(x0 + x1) / 2, y, z], d(-0.05, 0.05)),
      ((x1 - x0) / 2 - 0.03) * big,
      tall,
      (l / 2 - 0.03) * big,
      70 + z,
    );
  }
  // The sofa: leather, its stuffing out.
  const [a0, a1, , b, c0, c1] = LOBBY.sofa;
  const hide = paint(s.out, worn([0.16, 0.035, 0.025], 81), LACQUER);
  block(hide, [a0 + 0.06, 0.1, c0 + 0.04], [a1 - 0.03, 0.4, c1 - 0.04], 0.1);
  block(hide, [a0 + 0.05, 0.3, c0 + 0.02], [a0 + 0.34, b, c1 - 0.02], 0.13, 0.12);
  for (const z of [c0 + 0.13, c1 - 0.13]) {
    block(hide, [a0 + 0.1, 0.1, z - 0.13], [a1 - 0.02, 0.62, z + 0.13], 0.12, 0.1);
  }
  for (const i of [0, 1]) {
    const z = c0 + 0.3 + i * ((c1 - c0 - 0.6) / 2);
    block(
      hide,
      [a0 + 0.36, 0.38, z + 0.02],
      [a1 - 0.04, 0.54, z + (c1 - c0 - 0.6) / 2 - 0.02],
      0.09,
      0.08,
    );
  }
  chandelier(s);
  const wall: (p: Vec3) => Vec3 = ([x, y, o]) => [x, y, Z0 + o];
  hung(s, wall, 0, 4.7, 3, 3, [0.42, 0.03, 0.03], 'fist', 91);
};

const chandelier = (s: Site) => {
  const [x0, x1, , h, z0, z1] = LOBBY.chandelier;
  const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const at = pose([x, 0.34, z], 0.6, 0.24, 0.14);
  const brass = paint(s.out, BRASS, CHROME, at);
  const glass = paint(s.out, [0.5, 0.52, 0.55], CHROME, at);
  const d = dice(17);
  for (const [r, y] of [
    [0.84, 0],
    [0.5, 0.34],
  ]) {
    tube(
      brass,
      Array.from({ length: 33 }, (_, i): Vec3 => [
        r * Math.cos((i * Math.PI) / 16),
        y,
        r * Math.sin((i * Math.PI) / 16),
      ]),
      0.03,
      7,
    );
    const n = Math.round(r * 17);
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n;
      const [c, q] = [r * Math.cos(a), r * Math.sin(a)];
      if (d() > 0.28) {
        rod(glass, [c, y - 0.02, q], [c, y - d(0.1, 0.2), q], 0.018, s.coarse ? 3 : 5, 0.004);
      }
      if (i % 2) {
        const on = d() > 0.55;
        rod(
          paint(s.out, on ? [2, 1.35, 0.6] : [0.3, 0.28, 0.24], on ? LIGHT : LACQUER, at),
          [c, y + 0.03, q],
          [c, y + 0.14, q],
          0.022,
          6,
          0.008,
        );
      }
    }
  }
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    tube(
      brass,
      [
        [0, 0.52, 0],
        [0.3 * Math.cos(a), 0.44, 0.3 * Math.sin(a)],
        [0.5 * Math.cos(a), 0.34, 0.5 * Math.sin(a)],
        [0.7 * Math.cos(a), 0.06, 0.7 * Math.sin(a)],
        [0.84 * Math.cos(a), 0, 0.84 * Math.sin(a)],
      ],
      0.018,
      6,
    );
  }
  swept(brass, ring(0, 0, 0.09, 12), [
    [-0.05, 0.1],
    [0.02, 0.2],
    [-0.03, 0.36],
    [0.03, 0.5],
    [-0.06, h - 0.35],
  ]);
  // Its chain, and its glass over the floor.
  const chain = paint(s.out, BRASS, CHROME);
  tube(
    chain,
    Array.from({ length: 15 }, (_, i): Vec3 => [
      x - 0.1 - i * 0.12,
      Math.max(0.03, 0.8 - i * 0.16),
      z + 0.25 * Math.sin(i * 0.7),
    ]),
    0.022,
    5,
  );
  tube(
    chain,
    [
      [0, TOP - 0.1, -12.9],
      [0.02, TOP - 0.7, -12.9],
      [-0.03, TOP - 1.3, -12.88],
    ],
    0.022,
    5,
  );
  const bits = paint(s.out, [0.4, 0.44, 0.48], CHROME);
  for (let i = 0; i < (s.coarse ? 0 : 60); i++) {
    const [a, r] = [d(0, 6.28), d(0.7, 1.9)];
    const p: Vec3 = [x + r * Math.cos(a), 0.016, z + r * Math.sin(a)];
    const w = d(0.012, 0.035);
    facet(
      bits,
      [
        [p[0] - w, 0.016, p[2]],
        [p[0] + w, 0.018, p[2] + w],
        [p[0], 0.03, p[2] - w],
      ],
      [p[0], -1, p[2]],
    );
  }
};

export const hall = (s: Site) => {
  floor(s);
  walls(s);
  for (const e of [-1, 1]) {
    for (const [i, z] of [-17.6, -14.6, -11.2, -8.2].entries()) {
      arch(s, (o, y, q) => [e * (X - q), y, z + o], 0.8, (i + (e > 0 ? 1 : 0)) % 3 !== 0);
    }
    for (const c of [3.6, 6]) {
      arch(s, (o, y, q) => [e * c + o, y, Z1 - q], 0.72, c < 4);
    }
  }
  columns(s);
  vault(s);
  lifts(s);
  desk(s);
  camp(s);
  // Torchères on the columns, half of them burning.
  const brass = paint(s.out, BRASS, CHROME);
  COLUMNS.forEach(([x, z], i) => {
    const e = x > 0 ? -1 : 1;
    const a = x + e * (COLUMN - 0.06);
    tube(
      brass,
      [
        [a, 2.2, z],
        [a + e * 0.16, 2.16, z],
        [a + e * 0.22, 2.36, z],
      ],
      0.02,
      6,
    );
    const on = clamp01(i % 3) > 0;
    swept(
      paint(s.out, on ? [1.9, 1.3, 0.62] : [0.2, 0.19, 0.17], on ? LIGHT : LACQUER),
      ring(a + e * 0.22, z, 0.05, 12),
      [
        [0, 2.36],
        [0.05, 2.5],
        [0.075, 2.66],
        [0.03, 2.66],
        [0, 2.5],
      ],
    );
  });
};
