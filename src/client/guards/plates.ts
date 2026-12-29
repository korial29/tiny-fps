// The guard's plates on his body (guards/data.ts): each made once per level of detail in the rest pose,
// round its joint's rest place (draw.ts).
import { GILT, MOTTLED, WEAVE } from '../mesh';
import type { Vec3 } from '../mesh';
import { pow } from '../shape/vec';
import {
  BELT,
  BRACER,
  COLOR,
  CUIRASS,
  EDGE,
  ELBOW,
  FAULD,
  GREAVE,
  KNEE,
  PAULDRON,
  ROSE,
  SCARF,
  SCROLL,
  TASSET,
} from './data';
import { relief, rowAt, steps } from './relief';
import type { Cell, Surface } from './relief';

export const RAD = Math.PI / 180;
export const GOLD: Cell = [0, COLOR.gold, GILT];
export const BLACK: Cell = [0, COLOR.plate, MOTTLED];
/** `n` cells close up, fewer farther off. */
export const few = (n: number, lod: number, least = 1): number =>
  Math.max(least, Math.round(n * (lod > 2 ? 1 : lod ? 0.6 : 0.34)));
/** `list`, less its middle lines far off. */
const within = (a: number, b: number, rim: [number, number], n: number, lod: number) => [
  ...(rim[0] ? [a] : []),
  ...steps(a + rim[0], b - rim[1], few(n, lod)),
  ...(rim[1] ? [b] : []),
];

/** A round plate over angles `turn` and heights `y`, gold along its foot and its two ends. */
const lame = (
  o: number[],
  at: (deg: number, y: number) => Vec3,
  core: Vec3,
  turn: readonly number[],
  y: readonly number[],
  /** The gold's width: at its foot (as `y`), its ends (degrees), its top. */
  [foot, side, top = 0]: readonly number[],
  [nu, nv]: number[],
  lod: number,
) => {
  const s = Math.sign(y[1] - y[0]);
  // Far off, the gold of its ends is under a pixel.
  const ends = lod ? side : 0;
  relief(o, {
    f: at,
    us: within(turn[0], turn[1], [ends, ends], nu, lod),
    vs: within(y[0], y[1], [s * top, s * foot], nv, lod),
    cell: (u, v) =>
      u < turn[0] + ends || u > turn[1] - ends || (y[1] - v) * s < foot || (v - y[0]) * s < top
        ? GOLD
        : BLACK,
    core,
    deep: EDGE,
  });
};

/** Where the breastplate is at the turn `deg` and the height `y`. */
const breast: Surface = (deg, y) => {
  const [across, ahead] = rowAt(CUIRASS.shape, y);
  const [s, c] = [Math.sin(deg * RAD), Math.cos(deg * RAD)];
  const keel = CUIRASS.keel * Math.max(0, 1 - Math.abs(deg) / 16);
  return [across * pow(s, 0.92), y, -ahead * pow(c, CUIRASS.square) - keel];
};
/** The same by the place across. */
const breastAt = (x: number, y: number, up: number): Vec3 => {
  const [across] = rowAt(CUIRASS.shape, y);
  const p = breast(Math.asin(pow(x / across, 1 / 0.92)) / RAD, y);
  return [p[0], p[1], p[2] - up];
};

/** A gold wire along `pts` on the breastplate, a ridge `SCROLL.w` each side, thin at its ends. */
const scroll = (o: number[], pts: readonly (readonly number[])[], lod: number) => {
  // Smooth through its places (Catmull-Rom).
  const spot = (t: number) => {
    const i = Math.min(pts.length - 2, Math.floor(t));
    const k = t - i;
    const p = [i - 1, i, i + 1, i + 2].map(n => pts[Math.min(pts.length - 1, Math.max(0, n))]);
    return [0, 1].map(
      d =>
        0.5 *
        (2 * p[1][d] +
          (p[2][d] - p[0][d]) * k +
          (2 * p[0][d] - 5 * p[1][d] + 4 * p[2][d] - p[3][d]) * k * k +
          (3 * p[1][d] - p[0][d] - 3 * p[2][d] + p[3][d]) * k * k * k),
    );
  };
  const end = pts.length - 1;
  relief(o, {
    f: (u, v) => {
      const [a, b, p] = [
        spot(Math.max(0, u - 0.02)),
        spot(Math.min(end - 1e-6, u + 0.02)),
        spot(u),
      ];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const w = SCROLL.w * v * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(0.97, 0.06 + u / end)));
      return breastAt(
        p[0] - ((b[1] - a[1]) / l) * w,
        p[1] + ((b[0] - a[0]) / l) * w,
        0.003 + SCROLL.up * (1 - Math.abs(v)),
      );
    },
    us: steps(0, end - 1e-6, few(8, lod, 3)),
    vs: [-1, 0, 1],
    cell: () => [0, COLOR.gold, GILT],
    core: [0, 1.3, 0],
    deep: 0,
  });
};

