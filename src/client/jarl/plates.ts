// The Jarl's armour (data/wear.ts; the user, 2027-01-01: "more technological, armour in metal"), fitted on his skin and his
// hull (wrap.ts): the breastplate and its keel, the lames of the belly and the back, the shoulders, the arms, the legs, the
// belt and its plates. Each piece is stiff, on one bone or hung between two. Then his kind's spots on his bare hide.
import { add, cross, mix, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J } from '../rig';
import { shell } from '../dictator/surface';
import { ease } from '../shape/ease';
import { along } from '../shape/vec';
import { bare, body, holdOf } from './body';
import { BLOOD, DARK, SPOT } from './data/paint';
import {
  APRON,
  BACK,
  BELT,
  BRACER,
  BREAST,
  COLLAR,
  CUISSE,
  ELBOW,
  GREAVE,
  KEEL,
  KNEE,
  LAME,
  LAMES,
  RAILS,
  RIDE,
  SABATON,
  SHOULDER,
  TASSET,
  THROAT,
  TRAP,
  WORK,
  YOKE,
} from './data/wear';
import { meet, wayOut } from './field';
import type { Net } from './field';
import { hull } from './hull';
import type { Hold, Tailor } from './skin';
import {
  ARM_FRAME,
  UPRIGHT,
  around,
  cellsOf,
  dice,
  downArm,
  lamp,
  mirrored,
  round,
  steel,
  upright,
} from './wrap';
import type { Sheet } from './wrap';

/** How proud a ridge `k` wide about the middle of a plate stands at `u`. */
const ridge = (u: number, k: number, h: number) => h * Math.max(0, 1 - Math.abs(u - 0.5) / k);
/** Out of the hull, and out of his body. */
export const offHull = (p: Vec3) => wayOut(hull, p, 0.01);
const offBody = (p: Vec3) => wayOut(body, p, 0.01);

/** The right side's piece and its mirror. */
const both = (t: Tailor, o: number[], r: number | Hold, l: number | Hold) => {
  const put = (v: number[], h: number | Hold) =>
    typeof h === 'number' ? t.solid(v, h) : t.hang(v, h);
  put(o, r);
  put(mirrored(o), l);
};

