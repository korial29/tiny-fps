// The rocket launcher's body behind the collar: the trough, the grey plate, the orange rail, the
// black tube along the right, and the two grips.
import type { Vec3 } from '../../mesh';

import type { Out } from '../../verts';
import { section, skin } from '../../shape/sweep';
import { sweep, through } from '../flak/shape';
import { segments, DIGITS } from '../display';
import { BACK, COLLAR, P, ROCKET_FORE } from './constants';
import { FORE_BAR } from './data';
import { black, gunmetal, hollow, ink, orange, pale, plate, steel, tube } from './paint';
import { bar, block, mark, patch, sheet, solid } from './shape';
import type { Sheet } from './shape';

/** The plate: left, right, its top's height on the left and how much it rises to the right, its back and its front. */
const [PX0, PX1, PZ, RISE, PA0, PA1] = [-0.014, 0.076, -0.001, 0.017, BACK + 0.03, -0.014];

/** A screw's head: a low steel dome with a slot, on `s`. */
const screw = (out: Out, s: Sheet, u: number, v: number, r = 0.0062) => {
  const disc = (k: number, h: number): Vec3[] => {
    const c = s(u, v);
    const n = [0, 1, 2].map(i => s2(s)[i]) as Vec3;
    return Array.from({ length: 8 }, (_, i) => {
      const p = s(u + r * k * Math.cos((i * Math.PI) / 4), v + r * k * Math.sin((i * Math.PI) / 4));
      return [0, 1, 2].map(d => p[d] + n[d] * h + c[d] * 0) as Vec3;
    });
  };
  const top = s(u, v);
  const n = s2(s);
  skin(
    out,
    [disc(1, 0), disc(0.75, 0.0016), [[0, 1, 2].map(d => top[d] + n[d] * 0.002) as Vec3]],
    steel,
  );
};
/** The way `s` faces. */
const s2 = (s: Sheet): Vec3 => {
  const [o, a, b] = [s(0, 0), s(1, 0), s(0, 1)];
  const [u, v] = [a, b].map(p => p.map((c, i) => c - o[i]));
  return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
};

/** `text` (digits and dashes) stencilled on `s` from (u, v), `h` high. */
const stencil = (
  out: Out,
  s: Sheet,
  text: string,
  u: number,
  v: number,
  h: number,
  paint = pale,
) => {
  const w = h * 0.6;
  const seg = segments(w, h, h * 0.18);
  [...text].forEach((ch, i) => {
    for (const k of ch == '-' ? 'g' : DIGITS[+ch]) {
      const [a, b, c, d] = seg[k];
      patch(out, s, u + i * w * 1.35 + a, v + b, u + i * w * 1.35 + c, v + d, paint);
    }
  });
};

/** The plate's print: a short stencilled number, the five slots through it and two panel lines. */
const printed = (out: Out, flat: Sheet) => {
  // Off the plate's top.
  const s: Sheet = (u, v) => flat(u, v).map((c, i) => c + 0.0005 * s2(flat)[i]) as Vec3;
  const w = PX1 - PX0;
  const line = (u0: number, u1: number, v: number, t: number) =>
    patch(out, s, u0, v - t, u1, v + t, ink);
  // Read by the player, near the collar.
  stencil(out, s, '3-07', w * 0.3, -0.048, 0.0085, ink);
  // Five slots through the plate, slanted.
  for (let i = 0; i < 5; i++) {
    const u = w * 0.2 + i * w * 0.14;
    mark(
      out,
      s,
      [
        [u, -0.125],
        [u + w * 0.075, -0.125],
        [u + w * 0.075, -0.098],
        [u, -0.098],
      ],
      hollow,
    );
  }
  line(w * 0.06, w * 0.94, -0.155, 0.0008);
  line(w * 0.06, w * 0.7, -0.088, 0.0007);
};

