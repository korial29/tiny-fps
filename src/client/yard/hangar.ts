// The hangar the Dreadnought came out of: armour over its concrete front, the bay's striped frame and its
// leaves slid back, the blast barrier raised across it, and inside the gantry it was kept in, under work
// lamps; slits of light, antennas and the Terrans' emblem on the roof. Nobody goes in: drawn only.
import { BARRIER, DECK, FLOOR, HANGAR } from '../../shared/yard/data';
import { ROLE } from '../../shared/kit';
import { TEX } from '../../shared/types';
import { statue } from '../emblem/statue';
import { bar, cube, ibeam } from '../highline/parts';
import type { Vec3 } from '../mesh';
import { EMBLEM, GANTRY, LIGHTS } from './data';
import { facet, ink, lampBox, rod, run, slab, stripes } from './kit';
import type { Shop } from './kit';

const Z = FLOOR[1];
const { bay, inner, lintel, top, towers, shoulder, back } = HANGAR;
const [B0, B1] = bay;
const OUT: Vec3 = [0, 0, 1];

/** Plates over the towers and the shoulders, a gap between two, bolted at their corners. */
const plates = (s: Shop) => {
  const gun = ink(s, s.full.base, 'gun', 1);
  const dark = ink(s, s.full.base, 'gun', 0.62);
  const bolt = ink(s, s.flat.near, 'soot', 1);
  const put = (x0: number, x1: number, y0: number, y1: number, k = gun) => {
    slab(k, [x0, y0, Z - 0.05], [x1, y1, Z + 0.1], 0.045);
    for (const x of [x0 + 0.18, x1 - 0.18]) {
      for (const y of [y0 + 0.18, y1 - 0.18]) {
        rod(bolt, [x, y, Z + 0.09], [x, y, Z + 0.13], 0.045, 6);
      }
    }
  };
  const [T0, T1] = towers;
  for (const [x0, x1] of [
    [T0, B0 - 0.75],
    [B1 + 0.75, T1],
  ]) {
    const m = (x0 + x1) / 2;
    put(x0 + 0.05, x1 - 0.05, DECK + 0.02, DECK + 1.5, dark);
    put(x0 + 0.05, m - 0.03, DECK + 1.56, DECK + 4.4);
    put(m + 0.03, x1 - 0.05, DECK + 1.56, DECK + 4.4);
    put(x0 + 0.05, x1 - 0.05, top - 0.9, top - 0.05, dark);
  }
  // The shoulders: a foot of dark armour, tall panels over it, a coping.
  for (const [x0, x1] of [
    [FLOOR[0] + 0.1, T0 - 0.05],
    [T1 + 0.05, FLOOR[2] - 0.1],
  ]) {
    put(x0, x1, DECK + 0.02, DECK + 0.9, dark);
    const n = 4;
    const w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      put(x0 + i * w + 0.03, x0 + (i + 1) * w - 0.03, DECK + 0.96, DECK + 3.1);
    }
    slab(
      ink(s, s.full.base, 'cobalt', 1),
      [x0, DECK + 3.18, Z - 0.05],
      [x1, DECK + 3.5, Z + 0.08],
      0.03,
    );
    // Slits of light under the coping, hooded.
    for (let i = 0; i < n; i++) {
      const [a, b] = [x0 + i * w + 0.35, x0 + (i + 1) * w - 0.35];
      lampBox(s.full.bare, [a, DECK + 4.1, Z], [b, DECK + 4.32, Z + 0.03], LIGHTS.amber);
      slab(gun, [a - 0.12, DECK + 4.36, Z], [b + 0.12, DECK + 4.46, Z + 0.24], 0.03);
    }
    slab(gun, [x0 - 0.1, shoulder - 0.3, Z - 0.4], [x1 + 0.1, shoulder + 0.16, Z + 0.16], 0.05);
  }
};

