// The lorry's front: bumper, bonnet and grille, round wings running into the steps, the cab with its doors.
import type { Vec3 } from '../../../mesh';
import { block, roundBox, swept, tube } from '../../../shape/rounded';
import { sheet } from '../../../shape/sheet';
import { rod } from '../../../yard/kit';
import { BONNET, CAB, DOOR, LIP, WING } from './data';
import { board, plate, turned } from './kit';
import type { Inks } from './kit';

const FRONT: Vec3 = [-1, 0, 0];
const ACROSS: Vec3 = [0, 0, 1];
const ALONG: Vec3 = [1, 0, 0];

const nose = (k: Inks) => {
  const { x0, x1, y0, y1, half } = BONNET;
  block(k.paint, [x0, y0, -half], [x1, y1, half], 0.13, 0.13, 2);
  // The grille: bars before a dark hole, in a rubbed frame.
  plate(k.worn, [x0 - 0.006, 0.72, 0], ACROSS, FRONT, 0.86, 0.56, 0.1);
  plate(k.gap, [x0 - 0.014, 0.755, 0], ACROSS, FRONT, 0.79, 0.49, 0.08);
  const bar = (x: number, y: number, z: number): Vec3 => [x0 - 0.014 - z, y, x];
  for (let i = -2.5; i <= 2.5; i++) {
    board(
      k.paint,
      bar,
      [i * 0.126 - 0.023, i * 0.126 + 0.023, 0.76, 1.24],
      0,
      0.035,
      undefined,
      false,
    );
  }
  // Its middle hinge, its louvres.
  board(k.gap, (x, y, z) => [x, y1 - 0.004 + z, y], [x0 + 0.14, x1, -0.012, 0.012], 0, 0.008);
  for (const e of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      plate(
        k.gap,
        [x0 + 0.46 + i * 0.14, 1.1, e * (half + 0.004)],
        ALONG,
        [0, 0, e],
        0.05,
        0.17,
        0.02,
        1,
      );
    }
  }
};

const bumper = (k: Inks) => {
  block(k.dark, [0.01, 0.5, -1.26], [0.15, 0.74, 1.26], 0.06, 0.03, 1);
  // The chassis under it all, dark.
  block(k.gap, [0.12, 0.4, -0.55], [5.9, 0.88, 0.55], 0.05, 0.03, 1);
  for (const e of [-1, 1]) {
    // Its rubbed ends, and a tow hook.
    plate(k.worn, [0.004, 0.54, e * 1.03], ACROSS, FRONT, 0.24, 0.16, 0.03, 1);
    tube(
      k.steel,
      [
        [0.02, 0.66, e * 0.62],
        [-0.02, 0.62, e * 0.62],
        [0.02, 0.56, e * 0.62],
      ],
      0.022,
      4,
    );
  }
};

/** A wing, the board behind it, the lamp on it. */
const wing = (k: Inks, e: number) => {
  const at = (i: number, j: number): Vec3 => [WING[i][0], WING[i][1] - LIP[j][1], e * LIP[j][0]];
  sheet(k.paint, WING.length - 1, LIP.length - 1, at, { flip: e > 0 });
  // Dark under it.
  sheet(
    k.gap,
    WING.length - 1,
    1,
    (i, j) => [WING[i][0], WING[i][1] - 0.03, e * (j ? 1.25 : 0.5)],
    { flip: e < 0 },
  );
  // The step's grip, and mud thrown on the wing's tail.
  board(k.dark, (x, y, z) => [x, 0.542 + z, e * y], [1.54, 2.26, 0.98, 1.2], 0, 0.012);
  // The lamp, unlit: a bowl, its ring, its glass.
  const [y, z] = [1.2, 0.86];
  const lamp = (ink: Inks['paint'], profile: [number, number][], n = 7) =>
    sheet(
      ink,
      n,
      profile.length - 1,
      (i, j) => {
        const a = (2 * Math.PI * i) / n;
        const [r, x] = profile[j];
        return [x, y + r * Math.sin(a), e * z + r * Math.cos(a)];
      },
      { flip: false },
    );
  lamp(k.paint, [
    [0, 0.6],
    [0.105, 0.52],
    [0.14, 0.3],
  ]);
  lamp(k.steel, [
    [0.155, 0.31],
    [0.115, 0.27],
  ]);
  lamp(k.glass, [
    [0.12, 0.275],
    [0, 0.25],
  ]);
};

