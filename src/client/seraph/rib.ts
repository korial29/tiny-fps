// Seraphfall's bones a runner touches, and its ribcage (docs/SERAPH.md): the slabs of bone (the
// back, the sternum, the collarbone), the lintel, the two ribs run along, and the arches nobody
// touches that close the chest between the back and the sternum.
import type { Vec3 } from '../mesh';
import type { Piece } from '../../shared/seraph/constants';
import { BONE, MARROW, OLD, PLUME_EDGE } from './constants';
import { ball, blend, noise, rbox, sm, tone, tube } from './mesh';
import { plate } from './plate';
import { slab } from './slab';
import type { Style } from './types';

/** Bone at `p`: mottled, darker in its hollows. */
export const bony = (p: Vec3, k = 1) =>
  tone(blend(BONE, MARROW, 0.5 * noise(p, 0.3)), k * (0.86 + 0.14 * noise(p, 1.3)));
/** Bone nobody reaches: older, greyer. */
export const old = (p: Vec3, k = 1) =>
  tone(blend(OLD, MARROW, 0.4 * noise(p, 0.2)), k * (0.8 + 0.2 * noise(p, 0.9)));

/** A slab of bone: its keel a half round, a knuckle under each end. */
export const bone = (o: number[], p: Piece) => {
  const { min: lo, max: hi } = p;
  const size = [hi[0] - lo[0], hi[2] - lo[2]];
  // A lane's floor (the great slabs keep their knobs instead): growth ridges, its middle worn.
  const lane = Math.max(...size) <= 20 ? { ridge: [1.1, 3], wear: 0.8, scallop: 0.06 } : {};
  slab(o, p, {
    rgb: BONE,
    edge: PLUME_EDGE,
    under: MARROW,
    keel: Math.min(1.4, size[0] / 6),
    ...lane,
  });
  if (Math.min(...size) > 20) {
    // The back: the spine's knobs along its middle and the ribs' lines out from them, a hand's width proud.
    const mid = (lo[2] + hi[2]) / 2;
    const y = hi[1] - 0.02;
    for (let x = lo[0] + 2.2; x < hi[0] - 1; x += 2.6) {
      ball(o, [x, y, mid], [0.95, 0.13, 1.2], 6, q => tone(bony(q), 1.12), undefined, -1, [0, 3]);
      for (const s of [-1, 1]) {
        const path = [1.5, 5, size[1] / 2 - 0.9].map((d, i): Vec3 => [
          x - 0.35 * i * i,
          y,
          mid + s * d,
        ]);
        tube(
          o,
          path,
          i => [0.11 - 0.03 * i, 0.5 - 0.1 * i],
          5,
          q => tone(bony(q), 1.1),
        );
      }
    }
  }
  // The knuckles: under the ledge at both ends of the slab's length, small on the great slabs.
  const a = size[0] > size[1] ? 0 : 2;
  const r = Math.min(1.1, Math.min(...size) / 6);
  for (const end of [lo[a] + 0.2, hi[a] - 0.2]) {
    const c: Vec3 = [(lo[0] + hi[0]) / 2, lo[1] - 0.55, (lo[2] + hi[2]) / 2];
    c[a] = end;
    const rad: Vec3 = [r * 2.4, r, r * 2.4];
    rad[a] = r;
    ball(o, c, rad, 5, q => bony(q, 0.8));
  }
};

/** The lintel: a bone across the collarbone, a knob past each end. */
export const lintel = (o: number[], p: Piece) => {
  const { min: lo, max: hi } = p;
  rbox(o, lo, hi, {
    seg: [6, 3, 1],
    paint: (q, edge) => blend(bony(q), PLUME_EDGE, edge * 0.6),
  });
  const [cy, cz] = [(lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
  for (const x of [lo[0] - 1.2, hi[0] + 1.2]) {
    ball(o, [x, cy, cz], [2.6, (hi[1] - lo[1]) * 0.58, (hi[2] - lo[2]) / 2 + 0.1], 7, q => bony(q));
  }
};

const RIB: Style = {
  paint: (u, f, k) => {
    const p: Vec3 = [u * 14, f * 5, k * 0.3];
    return blend(bony(p, 0.95 + 0.05 * Math.cos(f * 3)), PLUME_EDGE, sm(Math.abs(f) * 2.5 - 1.7));
  },
  groove: 0,
  band: 1.4,
  // No arch over its top: the back lies on it.
  arch: [0, 2.4],
  slant: 0,
};

/** A rib a runner goes along: a broad blade of bone. */
export const rib = (o: number[], p: Piece) => plate(o, p, RIB, 1);

/** The planes across the spine the arches stand in (x), and where each ends: z off the centre line and y. */
const ARCHES: number[][] = [
  [30.5, 5, 10.5],
  [47.2, 4.5, 11.4],
  [50.3, 7.3, 9.4],
  [53.1, 7.3, 9.4],
  [55.9, 7.3, 9.4],
];

/**
 * Red's arches, drawn only: each leaves the back's edge (`half` off the centre line `mid`, at
 * `high`), bulges out past it and comes back in to the sternum or the heart's rim.
 */
export const arches = (o: number[], mid: number, half: number, high: number) => {
  for (const [x, dz, y] of ARCHES) {
    const pts: number[][] = [
      [mid + half - 1.2, high - 1.7],
      [mid + half + 8.5, high - 1.6],
      [mid + half + 8, y + 0.5],
      [mid + dz, y],
    ];
    const n = 14;
    const path = Array.from({ length: n + 1 }, (_, i): Vec3 => {
      const t = i / n;
      const w = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
      const at = (d: number) => pts.reduce((s, q, k) => s + q[d] * w[k], 0);
      return [x, at(1), at(0)];
    });
    tube(
      o,
      path,
      i => [0.7 * (1 - 0.45 * (i / n) ** 2), 1.05 * (1 - 0.5 * (i / n) ** 2)],
      8,
      q => old(q, 1.1),
      [1, 0, 0],
    );
    ball(o, path[n], [0.5, 0.5, 0.5], 4, q => old(q, 1.1));
  }
};