/** The breastplate, the keel and its lamp, the throat's plate, the back's, the lames under them. */
export const cuirass = (t: Tailor, lod: number) => {
  // Its foot follows the chest's own, higher at the flank.
  const breasts = [{ ...WORK.breast, cuts: WORK.scar }, WORK.breast].map(work =>
    steel(
      around(
        BREAST,
        () => 0,
        u => 0.05 * u * u,
      ),
      lod,
      {
        ...{ cells: BREAST[3], bevel: [0.032, 0.06], drop: 0.012, deep: 0.03, work },
      },
    ),
  );
  const yoke = steel(
    around(
      YOKE,
      () => 0,
      (u, v) => (v - 0.3) * -0.05 * u,
    ),
    lod,
    {
      ...{ cells: YOKE[3], bevel: [0.036, 0.065], drop: 0.014, deep: 0.03, work: WORK.yoke },
    },
  );
  const trap = steel(
    (u, v) => {
      const x = TRAP.x[0] + (TRAP.x[1] - TRAP.x[0]) * u;
      const z = TRAP.z[0] + (TRAP.z[1] - TRAP.z[0]) * v;
      return meet(hull, [x, 2.75, z], [0, -1, 0], TRAP.off, 1);
    },
    lod,
    {
      cells: [4, 5],
      bevel: [0.08, 0.07],
      drop: 0.012,
      deep: 0.03,
      out: [0, 1, 0],
      work: WORK.trap,
    },
  );
  const collar = steel(
    around(
      COLLAR,
      (_, v) => 0.014 * v,
      u => 0.025 * ease(u * 1.6),
    ),
    lod,
    { cells: COLLAR[3], bevel: [0.05, 0.14], deep: 0.018, lined: lod > 0 },
  );
  t.solid(breasts[0], J.CHEST);
  t.solid(mirrored(breasts[1]), J.CHEST);
  both(t, [...yoke, ...trap, ...collar], J.CHEST, J.CHEST);
  const keel = around(
    KEEL,
    (u, v) => ridge(u, 0.5, 0.012) - 0.012 * ease((0.25 - v) / 0.25),
    () => 0,
  );
  // Narrower at its foot: a wedge.
  const wedge: Sheet = (u, v) => keel(0.5 + (u - 0.5) * (0.55 + 0.45 * v), v);
  const o = steel(wedge, lod, { cells: KEEL[3], bevel: [0.1, 0.06], deep: 0.035 });
  for (const [u0, u1, v0, v1] of lod ? RAILS : []) {
    const rail: Sheet = (u, v) => {
      const p = wedge(u0 + (u1 - u0) * u, v0 + (v1 - v0) * v);
      return along(p, offHull(p), 0.011);
    };
    const long = v1 - v0 > 0.5;
    o.push(
      ...steel(rail, lod, {
        ...{
          cells: [1, long ? 6 : 1],
          bevel: [0.25, long ? 0.04 : 0.25],
          drop: 0.006,
          deep: 0.012,
        },
      }),
    );
  }
  lamp(o, k => wedge(0.5, 0.24 + 0.58 * k), offHull, 0.012, lod ? 3 : 1, lod);
  o.push(
    ...steel(
      around(
        THROAT,
        () => 0,
        u => 0.03 * (2 * u - 1) ** 2,
      ),
      lod,
      {
        ...{ cells: THROAT[3], bevel: [0.05, 0.16], deep: 0.03, lined: lod > 2 },
      },
    ),
    ...steel(around(BACK), lod, {
      cells: BACK[3],
      bevel: [0.03, 0.06],
      drop: 0.012,
      deep: 0.03,
      work: WORK.back,
    }),
  );
  t.solid(o, J.CHEST);
  for (const [y0, y1, off, [a, b], w] of LAMES) {
    for (const mid of [0, Math.PI]) {
      const f = around(
        [[mid - LAME.turn, mid + LAME.turn], [y0, y1], off],
        u => ridge(u, 0.5, 0.01),
        u => -LAME.drop * (1 - Math.abs(2 * u - 1)),
      );
      // Over the muscles, not in and out of them: the widest of it and its neighbours.
      const over: Sheet = (u, v) => {
        const p = f(u, v);
        const far = (q: Vec3) => Math.hypot(q[0], q[2] - 0.02);
        const k = [-0.06, 0.06].map(d => far(f(Math.min(1, Math.max(0, u + d)), v)));
        const s = (far(p) + Math.max(far(p), (k[0] + k[1]) / 2)) / 2 / far(p);
        return [p[0] * s, p[1], 0.02 + (p[2] - 0.02) * s];
      };
      const lame = steel(over, lod, {
        cells: LAME.cells,
        bevel: [0.03, 0.14],
        deep: 0.02,
        work: WORK.lame,
      });
      t.hang(lame, [a, b, w], [0, (y0 + y1) / 2, 0.02]);
    }
  }
};

/** A sheet of the right shoulder's lame `i`. */
export const shoulder = (i: number): Sheet => {
  const [y0, y1, off, half, flare] = SHOULDER[i];
  return round(
    downArm(y0, y1),
    ARM_FRAME,
    [Math.PI / 2 - half, Math.PI / 2 + half],
    off,
    (u, v) =>
      flare * (1 - v) ** 2 -
      (i === 2 ? 0.045 * ease((v - 0.55) / 0.45) : 0) +
      (i === 2 ? ridge(u, 0.16, 0.014) : 0),
    0.34,
  );
};
/** The three lames over each shoulder: they go half with the arm. His right one is lit. */
export const shoulders = (t: Tailor, lod: number) => {
  const o = SHOULDER.flatMap((_, i) =>
    steel(shoulder(i), lod, {
      ...{ cells: [i === 2 ? 14 : 11, i === 2 ? 5 : 2], bevel: [0.024, i === 2 ? 0.055 : 0.1] },
      ...{ drop: 0.013, deep: 0.014, lined: lod > 0, work: WORK.shoulder[i] },
    }),
  );
  const lit = [...o];
  for (const u of [0.3, 0.7]) {
    lamp(lit, k => shoulder(2)(u, 0.22 + 0.4 * k), offBody, 0.01, lod > 2 ? 4 : 2, lod);
  }
  t.hang(lit, [J.CHEST, J.ARM_R, RIDE]);
  t.hang(mirrored(o), [J.CHEST, J.ARM_L, RIDE]);
};

