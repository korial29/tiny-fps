import { STRIDE, TWILL, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { ease } from '../../shape/ease';
import { ELBOW, HINGE, POST, graphite, silver } from '../constants';
import { X, alloy, rim } from './constants';
import type { Model } from './types';
import type { Slices } from '../../shape/slices';
import { limb, part } from './surface';
import { blend, block, drum, facing, frame, hull } from './solids';

export function* laserMount(m: Model): Slices<void> {
  const { lod, parts } = m;
  // The shoulder cannon, after the user's reference (2026-11-24) and no bigger than the one it
  // replaces: a slab-sided receiver with a short fat barrel and a drum on its side at the back,
  // on a jointed arm over a wedge of a saddle.
  // The saddle is a boss raised out of the left shoulder plate: its skirt follows the plate's
  // own surface and swells to a round turret the arm stands in (the user, 2026-11-24: no square
  // base on the plate).
  const pauldron: Vec3[] = [];
  const shell = parts['Shoulder plates'];
  for (let i = 0; i < shell.length; i += STRIDE) {
    if (shell[i] < -0.1 && shell[i + 1] > 1.4 && shell[i + 4] > 0.2) {
      pauldron.push([shell[i], shell[i + 1], shell[i + 2]]);
    }
  }
  /** The height of the shoulder plate's top under (x, z): its nearest vertices, blended. */
  const plateTop = (x: number, z: number) => {
    let sum = 0,
      weight = 0;
    for (const [px, py, pz] of pauldron) {
      const w = 1 / ((px - x) ** 2 + (pz - z) ** 2 + 0.0001) ** 2;
      sum += w * py;
      weight += w;
    }
    return weight ? sum / weight : POST[1] - 0.03;
  };
  part(m, 'Laser saddle');
  /** The boss at `r` (0 its middle, 1 its rim) round `angle`, `lift` above the plate at its skirt. */
  const boss = (r: number, angle: number, lift: number, top = POST[1] - 0.004): Vec3 => {
    const x = POST[0] + 0.052 * r * Math.cos(angle);
    const z = POST[2] + 0.068 * r * Math.sin(angle);
    const lip = lift - 0.014 * Math.max(0, (r - 0.84) / 0.16) ** 2;
    const skirt = plateTop(x, z) + lip;
    return [x, skirt + (Math.max(top, skirt) - skirt) * ease((0.84 - r) / 0.5), z];
  };
  const under: Vec3 = [POST[0], 1.3, POST[2]];
  yield;
  facing(
    m,
    (u, v) => boss(Math.max(0.01, v), 2 * Math.PI * u, 0.007),
    [8, 16, 28][lod],
    [2, 4, 8][lod],
    alloy,
    under,
  );
  yield;
  if (lod > 1) {
    // A dark gasket round the swell, and six studs on the skirt.
    facing(
      m,
      (u, v) => boss(0.6 + 0.1 * v, 2 * Math.PI * u, 0.007 + 0.004 * Math.sin(Math.PI * v)),
      28,
      2,
      graphite,
      under,
    );
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * (i + 0.5)) / 3;
      const stud = (grow: number, lift: number): Vec3[] =>
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([p, q]) => boss(0.8 + 0.045 * grow * p, a + 0.07 * grow * q, lift));
      block(m, stud(1, 0.002), stud(0.6, 0.012), silver);
    }
  }
  // The turret the arm's foot turns in, toothed from close.
  if (lod) {
    drum(
      m,
      [POST[0], POST[1] - 0.001, POST[2]],
      [0, 1, 0],
      [0, 0, -1],
      X,
      0.027,
      0.007,
      [
        [0.027, 0.023, 0.007, 0.01, rim],
        [0.023, 0.001, 0.01, 0.01, graphite],
      ],
      lod > 1 ? 10 : 0,
    );
  }
  part(m, 'Laser mount');
  // The arm, jointed at ELBOW behind the line from its foot to its top: two chamfered struts,
  // the upper one collared.
  const lower = frame(POST, ELBOW, [0, 0, 1]);
  const upper = frame(ELBOW, HINGE, [0, 0, 1]);
  hull(
    m,
    lower,
    [
      [0, 0.019, -0.015, 0.015, 0.006],
      [1, 0.016, -0.013, 0.013, 0.005],
    ],
    alloy,
  );
  hull(
    m,
    upper,
    [
      [0, 0.015, -0.012, 0.012, 0.005],
      [1, 0.013, -0.01, 0.01, 0.004],
    ],
    alloy,
  );
  if (lod) {
    hull(
      m,
      upper,
      [
        [0.5, 0.017, -0.014, 0.014, 0.005],
        [0.68, 0.017, -0.014, 0.014, 0.005],
      ],
      graphite,
    );
  }
  part(m, 'Laser knuckle');
  if (lod) {
    drum(
      m,
      ELBOW,
      X,
      [0, 0, -1],
      [0, 1, 0],
      0.021,
      0.017,
      [
        [0.021, 0.017, 0.017, 0.02, rim],
        [0.017, 0.011, 0.02, 0.02, graphite],
        [0.011, 0.001, 0.02, 0.023, alloy],
      ],
      lod > 1 ? 10 : 6,
    );
  }
}

