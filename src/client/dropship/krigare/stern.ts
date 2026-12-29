// The Krigare ship's stern, the first of it a fighter sees up close: the wall round the bay's mouth, its portal of
// thick iron, the ramp's rams, two horned plates in its paint, the hood over them. Nothing between the posts stands out
// past the hinge under the hood: the ramp shuts there.
import type { Vec3 } from '../../mesh';
import { bent, paired, pipe, sternWall } from '../../caves/ship/kit';
import { piece } from '../../emblem/emit';
import { BAY_H, RAMP_W, RAMP_Y, RAMP_Z } from '../../../shared/tactics/dropship/data';
import {
  BLACK,
  BRASS,
  EMBER,
  EYE,
  GUN,
  IRON,
  LAMP,
  RUST,
  SHELL,
  STEEL,
  STERN,
  WORNED,
} from './data';
import { stern as end } from './hull';
import { bar } from '../lathe';
import { box, drawn, plateOn, wedge } from '../solid';
import type { Quad } from '../solid';
import { bay } from '../stern';

const [HALF, TOP] = [RAMP_W / 2, RAMP_Y + BAY_H];

export const stern = (out: number[], lod: number, paint: number[], open: boolean) => {
  const { at, z } = end();
  if (!lod) {
    piece(
      out,
      at.map(([x, y]) => [x, y, z]),
      [0, 0, 1],
      IRON,
    );
    const mouth: Vec3[] = [
      [-HALF, RAMP_Y, z + 0.02],
      [HALF, RAMP_Y, z + 0.02],
      [HALF, TOP, z + 0.02],
      [-HALF, TOP, z + 0.02],
    ];
    piece(out, mouth, [0, 0, 1], BLACK);
    paired(out, o => horn(o, 0, paint));
    return;
  }
  sternWall(out, at, z, [HALF, TOP], { rgb: SHELL });
  if (!open) {
    bay(out, z, { wall: SHELL, floor: GUN, dark: BLACK });
  }
  paired(out, o => {
    portal(o, lod, z);
    horn(o, lod, paint);
  });
  const { cut, seat } = STERN;
  const lintel = [
    [-cut[0], TOP],
    [cut[0], TOP],
    [cut[0], 3.34],
    [-cut[0], 3.34],
  ] as const;
  drawn(out, lintel, 'z', z - 0.02, seat, GUN, { foot: 0.9, but: [0] });
  // The bumper under the sill.
  const fine = lod > 2;
  box(out, [0, 0.87, z - 0.17], [1.5, 0.11, 0.17], GUN, { bevel: fine ? 0.04 : 0, worn: 1.6 });
  hood(out, lod);
  if (fine) {
    details(out, z, paint);
  }
};