/** The trough's floor and wall, the box under the plate, and the plate. */
const tray = (out: Out, lod: number) => {
  if (!lod) {
    // Far: one box under the plate.
    bar(out, block(-0.074, -0.09, 0.09, -0.012), BACK - 0.012, 0.004, black);
    bar(out, block(PX0, PZ - 0.012, PX1, PZ, RISE), PA0, PA1, plate);
    return;
  }
  bar(out, block(-0.07, -0.088, 0.09, -0.07), BACK, 0.01, black);
  bar(out, block(PX0 + 0.004, -0.072, PX1 - 0.002, PZ - 0.008, RISE), BACK + 0.012, 0.004, black);
  // The trough's outer wall, steel, cut low at the collar.
  solid(
    out,
    [
      [BACK + 0.01, block(-0.074, -0.08, -0.062, -0.036)],
      [-0.05, block(-0.074, -0.08, -0.062, -0.036)],
      [-0.022, block(-0.074, -0.08, -0.062, -0.052)],
    ],
    steel,
    lod > 1 ? 0.002 : 0,
  );
  bar(out, block(PX0, PZ - 0.009, PX1, PZ, RISE), PA0, PA1, plate, lod > 1 ? 0.0022 : 0);
  if (lod > 1) {
    const l = Math.hypot(PX1 - PX0, RISE);
    const s = sheet(P(PX0, 0, PZ), [(PX1 - PX0) / l, RISE / l, 0], [0, 0, -1], 0.0005);
    printed(out, s);
    for (const u of [0.1, 0.9]) {
      for (const v of [PA1 - 0.009, -0.172]) {
        screw(out, s, l * u, v);
      }
    }
  }
  // The back plate closing it all.
  bar(out, block(-0.078, -0.092, 0.104, 0.012, 0.02), BACK - 0.012, BACK + 0.016, gunmetal);
};

/** The orange rail between the plate and the tube, its number stencilled on it. */
const side = (out: Out, lod: number) => {
  const o = [
    [0.077, -0.028],
    [0.104, -0.024],
    [0.104, 0.028],
    [0.094, 0.042],
    [0.077, 0.024],
  ] as [number, number][];
  bar(out, o, BACK, 0.02, orange, lod > 1 ? 0.0022 : 0);
  if (lod) {
    // Under it, the body's dark side, two pale bars on it for the others to see.
    bar(out, block(0.07, -0.08, 0.098, -0.026), BACK + 0.016, 0.01, black);
    const low = sheet(P(0.098, 0, -0.066), [0, 0, -1], [0, 1, 0], 0.001);
    for (const u of [-0.05, -0.034]) {
      mark(
        out,
        low,
        [
          [u, 0],
          [u + 0.008, 0],
          [u + 0.02, 0.028],
          [u + 0.012, 0.028],
        ],
        pale,
      );
    }
  }
  if (lod > 1) {
    const l = Math.hypot(0.017, 0.018);
    const top = sheet(P(0.077, 0, 0.024), [0.017 / l, 0.018 / l, 0], [0, 0, -1], 0.0007);
    // Read by the player, from the collar back toward him.
    const along: Sheet = (u, v) => top(0.005 + v, -0.09 - u);
    stencil(out, along, '06-24', 0, 0, 0.0125, ink);
  }
};

