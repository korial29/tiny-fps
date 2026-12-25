// The ninja's shoulder pads (the user, 2026-11-13, on his picture of a ninja's armour): on each
// shoulder three lames one over the other, the lowest the longest, each with a plain round end just
// past the arm, creased down its middle, sloping down over the shoulder to cover it (the user:
// discreet, but over the shoulders) and turned down onto the arm at its end. A
// piece of their own, built once for the right shoulder and mirrored: carried at the arm's joint,
// bent from the collarbone to the arm (hang.ts). And his collar,
// on the chest at the neck's foot (collar.ts).
import { FORGED, GLOSS, STRIDE, cross, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, turn } from '../rig';
import type { Quat } from '../rig';
import { room } from '../verts';
import { ease, span } from '../shape/ease';
import { slopes } from '../shape/normal';
import { bent } from './bent';
import { COLLAR_CLOTH, collar } from './collar';
import { lacing } from './lacing';
import { bend } from '../armor/bell/bend';
import type { Bend } from '../armor/bell/bend';
import { BELL, SHELL } from '../armor/bell/data';
import { bellAt } from '../armor/bell/pose';
import { BAND, bell, bellN } from '../armor/bell/shape';
import {
  AFT,
  BEVEL,
  CLEAR,
  CORDS,
  CROWN,
  EASE,
  FALL,
  FORE,
  LAMES,
  LIP,
  PADDING,
  RIM,
  RISE,
  SEAT,
  SLATE,
  SLOPE,
  STACK,
  THICK,
  WIDE,
} from './data/pads';
import { SMALL, padAt } from './hang';
import { ID, ORIGIN, mesh } from '../render/store';
import type { Pieces } from '../render/store';
import type { Out } from '../verts';
import { HOLE, LACE, LACE_DARK, LACE_SHADE, PUNCHED } from './data/lacing';

/**
 * The shoulder under the pads (the user, 2026-11-13: the pads went into the shoulder): the top of
 * the skin round the arm's joint as he stands, measured on it: rising to the neck, falling fast past
 * the joint, and fore and aft.
 * A lame stays `CLEAR` over it, each one `STACK` more than the one under.
 */
const shoulder = (x: number, z: number) => {
  const out = Math.max(x - 0.02, 0);
  const t = Math.min(Math.max((x + 0.04) / 0.06, 0), 1);
  const [front, back] = [FRONT[0] + (FRONT[1] - FRONT[0]) * t, REAR[0] + (REAR[1] - REAR[0]) * t];
  return 0.038 - 0.4 * x - out * (0.5 + 18 * out) - (z < 0 ? front : back) * z * z;
};
/**
 * How fast it falls in front (the user, 2026-11-13: wrap the front of the shoulders), by the neck
 * and from over the joint on: there the skin falls some 4 cm in 6, by the neck far less.
 */
const FRONT = [3, 9];
/**
 * And behind (the user, 2026-11-17: wrap the shoulder round to the back): level by the neck, over
 * the blade; falling past the joint, round the back of the arm. 7 there went 1 mm into her shoulder
 * behind the joint, where her skin falls less than his. 2.5 by the neck went 1 mm into her trapezius
 * under the back edge of the smaller lames (2026-12-11), [2, 5.5] within 2 mm of it under the ones
 * lying closer (2026-12-25).
 */
const REAR = [1.4, 5];
/** A lame's half width at `v` along it, a share of its widest: straight, then a plain round end. */
// A plain round end (the user, 2026-11-17: a simpler edge; it tapered straight to a point, three of
// them a zigzag).
const across = (v: number) =>
  v < WIDE ? 0.85 + (0.15 * v) / WIDE : Math.sqrt(Math.max(1 - ((v - WIDE) / (1 - WIDE)) ** 2, 0));

