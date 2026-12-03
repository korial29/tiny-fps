import { GLOSS, SHINE, STRIDE, TWILL, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { HELM_WIDTH, bronze, graphite, leather, light } from '../constants';
import { alloy, rim } from './constants';
import type { Model, Surface } from './types';
import { limb, panel, part, sweep } from './surface';

export function maskLining(m: Model) {
  part(m, 'Mask lining');
  limb(m, [0, 1.51, 0], [0, 1.68, 0], [0.085, 0.077, 0.097], [0.35, 0.25, 0.18], 0.97);
  const lining = m.out.length;
  limb(m, [0, 1.59, 0], [0, 1.86, 0.01], [0.084, 0.112, 0.144, 0.13, 0.058], graphite, 1, TWILL);
  for (let i = lining; i < m.out.length; i += STRIDE) {
    m.out[i] *= HELM_WIDTH;
  }
}

export function dreads(m: Model) {
  const { lod } = m;
  // The dreadlocks (the user, 2026-11-24, after a reference picture): separate locks rooted under
  // the shell's rim from each temple round to the nape, each falling on its own, of its own
  // length, with bronze rings. [degrees round the head from the side to the back, length, reach
  // out of the head, rings along it, and for those that fall over the chest, how far from the
  // middle they end].
  const DREADS: [number, number, number, number[], number?][] = [
    [-10, 0.44, 0.07, [0.4, 0.52], 0.16],
    [5, 0.37, 0.08, [0.5], 0.125],
    [20, 0.47, 0.085, [0.33, 0.45, 0.72], 0.2],
    [34, 0.43, 0.09, [0.3, 0.42, 0.7]],
    [48, 0.36, 0.085, [0.5]],
    [60, 0.48, 0.07, [0.28, 0.4]],
    [71, 0.39, 0.08, [0.55, 0.68]],
    [81, 0.5, 0.06, [0.3]],
  ];
  for (const s of [-1, 1]) {
    part(m, 'Dreads' + s);
    const steps = lod === 2 ? 7 : 4,
      sides = lod === 2 ? 8 : 5;
    DREADS.forEach(([degrees, length, reach, bands, chest], j) => {
      const a = (degrees * Math.PI) / 180,
        dx = s * Math.cos(a),
        dz = Math.sin(a);
      const root: Vec3 = [0.13 * HELM_WIDTH * dx, 1.795, 0.035 + 0.165 * dz];
      // The left ones stay inside the shoulder cannon's post.
      const out = s < 0 && degrees < 40 ? Math.min(reach, 0.045) : reach;
      const sway = j % 2 ? 0.02 : -0.015;
      // Out from under the rim, over, then straight down: a cubic Bezier.
      const knots: Vec3[] = chest
        ? [
            root,
            [root[0] + out * dx, root[1] + 0.012, root[2] + out * dz - 0.03],
            [s * (chest + 0.03), root[1] - 0.14, -0.2],
            [s * chest, root[1] - length, -0.29],
          ]
        : [
            root,
            [root[0] + out * dx, root[1] + 0.012, root[2] + out * dz],
            [root[0] + 1.25 * out * dx, root[1] - 0.35 * length, root[2] + 1.25 * out * dz],
            [root[0] + 1.35 * out * dx, root[1] - length, root[2] + 1.35 * out * dz + sway],
          ];
      const at = (t: number): Vec3 =>
        knots[0].map(
          (_, k) =>
            (1 - t) ** 3 * knots[0][k] +
            3 * (1 - t) ** 2 * t * knots[1][k] +
            3 * (1 - t) * t ** 2 * knots[2][k] +
            t ** 3 * knots[3][k],
        ) as Vec3;
      const thick = (t: number) => 0.022 - 0.008 * t - 0.009 * Math.max(0, (t - 0.85) / 0.15);
      const ts = Array.from({ length: steps + 1 }, (_, i) => (i / steps) ** 0.8);
      sweep(m, ts.map(at), ts.map(thick), sides, j % 2 ? graphite : leather);
      for (const t of bands) {
        const w = 0.012 / length;
        sweep(
          m,
          [t - 2 * w, t - w, t + w, t + 2 * w].map(at),
          [0, 0.005, 0.005, 0].map(r => thick(t) + r - (r ? 0 : 0.002)),
          sides,
          bronze,
          SHINE,
        );
      }
    });
  }
}

/** The helmet: its shell, the visor, the jaw, the temple rails, the optics and the rangefinder. */
export function helmet(m: Model) {
  const { lod } = m;
  const slices = [16, 36, 72][lod];
  const rings = [5, 10, 18][lod];
  // The shell's lower edge dips to the bridge of the nose and climbs to the temples.
  const brow = (a: number) =>
    1.731 + (0.116 * (1 - Math.cos(a))) / 2 + 0.022 * (1 - Math.exp(-((a / 0.55) ** 2)));
  // The eyes: two slots close to the bridge, a slit beyond them.
  const aperture = (a: number) => 0.005 + 0.031 * Math.exp(-((Math.abs(a) - 0.5) ** 2) / 0.05);
  const polar = (a: number, w: number, depth: number, y: number, z = 0): Vec3 => [
    HELM_WIDTH * w * Math.sin(a),
    y,
    z - depth * Math.cos(a),
  ];

  part(m, 'Cranial shell');
  const dome: Surface = (u, v) => {
    const a = (u - 0.5) * 2 * Math.PI,
      t = v * Math.PI * 0.4999;
    return polar(
      a,
      0.153 * Math.cos(t),
      0.181 * Math.cos(t),
      brow(a) + (2.01 - brow(a)) * Math.sin(t),
      0.132 * Math.sin(t) ** 1.35 + ((0.039 * (1 - Math.cos(a))) / 2) * Math.sin(2 * t),
    );
  };
  panel(m, dome, slices, rings, alloy);
  panel(
    m,
    (u, v) => {
      const a = (u - 0.5) * 2 * Math.PI;
      return polar(a, 0.147 + v * 0.006, 0.174 + v * 0.007, brow(a) - 0.003 * (1 - v));
    },
    slices,
    2,
    rim,
  );

  part(m, 'Visor grille');
  const visor: Surface = (u, v) => {
    const a = (u - 0.5) * 3.36;
    // Set back inside the shell and the jaw, its top under the brow's rim: no two faces share a place.
    return polar(a, 0.1455, 0.1705, brow(a) + 0.004 - (aperture(a) + 0.006) * (1 - v));
  };
  // The eyes are glossy black lenses: a highlight, but no sky in them, which would turn them blue.
  panel(m, visor, slices, 2, [0.012, 0.012, 0.014], false, GLOSS);

  // A bevel around the mouth and two dished cheeks are sculpted into one shell.
  const smoothStep = (lo: number, hi: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - lo) / (hi - lo)));
    return t * t * (3 - 2 * t);
  };
  part(m, 'Mandible shell');
  panel(
    m,
    (u, v) => {
      const a = (u - 0.5) * (3.76 - 0.48 * v),
        side = Math.abs(Math.sin(a));
      const bottom = 1.574 + 0.052 * side ** 2 + 0.016 * (1 - Math.cos(a));
      const top = brow(a) - aperture(a) - 0.0015;
      const bulge = Math.sin(Math.PI * v);
      const p = polar(
        a,
        0.127 + 0.023 * v + 0.016 * bulge + 0.014 * side ** 2 * bulge,
        0.159 + 0.019 * v + 0.021 * bulge,
        bottom + (top - bottom) * v,
        -0.012 * (1 - v),
      );
      const x = Math.abs(p[0]);
      const cheek =
        Math.exp(-(((Math.abs(a) - 0.91) / 0.48) ** 2) - ((v - 0.36 - 0.29 * side) / 0.225) ** 2) *
        bulge;
      p[0] *= 1 - 0.19 * cheek;
      p[2] += 0.037 * cheek;

      // The top edge fits below the narrow central bridge of the grille.
      const width = 0.058 - 0.022 * v;
      const bevel = 1 - smoothStep(width - 0.008, width + 0.009, x);
      const mouth = bevel * smoothStep(0, 0.1, v) * (1 - smoothStep(0.83, 0.99, v));
      const faceDepth = -0.213 - 0.007 * v + 0.004 * (x / width) ** 2;
      p[2] += (faceDepth - p[2]) * mouth;
      return p;
    },
    slices * 2,
    rings * 2,
    alloy,
  );

  for (const sign of [-1, 1]) {
    part(m, 'Swept temple rail' + sign);
    const rail: Surface = (u, v) => {
      const a = sign * u * 2.27;
      const taper = Math.sin(Math.PI * (0.16 + 0.84 * u)) ** 0.64;
      const sweep = Math.max(0, (u - 0.66) / 0.34) ** 2;
      return polar(
        a,
        0.154 + 0.006 * taper + 0.011 * Math.sin(Math.PI * v) * taper,
        0.183 + 0.008 * Math.sin(Math.PI * v) * taper,
        brow(a) + 0.001 + 0.111 * u * u + v * 0.082 * taper,
        0.107 * sweep,
      );
    };
    // Close the swept tip on the inner face where it lifts clear of the shell: its back half only.
    // Over the brow the inner face would lie in the outer one and show through it as a grey patch.
    panel(m, rail, slices / 2, 5, rim, sign < 0);
    panel(
      m,
      (h, v) => {
        const u = 0.5 + 0.5 * h;
        const p = rail(u, v);
        p[0] -=
          sign *
          0.012 *
          Math.sin(Math.PI * h) ** 0.5 *
          Math.sin(Math.PI * u) *
          Math.sin(Math.PI * v);
        return p;
      },
      slices / 4,
      5,
      rim,
      sign > 0,
    );
  }
  // A flush three-port optical cluster sits just above the outer eye.
  part(m, 'Temple optics');
  const opticNormal = unit([0.91, 0.02, -0.42]);
  const socket: Vec3 = [0.146 * HELM_WIDTH, 1.797, -0.072];
  function port(base: Vec3, length: number, radii: number[], tint: Vec3) {
    const end = base.map((c, k) => c + length * opticNormal[k]) as Vec3;
    limb(m, base, end, radii, tint, 1, TWILL);
    return end;
  }
  const cap = port(socket, 0.012, [0.022, 0.023, 0.021], rim);
  const lens = port(cap, 0.001, [0.018, 0.018], graphite);
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3,
      dx = 0.008 * Math.cos(a);
    const base: Vec3 = [lens[0] + 0.42 * dx, lens[1] + 0.008 * Math.sin(a), lens[2] + 0.91 * dx];
    const lip = port(base, 0.0014, [0.0058, 0.0057], alloy);
    port(lip, 0.0004, [0.0038, 0.0038], [0.055, 0.063, 0.06]);
  }
  part(m, 'Rangefinder');
  limb(
    m,
    [-0.221, 1.704, 0.064],
    [-0.231, 1.691, -0.052],
    [0.011, 0.015, 0.012],
    graphite,
    1,
    TWILL,
  );
  limb(m, [-0.231, 1.691, -0.052], [-0.231, 1.691, -0.054], [0.006, 0.006], light, 1, -2);
}