/** The bay's mouth: its frame in warning stripes, the leaves slid back, their rails, the beacons over it. */
const mouth = (s: Shop) => {
  const gun = ink(s, s.full.base, 'gun', 0.85);
  for (const [x, w] of [
    [B0 - 0.72, 1],
    [B1 + 0.02, -1],
  ]) {
    slab(gun, [x, DECK, Z - 0.1], [x + 0.7, lintel + 0.75, Z + 0.16], 0.05);
    stripes(s, s.full.base, [x + 0.1, DECK + 0.15, Z + 0.163], [0, 8.7, 0], [0.5, 0, 0], OUT, 0.8);
    // A beacon on each side.
    const bx = x + 0.35 - w * 1.05;
    slab(gun, [bx - 0.16, DECK + 3.9, Z], [bx + 0.16, DECK + 4.05, Z + 0.3], 0.03);
    lampBox(
      s.full.bare,
      [bx - 0.1, DECK + 4.05, Z + 0.06],
      [bx + 0.1, DECK + 4.3, Z + 0.24],
      LIGHTS.red,
    );
  }
  slab(gun, [B0 - 0.72, lintel + 0.02, Z - 0.1], [B1 + 0.72, lintel + 0.8, Z + 0.18], 0.05);
  stripes(s, s.full.base, [B0, lintel + 0.17, Z + 0.183], [B1 - B0, 0, 0], [0, 0.5, 0], OUT, 0.8);
  // The lintel's armour, in one low arrow over the bay.
  const cobalt = ink(s, s.full.base, 'cobalt', 0.95);
  slab(cobalt, [B0 + 0.2, lintel + 0.95, Z - 0.05], [B1 - 0.2, top - 0.2, Z + 0.12], 0.06);
  for (const x of [43.2, 45.6, 48.4, 50.8]) {
    slab(gun, [x - 0.09, lintel + 0.95, Z], [x + 0.09, top - 0.2, Z + 0.2], 0.04);
  }
  // The leaves: what shows of them past the jambs, ribbed.
  for (const [x0, x1] of [
    [B0, B0 + 1.1],
    [B1 - 1.1, B1],
  ]) {
    slab(gun, [x0, DECK, Z - 1.5], [x1, lintel, Z - 1.1], 0.05);
    for (let y = DECK + 1; y < lintel - 0.5; y += 1.6) {
      slab(gun, [x0, y, Z - 1.12], [x1 - 0.06, y + 0.22, Z - 0.98], 0.03);
    }
  }
  // The rail the leaves hang from.
  ibeam(s.flat.base, 0, B0, B1, Z - 1.3, lintel, 0.4, 0.5, 0.4);
};

/** The barrier: four plates raised out of the sill, their heads striped, a ram behind each. */
const barrier = (s: Shop) => {
  const k = ink(s, s.full.base, 'gun', 1);
  const n = 4;
  const w = (B1 - B0) / n;
  const y1 = BARRIER.top;
  for (let i = 0; i < n; i++) {
    const [a, b] = [B0 + i * w + 0.04, B0 + (i + 1) * w - 0.04];
    run(
      k,
      [
        [Z - 0.02, DECK],
        [Z - 0.02, DECK + 0.45],
        [Z - 0.2, y1],
        [Z - 0.45, y1],
        [Z - 0.62, DECK],
      ],
      0,
      a,
      b,
      0.05,
    );
    // Its head's stripes lie along its lean.
    const [d, h] = [0.18, y1 - DECK - 0.45];
    const at = (up: number): Vec3 => [a + 0.12, DECK + 0.45 + up, Z - 0.02 - (d * up) / h + 0.006];
    const [p, q] = [at(h - 0.62), at(h - 0.1)];
    stripes(
      s,
      s.full.base,
      p,
      [b - a - 0.24, 0, 0],
      [0, q[1] - p[1], q[2] - p[2]],
      [0, 0.09, 0.995],
      0.6,
    );
    const m = (a + b) / 2;
    slab(k, [m - 0.7, DECK + 0.62, Z - 0.16], [m + 0.7, DECK + 1.1, Z - 0.02], 0.04);
    rod(
      ink(s, s.flat.base, 'plain', 0.8, TEX.STEEL),
      [m, DECK, Z - 1.5],
      [m, y1 - 0.5, Z - 0.4],
      0.09,
      8,
    );
  }
};