/** The thick black tube along the right, bent into the collar at its front, steel at both ends. */
const pipe = (out: Out, lod: number) => {
  const n = lod > 1 ? 12 : lod ? 7 : 4;
  const [x, z] = [0.129, 0.05];
  const round = (f: number, r: number) => section(P(x, f, z), [1, 0, 0], [0, 1, 0], r, r, n);
  const R = 0.0215;
  skin(
    out,
    [
      [BACK + 0.02, 0],
      [BACK + 0.02, R],
      [0.018, R],
      ...(lod > 1 ? [[0.03, R * 0.8]] : []),
      [0.03, 0],
    ].map(([f, r]) => (r ? round(f, r) : [P(x, f, z)])),
    tube,
  );
  if (!lod) {
    return;
  }
  // Its steel bands: the front one in the player's sight, the back one in the others'.
  for (const [f0, f1] of [lod > 1 ? [-0.105, -0.09] : [BACK + 0.01, BACK + 0.05]]) {
    skin(
      out,
      [
        [f0, lod > 1 ? R : 0],
        [f0 + 0.001, R + 0.003],
        [f1 - 0.001, R + 0.003],
        [f1, R],
      ].map(([f, r]) => (r ? round(f, r) : [P(x, f, z)])),
      gunmetal,
    );
  }
  // Its neck, into the collar.
  const neck = through(
    [
      [x, 0.02, z],
      [x - 0.005, 0.04, z],
      [x - 0.03, 0.05, z - 0.008],
      [x - 0.05, 0.052, z - 0.015],
    ],
    lod > 1 ? 2 : 1,
  );
  skin(
    out,
    sweep(
      neck.map(([a, b, c]) => P(a, b, c)),
      [0, 1, 0],
      0.014,
      0.014,
      lod > 1 ? 8 : 5,
    ),
    gunmetal,
  );
  if (lod > 1) {
    // An arrow and a row of dashes along its top left, for the player.
    const a = (135 * Math.PI) / 180;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const r = R * Math.cos(Math.PI / n);
    const on = sheet(P(x + r * c, 0, z + r * s), [s, -c, 0], [0, 0, -1], 0.0012);
    for (const [u0, v0, u1, v1] of [[-0.0035, -0.16, 0.0035, -0.142]]) {
      patch(out, on, u0, v0, u1, v1, pale);
    }
    mark(
      out,
      on,
      [
        [-0.0055, -0.142],
        [0.0055, -0.142],
        [0, -0.128],
      ],
      pale,
    );
    for (let i = 0; i < 6; i++) {
      patch(out, on, -0.003, -0.072 + i * 0.008, 0.003, -0.067 + i * 0.008, pale);
    }
  }
};

/** The two grips under it. */
const grips = (out: Out, lod: number) => {
  const n = lod ? 6 : 4;
  const oval = (c: Vec3, a: number, b: number): Vec3[] =>
    a ? section(c, [0, 0, 1], [1, 0, 0], b, a, n) : [c];
  // From the foot up: a ring round (z, x) faces outward going up.
  const post = (rows: [Vec3, number, number][]) =>
    skin(
      out,
      (lod ? rows : [rows[0], rows[2], rows[4]]).map(([c, a, b]) => oval(c, a, b)),
      gunmetal,
    );
  post([
    [[0, -0.062, 0], 0, 0],
    [[0, -0.056, 0], 0.011, 0.018],
    [[0, -0.046, 0], 0.013, 0.021],
    [[0, 0.04, 0], 0.013, 0.021],
    [[0, 0.055, 0], 0.018, 0.03],
  ]);
  // The bar the front grip hangs from, out of the collar's foot under the drum (FORE_BAR).
  const [x, z0, z1, a0, a1, web] = FORE_BAR;
  const bevel = lod > 1 ? 0.002 : 0;
  bar(out, block(-x, z0, x, z1), a0, a1, gunmetal, bevel);
  if (lod) {
    bar(
      out,
      block(-x * 0.8, z1 - 0.002, x * 0.8, web),
      a0 + 0.004,
      COLLAR - 0.006,
      gunmetal,
      bevel,
    );
  }
  const [fx, fy, fz] = ROCKET_FORE;
  // It leans back going up, as the left hand takes it (fore() in gun/reload.ts).
  const at = (h: number): Vec3 => [fx, fy + h, fz + 0.19 * h];
  post([
    [at(-0.052), 0, 0],
    [at(-0.047), 0.011, 0.016],
    [at(-0.04), 0.013, 0.019],
    [at(0.07), 0.013, 0.019],
    [at(0.086), 0.018, 0.026],
  ]);
  if (lod == 1) {
    // The trigger's guard, out of the player's own sight.
    const line = [
      [0.05, -0.02],
      [0.012, -0.034],
      [0.006, -0.062],
      [0.052, -0.084],
    ];
    skin(
      out,
      sweep(
        line.map(([y, z]): Vec3 => [0, y, z]),
        [1, 0, 0],
        0.006,
        0.003,
        4,
      ),
      gunmetal,
    );
  }
};

/** Everything behind the collar. `lod` 0 far, 1 near, 2 close. */
export const body = (out: Out, lod: number) => {
  tray(out, lod);
  side(out, lod);
  pipe(out, lod);
  grips(out, lod);
};
