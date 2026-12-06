// The ammunition models: the rifle cell, the rail gun battery and the capsule.
import { TAU } from '../../shared/physics';
import { tri } from '../flag';
import { GLOSS } from '../mesh';
import type { Vec3 } from '../mesh';
import { tube } from './loft';
import type { Paint, Station } from './loft';
import { DARK, copper, core, glow, metal, shade, steel } from './paint';
import { olive, red } from './rifle';

/** The rifle's power cell, built once: a box of olive metal along its own forward from its foot, a red band near the foot. */
export const cell = (lod: number): number[] =>
  (packs[lod] ??= ((out: number[]) => {
    const n = lod ? 8 : 4;
    tube(
      out,
      [
        [0, 0, 0, 0],
        [0.003, 0, 0.022, 0.03],
        [0.1, 0, 0.022, 0.03],
        [0.102, 0, 0, 0],
      ],
      n,
      olive,
    );
    tube(
      out,
      [
        [0.01, 0, 0.0228, 0.0308],
        [0.02, 0, 0.0228, 0.0308],
      ],
      n,
      red,
    );
    return out;
  })([]));
const packs: number[][] = [];

/**
 * The mouth of a gun's battery seat, in the battery's frame: a dark disc a little wider than it,
 * laid on the slanted shell where the battery goes in, 2 mm out of it. `rims`: the shell's
 * distance from the battery's foot, in 0.1 mm, round two rings of 12 points.
 */
const wellHole = (rims: [number, number[]][]) => {
  const out: number[] = [];
  const at = (k: number, j: number): Vec3 => [
    rims[k][0] * Math.cos((j * TAU) / 12),
    rims[k][0] * Math.sin((j * TAU) / 12),
    0.002 - rims[k][1][j % 12] / 1e4,
  ];
  for (let j = 0; j < 12; j++) {
    const c = [0.01, 0.01, 0.012];
    tri(out, [0, 0, -0.0198], at(0, j), at(0, j + 1), c);
    tri(out, at(0, j), at(1, j), at(1, j + 1), c);
    tri(out, at(0, j), at(1, j + 1), at(0, j + 1), c);
  }
  return out;
};
/** The Hunter's pistol's (measured on the plasma pistol's shell before 2026-12-06, which his kept). */
export const WELL_HOLE = wellHole([
  [0.0086, [226, 239, 257, 260, 258, 239, 226, 227, 225, 221, 225, 227]],
  [0.0172, [235, 278, 314, 320, 315, 278, 235, 237, 233, 225, 233, 237]],
]);
/** The plasma pistol's, measured on its slim smooth hull near (plasma/hull.ts, the user, 2026-12-06). */
export const PLASMA_WELL = wellHole([
  [0.0086, [225, 232, 250, 256, 250, 232, 225, 224, 224, 224, 224, 224]],
  [0.0172, [243, 269, 292, 304, 292, 271, 243, 234, 223, 222, 223, 234]],
]);

/**
 * The gun's battery (the user, 2026-11-08), built once: a gunmetal cell in the grip, along its own
 * forward from its foot, which stands out under the lower shell with a band of glow round it.
 */
export const battery = (lod: number, bronze = false): number[] =>
  ((bronze ? bronzes : cells)[lod] ??= ((out: number[]) => {
    const n = lod ? 10 : 6;
    tube(
      out,
      [
        [0, 0, 0, 0],
        [0.003, 0, 0.016, 0.016],
        [0.09, 0, 0.016, 0.016],
        [0.092, 0, 0, 0],
      ],
      n,
      bronze ? worn : metal(0.35),
    );
    tube(
      out,
      [
        [0.008, 0, 0.0168, 0.0168],
        [0.018, 0, 0.0168, 0.0168],
      ],
      n,
      bronze ? ember : glow,
    );
    return out;
  })([]));
export const cells: number[][] = [];
/**
 * The battery of the Hunter's pistol (the user, 2026-11-26: the pistol's colour, not the marine's
 * violet): its worn bronze, the band an ember as the pistol's lights (pistol.ts).
 */
const bronzes: number[][] = [];
const BRONZE = [0.34, 0.25, 0.15];
const BRONZE_RIM = [0.21, 0.155, 0.1];
/** On GLOSS as the pistol: polished metal's layer would reflect the sky and turn it violet again. */
const worn: Paint = (p, n) => {
  const [r, g, , b] = shade(BRONZE_RIM, BRONZE)(p, n);
  return [r, g, GLOSS, b];
};
const ember: Paint = () => [2.2, 0.48, -2, 0.13];

/**
 * The rail gun's cell (the user, 2026-11-08: its batteries in view), built once for each of 9 steps
 * of `level` (0 to 1): a threaded copper base (it screws into the socket on the gun), a column of
 * violet lightning as high as the level in a dark glass tube, in a cage of three steel posts, and a
 * cap with its terminal, standing along its own forward from its base.
 */
export const capsule = (lod: number, level = 1): number[] => {
  const l = Math.round(Math.min(Math.max(level, 0), 1) * 8);
  return (caps[lod * 9 + l] ??= ((out: number[]) => {
    const n = lod ? 10 : 6;
    tube(
      out,
      [
        [0, 0, 0, 0],
        ...[0.001, 0.003, 0.005, 0.007, 0.009, 0.011, 0.014].map((f, i): Station => [
          f,
          0,
          0.0175 + 0.0015 * (i % 2),
          0.0175 + 0.0015 * (i % 2),
        ]),
        [0.016, 0, 0.012, 0.012],
      ],
      n,
      copper,
    );
    const top = 0.014 + 0.006 * l;
    if (l) {
      tube(
        out,
        [
          [0.014, 0, 0.009, 0.009],
          [top, 0, 0.009, 0.009],
          [top + 0.001, 0, 0, 0],
        ],
        n,
        core,
      );
    }
    if (l < 8) {
      tube(
        out,
        [
          [top, 0, 0, 0],
          [top + 0.001, 0, 0.0095, 0.0095],
          [0.062, 0, 0.0095, 0.0095],
          [0.066, 0, 0, 0],
        ],
        n,
        shade(DARK, [0.2, 0.18, 0.3]),
      );
    }
    for (let k = 0; k < 3; k++) {
      const [c, s] = [Math.cos((k * TAU) / 3), Math.sin((k * TAU) / 3)];
      tube(
        out,
        [
          [0.014, 0.016 * s, 0.0025, 0.0025, 0.016 * c],
          [0.066, 0.016 * s, 0.0025, 0.0025, 0.016 * c],
        ],
        3,
        steel,
      );
    }
    tube(
      out,
      [
        [0.064, 0, 0.019, 0.019],
        [0.072, 0, 0.017, 0.017],
        [0.074, 0, 0.005, 0.005],
        [0.08, 0, 0.005, 0.005],
        [0.081, 0, 0, 0],
      ],
      n,
      steel,
    );
    return out;
  })([]));
};
const caps: number[][] = [];