/** The breastplate, its scrolls and the two rosettes, on the chest. */
export const cuirass = (lod: number): number[] => {
  const o: number[] = [];
  const C = CUIRASS;
  const [top, foot] = [C.shape[0][0], C.shape[C.shape.length - 1][0]];
  lame(o, breast, [0, 1.3, 0], [-C.turn, C.turn], [top, foot], [C.rim, 6, C.rim], [8, 4], lod);
  const mirrored = SCROLL.side.map(([x, y]) => [-x, y]);
  for (const wire of [SCROLL.side, mirrored, SCROLL.middle]) {
    scroll(o, wire, lod);
  }
  for (const side of lod ? [-1, 1] : []) {
    relief(o, {
      f: (deg, r) => [
        side * ROSE.at[0] + r * Math.sin(deg * RAD),
        ROSE.at[1] + r * Math.cos(deg * RAD),
        ROSE.at[2] - 0.01 * (1 - (r / ROSE.r) ** 2),
      ],
      us: steps(0, 360, few(9, lod, 5)),
      vs: [0.0005, ROSE.r * 0.55, ROSE.r],
      cell: (_u, r) => (r > ROSE.r * 0.55 ? GOLD : BLACK),
      core: [side * ROSE.at[0], ROSE.at[1], 0],
      closed: true,
      deep: 0.02,
    });
  }
  return o;
};

/** The purple scarf rolled round his neck, on the chest: it closes the way under the helmet. */
export const scarf = (lod: number): number[] => {
  const o: number[] = [];
  const S = SCARF;
  relief(o, {
    f: (deg, t) => {
      const [s, c] = [Math.sin(deg * RAD), Math.cos(deg * RAD)];
      // Two rolls of cloth, wound a little askew.
      const fold = 1 + 0.16 * Math.cos(2 * t + deg * RAD) + 0.07 * Math.sin(5 * deg * RAD + t);
      const out = S.roll[0] * Math.cos(t) * fold;
      const y = S.y - S.dip * Math.max(0, c) ** 2 + S.roll[1] * Math.sin(t) * fold;
      return [(S.r[0] + out) * s, y, S.z - (S.r[1] + out + 0.018 * Math.max(0, c) ** 3) * c];
    },
    us: steps(0, 360, few(14, lod, 7)),
    vs: steps(-1.5, 2.3, few(4, lod, 2)),
    cell: (_u, t) => [0, t < -0.6 ? COLOR.lining : COLOR.purple, WEAVE],
    core: [0, S.y - 0.02, 0],
    closed: true,
    deep: 0,
  });
  return o;
};

/** The belt and its buckle, on the pelvis. */
export const belt = (lod: number): number[] => {
  const o: number[] = [];
  const B = BELT;
  const [low, high] = B.y;
  relief(o, {
    f: (deg, y) => [B.r[0] * Math.sin(deg * RAD), y, B.z - B.r[1] * Math.cos(deg * RAD)],
    us: steps(0, 360, few(18, lod, 8)),
    vs: [low, low + 0.01, high - 0.01, high],
    cell: (_u, y) => (y < low + 0.01 || y > high - 0.01 ? GOLD : [0, COLOR.leather, -1]),
    core: [0, 1.07, 0],
    closed: true,
    deep: 0,
  });
  const { r, rays, n, up } = B.buckle;
  // His master's sun: a round whose rim runs out in rays.
  relief(o, {
    f: (i, k) => {
      const far = k > 1 ? (i % 2 ? r : rays) : k * r;
      const [s, c] = [Math.sin((i * Math.PI) / n), Math.cos((i * Math.PI) / n)];
      return [
        far * s,
        (low + high) / 2 + far * c,
        B.z - B.r[1] - up * (k > 1 ? 0.3 : 1.3 - 0.3 * k),
      ];
    },
    us: steps(0, 2 * n, 2 * n),
    vs: [0.01, 1, 2],
    cell: () => GOLD,
    core: [0, 1.07, 0],
    closed: true,
    deep: lod ? 0.01 : 0,
  });
  return o;
};

/** A row of lames (FAULD, TASSET) round the line at `x`. */
const lames = (o: number[], F: typeof FAULD, x: number, nu: number, lod: number) => {
  for (const [top, foot, x0, x1, z0, z1] of F.lames) {
    lame(
      o,
      (deg, y) => {
        const k = (top - y) / (top - foot);
        const r = [x0 + (x1 - x0) * k, z0 + (z1 - z0) * k];
        return [x + r[0] * Math.sin(deg * RAD), y, -r[1] * Math.cos(deg * RAD)];
      },
      [x, top, 0],
      F.turn,
      [top, foot],
      [F.rim, 6],
      [nu, 1],
      lod,
    );
  }
};
/** The right hip's lames, on the pelvis; the right thigh's, on the thigh. */
export const fauld = (lod: number): number[] => {
  const o: number[] = [];
  lames(o, FAULD, 0, 5, lod);
  return o;
};
export const tasset = (lod: number): number[] => {
  const o: number[] = [];
  lames(o, TASSET, 0.1, 5, lod);
  return o;
};

