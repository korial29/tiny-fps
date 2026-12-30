// The guards' halberd (data/halberd.ts): its mesh round its own line, from the butt up, its blade out along +x, steel and lit seams, its blades of energy apart (laser/); and
// where it is in the hand that holds it. Drawn for those state.ts gives one: nobody in a match yet (#1225, lot 3).
import { C0, FIST, S0 } from '../body/reach';
import { GILT, SHINE, STRIDE, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { axis, mul, turn } from '../rig';
import type { Quat } from '../rig';
import { against, vertex } from '../shape/emit';
import { facets, section, skin, tube } from '../shape/sweep';
import type { Paint } from '../shape/sweep';
import { HALBERD, HOLDS, STUFF } from './data/halberd';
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
const steel: Paint = () => paint(STUFF.steel, SHINE);
/** The axe's body, red by its lip with the light of its edge. */
const lit: Paint = p => paint(p[0] > 0.06 ? STUFF.lit : STUFF.steel, SHINE);

/** A round turned on the shaft's line by `rows` of [height, radius]. */
const turned = (o: number[], rows: readonly number[][], n: number, of = gold) =>
  skin(
    o,
    rows.map(([y, r]) => section([0, y, 0], X, Z, r, r, n)),
    of,
    true,
    true,
  );

export type Line = readonly (readonly number[])[];

/** A flat piece between lines of places [out, up] (as many on each), `thick` each way on each line, both its sides painted `of`. */
const sheet = (o: number[], lines: readonly Line[], thick: readonly number[], of: Paint) => {
  for (const s of [-1, 1]) {
    // Each strip on its own: the edges between them stay sharp.
    for (let i = 1; i < lines.length; i++) {
      const rows = [i - 1, i].map(k => lines[k].map(([x, y]): Vec3 => [x, y, s * thick[k]]));
      skin(o, rows, of, false, s < 0);
    }
  }
};

/** Energy between the lines `rows`, each in its own colour, facing `way` from the middle of a face: unlit, so its normals say nothing. */
const energy = (
  o: number[],
  rows: readonly (readonly Vec3[])[],
  colors: readonly (readonly number[])[],
  way: (p: Vec3) => Vec3,
) => {
  for (let i = 1; i < rows.length; i++) {
    for (let j = 1; j < rows[i].length; j++) {
      const q = [rows[i - 1][j - 1], rows[i - 1][j], rows[i][j], rows[i][j - 1]];
      const rgb = [i - 1, i - 1, i, i].map(k => colors[k] as number[]);
      const n = unit(way([0, 1, 2].map(d => q.reduce((sum, p) => sum + p[d] / 4, 0)) as Vec3));
      for (const [a, b, c] of [
        [0, 1, 2],
        [0, 2, 3],
      ]) {
        for (const k of against(q[a], q[b], q[c], n) ? [a, c, b] : [a, b, c]) {
          vertex(o, q[k], n, rgb[k], -2);
        }
      }
    }
  }
};
/** A flat blade of it, both its sides: lines of places, how thick on each and their colours. */
const flame = (
  o: number[],
  lines: readonly Line[],
  thick: readonly number[],
  colors: readonly (readonly number[])[],
) => {
  for (const s of [-1, 1]) {
    const rows = lines.map((l, i) => l.map(([x, y]): Vec3 => [x, y, s * thick[i]]));
    energy(o, rows, colors, () => [0, 0, s]);
  }
};

/** The staff: its bare lengths and its grips, all as wide; its lit rings, its butt. */
const staff = (o: number[], lod: number, n: number) => {
  const { shaft, grips, rings, butt } = HALBERD;
  const bare = lod ? [shaft.from, ...grips.flat(), shaft.to] : [shaft.from, shaft.to];
  bare.slice(1).forEach((to, i) =>
    tube(
      o,
      [
        [0, bare[i], 0],
        [0, to, 0],
      ],
      () => [shaft.r],
      n,
      () => (i % 2 ? STUFF.grip : STUFF.staff),
      X,
      false,
      i % 2 ? -1 : SHINE,
    ),
  );
  for (const [y, h] of lod ? rings : rings.slice(-1)) {
    const r = shaft.r + 0.0015;
    const ring = [y - h, y + h].map(at => section([0, at, 0], X, Z, r, r, n));
    energy(
      o,
      ring.map(l => [...l, l[0]]),
      [STUFF.seam, STUFF.seam],
      p => [p[0], 0, p[2]],
    );
  }
  turned(
    o,
    butt.filter((_, i) => lod || i % 2 === 0),
    n,
  );
};

/** The point's rows, four places each, its cup's first. */
export const pointRows = () =>
  HALBERD.point.map(([y, a, b]): Vec3[] => [
    [a, y, 0],
    [0, y, b],
    [-a, y, 0],
    [0, y, -b],
  ]);

/** The head's middle: the generator in its steel, the collars, the lit slots; and the cup the point comes out of (laser/). */
const generator = (o: number[], lod: number, n: number) => {
  const H = HALBERD;
  turned(o, lod ? H.housing : [H.housing[0], H.housing[2], H.housing[3]], n, steel);
  for (const c of lod ? H.collars : H.collars.slice(1)) {
    turned(o, c, n);
  }
  const { at, tall, wide, out } = H.slots;
  for (const y of lod ? at : []) {
    flame(
      o,
      [y - tall, y + tall].map(h => [
        [-wide, h],
        [wide, h],
      ]),
      [out, out],
      [STUFF.seam, STUFF.seam],
    );
  }
  facets(o, pointRows().slice(lod ? 0 : 1, H.cup + 1), () => paint(COLOR.gold, GILT));
};

/** The axe's lines at any row of its blade (HALBERD.blade), `m` pieces long. */
export const axeRows = (m: number) => {
  const H = HALBERD;
  // From its neck out to the edge, as many places on each line.
  const rim = steps(0, H.edge.length - 1 - 1e-6, m).map(t => through(H.edge, t));
  /** A line from the blade's foot to its top, by its row's two ends, bowed out as the edge is. */
  const lines = H.blade.map(([x0, y0, x1, y1], i) =>
    rim.map(([x, y], j) => {
      const k = j / m;
      const w = i ? (i / (H.blade.length - 1)) ** 1.5 : 0;
      const [a, b] = [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k];
      return j === 0 || j === m ? [a, b] : [a + (x - H.ground - a) * w, b + (y - b) * w];
    }),
  );
  // The edge itself after them.
  lines.push(rim.map(p => [...p]));
  return (row: number): Line => {
    const i = Math.min(lines.length - 2, Math.floor(row));
    return lines[i].map((p, j) => p.map((v, d) => v + (lines[i + 1][j][d] - v) * (row - i)));
  };
};
/** The beak's lines from its socket to its tip: the lower, the middle and the upper. */
export const beakLines = (): Line[] => {
  const [high, low] = HALBERD.hook;
  return [low, high.map(([x, y], i) => [(x + low[i][0]) / 2, (y + low[i][1]) / 2]), high];
};

/** The axe: a body of steel with a lit seam, and a gold lip along it, which the edge comes out of, all energy (laser/); and the beak behind. */
const blades = (o: number[], lod: number) => {
  const H = HALBERD;
  const at = axeRows(few(8, lod, 4));
  const [from, to] = H.lip.rows;
  sheet(o, [0, from].map(at), [H.thick, H.thick], lit);
  // Proud of the steel, shut before and behind.
  const { thick } = H.lip;
  sheet(o, [from, (from + to) / 2, to].map(at), [H.thick, thick, 0.004], gold);
  if (lod) {
    const seam = H.seam.map(row => at(row).slice(1, -1));
    flame(o, seam, [H.thick + 0.0006, H.thick + 0.0006], [STUFF.seam, STUFF.seam]);
  }
  const beak = beakLines();
  sheet(
    o,
    beak.map(l => l.slice(0, H.horn + 1)),
    [0.004, H.thick, 0.004],
    steel,
  );
  // Its own lip, down its root.
  const [b, , a] = beak.map(l => l[H.horn]);
  if (lod) {
    const lip = [-0.005, 0.007].map(d =>
      [b, a].map(([x, y], i) => [x + d, y + (i ? -0.003 : 0.003)]),
    );
    sheet(o, lip, [thick, thick], gold);
  }
};

/** The halberd at level `lod`. */
export const halberd = (lod: number): number[] => {
  const o: number[] = [];
  const n = few(8, lod, 5);
  staff(o, lod, n);
  generator(o, lod, n);
  blades(o, lod);
  return o;
};

/** The halberd `v` gone out: its seams and rings dark, no light on the steel by its edge. */
export const spent = (v: readonly number[]): number[] => {
  const o = [...v];
  for (let i = 0; i < o.length; i += STRIDE) {
    const seam = o[i + 8] === -2;
    if (seam || (o[i + 6] === STUFF.lit[0] && o[i + 7] === STUFF.lit[1])) {
      const [r, g, b] = seam ? STUFF.spent : STUFF.steel;
      [o[i + 6], o[i + 7], o[i + 8], o[i + 9]] = [r, g, seam ? -1 : SHINE, b];
    }
  }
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
