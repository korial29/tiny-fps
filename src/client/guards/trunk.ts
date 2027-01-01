// The guards' plates on the chest and the pelvis (data/trunk.ts).
import { WOOL, WOOL_LINING, WOOL_SHADE } from '../mesh';
import type { Vec3 } from '../mesh';
import { pow } from '../shape/vec';
import { COLOR } from './data/look';
import { BELT, CLASP, CUIRASS, EMBLEM, RIB, SCARF } from './data/trunk';
import { BLACK, GOLD, RAD, boss, few, lame, ridge } from './plate';
import type { Make } from './plate';
import { relief, rowAt } from './relief';
import type { Cell } from './relief';
import { steps, through } from './way';
import { laid } from './wool';

const C = CUIRASS;
const HEART: Vec3 = [0, 1.3, 0];
const TOP = C.shape[0][0];

/** The chest's plates at the turn `deg` and the height `y`, `up` further out. */
const breast = (deg: number, y: number, up: number): Vec3 => {
  const [across, ahead] = rowAt(C.shape, y);
  const [s, c] = [Math.sin(deg * RAD), Math.cos(deg * RAD)];
  const keel = C.keel * Math.max(0, 1 - Math.abs(deg) / 16);
  const z = ahead * pow(c, C.square) * (c > 0 ? 1 : C.back);
  return [(across + up) * pow(s, 0.92), y, -z - keel - up * c];
};
/** The same by the place across. */
const breastAt = (x: number, y: number, up: number): Vec3 =>
  breast(Math.asin(pow(x / rowAt(C.shape, y)[0], 1 / 0.92)) / RAD, y, up);

/** How high the breastplate's arched foot is at the turn `deg`. */
const arch = (deg: number) => {
  const [middle, flank, over] = C.arch;
  return flank + (middle - flank) * Math.max(0, 1 - Math.abs(deg) / over) ** 1.1;
};

/** The breastplate and the plain plate under it, the emblem and the cape's two clasps, on the chest. */
export const cuirass: Make = (lod, look) => {
  const o: number[] = [];
  relief(o, {
    f: (deg, y) => breast(deg, y, C.under),
    us: steps(-180, 180, few(16, lod, 9)),
    vs: steps(TOP, C.waist[0], few(5, lod, 2)),
    cell: () => BLACK,
    core: HEART,
    closed: true,
    deep: 0,
  });
  const tall = TOP - C.arch[0];
  const rim = (C.rim[0] * look.rim) / tall;
  lame(
    o,
    (deg, t) => breast(deg, TOP + (arch(deg) - TOP) * t, C.up),
    HEART,
    [-C.turn, C.turn],
    [0, 1],
    [rim, C.rim[1] * look.rim, rim],
    [12, 4],
    lod,
  );
  const E = EMBLEM;
  const wires = [E.scroll, E.scroll.map(([x, y, w]) => [-x, y, w]), E.lily];
  for (const pts of lod ? wires : [E.lily]) {
    const spot = (t: number) => through(pts, t * (pts.length - 1 - 1e-6));
    const k = look.emblem;
    ridge(
      o,
      t => {
        const [x, y] = spot(t);
        return breastAt(x * k, E.y + (y - E.y) * k, C.up + 0.001);
      },
      ([x, y]) => [x * 0.6, y, 0],
      t => Math.max(0.001, spot(t)[2]) * k,
      E.up,
      few(pts === E.lily ? 8 : 12, lod, 4),
    );
  }
  for (const side of [-1, 1]) {
    const at = CLASP.at.map((v, i) => (i ? v : v * side)) as Vec3;
    const way = CLASP.look.map((v, i) => (i ? v : v * side)) as Vec3;
    const { r } = CLASP;
    boss(
      o,
      at,
      way,
      lod
        ? [
            [r * 0.42, 0.014, GOLD],
            [r * 0.7, 0.008, BLACK],
            [r, 0.011, GOLD],
          ]
        : [[r, 0.01, GOLD]],
      few(14, lod, 6),
      0.03,
    );
  }
  return o;
};