/** The elbows' cops, the bracers and the lamp down each. */
export const bracers = (t: Tailor, lod: number) => {
  const { y, at, turn, off } = ELBOW;
  const cop = round(
    downArm(y[0], y[1]),
    ARM_FRAME,
    [at - turn, at + turn],
    off,
    (u, v) => 0.02 * ease(1 - Math.hypot(u - 0.5, v - 0.5) / 0.5),
    0.3,
  );
  both(
    t,
    steel(cop, lod, {
      cells: [7, 4],
      bevel: [0.07, 0.1],
      deep: 0.012,
      lined: lod > 2,
      work: WORK.cop,
    }),
    [J.ARM_R, J.FOREARM_R, 0.5],
    [J.ARM_L, J.FOREARM_L, 0.5],
  );
  const { sleeve, plate } = BRACER;
  const under = round(
    downArm(sleeve[0], sleeve[1]),
    ARM_FRAME,
    [0, 2 * Math.PI],
    0.02,
    undefined,
    0.25,
  );
  const o = steel(under, lod, {
    cells: [16, 5],
    bevel: [0, 0.08],
    drop: 0.006,
    rgb: mix(DARK, [0.2, 0.2, 0.22], 0.3),
  });
  const over = round(
    downArm(plate[0], plate[1]),
    ARM_FRAME,
    [-0.25, Math.PI + 0.25],
    BRACER.off,
    (u, v) => 0.016 * ease((0.22 - v) / 0.22) + ridge(u, 0.2, 0.01),
    0.25,
  );
  o.push(
    ...steel(over, lod, { cells: [11, 6], bevel: [0.05, 0.06], drop: 0.012, work: WORK.bracer }),
  );
  lamp(o, k => over(0.5, 0.3 + 0.42 * k), offBody, 0.009, lod > 2 ? 3 : 1, lod);
  both(t, o, J.FOREARM_R, J.FOREARM_L);
};

/** The thighs' plates, the knees' cops, the greaves, the feet's. */
export const legs = (t: Tailor, lod: number) => {
  const thigh = round(
    upright(0.166, 0, CUISSE.y[0], CUISSE.y[1]),
    UPRIGHT,
    CUISSE.turns,
    CUISSE.off,
    u => ridge(u - 0.06, 0.3, 0.01),
  );
  both(
    t,
    steel(thigh, lod, { cells: [12, 6], bevel: [0.04, 0.05], drop: 0.012, work: WORK.cuisse }),
    J.THIGH_R,
    J.THIGH_L,
  );
  const shin = round(
    upright(0.166, 0.01, GREAVE.y[0], GREAVE.y[1]),
    UPRIGHT,
    [-GREAVE.turn, GREAVE.turn],
    GREAVE.off,
    (u, v) => ridge(u, 0.13, 0.022) * ease((1 - v) / 0.3),
    0.155,
  );
  both(
    t,
    steel(shin, lod, { cells: [16, 7], bevel: [0.03, 0.035], drop: 0.01, work: WORK.greave }),
    J.SHIN_R,
    J.SHIN_L,
  );
  const cop = round(
    upright(0.166, 0, KNEE.y[0], KNEE.y[1]),
    UPRIGHT,
    [-KNEE.turn, KNEE.turn],
    KNEE.off,
    (u, v) => -0.018 * ease((0.4 - v) / 0.4) + 0.024 * ease(1 - Math.hypot(u - 0.5, v - 0.5) / 0.5),
    0.155,
  );
  both(
    t,
    steel(cop, lod, {
      cells: [8, 5],
      bevel: [0.07, 0.09],
      deep: 0.012,
      lined: lod > 2,
      work: WORK.knee,
    }),
    [J.THIGH_R, J.SHIN_R, 0.5],
    [J.THIGH_L, J.SHIN_L, 0.5],
  );
  SABATON.forEach(([z0, z1, off], i) => {
    const f = round(
      v => [0.17, 0.022, z0 + (z1 - z0) * v],
      [
        [0, 1, 0],
        [1, 0, 0],
      ],
      [-1.35, 1.35],
      off,
      undefined,
      0.15,
    );
    both(
      t,
      steel(f, lod, {
        cells: [8, 3],
        bevel: [0.05, 0.08],
        out: [0, 1, 0],
        deep: 0.012,
        work: WORK.sabaton,
      }),
      i ? J.TOE_R : J.FOOT_R,
      i ? J.TOE_L : J.FOOT_L,
    );
  });
};

