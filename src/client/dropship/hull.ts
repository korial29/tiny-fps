// The dropship's hull: the hex-section loft with its corners chamfered and its ends rolled in, the
// armour plates on its flat faces (the gaps between them are the panel lines), the dorsal hump,
// the cockpit's slit windows, the team's paint (the spine, the flank stripes, the nose cheeks)
// and the bay at the rear.
import { PANE } from '../mesh';
import type { Vec3 } from '../mesh';
import { facets } from '../shape/sweep';
import {
  BAY_H,
  DARK,
  HULL,
  HULL_BEVEL,
  HULL_END,
  HULL_RGB,
  PLATE_GAP,
  PLATE_T,
  PLATES_Z,
  RAMP_W,
  RAMP_Y,
  RAMP_Z,
  SLITS,
  SPINE,
  STEEL,
} from '../../shared/tactics/dropship/data';
import { LEVEL, plate, slab } from './parts';

/** A station's six corners (x, y), from the bottom left round by the right. */
const corners = (s: readonly number[]): number[][] => {
  const [, bw, mw, tw, y0, ym, y1] = s;
  return [
    [-bw, y0],
    [bw, y0],
    [mw, ym],
    [tw, y1],
    [-tw, y1],
    [-mw, ym],
  ];
};

/** The station's section with each corner cut by `b` (12 points), shrunk toward its middle by `k`. */
const section = (s: readonly number[], b: number, k = 0): Vec3[] => {
  const c = corners(s);
  const my = (s[4] + s[6]) / 2;
  const pts = b
    ? c.flatMap((p, i) => {
        const [a, n] = [c[(i + 5) % 6], c[(i + 1) % 6]];
        const to = (q: number[]) => {
          const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
          return [p[0] + ((q[0] - p[0]) * b) / l, p[1] + ((q[1] - p[1]) * b) / l];
        };
        return [to(a), to(n)];
      })
    : c;
  return pts.map(([x, y]): Vec3 => [x * (1 - k), my + (y - my) * (1 - k), s[0]]);
};

/** A station at z with the section of the stations round it (linear between them). */
const stationAt = (z: number): number[] => {
  for (let i = 1; i < HULL.length; i++) {
    const [a, b] = [HULL[i - 1], HULL[i]];
    if (z <= a[0] && z >= b[0]) {
      const t = (a[0] - z) / (a[0] - b[0]);
      return a.map((v, k) => (k ? v + (b[k] - v) * t : z));
    }
  }
  return [...HULL[z > HULL[0][0] ? 0 : HULL.length - 1]];
};

/** The hull's rear end, whose bay's mouth is cut in it when it is `open`: its outline (x, y) and its z. */
export const stern = (): { at: Vec3[]; z: number } => ({
  at: section(HULL[0], HULL_BEVEL, 0.06),
  z: HULL[0][0],
});

/** With `open`, no rear end nor dark mouth: for who builds the inside (caves/ship/). */
export const hull = (out: number[], lod: number, paint: number[], open = false) => {
  const b = lod ? HULL_BEVEL : 0;
  const [rear, nose] = [HULL[0], HULL[HULL.length - 1]];
  const mid = (s: readonly number[]): Vec3 => [0, (s[4] + s[6]) / 2, s[0]];
  const end = (s: readonly number[], dz: number) => [s[0] + dz, ...s.slice(1)];
  const rings = [
    ...(open ? [] : [[mid(rear)]]),
    ...(lod ? [section(rear, b, 0.06)] : []),
    ...HULL.map((s, i) =>
      section(
        i === 0 && lod ? end(s, -HULL_END) : i === HULL.length - 1 && lod ? end(s, HULL_END) : s,
        b,
      ),
    ),
    ...(lod ? [section(nose, b, 0.12)] : []),
    [mid(nose)],
  ];
  facets(out, rings, () => HULL_RGB);
  if (lod) {
    plates(out);
    cockpit(out);
  }
  spine(out, lod, paint);
  flanks(out, lod, paint);
  if (!open) {
    bay(out);
  }
};

/**
 * The armour plates: on the upper slopes and the roof (what the tactics camera sees) split along
 * the body by PLATES_Z, one long plate a side on the lower slope, one a side on the cockpit's
 * shoulders.
 */
const plates = (out: number[]) => {
  const gap = PLATE_GAP + HULL_BEVEL * 0.6;
  const mid = (c: number[][]) => [0, (c[0][1] + c[3][1]) / 2];
  for (const [z0, z1] of PLATES_Z) {
    const s = stationAt((z0 + z1) / 2);
    const c = corners(s);
    for (const [i, j] of [
      [2, 3],
      [4, 5],
    ]) {
      plate(out, c[i], c[j], z0, z1, mid(c), gap, PLATE_T, STEEL);
    }
    for (const side of [-1, 1]) {
      const [x0, x1] = [SPINE.w + 0.08, s[3] - HULL_BEVEL];
      plate(
        out,
        [side * x0, s[6]],
        [side * x1, s[6]],
        z0,
        z1,
        [0, 0],
        PLATE_GAP,
        PLATE_T * 0.7,
        STEEL,
      );
    }
  }
  const [zA, zB] = [PLATES_Z[0][0], PLATES_Z[PLATES_Z.length - 1][1]];
  const c = corners(stationAt(0));
  plate(out, c[1], c[2], zA, zB, mid(c), gap, PLATE_T, STEEL);
  plate(out, c[5], c[0], zA, zB, mid(c), gap, PLATE_T, STEEL);
  const k = corners(stationAt(-3.7));
  plate(out, k[2], k[3], -3.0, -4.4, mid(k), gap, PLATE_T, STEEL);
  plate(out, k[4], k[5], -3.0, -4.4, mid(k), gap, PLATE_T, STEEL);
};

