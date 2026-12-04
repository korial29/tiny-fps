// Seraphfall's stairs (docs/SERAPH.md): one step at a time, a plate with a rounded nosing over its
// riser, the underside running on from step to step as one slope. Under a flight, drawn only, what
// carries it: the chains' stair lies on two chains, the spine's on its vertebrae.
import { unit } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Piece } from '../../shared/seraph/constants';
import { LAYOUT } from '../../shared/seraph/level';
import { chain } from './chain';
import { BONE, IRON, PLUME_EDGE, RUST, VESSEL } from './constants';
import { ball, blend, grid, noise, put, tone } from './mesh';
import { bony } from './rib';

/** A step's outline, front to back: metres behind its front edge, metres under its top, and its normal (out of the front, up). */
const FACE = [
  [0.03, 0.46, -1, 0],
  [0.03, 0.14, -1, 0],
  [0, 0.08, -0.95, 0.3],
  [0.03, 0.015, -0.55, 0.83],
  [0.1, 0, 0, 1],
];

type Look = { rgb: number[]; edge: number[] };
const LOOKS: Partial<Record<Piece['kind'], Look>> = {
  stair: { rgb: IRON, edge: RUST },
  vertebra: { rgb: BONE, edge: PLUME_EDGE },
  sinew: { rgb: tone(VESSEL, 1.2), edge: [0.56, 0.2, 0.17] },
};

/** The step over the box of `p`. */
export const tread = (o: number[], p: Piece) => {
  const { rgb, edge } = LOOKS[p.kind]!;
  const a = p.along == 'x' ? 0 : 2;
  const b = 2 - a;
  const way = p.down!;
  const [front, long] = [way > 0 ? p.max[a] : p.min[a], p.max[a] - p.min[a]];
  const top = p.max[1];
  const cols = 2;
  const at = (back: number, y: number, t: number): Vec3 => {
    const q: Vec3 = [0, y, 0];
    q[a] = front - way * back;
    q[b] = p.min[b] + (p.max[b] - p.min[b]) * t;
    return q;
  };
  const col = (q: Vec3, t: number, k: number) => {
    // Worn down the middle, where everyone treads; the nosing more.
    const worn = 1 - (2 * t - 1) ** 2;
    const c = blend(rgb, edge, 0.2 * k + 0.15 * worn * k);
    return tone(c, (0.75 + 0.5 * noise(q, 0.8)) * (0.9 + 0.35 * worn * k));
  };
  const rows = [...FACE, [long + 0.03, 0, 0, 1]];
  grid(o, rows.length - 1, cols, (i, j) => {
    const [back, under, out, up] = rows[i];
    const q = at(back, top - under, j / cols);
    const n: Vec3 = [0, up, 0];
    n[a] = -out * way;
    return [q, unit(n), col(q, j / cols, i < 1 ? 0 : i < 4 ? 1 : 0.7)];
  });
  // The underside, from this riser's foot up to the next one's.
  const low = (back: number) => 0.54 - (0.4 * back) / long;
  const n: Vec3 = [0, -1, 0];
  n[a] = way * 0.6;
  grid(o, 1, cols, (i, j) => {
    const q = at(i * long, top - low(i * long), j / cols);
    return [q, unit(n), tone(col(q, j / cols, 0), 0.7)];
  });
  // The two ends.
  for (const s of [0, 1]) {
    const m: Vec3 = [0, 0, 0];
    m[b] = s ? 1 : -1;
    const ring = [...rows.map(([back, under]) => at(Math.min(back, long), top - under, s))];
    const foot = [at(0.03, top - low(0), s), at(long, top - low(long), s)];
    const mid = at(long / 2, top - 0.2, s);
    const loop = [...ring, foot[1], foot[0]];
    loop.forEach((q, i) => {
      for (const v of [mid, q, loop[(i + 1) % loop.length]]) {
        put(o, [v, m, tone(col(v, 0, 0.3), 0.85)]);
      }
    });
  }
};

/** Every flight of `kind` on red's side of `mid`, from its top step to its foot. */
const flights = (kind: Piece['kind'], mid: number): Piece[][] => {
  const out: Piece[][] = [];
  for (const p of LAYOUT) {
    if (p.kind != kind || p.min[2] < mid) {
      continue;
    }
    const last = out.at(-1)?.at(-1);
    if (last && last.max[1] > p.max[1] && last.max[1] - p.max[1] < 0.6) {
      out.at(-1)!.push(p);
    } else {
      out.push([p]);
    }
  }
  return out;
};

/** What carries red's stairs, drawn only: two chains under the chains' flights, the vertebrae under the spine's. */
export const carriers = (iron: number[], bone: number[], mid: number) => {
  const end = (p: Piece, x: number, under: number): Vec3 => [
    x,
    p.max[1] - under,
    (p.min[2] + p.max[2]) / 2,
  ];
  for (const f of flights('stair', mid)) {
    for (const x of [f[0].min[0] + 1.5, f[0].max[0] - 1.5]) {
      chain(
        iron,
        end(f[0], x, 1.6),
        end(f.at(-1)!, x, 1.6),
        [3.6, 1.5, 0.21],
        undefined,
        1,
        0,
        [4, 4],
      );
    }
  }
  for (const f of flights('vertebra', mid)) {
    const x = (f[0].min[0] + f[0].max[0]) / 2;
    for (let k = 1; k < f.length; k += 2) {
      const c = end(f[k], x, 1.25);
      ball(bone, c, [0.8, 0.62, 0.62], 4, q => bony(q, 0.85));
      for (const s of [-1, 1]) {
        ball(bone, [c[0] + s * 1.1, c[1] + 0.25, c[2]], [0.75, 0.2, 0.28], 3, q => bony(q, 0.95));
      }
    }
  }
};
