import { SHINE, STRIDE, TWILL, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { panel } from '../../rover/mesh';
import { glow } from '../../flag/flag';
import { disc, lathe } from './lathe';

/**
 * The harpoon's close-up finish (lod 2, the own view; the user, 2026-11-24: rounder, more
 * detailed, lit buttons): a round scope on two ring mounts, its rubber eyecup toward the eye, a
 * flared objective and a sunshade, an elevation turret and a lit illumination knob, a red reticle
 * ring glowing in the eyepiece, and on the receiver's left side, toward the eye, a panel of three
 * lit buttons. Raised by `rise` with the rest of the action; made once.
 */
export const harpoonFine = (
  shell: Vec3,
  ridge: Vec3,
  iron: Vec3,
  rise: number,
  /** The own view's facets; fewer on a runner near by (lod 1). */
  close: boolean,
): number[] => {
  const metal: number[] = [];
  const glass: number[] = [];
  const lights: number[] = [];
  const Z: Vec3 = [0, 0, -1];
  const [X, Y]: Vec3[] = [
    [1, 0, 0],
    [0, 1, 0],
  ];
  const n = close ? 24 : 12;
  const small = close ? 16 : 8;
  // The scope's axis, along -z from the eyepiece; rows by distance from it. The eyepiece is
  // `back` behind the receiver's front, so both mounts stand on its closed tube (z above -0.12),
  // not over the open cradle and the bolt.
  const back = 0.12;
  const axis: Vec3 = [0.076, 0.19, back];
  lathe(
    metal,
    axis,
    Z,
    X,
    [
      [0.024, 0.021],
      [0.022, 0.03, iron],
      [0.026, 0.033, iron],
      [0.05, 0.033, iron],
      [0.054, 0.027, iron],
      [0.056, 0.028, ridge],
      [0.064, 0.028, ridge],
      [0.066, 0.023, ridge],
      [0.236, 0.023, shell],
      [0.268, 0.035, shell],
      [0.27, 0.037, ridge],
      [0.28, 0.037, ridge],
      [0.282, 0.035, ridge],
      [0.316, 0.035, shell],
      [0.318, 0.037, iron],
      [0.334, 0.037, iron],
      [0.337, 0.031, iron],
    ],
    n,
  );
  // The ring mounts: a clamp round the tube on a post down to the receiver's top.
  for (const z of [0.105, 0.205]) {
    lathe(
      metal,
      axis,
      Z,
      X,
      [
        [z - 0.008, 0.023],
        [z - 0.006, 0.026, ridge],
        [z + 0.006, 0.026, ridge],
        [z + 0.008, 0.023, ridge],
      ],
      n,
    );
    const foot: Vec3 = [0.022, 0.118, back - z];
    const top: Vec3 = [0.07, 0.17, back - z];
    const along = unit(sub(top, foot));
    lathe(
      metal,
      foot,
      along,
      Z,
      [
        [0, 0.008],
        [Math.hypot(...sub(top, foot)), 0.006, iron],
      ],
      close ? 10 : 6,
    );
  }
  // The elevation turret on top, ribbed, and the illumination knob on the left, toward the eye.
  const turret: Vec3 = [0.076, 0.19 + 0.02, back - 0.155];
  lathe(
    metal,
    turret,
    Y,
    X,
    [
      [0, 0.012],
      [0.004, 0.012, iron],
      [0.005, 0.014, ridge],
      [0.009, 0.014, ridge],
      [0.01, 0.013, iron],
      [0.016, 0.013, iron],
      [0.0175, 0.011, ridge],
    ],
    small,
  );
  disc(metal, [turret[0], turret[1] + 0.0175, turret[2]], Y, X, 0.011, small, ridge);
  const knob: Vec3 = [0.076 - 0.02, 0.19, back - 0.155];
  const L: Vec3 = [-1, 0, 0];
  lathe(
    metal,
    knob,
    L,
    Y,
    [
      [0, 0.011],
      [0.008, 0.011, iron],
      [0.009, 0.012, ridge],
      [0.014, 0.012, ridge],
      [0.015, 0.0095, ridge],
    ],
    small,
  );
  // The receiver's button panel on its left side: a dark plate with a bevelled edge.
  const [px, py0, py1, pz0, pz1] = [-0.056, 0.072, 0.11, -0.028, -0.132];
  const b = 0.004;
  const front: Vec3[] = [
    [px, py0 + b, pz0],
    [px, py1 - b, pz0],
    [px, py1 - b, pz1],
    [px, py0 + b, pz1],
  ];
  panel(metal, front, iron, L);
  for (const [y, u] of [
    [py1, 1],
    [py0, -1],
  ] as const) {
    panel(
      metal,
      [
        [px, y - u * b, pz0],
        [px + 0.012, y, pz0],
        [px + 0.012, y, pz1],
        [px, y - u * b, pz1],
      ],
      ridge,
      [-1, u, 0],
    );
  }
  for (const z of [pz0, pz1]) {
    panel(
      metal,
      [
        [px, py0 + b, z],
        [px, py1 - b, z],
        [px + 0.012, py1, z],
        [px + 0.012, py0, z],
      ],
      ridge,
      [0, 0, z === pz0 ? 1 : -1],
    );
  }
  // Each button in a raised bezel.
  const buttons: [number, Vec3][] = [
    [-0.052, [1, 0.1, 0.04]],
    [-0.08, [1, 0.1, 0.04]],
    [-0.108, [1, 0.45, 0.06]],
  ];
  for (const [z] of buttons) {
    lathe(
      metal,
      [px, 0.091, z],
      L,
      Y,
      [
        [0, 0.0085],
        [0.002, 0.0085, ridge],
        [0.0028, 0.0068, ridge],
      ],
      small,
    );
  }
  for (let i = 0; i < metal.length; i += STRIDE) {
    metal[i + 8] = TWILL;
  }
  // The lenses, dark green glass, polished.
  disc(glass, [axis[0], axis[1], back - 0.0235], [0, 0, 1], X, 0.021, n, [0.012, 0.05, 0.04]);
  disc(glass, [axis[0], axis[1], back - 0.336], Z, X, 0.031, n, [0.015, 0.07, 0.05]);
  for (let i = 0; i < glass.length; i += STRIDE) {
    glass[i + 8] = SHINE;
  }
  // The lights: the reticle's ring in the eyepiece, the illumination knob's cap, the buttons.
  const reticle = (r: number, w: number, rgb: Vec3) => {
    for (let i = 0; i < n; i++) {
      const [a0, a1] = [(2 * Math.PI * i) / n, (2 * Math.PI * (i + 1)) / n];
      const at = (a: number, q: number): Vec3 => [
        axis[0] + q * Math.cos(a),
        axis[1] + q * Math.sin(a),
        back - 0.023,
      ];
      panel(lights, [at(a0, r), at(a1, r), at(a1, r + w), at(a0, r + w)], rgb, [0, 0, 1]);
    }
  };
  reticle(0.009, 0.0016, [1, 0.12, 0.05]);
  disc(lights, [axis[0], axis[1], back - 0.023], [0, 0, 1], X, 0.0018, 6, [1, 0.12, 0.05]);
  disc(lights, [knob[0] - 0.0152, knob[1], knob[2]], L, Y, 0.0055, small, [1, 0.12, 0.05]);
  for (const [z, rgb] of buttons) {
    disc(lights, [px - 0.0029, 0.091, z], L, Y, 0.0062, small, rgb);
  }
  glow(lights, 0, 1.8);
  const out = [...metal, ...glass, ...lights];
  for (let i = 1; i < out.length; i += STRIDE) {
    out[i] += rise;
  }
  return out;
};
