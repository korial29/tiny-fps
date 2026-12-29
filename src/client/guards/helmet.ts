// The guard's closed helmet (guards/data.ts HELM), on the head: the visor's half with its slit and its
// breaths, the dome over it, and the low gold crest from the brow to the nape.
import { GILT } from '../mesh';
import type { Vec3 } from '../mesh';
import { COLOR, HELM } from './data';
import { BLACK, GOLD, RAD, few } from './plates';
import { relief, rowAt, steps } from './relief';
import type { Cell } from './relief';

const TABLE = HELM.shape.map((row, i) => [...row, HELM.keel[i]]);
const CORE: Vec3 = [0, 1.67, 0];

/** The helmet's skin at the turn `deg` from the front and the height `y`. */
const shell = (deg: number, y: number): Vec3 => {
  const [x, ahead, behind, keel] = rowAt(TABLE, y);
  const [s, c] = [Math.sin(deg * RAD), Math.cos(deg * RAD)];
  return [x * s, y, c > 0 ? -ahead * c - keel * Math.max(0, 1 - Math.abs(deg) / 58) : -behind * c];
};

const SUNK: Cell = [-HELM.sunk, COLOR.dark, -1];

/** The turns of the visor's columns, less the breaths' far off. */
const columns = (lod: number): number[] => {
  const half = [
    HELM.nose,
    ...(lod ? HELM.breaths.flat() : [25]),
    54,
    ...HELM.end,
    ...(lod > 2 ? [98, 125, 152] : lod ? [104, 142] : [120]),
  ];
  return [-180, ...half.map(a => -a).reverse(), ...half, 180];
};

/** The helmet at level `lod`. */
export const helmet = (lod: number): number[] => {
  const o: number[] = [];
  const H = HELM;
  const foot = H.shape[0][0];
  const [low, high] = H.slit;
  const top = high + H.brow;
  relief(o, {
    f: shell,
    us: columns(lod),
    vs: [
      foot,
      foot + H.rim,
      H.breath[0],
      ...(lod ? [H.breath[1]] : []),
      low - H.frame,
      low,
      high,
      top,
    ],
    cell: (deg, y) => {
      const a = Math.abs(deg);
      if (y < foot + H.rim) {
        return GOLD;
      }
      if (y > low && y < high && a > H.nose && a < H.end[0]) {
        return SUNK;
      }
      if (a < H.nose || (a < H.end[1] && y > low - H.frame)) {
        return GOLD;
      }
      const breath = y > H.breath[0] && y < H.breath[1];
      return lod && breath && H.breaths.some(([p, q]) => a > p && a < q)
        ? [-0.006, COLOR.dark, -1]
        : BLACK;
    },
    core: CORE,
    closed: true,
    deep: 0.012,
  });
  relief(o, {
    f: shell,
    us: steps(-180, 180, few(16, lod, 7)),
    vs: [top, ...H.shape.map(r => r[0]).filter((y, i) => y > top + 0.01 && (lod || i % 2 === 0))],
    cell: () => BLACK,
    core: CORE,
    closed: true,
    deep: 0,
  });
  // The crest: along the middle line, over the top.
  const { from, to, high: up, w } = H.crest;
  const peak = H.shape[H.shape.length - 1][0];
  const line = (t: number): Vec3 => {
    // Up the front to the top at 0.5, down the back: even steps of turn, not of height.
    const front = t < 0.5;
    const k = Math.sin((front ? t : 1 - t) * Math.PI);
    const y = (front ? from : to) + (peak - (front ? from : to)) * k;
    return shell(front ? 0 : 180, Math.min(y, peak - 0.0005));
  };
  relief(o, {
    f: (t, v) => {
      const p = line(t);
      const d = [p[1] - 1.7, p[2]];
      const l = Math.hypot(...d) || 1;
      const h = (Math.abs(v) < 0.6 ? up : -0.004) * Math.min(1, 0.35 + 5 * Math.min(t, 1 - t));
      return [w * v, p[1] + (d[0] / l) * h, p[2] + (d[1] / l) * h];
    },
    us: steps(0, 1, few(14, lod, 5)),
    vs: lod ? [-1, -0.5, 0.5, 1] : [-1, 0, 1],
    cell: () => [0, COLOR.gold, GILT],
    core: CORE,
    deep: 0,
  });
  return o;
};