const portal = (o: number[], lod: number, z: number) => {
  const { post, y, proud, seat, cut, pillar } = STERN;
  const fine = lod > 2;
  const bevel = fine ? 0.045 : 0;
  const [cx, cy] = cut;
  // The mouth's cut corner, flush: the ramp comes to rest on it.
  const corner = [
    [cx, TOP],
    [HALF, cy],
    [HALF, 3.2],
    [cx, 3.34],
  ] as const;
  drawn(o, corner, 'z', z - 0.02, seat, IRON, { bevel: bevel / 2, foot: 0.9, but: [0] });
  // The post, in two blocks, the lower one thicker; its head leans in with the shoulder.
  const [x0, x1] = post;
  const mid = 1.72;
  drawn(
    o,
    [
      [x0, y[0]],
      [x1, y[0]],
      [x1, mid],
      [x0, mid],
    ],
    'z',
    z - 0.05,
    proud,
    IRON,
    { bevel, but: [0] },
  );
  drawn(
    o,
    [
      [x0, mid + 0.02],
      [x1 - 0.04, mid + 0.02],
      [x1 - 0.04, y[1]],
      [x0, y[1]],
    ],
    'z',
    z - 0.05,
    proud - 0.06,
    GUN,
    { bevel, but: [0] },
  );
  drawn(
    o,
    [
      [x0, y[1] + 0.02],
      [x1 + 0.02, y[1] + 0.02],
      [x0 + 0.05, 3.12],
      [x0, 3.12],
    ],
    'z',
    z - 0.05,
    proud - 0.1,
    IRON,
    { bevel: bevel * 0.7, but: [0] },
  );
  // The ramp's ram: a six-sided cylinder, its bright rod.
  const {
    x,
    z: d,
    y: [a, b, c],
    r,
  } = pillar;
  const sides = 6;
  bar(o, [x, a, d], [x, b, d], [r[0], r[0]], sides, BLACK, fine);
  bar(o, [x, b, d], [x, c, d], [r[1], r[1]], fine ? 8 : 5, STEEL);
  // A lamp, low.
  box(o, [1.62, 0.84, z - 0.02], [0.09, 0.05, 0.06], EYE, { l: -2, foot: 1, but: [4] });
  if (!fine) {
    return;
  }
  for (const h of [a, b, c]) {
    box(o, [x, h, z + 0.07], [r[0] + 0.03, 0.055, 0.17], IRON, { bevel: 0.025 });
  }
  // The post's worn plates, its big bolts.
  for (const [k, [h0, h1, out, rgb]] of (
    [
      [y[0] + 0.1, mid - 0.09, proud, WORNED],
      [mid + 0.12, y[1] - 0.1, proud - 0.06, RUST],
    ] as const
  ).entries()) {
    const q: Quad = [
      [x0 + 0.05, h0, out],
      [x1 - 0.07, h0, out],
      [x1 - 0.07, h1, out],
      [x0 + 0.05, h1, out],
    ];
    plateOn(o, q, rgb, { from: [1.4, h0, 4], t: 0.025, lod, seed: 241 + k, wear: 1, rivets: 0.14 });
  }
  // The post's inner edge, chewed by boots and crates: a steel angle.
  box(o, [x0 + 0.012, 1.35, z + 0.2], [0.02, 0.36, 0.1], STEEL);
};

/** The horn-like plate that rises off the portal's shoulder, in its paint. */
const horn = (o: number[], lod: number, paint: number[]) => {
  const foot: Quad = [
    [1.27, 3.05, 4.3],
    [1.7, 2.6, 4.3],
    [1.7, 2.6, 4.72],
    [1.27, 3.05, 4.72],
  ];
  const tip: Quad = [
    [1.43, 4.0, 4.72],
    [1.76, 3.12, 4.52],
    [1.76, 3.12, 4.95],
    [1.43, 4.0, 5.16],
  ];
  const fine = lod > 2;
  wedge(o, foot, tip, paint, { bevel: fine ? 0.04 : 0, but: [0], worn: 1.2 });
  if (!fine) {
    return;
  }
  const face: Quad = [foot[1], foot[2], tip[2], tip[1]];
  plateOn(o, face, paint, { from: [1.3, 3.2, 4.6], t: 0.03, lod, seed: 251, wear: 1, rivets: 0.2 });
  const back: Quad = [foot[3], foot[2], tip[2], tip[3]];
  plateOn(o, back, paint, { from: [1.5, 3.2, 4], t: 0.025, lod, seed: 252, wear: 1, rivets: 0.24 });
};

const hood = (out: number[], lod: number) => {
  const { hood: at, hoodW: w } = STERN;
  const fine = lod > 2;
  drawn(out, at, 'x', -w, w, IRON, { bevel: fine ? 0.05 : 0, but: [6, 8] });
  // Its two lamps in their cages, each side of the emblem.
  paired(out, o => {
    const [y, z] = [3.71, 5.03];
    box(o, [0.6, y, z], [0.17, 0.1, 0.03], BLACK, { foot: 1, but: [2] });
    box(o, [0.6, y, z + 0.02], [0.13, 0.062, 0.025], LAMP, { l: -2, foot: 1, but: [2] });
    if (fine) {
      for (const x of [0.52, 0.6, 0.68]) {
        box(o, [x, y, z + 0.055], [0.012, 0.09, 0.012], GUN, { but: [4] });
      }
    }
  });
  if (!fine) {
    return;
  }
  const top: Quad = [
    [-w + 0.1, at[5][1], at[5][0] + 0.03],
    [w - 0.1, at[5][1], at[5][0] + 0.03],
    [w - 0.1, at[4][1], at[4][0] - 0.07],
    [-w + 0.1, at[4][1], at[4][0] - 0.07],
  ];
  plateOn(out, top, WORNED, { from: [0, 3, 4.6], t: 0.035, lod, seed: 256, wear: 1, rivets: 0.22 });
};