/** The belt, the plates hung from it all round and the cloth behind the middle two. */
export const belt = (t: Tailor, lod: number) => {
  const band = around([[0, 2 * Math.PI], BELT.y as [number, number], BELT.off]);
  t.solid(
    steel(band, lod, { cells: [26, 1], bevel: [0, 0.18], drop: 0.01, deep: 0.03, work: WORK.belt }),
    J.PELVIS,
  );
  /** A hanging strip: its middle's turn round him, half its width there and at its end, its ends' heights. */
  const strip = (a: number, w0: number, w1: number, top: number, low: number, flare: number) => {
    // Hung clear of the widest of the hip under it, not between the thighs.
    const d: Vec3 = [Math.sin(a), 0, -Math.cos(a)];
    const across: Vec3 = [Math.cos(a), 0, Math.sin(a)];
    const p = Array.from({ length: 6 }, (_, k): Vec3 =>
      meet(
        body,
        [d[0] * 0.62, top + ((low - top) * k) / 5, d[2] * 0.62],
        d.map(v => -v) as Vec3,
        0.012,
        0.62,
      ),
    ).reduce((q, r) => (Math.hypot(r[0], r[2]) > Math.hypot(q[0], q[2]) ? r : q));
    return (u: number, v: number): Vec3 => {
      const s = (u - 0.5) * 2 * (w0 + (w1 - w0) * v);
      const out = flare * v ** 0.8 - 1.1 * s * s;
      // Its foot comes to a blunt point.
      const y = top + (low - top) * v - 0.05 * v * v * (1 - Math.abs(2 * u - 1));
      return [p[0] + d[0] * out + across[0] * s, y, p[2] + d[2] * out + across[2] * s];
    };
  };
  const { n, from, to, wide, long, top } = TASSET;
  for (const s of [1, -1]) {
    for (let i = 0; i < n; i++) {
      const a = from + ((to - from) * i) / (n - 1);
      const f = strip(
        s * a,
        wide[0],
        wide[1],
        top,
        top - long * (i ? 1 : 1.25),
        0.03 + 0.016 * (i % 2),
      );
      const p = steel(f, lod, {
        ...{ cells: [4, 3], bevel: [0.1, 0.06], deep: 0.01, lined: lod > 0, work: WORK.tasset },
        out: [Math.sin(s * a), 0, -Math.cos(a)],
      });
      // It swings about its root on the belt with the thigh that lifts it, less behind him.
      const thigh = s > 0 ? J.THIGH_R : J.THIGH_L;
      t.hang(p, [J.PELVIS, thigh, 0.85 * ease((2.75 - a) / 0.9)], f(0.5, 0), 0);
    }
  }
  const cloth = strip(0, APRON.w[0], APRON.w[1], APRON.y[0], APRON.y[1], 0.012);
  const red = (u: number, v: number): [Vec3, number] => [
    mix(BLOOD, [0.02, 0.01, 0.01], v > 0.9 ? 0.6 : 0.4 * (0.5 + 0.5 * Math.sin(u * 22))),
    -1,
  ];
  const o: number[] = [];
  shell(o, cloth, cellsOf(6, lod), cellsOf(6, lod), 0.006, red, red, red, false);
  t.solid(o, J.PELVIS);
};

/** The spots over the skin of `m` where it is bare. */
export const spots = (t: Tailor, m: Net, lod: number) => {
  for (let i = 0; lod && i < m.p.length; i += 2) {
    const [p, n] = [m.p[i], m.n[i]];
    if (p[1] > 2.25 || !bare(p)) {
      continue;
    }
    const chance = 0.1 * ease(0.35 + n[2] + 0.9 * Math.abs(n[0]));
    if (dice(i, 1) > chance * (lod > 2 ? 1 : 2)) {
      continue;
    }
    const side = unit(cross(n, Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    const up = cross(n, side);
    const r = 0.006 + 0.012 * dice(i, 2) ** 2;
    const at = (k: number): Vec3 => {
      const a = (k * Math.PI) / 3;
      const q = add(
        p,
        [0, 1, 2].map(
          c => n[c] * 0.012 + r * (side[c] * Math.cos(a) + up[c] * Math.sin(a) * 1.25),
        ) as Vec3,
      );
      return meet(body, q, n.map(v => -v) as Vec3, 0.0025, 0.03);
    };
    const o: number[] = [];
    for (let k = 1; k < 5; k++) {
      for (const q of [at(0), at(k), at(k + 1)]) {
        o.push(...q, ...n, SPOT[0], SPOT[1], -1, SPOT[2]);
      }
    }
    t.solid(o, holdOf(p));
    t.solid(mirrored(o), holdOf([-p[0], p[1], p[2]]));
  }
};