/** How far the point at `u`, `v` of lame `i` is from its outline (m), roughly: along its sides, then round its end. */
const edge = (i: number, u: number, v: number) => {
  const l = LAMES[i];
  const az = l[2] * (u < 0 ? FORE : AFT).wide;
  if (v <= WIDE) {
    return (1 - Math.abs(u)) * across(v) * az;
  }
  // Round the end, an ellipse of these half axes: the share of the way out from its middle, times
  // its radius that way.
  const ax = (l[1] - l[0]) * (1 - WIDE);
  const t = (v - WIDE) / (1 - WIDE);
  const zz = Math.abs(u) * Math.sqrt(Math.max(1 - t * t, 0));
  const r = Math.hypot(t, zz);
  return ((1 - r) * Math.hypot(ax * t, az * zz)) / r;
};

/** The lame `i` at `u` across it (-1 its front edge, 1 its back) and `v` along it, `d` under its top. */
export const lame = (i: number, u: number, v: number, d = 0): Vec3 => {
  const l = LAMES[i];
  const w = across(v);
  const fore = u < 0;
  const half = fore ? FORE : AFT;
  const [x, z] = [l[0] + (l[1] - l[0]) * v, 0.01 + u * w * l[2] * half.wide];
  const y = l[3] - SLOPE * v + RISE * v ** 3 - FALL * w * Math.abs(u) ** CROWN * half.fall;
  // Eased onto the shoulder rather than bent onto it at once: no kink where it starts to follow it.
  const [a, b] = [y, shoulder(x, z) + CLEAR + i * STACK];
  const roll = BEVEL.drop * (1 - Math.min(edge(i, u, v) / BEVEL.width, 1)) ** 2;
  const seat = SEAT.drop * (1 - ease(span(x, SEAT.x[0], SEAT.x[1])));
  const lip =
    (LIP.drop[i] + LIP.aft * u - LIP.sides * u * u) * Math.max(1 - (x - l[0]) / LIP.len, 0) ** 2;
  return [x, (a + b + Math.sqrt((a - b) ** 2 + EASE * EASE)) / 2 - roll - seat - lip - d, z];
};

/** The lame's top's normal at `u`, `v`, off its slopes: shaded round, not in facets. */
export const lameN = (i: number, u: number, v: number): Vec3 => {
  // At its tip its sides meet: the slopes just short of it.
  const n = slopes((a, b) => lame(i, a, b), u, Math.min(v, 0.995), 1e-3, [-1, 0], [1, 1]);
  const k = (Math.hypot(...n) || 1) * (n[1] < 0 ? -1 : 1);
  return [n[0] / k, n[1] / k, n[2] / k];
};

/**
 * Where across lame `i` at `v`, fore (`side` -1) or aft (1), its outline is `e` metres away; round
 * its end, where its sides close in, never past ROLL_SHARE of the way in per BEVEL.width (its
 * columns kept apart there: drawn to a point they twisted into slivers).
 */
const inset = (i: number, v: number, e: number, side: number) => {
  let [lo, hi] = [0, 1];
  for (let k = 0; k < 30; k++) {
    const m = (lo + hi) / 2;
    [lo, hi] = edge(i, m * side, v) > e ? [m, hi] : [lo, m];
  }
  return side * Math.max((lo + hi) / 2, 1 - (ROLL_SHARE * e) / BEVEL.width);
};
/** The most of a lame's half width its rolled edge's columns take. */
const ROLL_SHARE = 0.35;

/**
 * Lame `i`'s places across at `v`, front to back: at full detail its edge, the rolled edge's middle
 * and its inner side, `mid` even steps over the rest, then the same behind; the far one's edge and
 * the roll's inner side only.
 */
const columns = (i: number, v: number, mid: number, far: boolean) => {
  const [f, a] = [inset(i, v, BEVEL.width, -1), inset(i, v, BEVEL.width, 1)];
  const middle = Array.from({ length: mid + 1 }, (_, k) => {
    const s = -1 + (2 * k) / mid;
    return s < 0 ? -s * f : s * a;
  });
  return far
    ? [-1, ...middle, 1]
    : [-1, inset(i, v, BEVEL.width * 0.4, -1), ...middle, inset(i, v, BEVEL.width * 0.4, 1), 1];
};

