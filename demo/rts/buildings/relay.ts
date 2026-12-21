// A, the radio relay (data.ts): a galvanised lattice mast on its footing, three dishes, a whip and a
// beacon on top, the equipment hut with its air conditioners, the battery cabinet and the cable
// tray between them. The beacons and the hut's roof take the holder's colour.
import { basis } from '../../../src/client/mesh';
import type { Vec3 } from '../../../src/client/mesh';
import { TEX } from '../../../src/shared/types';
import {
  BAYS,
  BRACE_R,
  CABINET,
  DARK_RGB,
  DISHES,
  DISH_TIP,
  LEG_R,
  MAST,
  MAST_FOOT,
  MAST_TOP,
  PLINTH,
  ROOF,
  SHED,
  SHED_EAVE,
  STEEL_RGB,
  WHITE_RGB,
} from '../../../src/shared/tactics/buildings/data';
import { ball, bar, block, paint, texBlock, turned } from './parts';

const [MX, MZ] = [(MAST[0][0] + MAST[1][0]) / 2, (MAST[0][2] + MAST[1][2]) / 2];
const [FOOT, TOP] = [PLINTH[1][1], MAST[1][1]];
/** The lattice's half width at the height y. */
const half = (y: number) => MAST_FOOT + ((MAST_TOP - MAST_FOOT) * (y - FOOT)) / (TOP - FOOT);
/** The four legs' corners at the height y, round the mast. */
const corners = (y: number): Vec3[] =>
  [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([i, k]): Vec3 => [MX + i * half(y), y, MZ + k * half(y)]);

/** The hut's walls, inside its eave. */
const WALLS: [Vec3, Vec3] = [
  [SHED[0][0] + SHED_EAVE, ROOF, SHED[0][2] + SHED_EAVE],
  [SHED[1][0] - SHED_EAVE, SHED[1][1] - 0.2, SHED[1][2] - SHED_EAVE],
];

