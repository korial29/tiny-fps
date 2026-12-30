// The guard's closed helmet (data/helm.ts), on the head: one skin over its ribs, a beak ahead, the slit and the strip under
// it sunk in and edged in gold, the cheeks hollow behind and cut with a grille each, the nape flared; and the low gold crest from the brow over to the nape.
import { SCARRED, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { COLOR } from './data/look';
import { HELM } from './data/helm';
import { BLACK, GOLD, RAD, through } from './plate';
import type { Make } from './plate';
import { relief, steps } from './relief';
import type { Cell } from './relief';

const H = HELM;
const CORE: Vec3 = [0, 1.67, 0];
const TURNS = H.ribs.map(r => r[0]);
const RIBS = H.ribs.map(([deg, rows]) =>
  rows.map(([r, y], i) => [
    (r * Math.sin(deg * RAD)) / 1000,
    y,
    (H.back[i] - r * Math.cos(deg * RAD)) / 1000,
  ]),
);
// Past the nape the rib before it, in a mirror: round there, and a keel ahead.
RIBS.push(RIBS[RIBS.length - 2].map(([x, y, z]) => [-x, y, z]));
const TOP = RIBS[0].length - 1;

/** The helmet's skin at the turn `deg` from the front and the row `v`: round from rib to rib, straight from row to row. */
const shell = (deg: number, v: number): Vec3 => {
  const a = Math.abs(deg);
  const i = Math.min(TURNS.length - 2, TURNS.filter(d => d <= a).length - 1);
  const t = i + (a - TURNS[i]) / (TURNS[i + 1] - TURNS[i]);
  const j = Math.min(TOP - 1, Math.floor(v));
  const [p, q] = [j, j + 1].map(n =>
    through(
      RIBS.map(rib => rib[n]),
      t,
    ),
  );
  const [x, y, z] = p.map((c, d) => c + (q[d] - c) * (v - j));
  return [deg < 0 ? -x : x, y, z];
};

const SUNK: Cell = [-H.sunk, COLOR.dark, -1];

/** The helmet at level `lod`. */
export const helmet: Make = (lod, look) => {
  const o: number[] = [];
  const level = Math.min(lod, 2);
  const inner = H.strip + H.edge * look.rim;
  const [slit, frame] = H.end;
  const [low, high] = H.frame;
  const rim = H.rim * look.rim;
  const { slots, bright } = H.grille;
  const bar: Cell = [0, COLOR.plate.map(c => c * bright), SCARRED];
  const [g0, g1] = H.grille.turns;
  const [r0, r1] = H.grille.rows;
  const half = [H.strip, inner, slit, frame, ...H.turns[level]].sort((a, b) => a - b);
  relief(o, {
    f: shell,
    us: [-180, ...half.map(a => -a).reverse(), ...half, 180],
    vs: [0, rim, low, 4, 5, high, TOP, ...H.rows[level]].sort((a, b) => a - b),
    cell: (deg, v) => {
      const a = Math.abs(deg);
      if (level && a > g0 && a < g1 && v > r0 && v < r1) {
        return undefined;
      }
      if (a < H.strip ? v < 5 : a < slit && v > 4 && v < 5) {
        return SUNK;
      }
      return v < rim || (v < high && (a < inner || (v > low && a < frame))) ? GOLD : BLACK;
    },
    core: CORE,
    closed: true,
    deep: 0.012,
  });
  for (const side of level ? [-1, 1] : []) {
    relief(o, {
      f: (a, v) => shell(side * a, v),
      us: [g0, ...slots.flat(), g1],
      vs: [r0, 2, r1],
      cell: a => (slots.some(([p, q]) => a > p && a < q) ? SUNK : bar),
      core: CORE,
      deep: 0,
    });
  }
  const { from, to, steps: n } = H.crest;
  const { high: tall, w } = look.crest;
  relief(o, {
    f: (t, v) => {
      // Up the front to the crown, down the back.
      const front = t < 0.5;
      const row = front ? from + (TOP - from) * 2 * t : to + (TOP - to) * 2 * (1 - t);
      const p = shell(front ? 0 : 180, row);
      const out = unit([0, p[1] - 1.7, p[2]]);
      const h = v ? -0.012 : tall * Math.min(1, 0.2 + 5 * Math.min(t, 1 - t));
      return [w * v, p[1] + out[1] * h, p[2] + out[2] * h];
    },
    us: steps(0, 1, n[level]),
    vs: [-1, 0, 1],
    cell: () => GOLD,
    core: CORE,
    deep: 0,
  });
  return o;
};
