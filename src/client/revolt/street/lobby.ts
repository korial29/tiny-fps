// What stands in the leader's hall (hall.ts): the desk and its radios, what the revolt dragged in, the chandelier it
// shot down. Its boxes are shared/revolt/data.ts's LOBBY.
import { HALL, LOBBY } from '../../../shared/revolt/data';
import type { Vec3 } from '../../mesh';
import { block, ring, roundBox, swept, tube } from '../../shape/rounded';
import { facet, rod } from '../../yard/kit';
import { CHROME, LACQUER, LIGHT, blend, dice, mottle, paint, pose, scale } from '../kit';
import type { Dye, Rgb, Site } from '../kit';
import { cable, crate, drape } from '../props';
import { worn } from '../shops/front';
import { papers } from '../shops/stuff';
import { hung } from './marks';

export const TOP = HALL.top - 0.5;
export const WALNUT: Rgb = [0.13, 0.065, 0.032];
export const BRASS: Rgb = [0.42, 0.28, 0.09];
/** Marble: a cloud of one tone in another, a vein across it. */
export const marble =
  (a: Rgb, b: Rgb, seed: number): Dye =>
  p => {
    const m = mottle(p, 0.8, seed);
    const vein = Math.exp(-(((mottle(p, 0.5, seed + 5) - 0.5) / 0.02) ** 2));
    return blend(blend(a, b, m), scale(b, 1.9), vein * 0.4);
  };

/** The desk, curved, on it the radio that spoke to the three masts; a board with the city's plan behind. */
export const desk = (s: Site) => {
  const [x0, x1, , h, z0, z1] = LOBBY.desk;
  const wood = paint(s.out, worn(scale(WALNUT, 1.3), 41), LACQUER);
  const plan = roundBox(x0, x1, z0, z1, 0.45, 8);
  swept(wood, plan, [
    [-0.06, 0],
    [-0.06, 0.12],
    [0, 0.18],
    [0, h - 0.2],
    [0.02, h - 0.12],
  ]);
  swept(
    paint(s.out, marble([0.045, 0.05, 0.05], [0.09, 0.1, 0.095], 8), LACQUER),
    plan,
    [
      [0.02, h - 0.1],
      [0.05, h - 0.08],
      [0.05, h - 0.02],
      [0.02, h],
    ],
    true,
  );
  const brass = paint(s.out, BRASS, CHROME);
  for (let x = x0 + 0.5; x < x1 - 0.3; x += 0.3) {
    rod(brass, [x, 0.22, z1 + 0.004], [x, h - 0.22, z1 + 0.004], 0.014, 5);
  }
  // Three sets, one for each relay, their needles lit; a lamp; cups; a telephone's handset hanging.
  const mid = (z0 + z1) / 2;
  for (const [i, x] of [-1.7, -0.6, 0.55].entries()) {
    const at = pose([x, h, mid - 0.08], 0.1 * (i - 1));
    block(
      paint(s.out, worn([0.08, 0.09, 0.075], i + 2), LACQUER, at),
      [-0.4, 0, -0.22],
      [0.4, 0.44 + 0.05 * i, 0.2],
      0.05,
    );
    for (const a of [-0.22, 0.05]) {
      rod(paint(s.out, [0.9, 0.62, 0.2], LIGHT, at), [a, 0.28, 0.2], [a, 0.28, 0.215], 0.075, 14);
    }
    for (let q = 0; q < 5; q++) {
      rod(
        paint(s.out, [0.2, 0.2, 0.2], CHROME, at),
        [-0.28 + q * 0.13, 0.1, 0.2],
        [-0.28 + q * 0.13, 0.1, 0.23],
        0.024,
        7,
      );
    }
  }
  const lamp: Vec3 = [1.65, h, mid];
  swept(brass, ring(lamp[0], lamp[2], 0.1, 14), [
    [0, h],
    [-0.02, h + 0.03],
    [-0.085, h + 0.05],
    [-0.085, h + 0.42],
  ]);
  swept(paint(s.out, [0.1, 0.55, 0.28], LIGHT), ring(lamp[0], lamp[2], 0.2, 16), [
    [0, h + 0.36],
    [-0.02, h + 0.46],
    [-0.14, h + 0.54],
  ]);
  papers(s, [x0 + 0.2, z0 + 0.1], [x1 - 0.2, z1 - 0.1], 14, 44, () => h);
  cable(s, [0.4, 0.02, z1 + 0.05], [6.4, 0, -14.8], 51);
  cable(s, [-1.6, 0.02, z1 + 0.05], [-3.4, 0, -8.2], 52, false);
};

