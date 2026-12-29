// The guards' plates on the legs, the arms and the shoulders (data/limbs.ts): the right side's (draw.ts mirrors them).
import { GILT, cross, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { along } from '../shape/vec';
import {
  BRACER,
  CUISSE,
  ELBOW,
  FAULD,
  GAUNTLET,
  GREAVE,
  KNEE,
  PAULDRON,
  RIDGE,
  SABATON,
  TASSET,
} from './data/limbs';
import { COLOR, EDGE } from './data/look';
import type { Look } from './data/look';
import { BLACK, DARK, GOLD, RAD, few, lame, ridge, round, within } from './plate';
import type { Make } from './plate';
import { relief, rowAt, steps } from './relief';

/** A row of lames (FAULD, TASSET) round the line at `x`, each foot dipping to a point. */
const lames = (o: number[], F: typeof FAULD, x: number, look: Look, lod: number) => {
  const [from, to] = F.turn;
  for (const [top, foot, x0, x1, z0, z1] of F.lames) {
    const at = (deg: number, y: number) => {
      const k = (top - y) / (top - foot);
      const u = (deg - from) / (to - from);
      const dip = F.dip * k * Math.max(0, 1 - Math.abs(u - 0.38) / 0.38);
      return round(x, x0 + (x1 - x0) * k, z0 + (z1 - z0) * k, deg, y - dip);
    };
    const rim = F.rim.map(r => r * look.rim);
    lame(o, at, [x, top, 0], F.turn, [top, foot], rim, [6, 1], lod);
  }
};
/** The right hip's lames, on the pelvis. */
export const fauld: Make = (lod, look) => {
  const o: number[] = [];
  lames(o, FAULD, 0, look, lod);
  return o;
};
/** The right thigh's lame and the plate under it, on the thigh. */
export const tasset: Make = (lod, look) => {
  const o: number[] = [];
  lames(o, TASSET, 0.1, look, lod);
  const { x, shape, turn, rise, rim } = CUISSE;
  const [top, foot] = [shape[0][0], shape[shape.length - 1][0]];
  lame(
    o,
    (deg, y) => {
      const [a, b] = rowAt(shape, y);
      const k = Math.max(0, (top - y) / (top - foot) - 0.4) / 0.6;
      return round(x, a, b, deg, y + rise * k * Math.max(0, 1 - Math.abs(deg) / 60));
    },
    [x, 0.7, 0],
    [-turn, turn],
    [top, foot],
    rim.map(r => r * look.rim),
    [8, 2],
    lod,
  );
  return o;
};

/** The knee's shield, on the shin and half the thigh's turn. */
export const knee: Make = (lod, look) => {
  const o: number[] = [];
  const { at, tall, wide, ridge: far, flank } = KNEE;
  const [side, end] = KNEE.rim.map(r => r * look.rim);
  const f = (a: number, v: number): Vec3 => {
    const h = Math.abs(a);
    const y = v * tall * (1 - (v > 0 ? 0.42 : 0.3) * h ** 1.3);
    const back = 0.055 * (Math.max(0, h - 0.55) / 0.45) ** 1.5;
    const out = (far - (far - flank) * h ** 1.15 - back) * (1 - 0.1 * v * v);
    return [at[0] + Math.sign(a) * wide * Math.min(1, h / 0.8), at[1] + y, at[2] - out];
  };
  // Two faces, each smooth on its own: the ridge between them stays sharp.
  for (const s of [-1, 1]) {
    const us = [0, ...(lod ? [0.45] : []), 1 - side, 1].map(u => u * s);
    relief(o, {
      f,
      us,
      vs: within(1, -1, [-end, -end], 2, lod),
      cell: (a, v) => (Math.abs(a) > 1 - side || Math.abs(v) > 1 - end ? GOLD : BLACK),
      core: at as Vec3,
      deep: EDGE,
    });
  }
  return o;
};

/** The elbow's cop, on the forearm and half the upper arm's turn. */
export const elbow: Make = (lod, look) => {
  const o: number[] = [];
  const { at, r, way, turn, tall, beak } = ELBOW;
  const rim = ELBOW.rim * look.rim;
  lame(
    o,
    (deg, u) => {
      const a = (way + deg) * RAD;
      const up = u * (1 - 0.55 * (Math.abs(deg) / turn)) * RAD;
      const k = 1 + beak * Math.max(0, 1 - Math.abs(deg) / 42) * Math.max(0, 1 - (u / 72) ** 2);
      return [
        at[0] + r[0] * k * Math.sin(a) * Math.cos(up),
        at[1] + r[1] * Math.sin(up),
        at[2] - r[2] * k * Math.cos(a) * Math.cos(up),
      ];
    },
    at as Vec3,
    [-turn, turn],
    [tall, -tall],
    [rim, rim * 0.8, rim],
    [6, 2],
    lod,
  );
  return o;
};

/** The right shin's plate, on the shin: its foot runs down to a point over the instep. */
export const greave: Make = (lod, look) => {
  const o: number[] = [];
  const G = GREAVE;
  const top = G.shape[0][0];
  const [sides, down, over] = G.foot;
  const f = (deg: number, t: number): Vec3 => {
    const y = top + (sides - down * Math.max(0, 1 - Math.abs(deg) / over) - top) * t;
    const [x, z] = rowAt(G.shape, y);
    const keel = G.keel * Math.max(0, 1 - Math.abs(deg) / 24);
    const p = round(G.x, x, z + keel, deg, y);
    return [
      p[0],
      y,
      p[2] - G.over * (Math.max(0, t - 0.8) / 0.2) * Math.max(0, Math.cos(deg * RAD)),
    ];
  };
  const rim = (G.rim[0] * look.rim) / (top - sides);
  const core: Vec3 = [G.x, 0.28, 0];
  lame(o, f, core, [-G.turn, G.turn], [0, 1], [rim, G.rim[1] * look.rim, rim], [10, 3], lod);
  if (look.rich) {
    ridge(
      o,
      t => f(0, 0.04 + 0.92 * t),
      ([x, y]) => [x, y, 0],
      () => RIDGE.w,
      RIDGE.up,
      few(4, lod),
    );
  }
  return o;
};

/** The shoe's plate at the turn `deg` over the foot, `z` from the heel to the toe. */
const shoe = (deg: number, z: number, up = 0): Vec3 => {
  const S = SABATON;
  const [x, h] = rowAt(S.shape, z);
  const s = Math.sin(deg * RAD);
  return [S.x + (x + up) * s, S.y + (h + up) * (1 - Math.abs(s) ** S.flat), z];
};
/** Its part from the row `i` to the row `j`, and the seams `n`. */
const sole =
  (i: number, j: number, n: readonly number[]): Make =>
  lod => {
    const o: number[] = [];
    const S = SABATON;
    const rows = S.shape.slice(i, j).map(r => r[0]);
    relief(o, {
      f: shoe,
      us: steps(-90, 90, few(10, lod, 4)),
      vs: lod > 2 ? rows : rows.filter((_, k) => k % 2 === 0 || k === rows.length - 1),
      cell: () => BLACK,
      core: [S.x, 0.01, rows[rows.length >> 1]],
      deep: 0,
    });
    for (const k of lod > 2 ? n : []) {
      ridge(
        o,
        t => {
          const deg = -86 + 172 * t;
          return shoe(deg, S.seams[k] + S.seam.back * Math.abs(Math.sin(deg * RAD)), 0.001);
        },
        ([, , z]) => [S.x, 0, z],
        () => S.seam.w,
        0.0015,
        8,
        DARK,
      );
    }
    return o;
  };
/** The shoe: its back on the foot, its point on the toes, one under the other. */
export const heel: Make = sole(0, SABATON.toe + 2, [0, 1]);
export const toe: Make = sole(SABATON.toe, SABATON.shape.length, [2]);

/** The right forearm's cuff, on the forearm. */
export const bracer: Make = (lod, look) => {
  const o: number[] = [];
  const B = BRACER;
  const [top, foot] = [B.shape[0][0], B.shape[B.shape.length - 1][0]];
  const rim = B.rim * look.rim;
  const f = (deg: number, y: number) => {
    const [x, z] = rowAt(B.shape, y);
    return round(B.x, x, z, deg, y);
  };
  relief(o, {
    f,
    us: steps(0, 360, few(12, lod, 6)),
    vs: within(top, foot, [-rim, -rim], 2, lod),
    cell: (_u, y) => (y > top - rim || y < foot + rim ? GOLD : BLACK),
    core: [B.x, 1.04, 0],
    closed: true,
    deep: EDGE,
  });
  if (look.rich) {
    const at = (t: number) => f(90, top - 0.01 - (top - foot - 0.02) * t);
    ridge(
      o,
      at,
      ([, y]) => [B.x, y, 0],
      () => RIDGE.w,
      RIDGE.up,
      few(3, lod),
    );
  }
  return o;
};

/** The plate on the back of the right hand, on the hand. */
export const gauntlet: Make = lod => {
  const o: number[] = [];
  const { x, y, half, out, round: fall } = GAUNTLET;
  relief(o, {
    f: (v, h) => [x + out - fall * v * v, h, half * v],
    us: steps(-1, 1, few(4, lod, 2)),
    vs: steps(y[0], y[1], few(2, lod)),
    cell: () => BLACK,
    core: [x - 0.1, 0.88, 0],
    deep: 0.008,
  });
  return o;
};

const P = PAULDRON;
const dome = (deg: number, up: number, k = 1): Vec3 => [
  P.at[0] + k * P.r[0] * Math.sin(deg * RAD) * Math.cos(up * RAD),
  P.at[1] + k * P.r[1] * Math.sin(up * RAD),
  P.at[2] - k * P.r[2] * Math.cos(deg * RAD) * Math.cos(up * RAD),
];
const JOINT = P.at as Vec3;

/** The right pauldron's dome, its collar and its spike. */
export const pauldron: Make = (lod, look) => {
  const o: number[] = [];
  lame(o, dome, JOINT, P.turn, P.tall, [P.rim * look.rim, 0], [10, 3], lod);
  // The collar: its outer face, its lip, its inner face.
  const { x, r, turn, thick, gold } = P.collar;
  const lip = lod ? [0, 1 - gold, 1] : [0, 1];
  relief(o, {
    f: (deg, v) => {
      const k = v <= 1 ? v : 3 - v;
      const c = Math.cos(deg * RAD);
      const l = r[0] + (r[1] + P.collar.rich * (look.rim - 1) - r[0]) * k * (0.45 + 0.55 * c * c);
      const w = v <= 1 ? thick / 2 : -thick / 2;
      return [x - 0.012 * k + w, P.at[1] + l * c, P.at[2] + l * Math.sin(deg * RAD)];
    },
    us: steps(turn[0], turn[1], few(14, lod, 7)),
    vs: [...lip, ...lip.map(v => 3 - v).reverse()],
    cell: (_u, v) => (!lod || (v > 1 - gold && v < 2 + gold) ? GOLD : BLACK),
    core: JOINT,
    deep: 0,
  });
  if (look.rich) {
    const { w, up } = RIDGE;
    ridge(
      o,
      t => dome(-8 + 196 * t, 26, 1.004),
      JOINT,
      () => w,
      up,
      few(10, lod),
    );
  }
  const S = P.spike;
  const foot = dome(S.turn, S.tall);
  const way = unit(dome(S.turn, S.tall + S.lean, 1.7).map((v, k) => v - foot[k]) as Vec3);
  const a = unit(cross(way, [0, 0, 1]));
  const b = cross(way, a);
  // Its flange, then the point.
  const long = [-0.1, 0.1, 0.13, 0.5, 1];
  const wide = [1.25, 1.25, 0.9, 0.52, 0.03];
  relief(o, {
    f: (deg, k) => {
      const w = S.r * wide[long.indexOf(k)];
      const p = along(foot, way, S.long * k);
      return along(along(p, a, w * Math.sin(deg * RAD)), b, w * Math.cos(deg * RAD));
    },
    us: steps(0, 360, few(8, lod, 4)),
    vs: long,
    cell: () => [0, COLOR.gold, GILT],
    core: foot,
    closed: true,
    deep: 0,
  });
  return o;
};

/** The lame `i` under it, round the upper arm. */
export const lameOf =
  (i: number): Make =>
  (lod, look) => {
    const o: number[] = [];
    const [top, foot, x0, x1, z0, z1] = P.lames[i];
    const f = (deg: number, y: number): Vec3 => {
      const k = (top - y) / (top - foot);
      const p = round(P.line, x0 + (x1 - x0) * k, z0 + (z1 - z0) * k, deg, y);
      return [p[0], y, p[2] + P.at[2]];
    };
    const rim = P.edge.map(r => r * look.rim);
    lame(o, f, [P.line, top, 0], P.round, [top, foot], rim, [7, 1], lod);
    return o;
  };
