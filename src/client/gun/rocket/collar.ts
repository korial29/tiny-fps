// The rocket launcher's collar: the eight-sided housing round the drum, its vents, the screen's
// panel facing the player, the sight block on top and the fixed steel guards beside the barrels.
import { unit, sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Out } from '../../verts';
import { cross, section, skin, sweep } from '../flak/shape';
import { COLLAR, DRUM, P } from './constants';
import { amber, black, green, gunmetal, hollow, pale, steel } from './paint';
import { block, face, mark, patch, sheet, solid } from './shape';
import type { Spot } from './shape';

/** An eight-sided outline: its half width, the half height of its sides, its top and bottom, and their half widths. */
const eight = (
  w: number,
  up: number,
  down: number,
  top: number,
  foot: number,
  tw = 0.04,
  fw = 0.04,
): Spot[] => [
  [fw, -foot],
  [w, -down],
  [w, up],
  [tw, top],
  [-tw, top],
  [-w, up],
  [-w, -down],
  [-fw, -foot],
];
/** The collar from the back forward. The slope at its top back carries the screen. */
const ROWS: [number, Spot[]][] = [
  [0, eight(0.086, 0.006, 0.03, 0.03, 0.074, 0.06)],
  [0.04, eight(0.094, 0.036, 0.038, 0.079, 0.088)],
  [0.064, eight(0.094, 0.036, 0.038, 0.079, 0.088)],
  [COLLAR, eight(0.086, 0.034, 0.036, 0.071, 0.08)],
];

/** The slope the screen lies on: its middle's foot, across it, and up it. */
const [foot, head]: Vec3[] = [P(0, 0, 0.03), P(0, 0.04, 0.079)];
const UP = unit(sub(head, foot));
/** The slope's sheet: u right, v up it from its foot. */
export const SLOPE = sheet(foot, [1, 0, 0], UP);
/** The screen on it: half its width at the foot and at the top, from and to up the slope. */
export const SCREEN = [0.0535, 0.0435, 0.0045, 0.035];

/** Two steel guards fixed to the collar outside the drum, and one under it: their middles' angle, their half angles. */
const GUARDS = [
  [196, 17],
  [270, 22],
  [344, 17],
];
const guard = (out: Out, lod: number, [deg, half]: number[]) => {
  const spot = (r: number, d: number): Spot => {
    const a = ((deg + d) * Math.PI) / 180;
    return [r * Math.cos(a), r * Math.sin(a)];
  };
  const o = (h: number, r0: number, r1: number): Spot[] => [
    spot(r0, -h),
    spot(r1, -h),
    spot(r1, h),
    spot(r0, h),
  ];
  solid(
    out,
    [
      [0.06, o(half, 0.0955, 0.104)],
      [0.2, o(half, 0.0955, 0.104)],
      [0.245, o(half * 0.45, 0.095, 0.1005)],
    ],
    steel,
    lod > 1 && deg < 270 ? 0.0018 : 0,
  );
  // Only the left one is in the player's sight.
  if (lod > 1 && deg < 270) {
    // A yellow chevron and two bolts on its outside.
    const a = (deg * Math.PI) / 180;
    const R: Vec3 = [Math.cos(a), Math.sin(a), 0];
    const r = 0.104 * Math.cos((half * Math.PI) / 180);
    const s = sheet(P(R[0] * r, 0.11, R[1] * r), [0, 0, -1], cross(R, [0, 0, -1]), 0.0012);
    const w = r * Math.sin((half * Math.PI) / 180) * 0.8;
    for (const u of [0.035, 0.05]) {
      mark(
        out,
        s,
        [
          [u, -w],
          [u + 0.007, -w],
          [u + 0.019, 0],
          [u + 0.012, 0],
        ],
        amber,
      );
      mark(
        out,
        s,
        [
          [u + 0.012, 0],
          [u + 0.019, 0],
          [u + 0.007, w],
          [u, w],
        ],
        amber,
      );
    }
  }
};

/** A vent's rib round the collar's upper side `s` (1 right, -1 left), `f` ahead. */
const rib = (out: Out, f: number, s: number) =>
  skin(
    out,
    sweep(
      [
        [0.094, -0.03],
        [0.0945, 0.0365],
        [0.044, 0.0775],
      ].map(([x, z]) => P(s * x, f, z)),
      [0, 0, 1],
      0.0042,
      0.0052,
      4,
      1,
      0.002,
    ),
    gunmetal,
  );

/** The collar and what is fixed on it. `lod` 0 far, 1 near, 2 close. */
export const collar = (out: Out, lod: number) => {
  solid(
    out,
    lod ? ROWS : [ROWS[1], ROWS[3]].map(([a, o], i) => [i * a, o]),
    green,
    lod > 1 ? 0.0025 : 0,
  );
  // The dark it shows between the barrels.
  if (lod) {
    skin(
      out,
      [
        section(P(0, COLLAR + 0.0008, 0), [1, 0, 0], [0, 1, 0], 0.079, 0.079, lod > 1 ? 16 : 8),
        [P(0, COLLAR + 0.0008, 0)],
      ],
      hollow,
    );
  }
  // The screen's dark glass, at every level, and the sight block ahead of it.
  const [w0, w1, v0, v1] = SCREEN;
  mark(
    out,
    SLOPE,
    [
      [-w0, v0],
      [w0, v0],
      [w1, v1],
      [-w1, v1],
    ],
    hollow,
  );
  if (!lod) {
    return;
  }
  for (const g of GUARDS) {
    guard(out, lod, g);
  }
  solid(
    out,
    [
      [0.03, block(-0.036, 0.07, 0.036, 0.086)],
      [
        0.048,
        [
          [-0.042, 0.07],
          [0.042, 0.07],
          [0.028, 0.095],
          [-0.028, 0.095],
        ],
      ],
      [
        0.1,
        [
          [-0.042, 0.07],
          [0.042, 0.07],
          [0.028, 0.095],
          [-0.028, 0.095],
        ],
      ],
      [
        0.118,
        [
          [-0.036, 0.074],
          [0.036, 0.074],
          [0.022, 0.088],
          [-0.022, 0.088],
        ],
      ],
    ],
    black,
    lod > 1 ? 0.002 : 0,
  );
  // The pale line under the screen, and the small slots over it.
  patch(out, SLOPE, -w0 - 0.003, 0.001, w0 + 0.003, 0.0032, pale);
  patch(out, SLOPE, -0.032, 0.041, 0.032, 0.0428, pale);
  if (lod > 1) {
    for (const x of [-0.004, 0.005]) {
      patch(out, SLOPE, x - 0.003, 0.0375, x + 0.003, 0.0393, amber);
    }
    patch(out, SLOPE, -0.028, 0.0455, 0.028, 0.0468, pale);
    for (const s of [-1, 1]) {
      for (const f of [0.032, 0.045, 0.058]) {
        rib(out, f, s);
      }
    }
  }
  // The dark mouth the trough's rocket goes through.
  const [x, z] = [DRUM.ring * Math.cos(DRUM.feed), DRUM.ring * Math.sin(DRUM.feed)];
  const hole = section(P(x, -0.001, z), [1, 0, 0], [0, 1, 0], 0.026, 0.026, lod > 1 ? 12 : 6);
  face(out, hole, hollow);
};