const details = (out: number[], z: number, paint: number[]) => {
  const { post, proud, seat, pillar } = STERN;
  // Teeth painted along the lintel, on black.
  const tooth = (x: number, w: number, y0: number, y1: number, d: number): Vec3[] => [
    [x - w, y1, seat + d],
    [x + w, y1, seat + d],
    [x, y0, seat + d],
  ];
  const band: Vec3[] = [
    [-0.88, 3.06, seat + 0.002],
    [0.88, 3.06, seat + 0.002],
    [0.88, 3.24, seat + 0.002],
    [-0.88, 3.24, seat + 0.002],
  ];
  piece(out, band, [0, 0, 1], BLACK);
  for (let k = 0; k < 9; k++) {
    piece(out, tooth(-0.78 + k * 0.195, 0.09, 3.075, 3.23, 0.005), [0, 0, 1], paint);
  }
  paired(out, o => {
    // Hoses from the hull to the ram; the cable up over the shoulder to the hood.
    for (const [k, x] of [-0.09, 0.09].entries()) {
      const way: Vec3[] = [
        [pillar.x - 0.02, 2.46 - 0.2 * k, z],
        [pillar.x + x, 2.3 - 0.2 * k, z + 0.24],
        [pillar.x + 1.6 * x, 1.7, z + 0.27],
        [pillar.x + x, 1.16, z + 0.2],
      ];
      pipe(o, bent(way, 2), 0.024, 4, { rgb: k ? BRASS : BLACK });
    }
    const cable: Vec3[] = [
      [1.32, 2.9, proud - 0.1],
      [1.2, 3.36, proud - 0.12],
      [1.05, 3.5, proud - 0.06],
      [0.84, 3.64, proud + 0.08],
    ];
    pipe(o, bent(cable, 2), 0.04, 4, { rgb: BLACK });
    // A tow hook under the bumper, the hinge's knuckles.
    const hook: Vec3[] = [
      [0.95, 0.8, z],
      [0.95, 0.68, z + 0.04],
      [0.95, 0.63, z + 0.13],
      [0.95, 0.7, z + 0.2],
    ];
    pipe(o, hook, 0.035, 4, { rgb: STEEL });
    for (const x of [0.4, 0.98]) {
      bar(
        o,
        [x - 0.12, 0.93, RAMP_Z - 0.04],
        [x + 0.12, 0.93, RAMP_Z - 0.04],
        [0.085, 0.085],
        6,
        WORNED,
        true,
      );
    }
  });
  bar(out, [-1.2, 0.93, RAMP_Z - 0.04], [1.2, 0.93, RAMP_Z - 0.04], [0.05, 0.05], 6, BLACK);
  // By the right post: the ramp's lever on its box, an ember lamp over it. By the left: a pressure dial.
  const x = post[0] + 0.13;
  box(out, [x, 1.5, proud + 0.06], [0.09, 0.13, 0.045], GUN, { bevel: 0.02 });
  bar(out, [x, 1.5, proud + 0.1], [x + 0.02, 1.64, proud + 0.2], [0.016, 0.016], 5, STEEL);
  bar(
    out,
    [x + 0.02, 1.63, proud + 0.19],
    [x + 0.025, 1.68, proud + 0.225],
    [0.03, 0.03],
    6,
    paint,
    true,
  );
  box(out, [x, 1.42, proud + 0.108], [0.045, 0.018, 0.006], EMBER, { l: -2, foot: 1 });
  bar(out, [-x, 1.5, proud + 0.02], [-x, 1.5, proud + 0.07], [0.085, 0.085], 10, BRASS, true);
  bar(out, [-x, 1.5, proud + 0.071], [-x, 1.5, proud + 0.074], [0.065, 0.065], 10, WORNED, true);
  bar(out, [-x, 1.5, proud + 0.078], [-x + 0.03, 1.54, proud + 0.078], [0.007, 0.007], 3, BLACK);
};
