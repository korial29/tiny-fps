// The guard's closed helmet (data/trunk.ts HELM), on the head: the visor standing proud of the shell with its
// slit and its breaths, the dome over it, and the gold crest from the brow to the nape.
import { GILT } from '../mesh';
import type { Vec3 } from '../mesh';
import { COLOR } from './data/look';
import { HELM } from './data/trunk';
import { BLACK, GOLD, RAD, boss, few } from './plate';
import type { Make } from './plate';
import { relief, rowAt, steps } from './relief';
import type { Cell } from './relief';

const H = HELM;
const TABLE = H.shape.map((row, i) => [...row, H.keel[i]]);
const CORE: Vec3 = [0, 1.67, 0];
const [FOOT, PEAK] = [H.shape[0][0], H.shape[H.shape.length - 1][0]];
const [LOW, HIGH] = H.slit;
const TOP = HIGH + H.brow;
/** Where the slit's slant has died out over it. */
const LEVEL = 1.79;

/** The helmet's skin at the turn `deg` from the front and the height `y`. */
const shell = (deg: number, y: number): Vec3 => {
  const [x, ahead, behind, keel] = rowAt(TABLE, y);
  const [s, c] = [Math.sin(deg * RAD), Math.cos(deg * RAD)];
  return [x * s, y, c > 0 ? -ahead * c - keel * Math.max(0, 1 - Math.abs(deg) / 58) : -behind * c];
};
/** The same, its lines slanting with the slit: up from the nose to the visor's end, level again at the nape. */
const slanted = (deg: number, y: number): Vec3 => {
  const a = Math.abs(deg);
  const turn = Math.min(a / H.end[1], (180 - a) / (180 - H.end[1]));
  const tall = y < LOW ? (y - FOOT) / (LOW - FOOT) : Math.min(1, (LEVEL - y) / (LEVEL - HIGH));
  return shell(deg, y + H.rise * turn * Math.max(0, tall));
};

const on = ([, rgb, layer]: Cell, up: number): Cell => [up, rgb, layer];
const SUNK: Cell = [H.proud - H.sunk, COLOR.dark, -1];
const BREATH: Cell = [H.proud - 0.006, COLOR.dark, -1];

/** The turns of the visor's columns, less the breaths' far off. */
const columns = (lod: number): number[] => {
  const half = [
    H.nose,
    ...(lod ? H.breaths.flat() : [25]),
    ...H.end,
    ...(lod > 2 ? [96, 124, 152] : lod ? [104, 142] : [120]),
  ];
  return [-180, ...half.map(a => -a).reverse(), ...half, 180];
};

/** The helmet at level `lod`. */
export const helmet: Make = (lod, look) => {
  const o: number[] = [];
  const rim = H.rim * look.rim;
  relief(o, {
    f: slanted,
    us: columns(lod),
    vs: [
      FOOT,
      FOOT + rim,
      H.breath[0],
      ...(lod ? [H.breath[1]] : []),
      LOW - H.frame,
      LOW,
      HIGH,
      TOP,
    ],
    cell: (deg, y) => {
      const a = Math.abs(deg);
      if (a > H.end[1]) {
        return y < FOOT + rim ? GOLD : BLACK;
      }
      if (y > LOW && y < HIGH && a > H.nose && a < H.end[0]) {
        return SUNK;
      }
      if (y < FOOT + rim || a < H.nose || a > H.end[0] || y > LOW - H.frame) {
        return on(GOLD, H.proud + (a < H.nose ? 0.003 : 0));
      }
      const breath = y > H.breath[0] && y < H.breath[1];
      return lod && breath && H.breaths.some(([p, q]) => a > p && a < q)
        ? BREATH
        : on(BLACK, H.proud);
    },
    core: CORE,
    closed: true,
    deep: 0.012,
  });
  relief(o, {
    f: slanted,
    us: lod ? columns(1).filter(a => Math.abs(a) !== H.end[0]) : columns(0),
    vs: [TOP, ...H.shape.map(r => r[0]).filter((y, i) => y > TOP + 0.01 && (lod || i % 2 === 0))],
    cell: () => BLACK,
    core: CORE,
    closed: true,
    deep: 0,
  });
  // The crest: along the middle line, over the top, thicker at its foot.
  const { from, to } = H.crest;
  const { high, w, swell } = look.crest;
  relief(o, {
    f: (t, v) => {
      // Up the front to the top at 0.5, down the back: even steps of turn, not of height.
      const front = t < 0.5;
      const y0 = front ? from : to;
      const y = y0 + (PEAK - y0) * Math.sin((front ? t : 1 - t) * Math.PI);
      const p = shell(front ? 0 : 180, Math.min(y, PEAK - 0.0005));
      const d = [p[1] - 1.7, p[2]];
      const l = Math.hypot(...d) || 1;
      const end = Math.min(t, 1 - t);
      const k = Math.min(1, swell ? 0.16 + 2.4 * end ** 0.9 : 0.3 + 4.2 * end);
      const a = Math.abs(v);
      const h = a > 0.9 ? -0.006 : high * k * (a > 0.4 ? 0.8 : 1);
      return [w * v, p[1] + (d[0] / l) * h, p[2] + (d[1] / l) * h];
    },
    us: steps(0, 1, few(16, lod, 7)),
    vs: lod > 2 ? [-1, -0.75, 0, 0.75, 1] : [-1, -0.75, 0.75, 1],
    cell: () => [0, COLOR.gold, GILT],
    core: CORE,
    deep: 0,
  });
  const { y, z, r, up } = H.pivot;
  for (const side of lod ? [-1, 1] : []) {
    const cell = look.rich ? GOLD : BLACK;
    boss(o, [side * up, y, z], [side, 0, 0], [[r, 0, cell]], few(10, lod, 6), 0.012);
  }
  return o;
};
