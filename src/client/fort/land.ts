// The land round the fort by night, drawn only: the cliffs that close the strip outside the walls,
// on the boxes that stop a body there (shared/fort/layout.ts rim), pines on them, dark hills behind,
// tufts and stones on the strip's bare earth.
import { RIM } from '../../shared/fort/data';
import { TEX } from '../../shared/types';
import type { Vec3 } from '../mesh';
import { texLevel } from '../shape/textured';
import { rod } from '../yard/kit';
import { boulder } from './props/rocks';
import { chance } from './stuff';
import type { Stuff } from './stuff';

/** The cliffs' runs, along their inner faces, and the way out of the strip: the east one starts a rock off the wall, not through it. */
const CLIFFS: { a: [number, number]; b: [number, number]; n: [number, number] }[] = [
  { a: [-RIM.far, RIM.north - 6], b: [-RIM.far, RIM.far + 4], n: [-1, 0] },
  { a: [-RIM.far - 4, RIM.far], b: [RIM.far + 4, RIM.far], n: [0, 1] },
  { a: [RIM.far, RIM.far + 4], b: [RIM.far, RIM.east - 6], n: [1, 0] },
  { a: [-RIM.far, RIM.north], b: [-36, RIM.north], n: [0, -1] },
  { a: [40.4, RIM.east], b: [RIM.far, RIM.east], n: [0, -1] },
];

/** A pine: its trunk, tiers of boughs that narrow upward, each hung over the next. */
const pine = (s: Stuff, [x, y, z]: Vec3, h: number, sides = 7) => {
  rod(s.of('wood', 0.3), [x, y - 0.5, z], [x, y + h * 0.5, z], h * 0.022, 5);
  const tiers = 5;
  for (let i = 0; i < tiers; i++) {
    const k = i / tiers;
    const y0 = y + h * (0.16 + 0.78 * k);
    const off = 0.03 * h * (chance(x, z, i) - 0.5);
    rod(
      s.of('olive', 0.5 + 0.22 * k),
      [x + off, y0, z - off],
      [x, y0 + h * 0.3 * (1 - 0.35 * k), z],
      h * 0.17 * (1 - 0.72 * k),
      sides,
      0,
    );
  }
};

export const land = (out: number[], s: Stuff) => {
  for (const { a, b, n } of CLIFFS) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [dx, dz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    const count = Math.round(l / 5);
    for (let i = 0; i <= count; i++) {
      const [px, pz] = [a[0] + (dx * l * i) / count, a[1] + (dz * l * i) / count];
      const c = (k: number) => chance(px, pz, k);
      const r = 3.6 + 1.4 * c(1);
      const top = 9.5 + 4 * c(2);
      // Their faces stand on the bound's, a little in at most.
      const d = r - 0.35 * c(3);
      boulder(out, [px + n[0] * d, 0, pz + n[1] * d], [r, top, r], 0.7 + 0.2 * c(4), 4);
      if (i < count) {
        // A lower shoulder before the joint of two.
        const [qx, qz] = [px + (dx * l) / count / 2, pz + (dz * l) / count / 2];
        const q = 1.5 + 0.8 * c(5);
        boulder(
          out,
          [qx + n[0] * (q - 0.1), 0, qz + n[1] * (q - 0.1)],
          [q * 1.3, 2.4 + 3 * c(6), q],
          0.75,
          3,
        );
      }
      for (const k of [0, 1]) {
        const e = r + 1 + 6 * c(7 + k);
        pine(
          s,
          [
            px + n[0] * e + dx * 4 * (c(9 + k) - 0.5),
            top * 0.8,
            pz + n[1] * e + dz * 4 * (c(9 + k) - 0.5),
          ],
          7 + 6 * c(11 + k),
        );
      }
    }
  }
  // North, past the wall: the ground falls away to a wood, seen from the towers and the roofs.
  for (let i = 0; i < 70; i++) {
    const [u, v] = [chance(i, 3), chance(i, 8)];
    pine(s, [-90 + 180 * u, -7, -44 - 45 * v], 10 + 7 * chance(i, 5), 6);
  }
  // Hills all round, soft in the haze.
  for (let i = 0; i < 26; i++) {
    const a = (i * 2 * Math.PI) / 26;
    const R = 175 + 45 * chance(i, 1);
    const w = 34 + 26 * chance(i, 2);
    boulder(out, [R * Math.cos(a), -8, R * Math.sin(a)], [w, 20 + 34 * chance(i, 4), w], 0.4, 2);
  }
  const { tex, w } = s.of('earth', 0.6, TEX.STONE);
  texLevel(out, -240, -240, 240, -37, -7, tex, w);
  texLevel(out, 35, -37, 240, -9, -1.5, tex, w);
  texLevel(out, 52, -9, 240, 240, -1.5, tex, w);
  texLevel(out, -240, -37, -52, 240, -1.5, tex, w);
  texLevel(out, -52, 52, 52, 240, -1.5, tex, w);
  // Stones and tufts on the strip, off its middle: along the cliffs and the wall's foot.
  for (let i = 0; i < 150; i++) {
    const c = (k: number) => chance(i, k, 11);
    const near = c(1) < 0.5 ? 36 + 1.4 * c(2) : 49.4 - 2.6 * c(2);
    const t = -33 + 82 * c(3);
    const side = Math.floor(3 * c(4));
    const [x, z] = side === 0 ? [-near, t] : side === 1 ? [t, near] : [near, Math.max(-8, t)];
    // Not in the ditch.
    if (x < -35 && z < -24 && z > -30.5) {
      continue;
    }
    if (c(5) < 0.4) {
      const r = 0.12 + 0.2 * c(6);
      boulder(out, [x, 0, z], [r * 1.3, r, r], 0.8, 2);
      continue;
    }
    for (let j = 0; j < 7; j++) {
      const a = (j * 2 * Math.PI) / 7 + c(7);
      const h = 0.25 + 0.3 * chance(i, j, 5);
      rod(
        s.of('olive', 0.9 + 0.4 * chance(i, j)),
        [x + 0.05 * Math.cos(a), 0, z + 0.05 * Math.sin(a)],
        [x + 0.28 * Math.cos(a), h, z + 0.28 * Math.sin(a)],
        0.035,
        3,
        0,
      );
    }
  }
};