const door = (k: Inks, e: number) => {
  const n: Vec3 = [0, 0, e];
  const { half, inset, sill, top } = CAB;
  const z = (d: number) => e * (half + d);
  const { x, w, y0 } = DOOR;
  // The body's half: its joint, its skin a finger proud; the window's half set back with the cab's top.
  plate(k.gap, [x, y0, z(0.004)], ALONG, n, w, sill - y0, 0.07, 1);
  plate(k.paint, [x, y0 + 0.018, z(0.014)], ALONG, n, w - 0.036, sill - y0 - 0.036, 0.06);
  const h = top - sill - 0.22;
  plate(k.worn, [x, sill + 0.05, z(0.006 - inset)], ALONG, n, w - 0.06, h, 0.09, 1);
  plate(k.glass, [x, sill + 0.095, z(0.015 - inset)], ALONG, n, w - 0.15, h - 0.09, 0.07);
  // Its handle, its hinges.
  tube(
    k.steel,
    [
      [x + 0.31, 1.345, z(0.01)],
      [x + 0.3, 1.345, z(0.05)],
      [x + 0.17, 1.345, z(0.05)],
      [x + 0.16, 1.345, z(0.01)],
    ],
    0.018,
    3,
  );
  for (const y of [0.8, 1.28]) {
    board(
      k.dark,
      (a, b, d) => [a, b, z(d)],
      [x - w / 2 - 0.05, x - w / 2 + 0.05, y, y + 0.05],
      0.012,
      0.02,
      undefined,
      false,
    );
  }
  // The mirror on its arm.
  const [mx, mz] = [CAB.x0 + 0.02, 1.25];
  tube(
    k.dark,
    [
      [mx + 0.08, 1.5, e * (half - 0.03)],
      [mx, 1.52, e * mz],
      [mx, 1.98, e * mz],
      [mx + 0.08, 2.02, e * (half - 0.07)],
    ],
    0.018,
    3,
  );
  for (const s of [-1, 1]) {
    board(k.dark, (a, b, d) => [mx + s * d, b, e * a], [mz - 0.09, mz + 0.05, 1.6, 1.92], 0, 0.026);
  }
};

export const cab = (k: Inks) => {
  bumper(k);
  nose(k);
  const { x0, x1, y0, sill, top, half, inset } = CAB;
  swept(
    k.paint,
    roundBox(x0, x1, -half, half, 0.14, 2),
    [
      [0, y0],
      [0, sill - 0.03],
      [-inset, sill + 0.03],
      [-inset, top - 0.14],
      [-inset - 0.05, top - 0.04],
      [-inset - 0.2, top],
    ],
    true,
  );
  // The windscreen in two panes, its frame, its visor and its wipers.
  const f = x0 + inset;
  plate(k.worn, [f - 0.008, sill + 0.05, 0], ACROSS, FRONT, 1.86, 0.62, 0.1);
  for (const e of [-1, 1]) {
    plate(k.glass, [f - 0.018, sill + 0.1, e * 0.455], ACROSS, FRONT, 0.84, 0.52, 0.07);
    tube(
      k.gap,
      [
        [f - 0.03, sill + 0.08, e * 0.3],
        [f - 0.035, sill + 0.42, e * 0.56],
      ],
      0.014,
      4,
    );
  }
  const visor = [
    [f + 0.02, top - 0.14],
    [f - 0.13, top - 0.2],
  ];
  sheet(k.paint, 1, 1, (i, j) => [visor[i][0], visor[i][1], j ? 0.95 : -0.95], { flip: false });
  sheet(k.gap, 1, 1, (i, j) => [visor[i][0], visor[i][1] - 0.012, j ? 0.95 : -0.95], {
    flip: true,
  });
  // The wings, the doors, the tanks; the exhaust up behind the cab.
  for (const e of [-1, 1]) {
    wing(k, e);
    door(k, e);
    // The tank under the bed's front, strapped, its cap.
    const [y, r] = [0.62, 0.25];
    const drum = (ink: Inks['paint'], profile: [number, number][], n = 7) =>
      sheet(
        ink,
        n,
        profile.length - 1,
        (i, j) => {
          // Open on the chassis' side, unseen.
          const a = (e > 0 ? 0 : Math.PI) + (i / n - 0.5) * 1.6 * Math.PI;
          const [q, x] = profile[j];
          return [x, y + q * Math.sin(a), e * 0.96 + q * Math.cos(a)];
        },
        { flip: true },
      );
    drum(k.paint, [
      [0, 2.5],
      [r - 0.03, 2.51],
      [r, 2.56],
      [r, 3.44],
      [r - 0.04, 3.49],
      [0, 3.5],
    ]);
    for (const x of [2.74, 3.22]) {
      drum(k.dark, [
        [r + 0.012, x],
        [r + 0.012, x + 0.06],
      ]);
    }
    turned(
      k.steel,
      2.99,
      y + 0.06,
      e,
      [
        [0.07, 1.18],
        [0.07, 1.235],
        [0, 1.24],
      ],
      6,
    );
  }
  rod(k.dark, [2.41, 0.8, -0.9], [2.41, 2.2, -0.9], 0.055, 6);
};
