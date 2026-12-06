// The kusarigama's solid pieces (the user, 2026-12-03): the sickle and the chain's weight. In model
// space as place() takes it (x right, y up, -z forward): the shaft runs forward from the grip at the
// origin, the blade comes out to the right of its top, its edge toward the hand. Sizes from a
// Blender blockout. Built once per level of detail (0 far, 1 near, 2 in hand).
import { GLOSS, SHINE, STRIDE, WEAVE, basis } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { once } from '../../shape/cache';
import { lathe, ring } from '../../shape/lathe';
import { NINJA_IRON } from '../parts';
import type { Lod } from '../../shape/cache';
import {
  BAND,
  BEVEL,
  BLADE,
  BLADE_STEPS,
  BODY,
  BUTT_RING,
  COLLAR_AT,
  COLLAR_FAR,
  COLLAR_NEAR,
  COLLAR_R,
  CORD_WRAP,
  EDGE,
  HOLLOW,
  NARROW,
  OVAL,
  SHAFT,
  SHAFT_R,
  THIN,
  WEIGHT,
  WEIGHT_RINGS,
  WEIGHT_SIDES,
  WOOD,
  WOOD_PROFILE,
  WRAP,
} from './data';

export { SHAFT, WEIGHT } from './data';

/** A flat triangle's three vertices, its normal away from `from`. */
const tri = (
  out: number[],
  a: Vec3,
  b: Vec3,
  c: Vec3,
  from: Vec3,
  rgb: number[],
  layer = SHINE,
) => {
  const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  let n: Vec3 = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  const l = Math.hypot(...n);
  if (l < 1e-12) {
    return;
  }
  const away = n[0] * (a[0] - from[0]) + n[1] * (a[1] - from[1]) + n[2] * (a[2] - from[2]);
  const k = (away < 0 ? -1 : 1) / l;
  n = [n[0] * k, n[1] * k, n[2] * k];
  for (const p of away < 0 ? [a, c, b] : [a, b, c]) {
    out.push(...p, ...n, rgb[0], rgb[1], layer, rgb[2]);
  }
};

/** The blade's section `t` along it (0 to 1): its spine, the line its bevel starts on and its edge. */
const section = (t: number) => {
  const x = BLADE.long * t;
  const spine = BLADE.under - SHAFT.top - BLADE.rise * t + BLADE.fall * t * t;
  const wide = BLADE.wide * (1 - t * t) ** NARROW;
  const half = (BLADE.thick / 2) * (1 - THIN * t);
  return { x, spine, bevel: spine + wide * BEVEL, edge: spine + wide, half };
};

/** The sickle's blade: flat iron sides, a bright ground bevel and the edge on its inner curve. */
const blade = (out: number[], lod: Lod) => {
  const steps = BLADE_STEPS[lod];
  for (let i = 0; i < steps; i++) {
    const [s, e] = [section(i / steps), section((i + 1) / steps)];
    const core: Vec3 = [(s.x + e.x) / 2, 0, (s.spine + s.edge + e.spine + e.edge) / 4];
    const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, rgb: number[], layer = GLOSS) => {
      tri(out, a, b, c, core, rgb, layer);
      tri(out, a, c, d, core, rgb, layer);
    };
    const from = out.length;
    for (const y of [1, -1]) {
      const [h, g] = [s.half * y, e.half * y];
      quad([s.x, h, s.spine], [e.x, g, e.spine], [e.x, g, e.bevel], [s.x, h, s.bevel], BODY);
      quad([s.x, h, s.bevel], [e.x, g, e.bevel], [e.x, 0, e.edge], [s.x, 0, s.edge], EDGE, SHINE);
    }
    for (let v = from; v < out.length; v += STRIDE) {
      // Hollow ground: as a flat face, the whole of it flashed white in the sun at once.
      const t = out[v] / BLADE.long;
      const { spine, edge } = section(t);
      const n = [
        out[v + 3] + HOLLOW * (t - 0.5),
        out[v + 4],
        out[v + 5] + HOLLOW * ((out[v + 2] - spine) / (edge - spine || 1) - 0.5),
      ];
      const l = Math.hypot(...n);
      n.forEach((x, k) => (out[v + 3 + k] = x / l));
    }
    quad(
      [s.x, s.half, s.spine],
      [e.x, e.half, e.spine],
      [e.x, -e.half, e.spine],
      [s.x, -s.half, s.spine],
      BODY,
    );
  }
};

