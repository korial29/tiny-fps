// Seraphfall's bones a runner touches, and its ribcage (docs/SERAPH.md): the slabs of bone (the
// back, the sternum, the collarbone), the lintel, the two ribs run along, and the arches nobody
// touches that close the chest between the back and the sternum.
import { unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { MID, type Piece } from '../../shared/seraph/constants';
import { BONE, ICHOR, MARROW, OLD, PLUME_EDGE, ROUND } from './constants';
import { ball, noise, tone } from './mesh';
import { blend } from '../shape/vec';
import { grid } from '../shape/grid';
import { ease } from '../shape/ease';
import { TAU } from '../../shared/physics';
import { tube } from '../shape/sweep';
import { plate } from './plate';
import { bead, slab } from './slab';
import type { Style, Vert } from './types';
import { ARCHES, FIRST_RIB_BLADE, LINTEL_HEAD as HEAD, NECK, RIB_WORN as WORN } from './data';
import { LAYOUT } from '../../shared/seraph/level';
import { LANE } from '../../shared/seraph/frame';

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
  const lane =
    Math.max(...size) <= 20 && Math.min(...size) > 5
      ? { ridge: [1.1, 3], wear: 0.8, scallop: 0.06 }
      : {};
  slab(o, p, {
    rgb: BONE,
    edge: PLUME_EDGE,
    under: MARROW,
    keel: Math.min(1.4, size[0] / 6),
    ...lane,
  });
  if (Math.max(...size) <= 20 && Math.abs((lo[2] + hi[2]) / 2 - MID) < 1) {
    // The sternum: its segments, a seam sunk 4 cm across it every 3.5 m or so, a little wavy.
    const n = Math.max(2, Math.round(size[0] / 3.5));
    for (let i = 1; i < n; i++) {
      const x = lo[0] + (size[0] * i) / n;
      const path = Array.from({ length: 6 }, (_, j): Vec3 => {
        const t = j / 5;
        return [x + 0.15 * Math.sin(t * TAU + i), hi[1], lo[2] + 0.35 + t * (size[1] - 0.7)];
      });
      bead(o, path, false, hi[1], [0.34, 0.006, -0.04], (q, j) =>
        j ? tone(MARROW, 0.85) : bony(q),
      );
    }
  }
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

/**
 * A ring round a rounded rectangle `a` high and `b` deep, its corners `rho` round: three steps a
 * corner, `q` spans down the front and back, two over the top and the bottom. With each point the
 * normal of the ellipse through it, so the flat faces shade like the round of a bone.
 */
const section = (a: number, b: number, rho: number, q: number): number[][] => {
  const out: number[][] = [];
  for (let c = 0; c < 4; c++) {
    const [su, sv] = [c < 2 ? 1 : -1, c == 0 || c == 3 ? 1 : -1];
    for (let j = 0; j < 3; j++) {
      const t = ((c + j / 3) * Math.PI) / 2;
      const [u, v] = [su * (a - rho) + rho * Math.sin(t), sv * (b - rho) + rho * Math.cos(t)];
      out.push([u, v]);
    }
    // The flat after the corner: over the top or the bottom (along v), down the back or the front (along u).
    const n = c % 2 ? q : 2;
    for (let j = 0; j < n; j++) {
      const f = j / n;
      const k = (1 - 2 * f) * (c == 1 ? 1 : -1);
      out.push(c % 2 ? [(a - rho) * k, sv * b] : [su * a, sv * (b - rho) * (1 - 2 * f)]);
    }
  }
  // The tip of a head: every point on the axis, its normal along it (lintel()).
  if (a <= 0 || b <= 0) {
    return out.map(() => [0, 0, 0, 0]);
  }
  return out.map(([u, v]) => {
    const l = Math.hypot(u / (a * a), v / (b * b)) || 1;
    return [u, v, u / (a * a) / l, v / (b * b) / l];
  });
};

/**
 * The lintel: the collarbone over the slot, a long shaft that swells to a knuckled head past each
 * end of its box. Over the box its top, its underside (the slot's ceiling) and both faces along it
 * are the box's, edges rounded at ROUND; its faces shade round like a bone's and carry its growth
 * lines along it. Past the box, where nobody goes, it waists, bends (an S: down and out at one
 * end, up and in at the other) and swells to the head.
 */
export const lintel = (o: number[], p: Piece) => {
  const { min: lo, max: hi } = p;
  const [a, b] = [(hi[1] - lo[1]) / 2, (hi[2] - lo[2]) / 2];
  const [cy, cz] = [(lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
  // Stations along x: [x, how far past the box (-1 or 1 the side, 0 over it), height and depth scale].
  const st: number[][] = [];
  for (const [f, ka, kb] of [...NECK].reverse()) {
    st.push([lo[0] - HEAD[0] * f, -f, ka, kb]);
  }
  const n = Math.max(2, Math.round((hi[0] - lo[0]) / 3.5));
  for (let i = 0; i <= n; i++) {
    st.push([lo[0] + ((hi[0] - lo[0]) * i) / n, 0, 1, 1]);
  }
  for (const [f, ka, kb] of NECK) {
    st.push([hi[0] + HEAD[1] * f, f, ka, kb]);
  }
  const rings = st.map(([, f, ka, kb]) => {
    const [ra, rb] = [a * ka, b * kb];
    return section(ra, rb, f ? Math.min(ra, rb) * Math.min(1, 0.3 + 2 * Math.abs(f)) : ROUND, 4);
  });
  const w = rings[0].length;
  grid(o, st.length - 1, w, (i, j): Vert => {
    const [x, f] = st[i];
    const [u, v, nu, nv] = rings[i][j % w];
    // The S: one head bends down and out, the other up and in.
    const s = ease(Math.abs(f) * 1.6);
    // Never over the box's top: a head is stood on as far as its fill (shared/seraph/fill.ts).
    const y = Math.min(hi[1], cy + u + (f < 0 ? -0.9 : 0.7) * s);
    const z = cz + v + (f < 0 ? 0.6 : -0.6) * s;
    const q: Vec3 = [x, y, z];
    // Growth lines along the shaft, darker toward its round edges, paler where it is worn.
    const line = 0.94 + 0.06 * Math.sin(u * 5.5 + 2 * noise(q, 0.4));
    const shade = 1 - 0.22 * Math.abs(nu) ** 3 - 0.12 * Math.max(0, -nu);
    const m: Vec3 =
      nu || nv
        ? unit([0.25 * Math.sign(f) * s * (1 - Math.abs(nu)), nu, nv])
        : [Math.sign(f), 0, 0];
    return [q, m, tone(bony(q), line * shade)];
  });
  // A knuckle on each head, off its middle: the head reads as two condyles.
  for (const [s, x, h] of [
    [-1, lo[0] - HEAD[0] * 0.66, HEAD[0]],
    [1, hi[0] + HEAD[1] * 0.66, HEAD[1]],
  ]) {
    const y = Math.min(hi[1] - a * 0.6, cy + (s < 0 ? -0.9 : 0.7) * 0.85 + s * a * 0.45);
    const z = cz + (s < 0 ? 0.6 : -0.6) * 0.85;
    ball(o, [x, y, z], [h * 0.3, a * 0.6, b * 1.35], 5, q => bony(q, 0.95));
  }
};

const RIB: Style = {
  paint: (u, f, k) => {
    const p: Vec3 = [u * 14, f * 5, k * 0.3];
    // Growth lines along the run, a band a station; worn patches over them, a few metres each.
    const line = 1 + 0.07 * Math.cos(f * 3 * Math.PI);
    const worn = 0.55 * ease((noise([u * 3, f * 1.6, 7]) - 0.55) * 4);
    const bone = blend(bony(p, (0.95 + 0.05 * Math.cos(f * 3)) * line), WORN, worn);
    return blend(bone, PLUME_EDGE, ease(Math.abs(f) * 2.5 - 1.7));
  },
  groove: 0,
  band: 2,
  // No arch over its top: the back lies on it. Under the box it tapers to a rounded keel; past
  // each end it runs on as the blade of the rib, bending away from the lane.
  arch: [0, 2.4],
  flush: true,
  slant: 0,
  end: [3.2, 3.2],
  ridge: 0.1,
  // Shallow: seen along the run from the lane, deep flutes fan out to the vanishing point.
  flute: 0.55,
  taper: 0.5,
};

/** A rib a runner goes along: a broad blade of bone. */
export const rib = (o: number[], p: Piece) => {
  // The first rib faces +x (shared/seraph/torso.ts RIB_BOXES); its blade toward the second is short.
  const other = LAYOUT.filter(b => b.kind === 'rib' && b !== p && b.min[0] !== p.min[0]);
  if (p.min[0] + p.max[0] > LANE.ribs[0] + LANE.ribs[1] || !other.length) {
    return plate(o, p, RIB, 1);
  }
  const c = (b: Piece) => b.min[2] + b.max[2];
  const near = other.reduce((a, b) => (Math.abs(c(b) - c(p)) < Math.abs(c(a) - c(p)) ? b : a));
  // With the tip +z, end[0] is the blade past min z, end[1] past max z.
  const end: [number, number] = [...(RIB.end ?? [0, 0])];
  end[c(near) < c(p) ? 0 : 1] = FIRST_RIB_BLADE;
  return plate(o, p, { ...RIB, end }, 1);
};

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
      7,
      q => old(q, 1.1),
      [1, 0, 0],
    );
    ball(o, path[n], [0.5, 0.5, 0.5], 4, q => old(q, 1.1));
    // The ribs that end by the heart's rim carry its ichor up their side toward the tail, glowing (heart.ts).
    if (dz > 7) {
      const vein = path.slice(n - 6).map((q, i): Vec3 => {
        const r = 0.7 * (1 - 0.45 * ((n - 6 + i) / n) ** 2);
        return [q[0] - r + 0.03, q[1] + 0.12 * Math.sin(i * 1.7), q[2]];
      });
      tube(
        o,
        vein.reverse(),
        i => [0.08 - 0.008 * i],
        4,
        () => tone(ICHOR, 0.85),
        [1, 0, 0],
        false,
        -2,
      );
    }
  }
};
