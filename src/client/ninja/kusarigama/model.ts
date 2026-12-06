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

/** Metres: the shaft forward of the grip and behind it, and how far the ring hangs behind that. */
export const SHAFT = { top: 0.28, butt: 0.17, ring: 0.02 };

/** The blade: how far it comes out, its width at the shaft, its thickness, how far under the shaft's top it sits, and how it rises then falls toward the hand. */
const BLADE = { long: 0.25, wide: 0.05, thick: 0.005, under: 0.03, rise: 0.022, fall: 0.115 };

/** How much the normals of the blade's sides turn over it. */
const HOLLOW = 0.9;

const WOOD = [0.16, 0.085, 0.045];
const BAND = [0.46, 0.48, 0.52];
const BODY = [0.15, 0.15, 0.165];
const EDGE = [0.66, 0.68, 0.72];
/** The wrap: a dark indigo cord, off the wood's brown. */
const WRAP = [0.07, 0.075, 0.12];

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
  const wide = BLADE.wide * (1 - t * t) ** 0.75;
  const half = (BLADE.thick / 2) * (1 - 0.8 * t);
  return { x, spine, bevel: spine + wide * 0.55, edge: spine + wide, half };
};

/** The sickle's blade: flat iron sides, a bright ground bevel and the edge on its inner curve. */
const blade = (out: number[], lod: Lod) => {
  const steps = [4, 7, 14][lod];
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
    const R = 0.0125;
    const oval: Vec3 = [1.12, 0.92, 1];
    const { top, butt } = SHAFT;
    // The shaft, a little thicker at both ends.
    const wood: [number, number][] = [
      [0, 0],
      [R * 0.85, 0],
      [R * 1.12, 0.006],
      ...(lod
        ? ([
            [R, 0.07],
            [R * 0.95, 0.3],
          ] as [number, number][])
        : []),
      [R * 1.02, top + butt - 0.006],
      [R * 0.8, top + butt],
      [0, top + butt],
    ];
    lathe(out, wood, lod, [0, 0, butt], WOOD, GLOSS, basis(0, 0), oval, 0);
    // The cord, a turn every two centimetres in hand, over the grip.
    const turns = [1, 4, 7][lod];
    const [from, long] = [0.095, 0.17];
    const wrap: [number, number][] = [[R * 1.02, 0]];
    for (let i = 0; i < turns; i++) {
      wrap.push([R * 1.22, (long * (i + 0.5)) / turns], [R * 1.1, (long * (i + 1)) / turns]);
    }
    lathe(out, wrap, lod, [0, 0, from], WRAP, WEAVE, basis(0, 0), oval, 0);
    // The collar that holds the blade's tang.
    // Its edges chamfered by half a millimetre, or plain from afar.
    const [a, b] = [R * 1.38, R * 1.44];
    const band: [number, number][] = lod
      ? [
          [R, 0],
          [a, 0.0005],
          [a, 0.001],
          [b, 0.004],
          [b, 0.0045],
          [b, 0.0535],
          [b, 0.054],
          [a, 0.057],
          [R, 0.058],
        ]
      : [
          [R, 0],
          [b, 0.003],
          [b, 0.055],
          [R, 0.058],
        ];
    lathe(out, band, lod, [0, 0, 0.074 - top], BAND, GLOSS, basis(0, 0), oval, 0);
    blade(out, lod);
    // The ring at the butt, which the chain is tied to.
    ring(
      out,
      0.015,
      0.0035,
      lod ? ((lod - 1) as Lod) : 0,
      [0, 0, butt + SHAFT.ring - 0.004],
      basis(Math.PI / 2, 0),
      NINJA_IRON,
      SHINE,
    );
    return out;
  });

/** The weight's half length and width (m). */
export const WEIGHT = [0.036, 0.021];

/** The chain's weight: a faceted steel plumb, cut flat, hanging forward (-z) from the origin. */
export const weight = (lod: Lod): number[] =>
  once(`hook weight ${lod}`, () => {
    const out: number[] = [];
    const sides = lod ? 6 : 4;
    const [h, w] = WEIGHT;
    const rings = [
      [0.35 * w, 0],
      [w, 0.55 * h],
      [w, 1.25 * h],
      [0.3 * w, 2 * h],
    ];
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
