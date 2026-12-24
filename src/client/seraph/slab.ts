// Seraphfall's slabs (docs/SERAPH.md): the floors a runner walks on that are not feathers (bone,
// iron, gold). The top and the ledge round it are the box's; under the ledge the flanks tuck in and
// the underside hangs as a keel, deepest at the middle: nothing reads as a plank. A slab walked as a
// lane or a camp also carries a body's surface on its top, within SKIN: growth ridges that follow
// its outline, a worn middle, a scalloped rim, or an iron plate's seams.
import type { Vec3 } from '../mesh';
import type { Piece } from '../../shared/seraph/constants';
import { ROUND } from './constants';
import { unit } from '../mesh';
import { noise, rbox, rnd, tone } from './mesh';
import { blend, lerp } from '../shape/vec';
import { clamp } from '../../shared/maths/clamp';
import { grid } from '../shape/grid';
import { ease } from '../shape/ease';
import { LEDGE, SCALLOP } from './data';

export type SlabLook = {
  /** The face's colour, the worn edge's and the underside's. */
  rgb: number[];
  edge: number[];
  under: number[];
  /** How deep the keel hangs under the box, metres. */
  keel: number;
  /** How much the mottle changes the tone, and its grain (cells a metre). */
  mottle?: number;
  grain?: number;
  layer?: number;
  /** The growth ridges laid on the top, parallel to its rim: metres apart, and how many. */
  ridge?: number[];
  /** How much paler the middle is worn (0 to 1). */
  wear?: number;
  /** Metres the rim's scallops cut in on the ledge (under SKIN); four times that under it. */
  scallop?: number;
  /** Metres between an iron plate's seams along the slab; a seam also runs down its middle. */
  seam?: number;
};

/**
 * A bead laid on a top at the height `y`, along `path` (`closed`, a loop): `w` wide, its feet
 * `foot` and its middle `top` metres over the top (a ridge, or under its feet a groove), coloured
 * `paint(p, j)` with `j` 0 a foot, 1 the middle. A section of three vertices: two quads a span.
 */
export const bead = (
  o: number[],
  path: Vec3[],
  closed: boolean,
  y: number,
  [w, foot, top]: number[],
  paint: (p: Vec3, j: number) => number[],
) => {
  const n = path.length;
  const lean = (foot - top) / (w / 2);
  grid(o, closed ? n : n - 1, 2, (i, j) => {
    const k = i % n;
    const [p0, p1] = [
      path[closed ? (k + n - 1) % n : Math.max(k - 1, 0)],
      path[closed ? (k + 1) % n : Math.min(k + 1, n - 1)],
    ];
    const d = unit([p1[0] - p0[0], 0, p1[2] - p0[2]]);
    const side: Vec3 = [-d[2], 0, d[0]];
    const x = j - 1;
    const q: Vec3 = [
      path[k][0] + side[0] * x * (w / 2),
      y + (x ? foot : top),
      path[k][2] + side[2] * x * (w / 2),
    ];
    // The roof's two pitches: a foot leans out, the middle looks up.
    const m = unit([-side[0] * x * lean * 2, 1, -side[2] * x * lean * 2]);
    return [q, m, paint(q, x ? 0 : 1)];
  });
};