/** The band under it round his waist, on the spine: it bends with him between the chest's plates and the belt. */
export const waist: Make = (lod, look) => {
  const o: number[] = [];
  const up = 2 * C.under;
  relief(o, {
    f: (deg, y) => breast(deg, y, up),
    us: steps(-180, 180, few(16, lod, 9)),
    vs: steps(C.waist[1], C.waist[2], few(2, lod)),
    cell: () => BLACK,
    core: HEART,
    closed: true,
    deep: 0,
  });
  for (const side of look.rich ? [-1, 1] : []) {
    const { from, to, w } = RIB;
    const [turn, tall] = [to[0] - from[0], to[1] - from[1]];
    ridge(
      o,
      t => breast(side * (from[0] + turn * t), from[1] + tall * t, up),
      HEART,
      () => w,
      0.005,
      2,
    );
  }
  return o;
};

/** Its wool outside and inside, unshaded. */
const CLOTH: Cell = [0, COLOR.purple, WOOL + WOOL_SHADE];
const LINING: Cell = [0, COLOR.lining, WOOL_LINING + WOOL_SHADE];

/** The purple scarf in slack rolls round his neck, on the chest: it closes the way under the helmet. */
export const scarf: Make = lod => {
  const o: number[] = [];
  SCARF.rolls.forEach(([y0, R, r, dip], i) => {
    const middle = (deg: number): Vec3 => {
      const a = deg * RAD;
      const c = Math.max(0, Math.cos(a));
      const out = R + 0.004 * Math.sin(3 * a + i);
      return [
        out * Math.sin(a),
        y0 - dip * c * c + 0.005 * Math.sin(2 * a + 2 * i),
        SCARF.z - (out + SCARF.ahead * c * c) * Math.cos(a),
      ];
    };
    relief(o, {
      f: (deg, t) => {
        const [x, y, z] = middle(deg);
        const [s, c] = [Math.sin(deg * RAD), Math.cos(deg * RAD)];
        const out = r * Math.cos(t);
        return [x + out * s, y + r * Math.sin(t), z - out * c];
      },
      us: steps(-180, 180, few(16, lod, 8)),
      // Its outer half, and what is seen from over it.
      vs: steps(-1.5, 2.2, few(4, lod, 2)),
      cell: (_u, t) => (t < -0.6 ? LINING : CLOTH),
      // Round his neck and round the roll; no border, no foot.
      coat: (deg, t, rgb) => laid(rgb, R * deg * RAD, 1 + r * t, 1),
      core: [0, y0 - 0.02, 0],
      closed: true,
      deep: 0,
    });
  });
  return o;
};

/** The leather belt and its six-sided buckle, on the pelvis. */
export const belt: Make = lod => {
  const o: number[] = [];
  const B = BELT;
  relief(o, {
    f: (deg, y) => [B.r[0] * Math.sin(deg * RAD), y, B.z - B.r[1] * Math.cos(deg * RAD)],
    us: steps(0, 360, few(20, lod, 10)),
    vs: [...B.y],
    cell: () => [0, COLOR.leather, -1],
    core: [0, 1.07, 0],
    closed: true,
    deep: 0,
  });
  const { y, z, half } = B.buckle;
  const corner = [
    [0, 1],
    [1, 0.5],
    [1, -0.5],
    [0, -1],
    [-1, -0.5],
    [-1, 0.5],
  ];
  boss(
    o,
    [0, y, z],
    [0, 0, -1],
    [
      [0.36, 0.016, GOLD],
      [0.7, 0.006, BLACK],
      [1, 0.012, GOLD],
    ],
    6,
    0.025,
    i => corner[i % 6].map((v, k) => v * half[k]),
  );
  return o;
};
