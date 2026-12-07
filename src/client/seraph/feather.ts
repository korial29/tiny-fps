// Seraphfall's feathers (docs/SERAPH.md). Three shapes: the slab a runner walks on (a feather seen
// from over it, its barbs as chevrons of light), the feather on edge a runner goes along (plate.ts)
// and the great plumes nobody touches, which make the wings' outline.
import { cross, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { MID, type Piece } from '../../shared/seraph/constants';
import { PINION } from '../../shared/seraph/wing';
import { ASH, CHAR, PLUME, PLUME_EDGE, ROUND, SHAFT } from './constants';
import { across, cast, HORNY, vaned } from './matter';
import { lerp, put, rbox, rnd, tone } from './mesh';
import { along, blend } from '../shape/vec';
import { clamp } from '../../shared/maths/clamp';
import { grid } from '../shape/grid';
import { ease } from '../shape/ease';
import { TAU } from '../../shared/physics';
import { tube } from '../shape/sweep';
import { plate } from './plate';
import { bead } from './slab';
import type { Style, Vert } from './types';
import { BARB, FEATHER_CORNER as CORNER } from './data';

/** The feather on edge: pale bands leaning to the tip, a shaft along the middle of each flank. */
export const VANE: Style = {
  paint: (u, f, k) => {
    const a = Math.abs(f);
    const c = blend(blend(PLUME, SHAFT, ease(1 - a * 6) * 0.6), PLUME_EDGE, ease(a * 2.5 - 1.6));
    return tone(c, (k % 2 ? 1 : 0.9) * (0.92 + 0.08 * rnd(k)) * (0.85 + 0.15 * ease(u * 8)));
  },
  groove: 0.15,
  band: 2.4,
  arch: [3.4, 1.4],
  // A short root, the shaft out of it; a long round tip.
  end: [1.6, 3],
  slant: 4.5,
  shaft: SHAFT,
  horn: HORNY,
};

/**
 * The Pinion's vane barely arches over its box: from over the back, the skull's face is seen past
 * its top (the Halo's runners look over it toward the head).
 */
const PINION_VANE: Style = { ...VANE, arch: [0.6, 1.4] };

/** A wall of the Quill or the Pinion: a feather on edge, its bands leaning toward the body. */
export const quill = (o: number[], p: Piece) => {
  const from = o.length;
  const tip = p.min[2] > MID ? -1 : 1;
  plate(o, p, p.min[1] == PINION.y[0] ? PINION_VANE : VANE, tip);
  const [half, mid] = [(p.max[1] - p.min[1]) / 2, (p.max[1] + p.min[1]) / 2];
  cast(o, from, q => vaned([0, 0, tip], half + 3, q[1] - mid));
};

/**
 * The feather a runner walks on, over the box of `p` (long along z): its top flat on the box's, cut
 * into barbs that lean toward the tip (the body's side), its flanks tucked in under the ledge and
 * its underside a keel on the shaft. Round it, drawn only: the barbs' fringe, hanging under the
 * top, and the quill out of its root.
 */
export const step = (o: number[], p: Piece) => {
  const { min: lo, max: hi } = p;
  const from = o.length;
  const tip = lo[2] > MID ? -1 : 1;
  const root0 = tip > 0 ? lo[2] : hi[2];
  const cx = (lo[0] + hi[0]) / 2;
  const hw = (hi[0] - lo[0]) / 2;
  const len = hi[2] - lo[2];
  const n = Math.round((len - 2 * ROUND) / BARB);
  const band = (z: number) => Math.round(((z - lo[2] - ROUND) / (len - 2 * ROUND)) * n);
  const lean = (q: Vec3) =>
    tip * 0.9 * (Math.abs(q[0] - cx) / hw) * Math.sin((Math.PI * (q[2] - lo[2])) / len);
  // The corners of its tip rounded at CORNER over the top and down the ledge: a point 0.4 m in from both
  // edges (fit.test.ts INSET) is still on it.
  const hl = len / 2;
  const cz = (lo[2] + hi[2]) / 2;
  const round = (q: Vec3): Vec3 => {
    const [vx, vz] = [Math.abs(q[0] - cx) - (hw - CORNER), Math.abs(q[2] - cz) - (hl - CORNER)];
    if (vx <= 0 || vz <= 0 || Math.sign(q[2] - cz) != tip) {
      return q;
    }
    const k = Math.max(vx, vz) / Math.hypot(vx, vz);
    return [
      cx + Math.sign(q[0] - cx) * (hw - CORNER + vx * k),
      q[1],
      cz + Math.sign(q[2] - cz) * (hl - CORNER + vz * k),
    ];
  };
  rbox(o, lo, hi, {
    seg: [4, 1, n],
    under: [2, Math.ceil(n / 2)],
    paint: (q, edge, d) => {
      const a = Math.abs(q[0] - cx) / hw;
      const k = band(q[2]);
      const c = blend(blend(PLUME, SHAFT, ease(1 - a * 5) * 0.7), PLUME_EDGE, edge * 0.8);
      return tone(c, d[1] < 0 ? 0.6 : (k % 2 ? 1 : 0.8) * (0.9 + 0.1 * rnd(k, lo[2])));
    },
    warp: p => {
      const q = round(p);
      const v = clamp((hi[1] - 0.45 - q[1]) / 0.55);
      const a = (q[0] - cx) / hw;
      return [
        cx + (q[0] - cx) * (1 - 0.3 * v * v),
        q[1] - 0.55 * v * (1 - a * a),
        q[2] + lean(q) * (1 - v),
      ];
    },
    tilt: (q, m) => (m[1] > 0.9 ? [m[0], m[1], m[2] + (band(q[2]) % 2 ? 0.5 : -0.5)] : m),
  });
  cast(o, from, q => vaned([0, 0, tip], hw, q[0] - cx));
  const ridge = o.length;
  // The shaft: a rounded ridge down the middle of the top, 6 cm proud, thinning toward the tip.
  const shaft = [0, 0.25, 0.5, 0.75, 1].map((f): Vec3 => [
    cx,
    hi[1],
    root0 + tip * (0.4 + f * (len - 1.4)),
  ]);
  bead(o, shaft, false, hi[1], [0.4, 0.004, 0.06], (_, j) =>
    tone(blend(PLUME, SHAFT, 0.55), j ? 1.08 : 0.9),
  );
  cast(o, ridge, HORNY);
  const fringe = o.length;
  // The fringe: loose barbs out of the flanks and round the tip, under the ledge, dark at their ends.
  const barb = (root: Vec3, to: Vec3, w: number) => {
    const d = unit([to[0] - root[0], 0, to[2] - root[2]]);
    const side: Vec3 = [-d[2] * w, 0, d[0] * w];
    const up = unit(cross(side, [to[0] - root[0], to[1] - root[1], to[2] - root[2]]));
    const m: Vec3 = up[1] < 0 ? [-up[0], -up[1], -up[2]] : up;
    const half = along(blend(root, to, 0.55) as Vec3, [0, 1, 0], 0.12);
    const [a, b] = [along(root, side, 1), along(root, side, -1)];
    const [c, e] = [along(half, side, 0.7), along(half, side, -0.7)];
    const dim = tone(PLUME, 0.7);
    const mid = blend(PLUME, ASH, 0.6);
    for (const [q, col] of [
      [a, dim],
      [b, dim],
      [c, mid],
      [b, dim],
      [e, mid],
      [c, mid],
      [c, mid],
      [e, mid],
      [to, CHAR],
    ] as [Vec3, number[]][]) {
      put(o, [q, m, col]);
    }
  };
  const y = hi[1] - 0.6;
  for (let z = lo[2] + 0.5; z < hi[2] - 0.3; z += 0.8) {
    for (const s of [-1, 1]) {
      const k = rnd(z, s);
      barb(
        [cx + s * (hw - 0.25), y, z],
        [cx + s * (hw + 0.9 + 0.5 * k), y - 0.55 - 0.3 * k, z + tip * (0.9 + 0.4 * k)],
        0.34,
      );
    }
  }
  const end = tip > 0 ? hi[2] : lo[2];
  for (let i = -3; i <= 3; i++) {
    const x = cx + (i / 3.4) * hw;
    barb(
      [x, y, end - tip * 0.25],
      [x + i * 0.12, y - 0.6 - 0.25 * rnd(i, end), end + tip * (1.5 - 0.1 * i * i)],
      hw / 7,
    );
  }
  cast(o, fringe, q => vaned([0, 0, tip], hw, q[0] - cx));
  // The quill: the shaft bare out of the root, dropping away from the top.
  const root = tip > 0 ? lo[2] : hi[2];
  const path = [0, 1, 2, 3].map((i): Vec3 => [
    cx,
    lo[1] - 0.25 - 0.1 * i * i,
    root - tip * (i - 0.6),
  ]);
  tube(
    o,
    path,
    i => [0.3 - 0.06 * i],
    6,
    () => tone(SHAFT, 0.8),
    [0, 1, 0],
    false,
    HORNY,
  );
};

/** The outline of a plume: its half-width at `t` along it (0 the root, 1 the tip), for a full width of 1. */
const outline = (t: number) =>
  t < 0.3 ? ease((t - 0.06) / 0.24) : (1 - ((t - 0.3) / 0.7) ** 2.6) ** 0.55;

/**
 * A great plume nobody touches, from `root` along `dir`, `len` long and `wide` at its widest half:
 * a sheet cut into bands that lean toward the tip, bent down by `droop` and rolled by `roll` round
 * its shaft, notched where barbs have parted. White-blue, scorched toward the tip. `fine` gives it a
 * camber across and a shaft that stands out.
 */
export const plume = (
  o: number[],
  root: Vec3,
  dir: Vec3,
  len: number,
  wide: number,
  roll: number,
  droop: number,
  bands: number,
  fine: boolean,
  id: number,
) => {
  const from = o.length;
  const d = unit(dir);
  const x0 = unit(cross(d, [0, 1, 0]));
  const u0 = cross(x0, d);
  const [cr, sr] = [Math.cos(roll), Math.sin(roll)];
  const x = x0.map((v, i) => v * cr + u0[i] * sr) as Vec3;
  const up = u0.map((v, i) => v * cr - x0[i] * sr) as Vec3;
  const shaft = (t: number): Vec3 => {
    const q = along(root, d, len * t);
    return [q[0], q[1] - droop * len * t * t, q[2]];
  };
  const cs = fine ? [-1, -0.5, 0, 0.5, 1] : [-1, 0, 1];
  const t0 = 0.05;
  const pale = 0.85 + 0.3 * rnd(id);
  grid(o, bands, cs.length - 1, (i, j): Vert => {
    // Bands close at the root and the tip, where the outline turns, and long in the straight middle.
    const t = lerp(t0, 1, i / bands - (0.25 * Math.sin((TAU * i) / bands)) / TAU);
    const c = cs[j];
    // A notch: the barbs of one band parted from the next, on one side.
    const notch = rnd(id * 31 + i, Math.sign(c)) < 0.16 && i > 2 && i < bands - 1 ? 0.62 : 1;
    const w = wide * outline(t) * (Math.abs(c) == 1 ? notch : 1);
    const a = Math.abs(c);
    const s = shaft(Math.min(t + (a * w * 0.5) / len, 1));
    const q = along(along(s, x, c * w), up, -0.14 * w * a * a);
    // Smooth across the vane and along it: the barbs lean to the tip a little, all alike.
    const m = unit(along(along(up, d, 0.08), x, c * 0.3));
    const col = blend(blend(ASH, SHAFT, c == 0 ? 0.45 : 0), CHAR, ease(t * 1.7 - 0.8) * 0.85);
    return [q, m, tone(col, pale * (i % 2 ? 1 : 0.93) * (1 - 0.2 * a))];
  });
  if (fine) {
    const path = [0, 0.04, 0.2, 0.45, 0.7, 0.9].map(shaft);
    tube(
      o,
      path,
      i => [wide * 0.07 * (1 - i / 6.5)],
      5,
      (_, i) => blend(SHAFT, ASH, i / 6),
      up,
      false,
      HORNY,
    );
  }
  cast(o, from, q => vaned(d, wide, across(root, q, x)));
};