/** Inside: the gantry's two frames and their decks, the travelling crane and its hook, the lamps, hoses, the pad it stood on. */
const gantry = (s: Shop) => {
  const { frames, z, decks, top: head } = GANTRY;
  const o = s.flat.base;
  const steel = ink(s, o, 'hazard', 0.8);
  const deck = ink(s, s.full.base, 'gun', 0.9, TEX.PAINT);
  for (const [x0, x1] of frames) {
    const face = x0 < 47 ? x1 : x0;
    const in_ = x0 < 47 ? 1 : -1;
    for (const x of [x0 + 0.12, x1 - 0.12]) {
      for (const q of [z[0], (z[0] + z[1]) / 2, z[1]]) {
        slab(steel, [x - 0.11, DECK, q - 0.11], [x + 0.11, head, q + 0.11], 0.02);
      }
      for (const [a, b] of [
        [z[0], (z[0] + z[1]) / 2],
        [(z[0] + z[1]) / 2, z[1]],
      ]) {
        bar(s.flat.near, [x, DECK + 0.1, a], [x, decks[0] - 0.2, b], 0.07);
        bar(s.flat.near, [x, decks[0] + 0.1, b], [x, decks[1] - 0.2, a], 0.07);
      }
    }
    for (const y of decks) {
      slab(deck, [x0, y - 0.16, z[0] - 0.2], [x1, y, z[1] + 0.2], 0.03);
      stripes(
        s,
        s.full.base,
        [x0 + 0.02, y - 0.15, z[1] + 0.204],
        [x1 - x0 - 0.04, 0, 0],
        [0, 0.14, 0],
        OUT,
        0.4,
      );
      // Rails on the sides that look on the bay, and the arms that held it.
      for (const h of [0.55, 1.05]) {
        bar(s.flat.near, [face, y + h, z[0]], [face, y + h, z[1]], 0.05, 1);
        bar(s.flat.near, [x0, y + h, z[1] + 0.15], [x1, y + h, z[1] + 0.15], 0.05, 1);
      }
      const clamp = ink(s, s.full.base, 'gun', 0.7);
      slab(
        clamp,
        [Math.min(face, face + in_ * 1.1), y - 0.5, 94.4],
        [Math.max(face, face + in_ * 1.1), y - 0.2, 94.9],
        0.04,
      );
      slab(
        clamp,
        [face + in_ * 1.1 - 0.12, y - 0.72, 94.1],
        [face + in_ * 1.1 + 0.12, y + 0.02, 95.2],
        0.05,
      );
      // A strip of lamps under each deck's edge.
      lampBox(
        s.full.bare,
        [face - 0.06, y - 0.24, z[0] + 0.3],
        [face + 0.06, y - 0.16, z[1] - 0.3],
        LIGHTS.work,
      );
    }
  }
  // The bay's ceiling: the travelling crane, its trolley, the chains and their hook.
  for (const q of [92.2, 96.4]) {
    ibeam(o, 0, B0, B1, q, head + 0.9, 0.35, 0.5, 0.6);
  }
  slab(steel, [46.2, head + 0.35, 92], [47.8, head + 0.75, 96.6], 0.05);
  for (const x of [46.7, 47.3]) {
    rod(ink(s, s.flat.near, 'soot', 1.4), [x, head + 0.4, 94.4], [x, 21.4, 94.4], 0.035, 5);
  }
  slab(steel, [46.45, 20.9, 94.15], [47.55, 21.4, 94.65], 0.08);
  rod(ink(s, o, 'gun', 0.8), [47, 20.9, 94.4], [47, 20.45, 94.4], 0.07, 6);
  // Hoses it was fed by, hanging loose.
  const hose = ink(s, s.flat.near, 'soot', 1.2);
  for (const [x, dx, y] of [
    [44, 1.2, 20.4],
    [44, 0.8, 17.8],
    [50, -1.3, 20.4],
    [50, -0.7, 17.8],
  ]) {
    let p: Vec3 = [x, y, 93];
    for (let i = 1; i <= 7; i++) {
      const t = i / 7;
      const q: Vec3 = [x + dx * Math.sin(t * 1.5), y - 2.2 * t * t - 0.4 * t, 93 + 0.7 * t];
      rod(hose, p, q, 0.055, 5);
      p = q;
    }
  }
  // Lamps down the back wall, two on the ceiling, consoles at the frames' feet.
  for (const x of [43, 47, 51]) {
    lampBox(
      s.full.bare,
      [x - 0.12, DECK + 1, inner + 0.02],
      [x + 0.12, lintel - 1.6, inner + 0.12],
      LIGHTS.work,
    );
    slab(
      ink(s, s.full.base, 'gun', 0.8),
      [x - 0.3, DECK, inner],
      [x + 0.3, DECK + 0.95, inner + 0.3],
      0.04,
    );
  }
  for (const x of [44.4, 49.6]) {
    lampBox(s.full.bare, [x - 0.15, lintel - 0.14, 91], [x + 0.15, lintel - 0.04, 98], LIGHTS.work);
  }
  const wall = ink(s, s.full.base, 'cobalt', 0.9);
  for (const [a, b] of [
    [B0 + 0.1, 42.6],
    [43.4, 46.6],
    [47.4, 50.6],
    [51.4, B1 - 0.1],
  ]) {
    slab(wall, [a, DECK + 0.1, inner], [b, DECK + 2.6, inner + 0.08], 0.03);
    slab(
      ink(s, s.full.base, 'gun', 0.9),
      [a, DECK + 2.7, inner],
      [b, lintel - 0.6, inner + 0.08],
      0.03,
    );
  }
  // The pad: a low ring of steel, striped at its lip.
  slab(ink(s, s.full.base, 'gun', 0.8), [44.9, DECK, 92], [49.1, DECK + 0.12, 96.8], 0.05);
  stripes(s, s.full.base, [44.95, DECK + 0.124, 96.4], [4.1, 0, 0], [0, 0, 0.35], [0, 1, 0], 0.5);
};