/**
 * Lame `i`'s places along, from its inner end: its lip's foot and its top, even steps to where its
 * end's roll starts, then the roll's middle and its tip; the far one's lip and even steps.
 */
const rows = (i: number, mid: number, far: boolean) => {
  const lip = LIP.len / (LAMES[i][1] - LAMES[i][0]);
  if (far) {
    return [0, ...Array.from({ length: mid }, (_, r) => lip + ((1 - lip) * r) / (mid - 1))];
  }
  const ax = (LAMES[i][1] - LAMES[i][0]) * (1 - WIDE);
  const roll = (e: number) => WIDE + (1 - WIDE) * (1 - e / ax);
  const start = roll(BEVEL.width);
  return [
    0,
    ...Array.from({ length: mid }, (_, r) => lip + ((start - lip) * r) / (mid - 1)),
    roll(BEVEL.width * 0.4),
    1,
  ];
};

/** Where lame `i` ends at `z` (its outer x, at rest), or undefined where it is not as wide. */
const end = (i: number, z: number) => {
  const l = LAMES[i];
  const w = Math.abs(z - 0.01) / (l[2] * (z < 0.01 ? FORE : AFT).wide);
  return w < 1 ? l[0] + (l[1] - l[0]) * (WIDE + (1 - WIDE) * Math.sqrt(1 - w * w)) : undefined;
};

/** The pad's top at `x`, `z` (at rest): the highest of its lames there, or -Infinity off them. */
const top = (x: number, z: number) => {
  let y = -Infinity;
  LAMES.forEach((l, i) => {
    const v = (x - l[0]) / (l[1] - l[0]);
    if (v < 0 || v > 1) {
      return;
    }
    const u = (z - 0.01) / (Math.max(across(v), 1e-9) * l[2] * (z < 0.01 ? FORE : AFT).wide);
    if (Math.abs(u) <= 1) {
      y = Math.max(y, lame(i, u, v)[1]);
    }
  });
  return y;
};

/** The padding's band under the lames, round their inner half from one side to the other: its quads' corners. */
const padding = (): Vec3[][] => {
  const { deep, along } = PADDING;
  const last = LAMES.length - 1;
  // Back along the lowest lame's side, over the upper ones' corners and across the top one's inner end.
  const half: number[][] = [
    ...along.map(v => [0, 1, v]),
    ...LAMES.slice(1).map((_, i) => [i + 1, 1, 0]),
    [last, 0.5, 0],
  ];
  const path = [
    ...half,
    [last, 0, 0],
    ...[...half].reverse().map(([i, side, v]) => [i, -side, v]),
  ].map(([i, side, v]) => {
    const u = side * PADDING.in;
    const p = lame(i, u, v, THICK);
    // Straight in under the lame, short of its lip.
    const n = lameN(i, u, Math.max(v, 0.3));
    return [p, [0, 1, 2].map(k => p[k] - deep * n[k]) as Vec3];
  });
  return path.slice(1).map((b, k) => [path[k][0], b[0], b[1], path[k][1]]);
};

/** A lame's even quads across and along it (its top shaded round), within its rolled edge. */
const [LAME_COLS, LAME_ROWS] = [8, 5];
/**
 * A lame's quads: its top and underside, its inner end, its front and back edges; two columns each
 * side and two rows at its end for the rolled edge.
 */
export const LAME_QUADS =
  (LAME_COLS + 4) * (LAME_ROWS + 2) * 2 + LAME_COLS + 4 + (LAME_ROWS + 2) * 2;
/**
 * A lame's top's shade at `u`, `v`: 1, lighter across its rolled edge up to RIM at the very edge.
 * Shades from 1 up to under 2 are steel (2 is the bells' band, 3 up the lacing, LACE in lacing.ts).
 */