/** What the revolt brought in: cots and blankets, crates, a sofa by the door; the chandelier it shot down. */
export const camp = (s: Site) => {
  const d = dice(803);
  const [cx0, cx1, , ch, cz0, cz1] = LOBBY.cots;
  for (const [i, z] of [cz0 + 1.06, cz1 - 1.06].entries()) {
    const c = (cx0 + cx1) / 2 + 0.05;
    block(
      paint(s.out, worn([0.28, 0.26, 0.21], 61 + i)),
      [c - 0.6, 0.02, z - 0.98],
      [c + 0.6, 0.3, z + 0.98],
      0.12,
      0.08,
    );
    const rgb: Rgb = i ? [0.16, 0.22, 0.34] : [0.36, 0.17, 0.1];
    drape(paint(s.out, worn(rgb, 64)), s.coarse ? 6 : 14, s.coarse ? 6 : 16, (u, v) => [
      c - 0.66 + 1.32 * u,
      0.3 +
        (ch - 0.32) *
          Math.sin(Math.PI * u) ** 0.6 *
          (0.5 + 0.35 * Math.sin(v * 7 + u * 4)) *
          (v > 0.06 ? 1 : 0.3),
      z - 0.5 + 1.42 * v,
    ]);
    block(
      paint(s.out, [0.36, 0.34, 0.3]),
      [c - 0.36, 0.28, z - 0.92],
      [c + 0.36, 0.44, z - 0.56],
      0.08,
    );
  }
  const [x0, x1, , h, z0, z1] = LOBBY.crates;
  const l = (z1 - z0) / 2;
  for (const [z, y, tall, big] of [
    [z0 + l / 2, 0, 0.7, 1],
    [z1 - l / 2, 0, 0.62, 1],
    [z0 + l / 2 + 0.1, 0.7, h - 0.7, 0.86],
  ]) {
    crate(
      s,
      pose([(x0 + x1) / 2, y, z], d(-0.05, 0.05)),
      ((x1 - x0) / 2 - 0.03) * big,
      tall,
      (l / 2 - 0.03) * big,
      70 + z,
    );
  }
  // The sofa: leather, its stuffing out.
  const [a0, a1, , b, c0, c1] = LOBBY.sofa;
  const hide = paint(s.out, worn([0.16, 0.035, 0.025], 81), LACQUER);
  block(hide, [a0 + 0.06, 0.1, c0 + 0.04], [a1 - 0.03, 0.4, c1 - 0.04], 0.1);
  block(hide, [a0 + 0.05, 0.3, c0 + 0.02], [a0 + 0.34, b, c1 - 0.02], 0.13, 0.12);
  for (const z of [c0 + 0.13, c1 - 0.13]) {
    block(hide, [a0 + 0.1, 0.1, z - 0.13], [a1 - 0.02, 0.62, z + 0.13], 0.12, 0.1);
  }
  for (const i of [0, 1]) {
    const z = c0 + 0.3 + i * ((c1 - c0 - 0.6) / 2);
    block(
      hide,
      [a0 + 0.36, 0.38, z + 0.02],
      [a1 - 0.04, 0.54, z + (c1 - c0 - 0.6) / 2 - 0.02],
      0.09,
      0.08,
    );
  }
  chandelier(s);
  const wall: (p: Vec3) => Vec3 = ([x, y, o]) => [x, y, HALL.z0 + HALL.t + o];
  hung(s, wall, 0, 4.7, 3, 3, [0.42, 0.03, 0.03], 'fist', 91);
};

const chandelier = (s: Site) => {
  const [x0, x1, , h, z0, z1] = LOBBY.chandelier;
  const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const at = pose([x, 0.34, z], 0.6, 0.24, 0.14);
  const brass = paint(s.out, BRASS, CHROME, at);
  const glass = paint(s.out, [0.5, 0.52, 0.55], CHROME, at);
  const d = dice(17);
  for (const [r, y] of [
    [0.84, 0],
    [0.5, 0.34],
  ]) {
    tube(
      brass,
      Array.from({ length: 33 }, (_, i): Vec3 => [
        r * Math.cos((i * Math.PI) / 16),
        y,
        r * Math.sin((i * Math.PI) / 16),
      ]),
      0.03,
      7,
    );
    const n = Math.round(r * 17);
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n;
      const [c, q] = [r * Math.cos(a), r * Math.sin(a)];
      if (d() > 0.28) {
        rod(glass, [c, y - 0.02, q], [c, y - d(0.1, 0.2), q], 0.018, s.coarse ? 3 : 5, 0.004);
      }
      if (i % 2) {
        const on = d() > 0.55;
        rod(
          paint(s.out, on ? [2, 1.35, 0.6] : [0.3, 0.28, 0.24], on ? LIGHT : LACQUER, at),
          [c, y + 0.03, q],
          [c, y + 0.14, q],
          0.022,
          6,
          0.008,
        );
      }
    }
  }
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    tube(
      brass,
      [
        [0, 0.52, 0],
        [0.3 * Math.cos(a), 0.44, 0.3 * Math.sin(a)],
        [0.5 * Math.cos(a), 0.34, 0.5 * Math.sin(a)],
        [0.7 * Math.cos(a), 0.06, 0.7 * Math.sin(a)],
        [0.84 * Math.cos(a), 0, 0.84 * Math.sin(a)],
      ],
      0.018,
      6,
    );
  }
  swept(brass, ring(0, 0, 0.09, 12), [
    [-0.05, 0.1],
    [0.02, 0.2],
    [-0.03, 0.36],
    [0.03, 0.5],
    [-0.06, h - 0.35],
  ]);
  // Its chain, and its glass over the floor.
  const chain = paint(s.out, BRASS, CHROME);
  tube(
    chain,
    Array.from({ length: 15 }, (_, i): Vec3 => [
      x - 0.1 - i * 0.12,
      Math.max(0.03, 0.8 - i * 0.16),
      z + 0.25 * Math.sin(i * 0.7),
    ]),
    0.022,
    5,
  );
  tube(
    chain,
    [
      [0, TOP - 0.1, -12.9],
      [0.02, TOP - 0.7, -12.9],
      [-0.03, TOP - 1.3, -12.88],
    ],
    0.022,
    5,
  );
  const bits = paint(s.out, [0.4, 0.44, 0.48], CHROME);
  for (let i = 0; i < (s.coarse ? 0 : 60); i++) {
    const [a, r] = [d(0, 6.28), d(0.7, 1.9)];
    const p: Vec3 = [x + r * Math.cos(a), 0.016, z + r * Math.sin(a)];
    const w = d(0.012, 0.035);
    facet(
      bits,
      [
        [p[0] - w, 0.016, p[2]],
        [p[0] + w, 0.018, p[2] + w],
        [p[0], 0.03, p[2] - w],
      ],
      [p[0], -1, p[2]],
    );
  }
};