export function shoulderLaser(m: Model) {
  const { lod } = m;
  // The cannon itself, drawn deployed: it turns about the top of its arm (CANNON_HINGE).
  part(m, 'Shoulder laser');
  const breech: Vec3 = [-0.219, 1.673, 0.118];
  const muzzle: Vec3 = [-0.242, 1.644, -0.14];
  const barrel = (t: number): Vec3 => blend(breech, muzzle, t);
  // The barrel's frame: along it, to the wearer's right of it, and up from it.
  const gun = frame(breech, muzzle, [0, 1, 0]);
  const along = unit(sub(muzzle, breech));
  const right = sub(gun(0, 1, 0), breech);
  const above = sub(gun(0, 0, 1), breech);
  // The pivot under the receiver.
  limb(
    m,
    [HINGE[0] - 0.02, HINGE[1], HINGE[2]],
    [HINGE[0] + 0.02, HINGE[1], HINGE[2]],
    [0.013, 0.013],
    graphite,
    1,
    TWILL,
  );
  // The receiver: chamfered, its tail rising under the drum and its nose closing round the barrel.
  hull(
    m,
    gun,
    [
      [0.05, 0.022, -0.014, 0.012, 0.007],
      [0.16, 0.029, -0.028, 0.02, 0.008],
      [0.48, 0.03, -0.03, 0.022, 0.008],
      [0.58, 0.028, -0.026, 0.024, 0.009],
      [0.69, 0.024, -0.016, 0.0255, 0.01],
    ],
    alloy,
  );
  if (lod) {
    // The housing stepped up along its top, and the fore-end under the barrel.
    hull(
      m,
      gun,
      [
        [0.27, 0.012, 0.018, 0.025, 0.003],
        [0.33, 0.016, 0.018, 0.035, 0.006],
        [0.6, 0.015, 0.018, 0.034, 0.006],
        [0.73, 0.011, 0.018, 0.027, 0.004],
      ],
      rim,
    );
    hull(
      m,
      gun,
      [
        [0.58, 0.02, -0.035, -0.006, 0.007],
        [0.8, 0.018, -0.031, -0.006, 0.007],
        [0.93, 0.013, -0.022, -0.008, 0.005],
      ],
      rim,
    );
  }
  // The barrel to a collar round a dark bore.
  limb(m, barrel(0.6), barrel(0.97), [0.024, 0.024], graphite, 1, TWILL);
  limb(m, barrel(0.92), barrel(1.015), [0.03, 0.03], silver, 1, TWILL);
  limb(m, barrel(1.015), barrel(1.019), [0.023, 0.023], [0.049, 0.055, 0.053], 1);
  if (lod) {
    // Cooling fins along the barrel, where the fore-end leaves it bare.
    for (let i = 0; i < 6; i++) {
      const a = -0.35 + (i * (Math.PI + 0.7)) / 5;
      const fin = (t: number, r: number, h: number): Vec3 =>
        barrel(t).map(
          (x, k) =>
            x +
            (r * Math.cos(a) - h * Math.sin(a)) * right[k] +
            (r * Math.sin(a) + h * Math.cos(a)) * above[k],
        ) as Vec3;
      const cut = (t: number, grow: number): Vec3[] => [
        fin(t, 0.022, -0.004),
        fin(t, 0.022, 0.004),
        fin(t, 0.022 + 0.0075 * grow, 0.0025),
        fin(t, 0.022 + 0.0075 * grow, -0.0025),
      ];
      block(m, cut(0.7, 1), cut(0.91, 0.75), rim);
    }
    // Three rivets and a knob through the receiver, from flank to flank: square pegs, a
    // rounded one costing six times the vertices for a few millimetres.
    const peg = (t: number, reach: number, rise: number, half: number, tint: Vec3) => {
      const end = (side: number): Vec3[] =>
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([i, j]) => gun(t + (i * half) / 0.26, side, rise + j * half));
      block(m, end(-reach), end(reach), tint);
    };
    for (const t of [0.2, 0.26, 0.32]) {
      peg(t, 0.0325, 0.007, 0.003, silver);
    }
    peg(0.345, 0.034, -0.014, 0.005, graphite);
    for (const s of [-1, 1]) {
      const mark = (corners: [number, number][], tint: Vec3) => {
        const [p, q, r, e] = corners.map(([t, rise]) => gun(t, s * 0.0306, rise));
        facing(
          m,
          (u, v) => blend(blend(p, q, u), blend(r, e, u), v),
          1,
          1,
          tint,
          barrel(corners[0][0]),
        );
      };
      // A dark grille low on the flank at the back, and four raked vents ahead of the knob.
      mark(
        [
          [0.17, -0.019],
          [0.31, -0.019],
          [0.17, -0.008],
          [0.31, -0.008],
        ],
        [0.07, 0.08, 0.08],
      );
      for (let i = 0; i < 4; i++) {
        const t = 0.375 + i * 0.026;
        mark(
          [
            [t, -0.019],
            [t + 0.013, -0.019],
            [t + 0.009, -0.003],
            [t + 0.022, -0.003],
          ],
          [0.07, 0.08, 0.08],
        );
      }
      // A bolt housing on the flank, a rod from it forward along the nose.
      const flank = (side: number, t0: number, t1: number, low: number, high: number): Vec3[] => [
        gun(t0, s * side, low),
        gun(t1, s * side, low),
        gun(t1, s * side, high),
        gun(t0, s * side, high),
      ];
      block(
        m,
        flank(0.027, 0.49, 0.63, -0.006, 0.016),
        flank(0.037, 0.52, 0.6, 0, 0.011),
        graphite,
      );
      const rod = (t: number, side: number): Vec3[] =>
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([i, j]) => gun(t, s * (side + i * 0.004), 0.005 + j * 0.004));
      block(m, rod(0.58, 0.033), rod(0.74, 0.028), silver);
    }
  }
  // The drum on its side over the back of the receiver: treads round it, bolts round its faces.
  drum(
    m,
    gun(0.13, 0, 0.033),
    right,
    along,
    above,
    0.042,
    0.025,
    lod
      ? [
          [0.042, 0.037, 0.025, 0.029, alloy],
          [0.037, 0.028, 0.029, 0.029, rim],
          [0.028, 0.024, 0.029, 0.024, graphite],
          [0.024, 0.012, 0.024, 0.026, alloy],
          [0.012, 0.001, 0.026, 0.03, graphite],
        ]
      : [[0.042, 0.001, 0.025, 0.03, rim]],
    [0, 8, 12][lod],
    [0, 6, 8][lod],
    0.0325,
  );
}