const gleam = (i: number, u: number, v: number) =>
  1 + (RIM - 1) * Math.max(1 - edge(i, u, v) / BEVEL.width, 0) ** 0.65;

/** Built once at each level: the full one, and the far one (`pads()`'s `far`). */
const made: number[][][] = [];

/**
 * A far runner's pieces: a lame's quads across and along it, the bell's
 * round it and the heights down it where its rows meet (the band's row kept as it is).
 */
const FAR = { cols: 4, rows: 3, bell: 10, down: [0, 0.2, 0.4, 0.55, 8 / 12, 9 / 12, 1] };

/** The right pad at rest: triangles of [x, y, z, nx, ny, nz, shade], the shade 1 on top. Coarser `far`. */
const make = (far: boolean) => {
  const [COLS, ROWS] = far ? [FAR.cols, FAR.rows] : [LAME_COLS, LAME_ROWS];
  let out: number[] = [];
  const quad = (p: Vec3[], shade: number) => {
    // Its normal off its diagonals; its corners wound to face that way. Where the lame's sides meet
    // at its tip a quad can close to a point: up, then (it draws nothing).
    const n = cross(sub(p[2], p[0]), sub(p[1], p[3]));
    const k = Math.hypot(...n);
    const [nx, ny, nz] = k > 1e-12 ? [n[0] / k, n[1] / k, n[2] / k] : [0, 1, 0];
    [0, 2, 1, 0, 3, 2].forEach(i => out.push(...p[i], nx, ny, nz, shade));
  };
  for (let l = 0; l < LAMES.length; l++) {
    const vs = rows(l, ROWS, far);
    const us = vs.map(v => columns(l, v, COLS, far));
    const cols = us[0].length - 1;
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r + 1 < vs.length; r++) {
        // Its top, wound to face up, each corner with the surface's own normal; its underside.
        const uv: [number, number][] = [
          [us[r][c], vs[r]],
          [us[r + 1][c], vs[r + 1]],
          [us[r + 1][c + 1], vs[r + 1]],
          [us[r][c + 1], vs[r]],
        ];
        const from = out.length;
        quad(
          uv.map(([u, v]) => lame(l, u, v)),
          1,
        );
        // Each corner its own normal, and lighter the nearer the edge.
        [0, 2, 1, 0, 3, 2].forEach((i, k) => {
          const o = from + k * 7 + 3;
          [out[o], out[o + 1], out[o + 2]] = lameN(l, uv[i][0], uv[i][1]);
          out[o + 3] = gleam(l, uv[i][0], uv[i][1]);
        });
        quad(
          [uv[0], uv[3], uv[2], uv[1]].map(([u, v]) => lame(l, u, v, THICK)),
          0.4,
        );
      }
      // Its inner end's edge.
      const [u0, u1] = [us[0][c], us[0][c + 1]];
      quad([lame(l, u0, 0), lame(l, u1, 0), lame(l, u1, 0, THICK), lame(l, u0, 0, THICK)], 0.7);
    }
    for (let r = 0; r + 1 < vs.length; r++) {
      const [v0, v1] = [vs[r], vs[r + 1]];
      // Its front and back edges, the thickness of its rolled edge, catching the light as it does.
      quad([lame(l, -1, v1), lame(l, -1, v0), lame(l, -1, v0, THICK), lame(l, -1, v1, THICK)], RIM);
      quad([lame(l, 1, v0), lame(l, 1, v1), lame(l, 1, v1, THICK), lame(l, 1, v0, THICK)], RIM);
    }
  }
  if (!far) {
    // Too thin to be seen from afar.
    padding().forEach(q => quad(q, PADDING.shade));
    lacing(top, end, quad, CORDS);
  }
  const pad = out;
  out = [];
  const [BC, BR] = [far ? FAR.bell : 20, 12];
  const down = far ? FAR.down : Array.from({ length: BR + 1 }, (_, r) => r / BR);
  for (let c = 0; c < BC; c++) {
    const [u0, u1] = [(2 * c) / BC - 1, (2 * (c + 1)) / BC - 1];
    for (let r = 0; r + 1 < down.length; r++) {
      const [v0, v1] = [down[r], down[r + 1]];
      // Its outer face, each corner with the surface's own normal.
      const from = out.length;
      quad(
        [bell(u0, v0), bell(u0, v1), bell(u1, v1), bell(u1, v0)],
        BAND.rows.some(b => v0 === b / BR && v1 === (b + 1) / BR) ? BAND.shade : 1,
      );
      [
        [u0, v0],
        [u1, v1],
        [u0, v1],
        [u0, v0],
        [u1, v0],
        [u1, v1],
      ].forEach(([u, v], i) => {
        const [n, o] = [bellN(u, v), from + i * 7 + 3];
        // Out, as the flat normal the quad was wound by.
        const k = n[0] * out[o] + n[1] * out[o + 1] + n[2] * out[o + 2] < 0 ? -1 : 1;
        [out[o], out[o + 1], out[o + 2]] = [n[0] * k, n[1] * k, n[2] * k];
      });
      quad(
        [bell(u0, v0, SHELL), bell(u1, v0, SHELL), bell(u1, v1, SHELL), bell(u0, v1, SHELL)],
        0.4,
      );
    }
    quad([bell(u0, 1), bell(u1, 1), bell(u1, 1, SHELL), bell(u0, 1, SHELL)], 0.7);
  }
  return [pad, out];
};