/** The sickle: a dark wooden shaft with a cord wrap, a steel collar, the blade and the butt's ring. */
export const sickle = (lod: Lod): number[] =>
  once(`sickle ${lod}`, () => {
    const out: number[] = [];
    const [R, oval] = [SHAFT_R, OVAL];
    const { top, butt } = SHAFT;
    const P = WOOD_PROFILE;
    // The shaft, a little thicker at both ends.
    const wood: [number, number][] = [
      [0, 0],
      ...P.butt.map(([r, z]): [number, number] => [R * r, z]),
      ...(lod ? P.near.map(([r, z]): [number, number] => [R * r, z]) : []),
      ...P.top.map(([r, z]): [number, number] => [R * r, top + butt + z]),
      [0, top + butt],
    ];
    lathe(out, wood, lod, [0, 0, butt], WOOD, GLOSS, basis(0, 0), oval, 0);
    // The cord, a turn every two centimetres in hand, over the grip.
    const turns = CORD_WRAP.turns[lod];
    const { from, long, r } = CORD_WRAP;
    const wrap: [number, number][] = [[R * r[0], 0]];
    for (let i = 0; i < turns; i++) {
      wrap.push([R * r[1], (long * (i + 0.5)) / turns], [R * r[2], (long * (i + 1)) / turns]);
    }
    lathe(out, wrap, lod, [0, 0, from], WRAP, WEAVE, basis(0, 0), oval, 0);
    // The collar that holds the blade's tang.
    // Its edges chamfered by half a millimetre, or plain from afar.
    const rs = [R, R * COLLAR_R[0], R * COLLAR_R[1]];
    const band = (lod ? COLLAR_NEAR : COLLAR_FAR).map(([i, z]): [number, number] => [rs[i], z]);
    lathe(out, band, lod, [0, 0, COLLAR_AT - top], BAND, GLOSS, basis(0, 0), oval, 0);
    blade(out, lod);
    // The ring at the butt, which the chain is tied to.
    ring(
      out,
      BUTT_RING[0],
      BUTT_RING[1],
      lod ? ((lod - 1) as Lod) : 0,
      [0, 0, butt + SHAFT.ring - BUTT_RING[2]],
      basis(Math.PI / 2, 0),
      NINJA_IRON,
      SHINE,
    );
    return out;
  });

/** The chain's weight: a faceted steel plumb, cut flat, hanging forward (-z) from the origin. */
export const weight = (lod: Lod): number[] =>
  once(`hook weight ${lod}`, () => {
    const out: number[] = [];
    const sides = WEIGHT_SIDES[lod ? 0 : 1];
    const [h, w] = WEIGHT;
    const rings = WEIGHT_RINGS.map(([r, z]) => [r * w, z * h]);
    const at = (k: number, i: number): Vec3 => {
      const a = (i * 2 * Math.PI) / sides;
      return [rings[k][0] * Math.cos(a), rings[k][0] * Math.sin(a), -rings[k][1]];
    };
    const core: Vec3 = [0, 0, -h];
    for (let i = 0; i < sides; i++) {
      for (let k = 0; k < 3; k++) {
        tri(out, at(k, i), at(k, i + 1), at(k + 1, i + 1), core, BAND);
        tri(out, at(k, i), at(k + 1, i + 1), at(k + 1, i), core, BAND);
      }
      tri(out, at(0, i), at(0, i + 1), [0, 0, 0], core, BAND);
      tri(out, at(3, i), at(3, i + 1), [0, 0, -2 * h], core, BAND);
    }
    return out;
  });
