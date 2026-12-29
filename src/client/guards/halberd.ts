// The guards' halberd (data/halberd.ts): its mesh round its own line, from the butt up, its blade out along +x; and
// where it is in the hand that holds it. Drawn for those state.ts gives one: nobody in a match yet (#1225, lot 3).
import { C0, FIST, S0 } from '../body/reach';
import { GILT, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { axis, mul, turn } from '../rig';
import type { Quat } from '../rig';
import { facets, section, skin, tube } from '../shape/sweep';
import type { Paint } from '../shape/sweep';
import { HALBERD, HOLDS } from './data/halberd';
import { COLOR } from './data/look';
import { RAD, few, through } from './plate';
import { steps } from './relief';

const [X, Y, Z]: Vec3[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
const paint = ([r, g, b]: readonly number[], layer: number) => [r, g, layer, b];
const gold: Paint = () => paint(COLOR.gold, GILT);

/** A round turned on the shaft's line by `rows` of [height, radius]. */
const turned = (o: number[], rows: readonly number[][], n: number) =>
  skin(
    o,
    rows.map(([y, r]) => section([0, y, 0], X, Z, r, r, n)),
    gold,
    true,
    true,
  );

/** A flat piece between two lines of places [out, up] (as many on each), `thick` each way at its middle and thin at its rims. */
const sheet = (
  o: number[],
  lines: readonly (readonly (readonly number[])[])[],
  thick: (i: number, j: number) => number,
  color: (i: number) => readonly number[],
) => {
  for (const s of [-1, 1]) {
    // Each strip on its own: the ground edge stays sharp against the flat.
    for (let i = 1; i < lines.length; i++) {
      const rows = [i - 1, i].map(k => lines[k].map(([x, y], j): Vec3 => [x, y, s * thick(k, j)]));
      skin(o, rows, () => paint(color(i), GILT), false, s < 0);
    }
  }
};

/** The halberd at level `lod`. */
export const halberd = (lod: number): number[] => {
  const o: number[] = [];
  const H = HALBERD;
  const n = few(10, lod, 5);
  const { from, to, r } = H.shaft;
  tube(
    o,
    [
      [0, from, 0],
      [0, to, 0],
    ],
    () => [r],
    n,
    () => paint(COLOR.wood, -1),
    X,
  );
  turned(
    o,
    H.butt.filter((_, i) => lod || i % 2 === 0),
    n,
  );
  turned(o, H.socket, n);
  const point = H.point.map(([y, a, b]): Vec3[] => [
    [a, y, 0],
    [0, y, b],
    [-a, y, 0],
    [0, y, -b],
  ]);
  facets(o, point, (_i, k) => paint(k % 2 ? COLOR.gold : COLOR.edge, GILT));
  // The blade: from its neck out to the inner side of the ground edge, then down to nothing on the edge itself.
  const m = few(8, lod, 4);
  const rim = steps(0, H.edge.length - 1 - 1e-6, m).map(t => through(H.edge, t));
  const neck = steps(0, 1, m).map(k => {
    const [x0, y0, x1, y1] = H.blade[0];
    return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k];
  });
  /** A line from the blade's foot to its top, by its row's two ends, bowed out as the edge is. */
  const lines = H.blade.map(([x0, y0, x1, y1], i) =>
    i
      ? rim.map(([x, y], j) => {
          const k = j / m;
          const w = (i / (H.blade.length - 1)) ** 1.5;
          const [a, b] = [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k];
          const q = [a + (x - H.ground - a) * w, b + (y - b) * w];
          return j === 0 || j === m ? [a, b] : q;
        })
      : neck,
  );
  const used = lod ? lines : [lines[0], lines[3], lines[5]];
  sheet(
    o,
    [...used, rim],
    (i, j) => (i === used.length || ((j === 0 || j === m) && i) ? 0.0008 : H.thick),
    i => (i === used.length ? COLOR.edge : COLOR.gold),
  );
  const [high, low] = H.hook;
  const middle = high.map(([x, y], i) => [(x + low[i][0]) / 2, (y + low[i][1]) / 2]);
  sheet(
    o,
    [low, middle, high],
    i => (i === 1 ? H.thick : 0.0008),
    () => COLOR.gold,
  );
  return o;
};

/** The shaft's way up and the side of the fingers across it, in the frame of a hand that wield() (body/wield.ts) laid on it. */
const UP: Vec3 = [0, -S0, -C0];

/** The halberd in a hand at `wrist` turned `q`, `sd` 1 for the right and -1 for the left, `grip` up from its butt and its blade `roll` round it: its butt's place and its turn. */
export const inFist = (
  sd: 1 | -1,
  wrist: Vec3,
  q: Quat,
  grip: number,
  roll = 0,
): [at: Vec3, q: Quat] => {
  const [reach, palm] = FIST;
  // From the shaft's own axes: up it to UP, its blade the way the fingers point, then round it.
  const lean = axis([1, 0, 0], -Math.acos(UP[1]));
  const local = mul(lean, axis([0, 1, 0], roll));
  const on = turn(q, [-sd * palm, -reach, 0]);
  const rot = mul(q, local);
  const up = unit(turn(rot, Y));
  return [wrist.map((v, i) => v + on[i] - up[i] * grip) as Vec3, rot];
};
/** The halberd in the left hand at `wrist` turned `q`, held as `hold` says (hold.ts). */
export const inHand = (hold: 1 | 2, wrist: Vec3, q: Quat): [at: Vec3, q: Quat] =>
  inFist(-1, wrist, q, HOLDS[hold].left, HOLDS[hold].turn * RAD);