/** The dorsal hump: a slab with chamfered edges, the team's paint along its top. */
const spine = (out: number[], lod: number, paint: number[]) => {
  const { z0, z1, w, top } = SPINE;
  const roof = HULL[0][6];
  const h = (top - roof) / 2 + 0.05;
  slab(
    out,
    [0, roof + h - 0.05, (z0 + z1) / 2],
    LEVEL,
    [w, h, (z1 - z0) / 2],
    lod ? 0.18 : 0,
    STEEL,
  );
  slab(
    out,
    [0, top + 0.015, (z0 + z1) / 2 - 0.4],
    LEVEL,
    [w * 0.55, 0.03, (z1 - z0) * 0.32],
    0,
    paint,
  );
  // The sensor mast at its front: a raked blade.
  if (lod) {
    const r = 0.35;
    slab(
      out,
      [0, top + 0.18, z0 + 0.35],
      [
        [1, 0, 0],
        [0, Math.cos(r), Math.sin(r)],
        [0, -Math.sin(r), Math.cos(r)],
      ],
      [0.08, 0.28, 0.22],
      0.04,
      STEEL,
      -1,
      true,
    );
  }
};

/** The team's stripes along the waist and on the nose's cheeks. */
const flanks = (out: number[], lod: number, paint: number[]) => {
  for (const side of [-1, 1]) {
    const s = HULL[0];
    // Just above the waist on the upper slope, a band 0.3 m deep.
    const p = [side * s[2], s[5]];
    const q = [side * (s[2] - (s[2] - s[3]) * 0.24), s[5] + (s[6] - s[5]) * 0.24];
    plate(out, p, q, 3.3, -2.4, [0, s[5]], 0.02, PLATE_T * 1.6, paint, lod);
    if (lod) {
      const n = stationAt(-5.0);
      const c = corners(n);
      const [i, j] = side > 0 ? [1, 2] : [5, 0];
      plate(out, c[i], c[j], -4.7, -5.7, [0, (c[0][1] + c[3][1]) / 2], 0.08, PLATE_T, paint);
    }
  }
};

/** The cockpit's two slit windows on the nose's top slope, in glass (PANE) inside steel frames. */
const cockpit = (out: number[]) => {
  const [a, b] = [HULL[2], HULL[3]];
  const slope = Math.atan2(a[6] - b[6], a[0] - b[0]);
  const Z: Vec3 = [0, Math.sin(slope), Math.cos(slope)];
  const Y: Vec3 = [0, Math.cos(slope), -Math.sin(slope)];
  const zc = (a[0] + b[0]) / 2;
  const yc = (a[6] + b[6]) / 2;
  const len = Math.hypot(a[0] - b[0], a[6] - b[6]);
  for (const x of SLITS) {
    slab(
      out,
      [x, yc + 0.03, zc],
      [[1, 0, 0], Y, Z],
      [0.36, 0.05, len * 0.36],
      0.04,
      STEEL,
      -1,
      true,
    );
    slab(out, [x, yc + 0.075, zc], [[1, 0, 0], Y, Z], [0.29, 0.02, len * 0.3], 0, DARK, PANE);
  }
  // The side windows under them, one a side on the upper slope.
  for (const side of [-1, 1]) {
    const c = corners(stationAt(-5.15));
    const [p, q] = side > 0 ? [c[2], c[3]] : [c[4], c[5]];
    const g = 0.2;
    const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
    const l = Math.hypot(dx, dy);
    const X: Vec3 = [dx / l, dy / l, 0];
    const N: Vec3 = side > 0 ? [-X[1], X[0], 0] : [X[1], -X[0], 0];
    const m: Vec3 = [(p[0] + q[0]) / 2 + N[0] * 0.03, (p[1] + q[1]) / 2 + N[1] * 0.03, -5.0];
    slab(out, m, [X, N, [0, 0, 1]], [l / 2 - g, 0.02, 0.35], 0, DARK, PANE);
  }
};

/** The bay's dark mouth at the rear, behind the ramp, with its frame. */
const bay = (out: number[]) => {
  const z = RAMP_Z + 0.01;
  slab(out, [0, RAMP_Y + BAY_H / 2, z], LEVEL, [RAMP_W / 2, BAY_H / 2, 0.02], 0, DARK);
};
