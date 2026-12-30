// The halberd's blades of energy in its own frame (halberd.ts): the axe's, the point's and the beak's, shut lenses whose
// near side alone is drawn, so one layer of them covers a pixel; and the lines their cores run on.
import { unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { against } from '../../shape/emit';
import { HALBERD } from '../data/halberd';
import { LASER } from '../data/laser';
import { axeRows, beakLines, pointRows } from '../halberd';
import type { Line } from '../halberd';

/** Floats a vertex: its place, how near the edge it is (0 to 1). */
export const FLOATS = 4;
type At = readonly [p: Vec3, k: number];

/** Between the rows `rows`, facing `way` from the middle of a face. */
const skin = (o: number[], rows: readonly (readonly At[])[], way: (p: Vec3) => Vec3) => {
  for (let i = 1; i < rows.length; i++) {
    for (let j = 1; j < rows[i].length; j++) {
      const q = [rows[i - 1][j - 1], rows[i - 1][j], rows[i][j], rows[i][j - 1]];
      const n = unit(way([0, 1, 2].map(d => q.reduce((s, [p]) => s + p[d] / 4, 0)) as Vec3));
      for (const [a, b, c] of [
        [0, 1, 2],
        [0, 2, 3],
      ]) {
        const [u, v, w] = [q[a], q[b], q[c]];
        for (const [p, k] of against(u[0], v[0], w[0], n) ? [u, w, v] : [u, v, w]) {
          o.push(...p, k);
        }
      }
    }
  }
};
/** Both sides of a flat one: its lines, each [places, half as thick, how near the edge]. */
const lens = (o: number[], lines: readonly (readonly [Line, number, number])[]) => {
  for (const s of [-1, 1]) {
    const rows = lines.map(([l, thick, k]) => l.map(([x, y]): At => [[x, y, s * thick], k]));
    skin(o, rows, () => [0, 0, s]);
  }
};
const flat = (l: Line): Vec3[] => l.map(([x, y]) => [x, y, 0]);

/** The bodies' vertices. */
export const bodies = (): number[] => {
  const o: number[] = [];
  const axe = axeRows(8);
  lens(
    o,
    LASER.rows.map(([row, thick, k]) => [axe(row), thick, k]),
  );
  const [low, middle, high] = beakLines().map(l => l.slice(HALBERD.horn));
  lens(o, [
    [low, 0.0008, 1],
    [middle, 0.006, 0],
    [high, 0.0008, 1],
  ]);
  // Four sides, each from a corner over the thick of the blade to one of its edges.
  const rows = pointRows().slice(HALBERD.cup);
  for (let c = 0; c < 4; c++) {
    const sides = [c, (c + 1) % 4].map(i => rows.map((r): At => [r[i], i % 2 ? 0 : 1]));
    skin(o, sides, p => [p[0], 0, p[2] * 3]);
  }
  return o;
};

/** A place on a core, and how wide it is there, 1 its whole width. */
type Place = [x: number, y: number, z: number, wide: number];
/** `line` worn thin toward its ends: `from` and `to` are how wide it is there, over `over` of its places. */
const worn = (line: Vec3[], from: number, to: number, over: number): Place[] =>
  line.map(([x, y, z], i) => {
    const n = line.length - 1;
    const [a, b] = [Math.min(1, i / over), Math.min(1, (n - i) / over)];
    return [x, y, z, Math.min(from + (1 - from) * a, to + (1 - to) * b)];
  });

/** The cores, one straight piece after the other: [from, to]. */
export const cores = (): [Place, Place][] => {
  const axe = flat(axeRows(8)(LASER.line));
  const [, middle, high] = beakLines().map(l => flat(l.slice(HALBERD.horn)));
  const beak = middle.map((p, i) => p.map((v, d) => v + (high[i][d] - v) * 0.6) as Vec3);
  const point: Vec3[] = [
    [0, HALBERD.point[HALBERD.cup][0], 0],
    [0, HALBERD.point[HALBERD.point.length - 1][0] - 0.004, 0],
  ];
  return [worn(axe, 0, 0, 2), worn(beak, 0.6, 0, 3), worn(point, 1, 0, 1)].flatMap(l =>
    l.slice(1).map((p, i): [Place, Place] => [l[i], p]),
  );
};