/** The slab over the box of `p`. */
export const slab = (o: number[], p: Piece, look: SlabLook) => {
  const { min: lo, max: hi } = p;
  const { mottle = 0.18, grain = 0.45, ridge = [1, 0], wear = 0, scallop = 0, seam = 0 } = look;
  const mid = lo.map((v, i) => (v + hi[i]) / 2);
  const half = lo.map((v, i) => (hi[i] - v) / 2);
  const deep = hi[1] - lo[1] - LEDGE;
  // The keel runs along the slab's length.
  const [a, b] = half[0] > half[2] ? [0, 2] : [2, 0];
  const cut = (size: number) => Math.max(1, Math.min(10, Math.round(size / 4)));
  const seg = [cut(half[0] * 2), 1, cut(half[2] * 2)];
  // An iron slab's plates: two spans of vertices each along it and across it, a seam on every other.
  const plates = seam ? Math.max(1, Math.round((2 * half[a]) / seam)) : 1;
  if (seam) {
    seg[a] = 2 * plates;
    seg[b] = 2;
  }
  const r = Math.min(ROUND, ...half);
  const span = (2 * half[a] - 2 * r) / plates;
  /** How far `q` is in from the rim, metres, and the axis of the nearest edge. */
  const rim = (q: Vec3): [number, number] => {
    const [ex, ez] = [half[0] - Math.abs(q[0] - mid[0]), half[2] - Math.abs(q[2] - mid[2])];
    return ex < ez ? [ex, 0] : [ez, 2];
  };
  /** The worn middle: 0 at the rim, 1 well in. */
  const worn = (q: Vec3) => {
    const fa = (q[a] - mid[a]) / half[a];
    const fb = (q[b] - mid[b]) / half[b];
    return wear * ease((1 - fa * fa) * 1.6) * ease((1 - fb * fb) * 1.4);
  };
  const mottled = (q: Vec3) =>
    (1 - mottle + mottle * (noise(q, grain) + noise(q, grain * 3.1))) *
    (0.93 + 0.14 * noise(q, 0.07));
  rbox(o, lo, hi, {
    seg,
    under: [cut(half[0] * 2), cut(half[2] * 2)],
    layer: look.layer,
    paint: (q, edge, d) => {
      const m = mottled(q);
      if (d[1] < 0) {
        return tone(look.under, m);
      }
      const w = d[1] > 0 ? worn(q) : 0;
      return tone(
        blend(blend(look.rgb, look.edge, edge * 0.7), tone(look.rgb, 1.15), 0.6 * w),
        (m + (1 - m) * w * 0.6) * (seam ? 0.8 + 0.4 * noise(q, 0.21) : 1),
      );
    },
    warp: (q): Vec3 => {
      const v = clamp((hi[1] - LEDGE - q[1]) / deep);
      const out: Vec3 = [q[0], q[1], q[2]];
      if (scallop) {
        // Scallops round the rim: in by at most `scallop` on the ledge, four times that beneath.
        const [e, k] = rim(q);
        const s = 0.5 + 0.5 * Math.cos((Math.PI * 2 * (q[2 - k] - lo[2 - k])) / SCALLOP);
        const inset = scallop * s * (1 - ease(e / 0.6)) * (1 + 3 * v);
        out[k] -= Math.sign(q[k] - mid[k]) * inset;
      }
      if (!v) {
        return out;
      }
      const [fa, fb] = [(q[a] - mid[a]) / half[a], (q[b] - mid[b]) / half[b]];
      out[b] = mid[b] + (out[b] - mid[b]) * (1 - 0.22 * v * v);
      out[a] = mid[a] + (out[a] - mid[a]) * (1 - (0.1 * v * v) / Math.max(1, half[a] / 4));
      // At the slab's very end `fa` may round to a hair over 1: the root of a negative is no number.
      out[1] -= look.keel * v * (1 - fb * fb) * Math.max(0, 1 - fa ** 4) ** 0.5;
      return out;
    },
  });
  // The growth ridges: loops a hand wide, 3 cm proud, that wander round the top inside its rim.
  for (let i = 0; i < ridge[1]; i++) {
    const d = ridge[0] * (i + 0.8);
    if (d > Math.min(half[0], half[2]) - 0.6) {
      break;
    }
    const loop = rounded(lo, hi, d, 0.8, 1.8).map((q): Vec3 => {
      const k = rim(q)[1];
      const out: Vec3 = [q[0], q[1], q[2]];
      out[k] -= Math.sign(q[k] - mid[k]) * 0.9 * (noise(q, 0.3) - 0.5);
      return out;
    });
    bead(o, loop, true, hi[1], [0.22, 0.008, 0.035], (q, j) =>
      tone(look.rgb, mottled(q) * (j ? 1.1 : 0.86)),
    );
  }
  // An iron slab's seams: grooves between the plates, their lips worn to rust. The two rows of
  // plates either side of the middle are laid like bricks, each plate a little longer or shorter.
  const lip = (q: Vec3, j: number) =>
    j ? tone(look.rgb, 0.3) : tone(blend(look.rgb, look.edge, 0.45), 0.75 * mottled(q));
  for (let h = 0; seam && h < 2; h++) {
    const across = h ? [mid[b] + 0.05, hi[b] - 0.35] : [lo[b] + 0.35, mid[b] - 0.05];
    for (let i = h ? 0 : 1; i < plates; i++) {
      const t = lo[a] + r + span * (i + 0.5 * h + 0.36 * (rnd(i, h + lo[a] + lo[b]) - 0.5));
      if (t < lo[a] + r + 0.6 || t > hi[a] - r - 0.6) {
        continue;
      }
      const ends = across.map((c): Vec3 => {
        const q: Vec3 = [0, hi[1], 0];
        [q[a], q[b]] = [t, c];
        return q;
      });
      bead(o, ends, false, hi[1], [0.16, 0.025, 0.01], lip);
    }
  }
  // The middle seam: a fine dark line, its lips barely worn.
  if (seam) {
    const ends = [lo[a] + 0.35, hi[a] - 0.35].map((c): Vec3 => {
      const q: Vec3 = [0, hi[1], 0];
      [q[a], q[b]] = [c, mid[b]];
      return q;
    });
    bead(o, ends, false, hi[1], [0.1, 0.012, 0.004], (q, j) =>
      tone(look.rgb, j ? 0.35 : 0.8 * mottled(q)),
    );
  }
};

/** The loop `d` in from the rim of the top of `lo`..`hi` (x, z), its corners rounded `rc`, a point every `step` metres or so. */
const rounded = (lo: Vec3, hi: Vec3, d: number, rc: number, step: number): Vec3[] => {
  const [x0, x1, z0, z1] = [lo[0] + d + rc, hi[0] - d - rc, lo[2] + d + rc, hi[2] - d - rc];
  const out: Vec3[] = [];
  const corners: [number, number, number][] = [
    [x1, z0, -Math.PI / 2],
    [x1, z1, 0],
    [x0, z1, Math.PI / 2],
    [x0, z0, Math.PI],
  ];
  corners.forEach(([cx, cz, a0], c) => {
    for (let i = 0; i <= 2; i++) {
      const a = a0 + (i / 2) * (Math.PI / 2);
      out.push([cx + rc * Math.cos(a), hi[1], cz + rc * Math.sin(a)]);
    }
    // The straight run to the next corner.
    const [nx, nz, na] = corners[(c + 1) % 4];
    const from = out[out.length - 1];
    const to: Vec3 = [nx + rc * Math.cos(na), hi[1], nz + rc * Math.sin(na)];
    const n = Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[2] - from[2]) / step));
    for (let k = 1; k < n; k++) {
      out.push([lerp(from[0], to[0], k / n), hi[1], lerp(from[2], to[2], k / n)]);
    }
  });
  return out;
};
