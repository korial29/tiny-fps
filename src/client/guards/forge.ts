// A pole arm with blades of energy (the Dictator's guards' halberd, data/halberd.ts; the Jarl's great axe, jarl/data/axe.ts): its mesh
// round its own line, from the butt up, its blade out along +x, steel and lit seams, its blades of energy apart (laser/).
import { GILT, SHINE, STRIDE, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { against, vertex } from '../shape/emit';
import { facets, section, skin, tube } from '../shape/sweep';
import type { Paint } from '../shape/sweep';
import { STUFF } from './data/stuff';
import { axeRows, beakLines, pointRows } from './pole';
import type { Line, Pole, Rows } from './pole';

/** `n` cells close up, fewer farther off. */
const few = (n: number, lod: number, least: number): number =>
  Math.max(least, Math.round(n * (lod > 2 ? 1 : lod ? 0.6 : 0.34)));

const [X, Z]: Vec3[] = [
  [1, 0, 0],
  [0, 0, 1],
];
const paint = ([r, g, b]: readonly number[], layer: number) => [r, g, layer, b];
const gilt =
  (H: Pole): Paint =>
  () =>
    paint(H.trim, GILT);
const steel: Paint = () => paint(STUFF.steel, SHINE);
/** The axe's body, red by its lip with the light of its edge. */
const lit =
  (H: Pole): Paint =>
  p =>
    paint(p[0] > H.red ? STUFF.lit : STUFF.steel, SHINE);

/** A round turned on the shaft's line by `rows` of [height, radius]. */
const turned = (o: number[], rows: Rows, n: number, of: Paint) =>
  skin(
    o,
    rows.map(([y, r]) => section([0, y, 0], X, Z, r, r, n)),
    of,
    true,
    true,
  );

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
const staff = (o: number[], H: Pole, lod: number, n: number) => {
  const { shaft, grips, rings, butt } = H;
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
    gilt(H),
  );
};

/** The head's middle: the generator in its steel, the collars, the lit slots; and the cup the point comes out of (laser/). */
const generator = (o: number[], H: Pole, lod: number, n: number) => {
  turned(o, lod ? H.housing : [H.housing[0], H.housing[2], H.housing[3]], n, steel);
  for (const c of lod ? H.collars : H.collars.slice(1)) {
    turned(o, c, n, gilt(H));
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
  facets(o, pointRows(H).slice(lod ? 0 : 1, H.cup + 1), () => paint(H.trim, GILT));
};

/** The axe: a body of steel with a lit seam, and a gold lip along it, which the edge comes out of, all energy (laser/); and the beak behind. */
const blades = (o: number[], H: Pole, lod: number) => {
  const at = axeRows(H, few(H.many, lod, 4));
  const [from, to] = H.lip.rows;
  sheet(o, [0, from].map(at), [H.thick, H.thick], lit(H));
  // Proud of the steel, shut before and behind.
  const { thick } = H.lip;
  sheet(o, [from, (from + to) / 2, to].map(at), [H.thick, thick, 0.004], gilt(H));
  if (lod) {
    const seam = H.seam.map(row => at(row).slice(1, -1));
    flame(o, seam, [H.thick + 0.0006, H.thick + 0.0006], [STUFF.seam, STUFF.seam]);
  }
  const beak = beakLines(H);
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
    sheet(o, lip, [thick, thick], gilt(H));
  }
};

/** The pole arm `H` at level `lod`. */
export const poleArm = (H: Pole, lod: number): number[] => {
  const o: number[] = [];
  const n = few(8, lod, 5);
  staff(o, H, lod, n);
  generator(o, H, lod, n);
  blades(o, H, lod);
  return o;
};

/** One `v` gone out: its seams and rings dark, no light on the steel by its edge. */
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