/** The point `p` of the right pad at rest and its normal `n`, drawn on the shoulder `side` in the pose `s`. */
export const lameAt = (
  s: { pos: Vec3[]; rot: Quat[] },
  side: number,
  build: number,
  p: Vec3,
  n: Vec3,
): [Vec3, Vec3] => {
  const { t, q, e } = padAt(s, side, build);
  const k = build ? SMALL : 1;
  const [a, b] = bend([p[0] * side, p[1], p[2]], [n[0] * side, n[1], n[2]], e);
  const x = turn(q, [a[0] * k, a[1] * k, a[2] * k]);
  return [[x[0] + t[0], x[1] + t[1], x[2] + t[2]], turn(q, b)];
};

/**
 * Appends the ninja's shoulder pads and his collar on the solved pose `s`, the pads forged
 * steel in SLATE, the collar in COLLAR_CLOTH;
 * smaller on the woman (`build`). Or the `marine`'s shoulder bells in `color`, and no collar, with a band
 * round them in `band` (the astronaut's team colour on his white bells).
 */
export const pads = (
  out: Out,
  s: { pos: Vec3[]; rot: Quat[] },
  build = 0,
  color = [0.5, 0.5, 0.5],
  marine = false,
  band = color,
  /** A far runner's: fewer quads. */
  far = false,
  /** The frame's pieces of the store: each pad and the collar go there, built once (store.ts). */
  list?: Pieces,
  /** Reuse the layered shoulder pieces without the ninja's collar. */
  shouldersOnly = false,
  /** A close runner's: the collar stitched (collar.ts). */
  fine = false,
  /** The laser rifle in a marine's hands, for its butt against his right bell (armor/bell/press.ts). */
  rifle = false,
) => {
  const [lames, shell] = (made[+far] ??= make(far));
  const pad = marine ? shell : lames;
  // Hers smaller; her bells slimmer still (the user, 2026-11-13: over the shoulder, but finer).
  const k = build ? (marine ? BELL.fem : SMALL) : 1;
  /** The piece `m` into `to` at `o` turned by `rot`, `kk` its size, mirrored with `side` -1; of `cloth` when given, matte. */
  const place = (
    to: Out,
    m: number[],
    o: Vec3,
    rot: Quat,
    side: number,
    kk: number,
    cloth?: number[],
    e?: Bend,
  ) => {
    let w = to.length;
    const dst = room(to, (m.length / 7) * STRIDE);
    const [qx, qy, qz, qw] = rot;
    const [B, at] = e ? bent(m, side, e) : [];
    for (let i = 0; i < m.length; i += 7 * 3) {
      // Mirrored: its corners in the other order.
      for (let c = 0; c < 3; c++) {
        const j = i + (side > 0 ? c : (3 - c) % 3) * 7;
        // turn() written out, in plain numbers: a pad is some three thousand vertices a frame.
        let x = m[j] * kk * side;
        let y = m[j + 1] * kk;
        let z = m[j + 2] * kk;
        let nx = m[j + 3] * side;
        let ny = m[j + 4];
        let nz = m[j + 5];
        if (B && at) {
          // Bent toward the arm.
          const b = at[j / 7];
          x = B[b] * kk;
          y = B[b + 1] * kk;
          z = B[b + 2] * kk;
          nx = B[b + 3];
          ny = B[b + 4];
          nz = B[b + 5];
        }
        const tx = 2 * (qy * z - qz * y);
        const ty = 2 * (qz * x - qx * z);
        const tz = 2 * (qx * y - qy * x);
        dst[w] = o[0] + (x + qw * tx + qy * tz - qz * ty);
        dst[w + 1] = o[1] + (y + qw * ty + qz * tx - qx * tz);
        dst[w + 2] = o[2] + (z + qw * tz + qx * ty - qy * tx);
        const sx = 2 * (qy * nz - qz * ny);
        const sy = 2 * (qz * nx - qx * nz);
        const sz = 2 * (qx * ny - qy * nx);
        dst[w + 3] = nx + qw * sx + qy * sz - qz * sy;
        dst[w + 4] = ny + qw * sy + qz * sx - qx * sz;
        dst[w + 5] = nz + qw * sz + qx * sy - qy * sx;
        // The marine's band and the ninja's lacing in `band`, its holes dark; the lames' rolled edges lighter steel.
        const code = m[j + 6];
        const [banded, laced] = [code == BAND.shade, code == LACE || code == LACE_DARK];
        const rgb =
          code == HOLE ? PUNCHED : banded || laced ? band : (cloth ?? (marine ? color : SLATE));
        const shade = banded || code == HOLE ? 1 : laced ? LACE_SHADE[+(code == LACE_DARK)] : code;
        const steel = !cloth && (banded || (code >= 1 && code < BAND.shade));
        dst[w + 6] = rgb[0] * shade;
        dst[w + 7] = rgb[1] * shade;
        // The ninja's are forged steel (the user, 2026-12-06; brushed TWILL as his guard before, gold GILT first).
        dst[w + 8] = steel ? (marine ? GLOSS : FORGED) : -1;
        dst[w + 9] = rgb[2] * shade;
        w += STRIDE;
      }
    }
    to.length = w;
  };
  /** Into the frame's vertices, or the piece made once into the store and placed there. */
  const lay = (
    key: string,
    m: number[],
    { t: o, q: rot, e }: { t: Vec3; q: Quat; e?: Bend },
    side: number,
    cloth?: number[],
  ) =>
    list
      ? list.push({
          m: mesh(`${key} ${+far} ${+marine} ${color} ${band} ${side}`, v =>
            place(v, m, ORIGIN, ID, side, 1, cloth),
          ),
          q: rot,
          t: o,
          k,
          ...(e && { e }),
        })
      : place(out, m, o, rot, side, k, cloth, e);
  for (const side of [1, -1]) {
    lay('pad', pad, marine ? bellAt(s, side, build, rifle) : padAt(s, side, build), side);
  }
  if (!marine && !shouldersOnly) {
    const level = far ? 0 : fine ? 2 : 1;
    lay(`collar${level}`, collar(level), { t: s.pos[J.NECK], q: s.rot[J.CHEST] }, 1, COLLAR_CLOTH);
  }
};