export const relay = (out: number[]) => {
  texBlock(out, PLINTH, 0.08, TEX.CONCRETE);
  // The lattice: four legs, a ring of struts at each bay and an X on each face of each bay.
  const levels = Array.from({ length: BAYS + 1 }, (_, i) => FOOT + ((TOP - FOOT) * i) / BAYS);
  const rings = levels.map(corners);
  for (let k = 0; k < 4; k++) {
    bar(out, rings[0][k], rings[BAYS][k], LEG_R, STEEL_RGB);
  }
  for (let i = 1; i <= BAYS; i++) {
    for (let k = 0; k < 4; k++) {
      const [a, b] = [rings[i][k], rings[i][(k + 1) % 4]];
      const [c, d] = [rings[i - 1][k], rings[i - 1][(k + 1) % 4]];
      bar(out, a, b, BRACE_R, STEEL_RGB);
      bar(out, a, d, BRACE_R, STEEL_RGB);
      bar(out, b, c, BRACE_R, STEEL_RGB);
    }
  }
  // A deck of grating at the top and the whip over it.
  block(
    out,
    [
      [MX - MAST_TOP - 0.25, TOP - 0.08, MZ - MAST_TOP - 0.25],
      [MX + MAST_TOP + 0.25, TOP, MZ + MAST_TOP + 0.25],
    ],
    0.03,
    DARK_RGB,
  );
  bar(out, [MX, TOP, MZ], [MX, TOP + 2, MZ], 0.08, STEEL_RGB);
  // The dishes, each on an arm off the face it looks out of.
  for (const [h, r, yaw] of DISHES) {
    const y = ROOF + h;
    const f = basis(yaw, DISH_TIP)[2];
    const w = half(y) + 0.45;
    const at: Vec3 = [MX + f[0] * w, y, MZ + f[2] * w];
    bar(out, [MX + f[0] * half(y), y, MZ + f[2] * half(y)], at, 0.12, STEEL_RGB);
    turned(
      out,
      [
        [0, 0],
        [0.3 * r, 0.03],
        [0.7 * r, 0.12 * r],
        [r, 0.32 * r],
        [0.94 * r, 0.34 * r],
        [0.5 * r, 0.2 * r],
        [0, 0.16 * r],
      ],
      at,
      yaw,
      DISH_TIP,
      WHITE_RGB,
      7,
    );
    // The feed horn on its strut before the dish.
    const along = (k: number): Vec3 => [
      at[0] + f[0] * k * r,
      at[1] + f[1] * k * r,
      at[2] + f[2] * k * r,
    ];
    bar(out, along(0.15), along(0.75), 0.07, DARK_RGB);
  }
  // The hut: walls of steel plate, a roof slab over them, a door toward the point, two air
  // conditioners and a vent on the roof.
  texBlock(out, WALLS, 0.1, TEX.METAL);
  texBlock(out, [[SHED[0][0], WALLS[1][1], SHED[0][2]], SHED[1]], 0.06, TEX.STEEL);
  const [[hx0, , hz0], [hx1, , hz1]] = WALLS;
  block(
    out,
    [
      [hx0 + 0.8, ROOF, hz0 - 0.05],
      [hx0 + 1.9, ROOF + 2.2, hz0 + 0.02],
    ],
    0.03,
    DARK_RGB,
  );
  bar(
    out,
    [hx0 + 1.7, ROOF + 1.1, hz0 - 0.1],
    [hx0 + 1.7, ROOF + 1.1, hz0 - 0.04],
    0.04,
    STEEL_RGB,
  );
  const roof = SHED[1][1];
  for (const x of [hx0 + 0.4, hx0 + 2.2]) {
    block(
      out,
      [
        [x, roof, hz0 + 0.5],
        [x + 1.4, roof + 0.6, hz0 + 1.7],
      ],
      0.08,
      [0.74, 0.75, 0.73],
    );
    turned(
      out,
      [
        [0, 0],
        [0.45, 0],
        [0.45, 0.04],
        [0, 0.04],
      ],
      [x + 0.7, roof + 0.6, hz0 + 1.1],
      0,
      Math.PI / 2,
      DARK_RGB,
      5,
    );
  }
  turned(
    out,
    [
      [0, 0],
      [0.16, 0],
      [0.16, 0.5],
      [0.28, 0.55],
      [0.28, 0.65],
      [0, 0.7],
    ],
    [hx1 - 0.7, roof, hz1 - 0.7],
    0,
    Math.PI / 2,
    STEEL_RGB,
  );
  // On the back wall (+z, the face the tactics camera first sees): two louvred vents, the power
  // meter's box and its conduit down to the roof.
  for (const x of [hx0 + 0.5, hx1 - 1.7]) {
    for (let i = 0; i < 4; i++) {
      block(
        out,
        [
          [x, ROOF + 1.3 + i * 0.24, hz1 - 0.02],
          [x + 1.2, ROOF + 1.44 + i * 0.24, hz1 + 0.06],
        ],
        0.02,
        DARK_RGB,
      );
    }
  }
  const mx = (hx0 + hx1) / 2;
  block(
    out,
    [
      [mx - 0.35, ROOF + 0.9, hz1],
      [mx + 0.35, ROOF + 1.8, hz1 + 0.14],
    ],
    0.04,
    [0.74, 0.75, 0.73],
  );
  bar(out, [mx, ROOF + 0.9, hz1 + 0.07], [mx, ROOF + 0.05, hz1 + 0.07], 0.05, DARK_RGB);
  // The battery cabinet and its vent; the cable tray from the hut to the mast, and the cables up a leg.
  block(out, CABINET, 0.06, [0.7, 0.72, 0.7]);
  block(
    out,
    [
      [CABINET[0][0] + 0.2, ROOF + 0.7, CABINET[0][2] - 0.03],
      [CABINET[1][0] - 0.2, ROOF + 1.1, CABINET[0][2]],
    ],
    0.01,
    DARK_RGB,
  );
  block(
    out,
    [
      [hx1, ROOF, MZ - 0.25],
      [PLINTH[0][0], ROOF + 0.14, MZ + 0.25],
    ],
    0.03,
    DARK_RGB,
  );
  const leg = corners(FOOT)[0];
  bar(
    out,
    [leg[0] + 0.1, FOOT, leg[2] + 0.2],
    [leg[0] + 0.1, ROOF + DISHES[1][0], leg[2] + 0.2],
    0.05,
    DARK_RGB,
  );
};

/** The holder's colour: the beacon on the whip and one under the top deck, and the hut's roof painted. */
export const relayOwner = (out: number[], rgb: number[]) => {
  ball(out, [MX, TOP + 2.2, MZ], 0.45, rgb);
  ball(out, [MX, TOP + 0.3, MZ], 0.3, rgb);
  const [[x0, , z0], [x1, y, z1]] = SHED;
  const e = 0.22;
  paint(out, x0 + e, z0 + e, x1 - e, z1 - e, y + 0.005, rgb);
};