/** A cop (KNEE, ELBOW): part of a round, a gold edge all round it, a beak in its middle. */
const cop = (C: typeof KNEE & { way?: number }, n: number, lod: number): number[] => {
  const o: number[] = [];
  const { at, r, way = 0, turn, tall, rim, beak } = C;
  lame(
    o,
    (deg, up) => {
      const [a, b] = [(way + deg) * RAD, up * RAD];
      const k = 1 + (beak / r[2]) * Math.max(0, 1 - Math.hypot(deg / 38, up / 30));
      return [
        at[0] + r[0] * k * Math.sin(a) * Math.cos(b),
        at[1] + r[1] * Math.sin(b),
        at[2] - r[2] * k * Math.cos(a) * Math.cos(b),
      ];
    },
    at as Vec3,
    [-turn, turn],
    [tall, -tall],
    [rim, rim, rim],
    [n, 3],
    lod,
  );
  return o;
};
export const knee = (lod: number): number[] => cop(KNEE, 4, lod);
export const elbow = (lod: number): number[] => cop(ELBOW, 3, lod);

/** The right shin's plate, on the shin. */
export const greave = (lod: number): number[] => {
  const o: number[] = [];
  const G = GREAVE;
  lame(
    o,
    (deg, y) => {
      const [x, z] = rowAt(G.shape, y);
      const keel = G.keel * Math.max(0, 1 - Math.abs(deg) / 24);
      return [G.x + x * Math.sin(deg * RAD), y, -(z + keel) * Math.cos(deg * RAD)];
    },
    [G.x, 0.28, 0],
    [-G.turn, G.turn],
    [G.shape[0][0], G.shape[G.shape.length - 1][0]],
    [G.rim, 8, G.rim],
    [6, 2],
    lod,
  );
  return o;
};

/** The right forearm's cuff, on the forearm. */
export const bracer = (lod: number): number[] => {
  const o: number[] = [];
  const B = BRACER;
  const [top, foot] = [B.shape[0][0], B.shape[B.shape.length - 1][0]];
  relief(o, {
    f: (deg, y) => {
      const [x, z] = rowAt(B.shape, y);
      return [B.x + x * Math.sin(deg * RAD), y, -z * Math.cos(deg * RAD)];
    },
    us: steps(0, 360, few(10, lod, 6)),
    vs: within(top, foot, [-B.rim, -B.rim], 1, lod),
    cell: (_u, y) => (y > top - B.rim || y < foot + B.rim ? GOLD : BLACK),
    core: [B.x, 1.04, 0],
    closed: true,
    deep: EDGE,
  });
  return o;
};

/** The lame `i` of the right pauldron, round the arm's joint, the spike on the first. */
export const pauldron = (i: number, lod: number): number[] => {
  const o: number[] = [];
  const { at, lames: L, rim, spike } = PAULDRON;
  const { r, tall, turn } = L[i];
  const on = (deg: number, up: number, k = 1): Vec3 => [
    at[0] + k * r[0] * Math.sin(deg * RAD) * Math.cos(up * RAD),
    at[1] + k * r[1] * Math.sin(up * RAD),
    at[2] - k * r[2] * Math.cos(deg * RAD) * Math.cos(up * RAD),
  ];
  lame(o, on, at as Vec3, turn, tall, rim, [i ? 6 : 8, i ? 1 : 4], lod);
  if (!i) {
    const [foot, tip] = [
      on(spike.turn, spike.tall),
      on(spike.turn, spike.tall, 1 + spike.long / r[1]),
    ];
    const way = tip.map((v, k) => (v - foot[k]) / spike.long);
    // Two ways across it.
    const l = Math.hypot(way[0], way[1]);
    const x = [way[1] / l, -way[0] / l, 0];
    const z = [
      way[1] * x[2] - way[2] * x[1],
      way[2] * x[0] - way[0] * x[2],
      way[0] * x[1] - way[1] * x[0],
    ];
    const long = [-0.1, 0.12, 0.2, 1];
    const wide = [1.35, 1.35, 0.85, 0.02];
    relief(o, {
      f: (deg, k) => {
        const n = long.indexOf(k);
        const w = spike.r * wide[n];
        const [s, c] = [w * Math.sin(deg * RAD), w * Math.cos(deg * RAD)];
        return foot.map((v, e) => v + way[e] * spike.long * k + x[e] * s + z[e] * c) as Vec3;
      },
      us: steps(0, 360, few(6, lod, 4)),
      vs: long,
      cell: () => [0, COLOR.gold, GILT],
      core: foot,
      closed: true,
      deep: 0,
    });
  }
  return o;
};