/** The roof: its parapet, a radar's drum and dish, whips, vents, a red beacon, the emblem over the bay. */
const roof = (s: Shop) => {
  const gun = ink(s, s.full.base, 'gun', 1);
  slab(gun, [towers[0] - 0.1, top - 0.05, Z - 0.6], [towers[1] + 0.1, top + 0.6, Z + 0.14], 0.06);
  for (const x of [towers[0], towers[1] - 0.5]) {
    slab(gun, [x - 0.05, top, back + 0.1], [x + 0.5, top + 0.55, Z - 0.6], 0.06);
  }
  const o = s.flat.base;
  const steel = ink(s, o, 'plain', 0.8, TEX.STEEL);
  // The radar.
  const [rx, rz] = [38.2, 92];
  rod(ink(s, s.full.base, 'gun', 0.9), [rx, top, rz], [rx, top + 2.6, rz], 0.5, 10, 0.32);
  const dish = ink(s, s.full.base, 'plain', 1, TEX.PAINT);
  const ring = (r: number, d: number): Vec3[] =>
    Array.from({ length: 12 }, (_, i) => {
      const a = (Math.PI * i) / 6;
      return [
        rx + r * Math.cos(a),
        top + 3.9 + 0.62 * r * Math.sin(a),
        rz + d - 0.3 * r * Math.sin(a),
      ];
    });
  // Lit on its hollow side.
  const behind: Vec3 = [rx, top + 3.9, rz - 6];
  const [r0, r1, r2] = [ring(0.6, 0.1), ring(1.6, 0.42), ring(2.3, 0.95)];
  for (let i = 0; i < 12; i++) {
    const j = (i + 1) % 12;
    facet(dish, [r0[i], r0[j], r1[j], r1[i]], behind);
    facet(dish, [r1[i], r1[j], r2[j], r2[i]], behind);
  }
  rod(steel, [rx, top + 3.9, rz + 0.1], [rx, top + 4.1, rz + 1.9], 0.06, 6);
  rod(steel, [rx, top + 2.6, rz], [rx, top + 3.9, rz + 0.1], 0.2, 8);
  // Whips and a beacon on the other tower; vents behind.
  for (const [x, z, h] of [
    [56.9, 97.6, 7.5],
    [55.4, 95, 5.2],
    [57.6, 93.4, 4],
  ]) {
    rod(steel, [x, top, z], [x, top + h, z], 0.09, 6, 0.03);
    cube(o, [x - 0.2, top, z - 0.2], [x + 0.2, top + 0.4, z + 0.2], 0.7);
  }
  lampBox(s.full.bare, [56.78, top + 7.5, 97.48], [57.02, top + 7.76, 97.72], LIGHTS.red);
  for (const x of [30, 33, 61.5, 65]) {
    slab(gun, [x - 0.8, shoulder, 95.6], [x + 0.8, shoulder + 1.3, 97.4], 0.12);
    slab(
      ink(s, s.full.base, 'soot', 1),
      [x - 0.6, shoulder + 0.35, 97.38],
      [x + 0.6, shoulder + 1.05, 97.44],
      0.02,
    );
  }
  statue(s.full.base, { role: ROLE.MARINE, foot: EMBLEM.foot, yaw: Math.PI, scale: EMBLEM.scale });
};
export const hangar = (s: Shop) => {
  plates(s);
  mouth(s);
  barrier(s);
  gantry(s);
  roof(s);
};
