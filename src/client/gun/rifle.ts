// The laser rifle: its housing and its model.
import { TAU } from '../../shared/physics';
import { add, cross, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Out } from '../verts';
import { clamp } from '../../shared/maths/clamp';
import { tube } from './loft';
import type { Paint, Station } from './loft';
import { GLOW, chrome, shade, steel } from './paint';
import {
  BODY_SCREW_A,
  BODY_SCREW_B,
  BODY_SCREW_DROP,
  BUTT_TIP,
  CROSS_HALF,
  CROSS_LIFT,
  CROSS_WIDE,
  DETAIL_LIFT,
  END_TIP,
  FLANK_LIFT,
  FLANK_POW,
  FLANK_ROOT,
  GUARD,
  GUARD_CAP,
  GUARD_FLAT,
  GUARD_HALF,
  GUARD_ROUND,
  HOUSING,
  HOUSING_BACK,
  HOUSING_FOOT,
  HOUSING_ROUND,
  HOUSING_SLOPE,
  HOUSING_TURNS_FAR,
  HOUSING_TURNS_NEAR,
  LASER,
  LED_FIRST,
  LED_HALF,
  LED_HIGH,
  LED_LIFT,
  LED_LOW,
  LED_STEP,
  PANEL_FROM,
  PANEL_HIGH,
  PANEL_LOW,
  PANEL_TO,
  PROFILE,
  RECT_PIECE,
  RIFLE_GRIP,
  RIFLE_MUZZLE,
  RIFLE_RISE,
  SCREW_FACE,
  SCREW_FACE_LIFT,
  SCREW_RIM,
  SCREW_RIM_LIFT,
  SCREW_SIDES,
  SIDES_FAR,
  SIDES_NEAR,
  SIDE_FROM,
  SIDE_LIP,
  SIDE_LIP_END,
  SIDE_SCREW_A,
  SIDE_SCREW_B,
  SIDE_SCREW_DROP,
  SIDE_SLOT,
  SIDE_TILT,
  SIDE_TO,
  SMALL_FAR,
  SMALL_NEAR,
  STRIP_A,
  STRIP_B,
  STRIP_OUT,
  STRIP_SIDES,
  TOP_FROM,
  TOP_GROOVE,
  TOP_LIP,
  TOP_SCREW_Y,
  TOP_SCREW_Z,
  TOP_SLOT,
  TOP_TO,
  VENTS,
  VENT_FIRST,
  VENT_HIGH,
  VENT_LONG,
  VENT_LOW,
  VENT_STEP,
} from './data/rifle';

// The names other folders import from here.
export {
  GUARD,
  HOUSING_BACK,
  HOUSING_FOOT,
  HOUSING_SLOPE,
  LASER,
  NADE_MUZZLE,
  RIFLE_CURL,
  RIFLE_GRIP,
  RIFLE_HOLD,
  RIFLE_MUZZLE,
  RIFLE_RISE,
  RIFLE_TILT,
} from './data/rifle';

/** Appends the housing: its sides, its top and its two ends, in polished grey metal, the normals smooth round the top corners. */
export const housing = (out: Out, lod: number) => {
  const r = HOUSING_ROUND;
  const turns = lod ? HOUSING_TURNS_NEAR : HOUSING_TURNS_FAR;
  /** One section at `f`: its outline from the right foot up, over the top, down to the left foot, in model space. */
  const ring = ([f, top, wb, wt]: number[], back: boolean): Vec3[] => {
    const pts: [number, number][] = [[wb, HOUSING_FOOT]];
    // The rounded top corners, right then left.
    for (const s of [1, -1]) {
      for (let k = 0; k <= turns; k++) {
        const a = ((s > 0 ? k : turns - k) / turns) * (Math.PI / 2);
        pts.push([s * (wt - r + r * Math.cos(a)), top - r + r * Math.sin(a)]);
      }
    }
    pts.push([-wb, HOUSING_FOOT]);
    // On the back, each point lies on the sloping face.
    return pts.map(([x, y]) => [
      x,
      y,
      -(back ? HOUSING_BACK + HOUSING_SLOPE * (y - HOUSING_FOOT) : f),
    ]);
  };
  const rings = [ring(HOUSING[0], true), ...HOUSING.map(h => ring(h, false))];
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3) => {
    for (const [p, q, w] of [
      [a, b, c],
      [a, c, d],
    ]) {
      const [u, v] = [sub(q, p), sub(w, p)];
      const n = unit(cross(u, v));
      for (const x of [p, q, w]) {
        out.push(...x, ...n, ...chrome(x, n));
      }
    }
  };
  for (let k = 1; k < rings.length; k++) {
    for (let i = 1; i < rings[k].length; i++) {
      quad(rings[k - 1][i - 1], rings[k][i - 1], rings[k][i], rings[k - 1][i]);
    }
  }
  // The two ends: a fan from the middle of each.
  for (const [e, flip] of [
    [rings[0], true],
    [rings[rings.length - 1], false],
  ] as [Vec3[], boolean][]) {
    const c = e.reduce((m, p) => add(m, p.map(v => v / e.length) as Vec3), [0, 0, 0] as Vec3);
    for (let i = 1; i < e.length; i++) {
      quad(c, flip ? e[i] : e[i - 1], flip ? e[i - 1] : e[i], c);
    }
  }
};

/** The red of the laser (data/rifle.ts LASER), unlit. */
export const red: Paint = () => [LASER[0], LASER[1], -2, LASER[2]];
/** Dark olive gunmetal, lighter on its top faces. */
export const olive = shade([0.05, 0.055, 0.05], [0.34, 0.36, 0.32]);
export const rifled: number[][] = [];

/** Linear between the rows of `rows` (sorted by their first column) at `f`. */
export const along = (rows: number[][], f: number): number[] => {
  const j = rows.findIndex(r => r[0] > f);
  const i = j < 0 ? rows.length - 1 : Math.max(j, 1);
  const [a, b] = [rows[i - 1], rows[i]];
  return a.map((v, k) => v + (b[k] - v) * clamp((f - a[0]) / (b[0] - a[0])));
};
/** Near-black for the grooves and slots, a bright lip under them, and three LEDs that bloom. */
export const slot = shade([0.015, 0.015, 0.02], [0.05, 0.05, 0.06]);
export const lip = shade([0.4, 0.42, 0.45], [0.9, 0.92, 0.95]);
const LEDS = [LASER, [1.8, 0.9, 0.1], GLOW];

/**
 * The rifle's small details (the user, 2026-11-09: grooves along it, screw heads, a little
 * electronics), on the near model only: two grooves along the top of the housing and one along each
 * side with a bright lip under it, cross-head screws on the housing and the body, a dark panel of
 * three LEDs on each side of the housing at the back, and a vent of five slots on each side of the butt.
 */
/** A flat quad `q` facing `n`, painted. */
export const flat = (out: Out, q: Vec3[], n: Vec3, paint: Paint) => {
  for (const t of [
    [q[0], q[1], q[2]],
    [q[0], q[2], q[3]],
  ]) {
    for (const p of t) {
      out.push(...p, ...n, ...paint(p, n));
    }
  }
};
/** A rectangle on a surface: `at(u, v)` the point `u` along and `v` across it. */
export const rect = (
  out: Out,
  at: (u: number, v: number) => Vec3,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  n: Vec3,
  paint: Paint,
) => {
  // In pieces of RECT_PIECE at most along it, so that it follows a curved surface.
  const k = Math.ceil(Math.abs(u1 - u0) / RECT_PIECE);
  for (let i = 0; i < k; i++) {
    const [a, b] = [u0 + ((u1 - u0) * i) / k, u0 + ((u1 - u0) * (i + 1)) / k];
    flat(out, [at(a, v0), at(b, v0), at(b, v1), at(a, v1)], n, paint);
  }
};
/** A cross-head screw at `c` on a surface of normal `n`, `e` and `w` across it, `k` times the rifle's. */
export const screw = (out: Out, c: Vec3, e: Vec3, w: Vec3, n: Vec3, k = 1) => {
  const p = (a: number, b: number, d: number): Vec3 =>
    [0, 1, 2].map(i => c[i] + (e[i] * a + w[i] * b) * k + n[i] * d) as Vec3;
  for (let k = 0; k < SCREW_SIDES; k++) {
    const [a, b] = [k, k + 1].map(j => (j * TAU) / SCREW_SIDES);
    for (const [r, d, paint] of [
      [SCREW_RIM, SCREW_RIM_LIFT, slot],
      [SCREW_FACE, SCREW_FACE_LIFT, steel],
    ] as const) {
      flat(
        out,
        [
          p(0, 0, d),
          p(r * Math.cos(a), r * Math.sin(a), d),
          p(r * Math.cos(b), r * Math.sin(b), d),
          p(0, 0, d),
        ],
        n,
        paint,
      );
    }
  }
  const [cl, cw] = [CROSS_HALF, CROSS_WIDE];
  rect(out, (u, v) => p(u, v, CROSS_LIFT), -cl, cl, -cw, cw, n, slot);
  rect(out, (u, v) => p(v, u, CROSS_LIFT), -cl, cl, -cw, cw, n, slot);
};

/** The rifle's small details on the near model (data/rifle.ts, the user, 2026-11-09). */
export const details = (out: Out) => {
  /** The housing's side `s` at `f` and `y`, `d` out of it, and its normal. */
  const side = (s: number, f: number, y: number, d = DETAIL_LIFT): Vec3 => {
    const [, top, wb, wt] = along(HOUSING, f);
    return [s * (wb + ((wt - wb) * (y - HOUSING_FOOT)) / (top - HOUSING_FOOT) + d), y, -f];
  };
  const sideN = (s: number): Vec3 => unit([s, SIDE_TILT, 0]);
  /** The body's side `s` at `f`, `h` up from its middle line, `d` out of it. */
  const flank = (s: number, f: number, h: number, d = FLANK_LIFT): Vec3 => {
    const [, y, a, b] = along(PROFILE as number[][], f);
    return [s * (a * (1 - Math.abs(h / b) ** FLANK_POW) ** FLANK_ROOT + d), y + h, -f];
  };
  const up: Vec3 = [0, 1, 0];
  for (const x of [-TOP_GROOVE, TOP_GROOVE]) {
    const top = (f: number, v: number): Vec3 => [x + v, along(HOUSING, f)[1] + DETAIL_LIFT, -f];
    rect(out, top, TOP_FROM, TOP_TO, -TOP_SLOT, TOP_SLOT, up, slot);
    rect(out, top, TOP_FROM, TOP_TO, TOP_SLOT, TOP_LIP, up, lip);
  }
  screw(out, [0, TOP_SCREW_Y, TOP_SCREW_Z], [1, 0, 0], [0, 0, 1], up);
  for (const s of [-1, 1]) {
    const n = sideN(s);
    const down = (f: number, h: number) => side(s, f, along(HOUSING, f)[1] - h);
    rect(out, down, SIDE_FROM, SIDE_TO, SIDE_SLOT, SIDE_LIP, n, slot);
    rect(out, down, SIDE_FROM, SIDE_TO, SIDE_LIP, SIDE_LIP_END, n, lip);
    for (const f of [SIDE_SCREW_A, SIDE_SCREW_B]) {
      screw(out, down(f, SIDE_SCREW_DROP), [0, 0, 1], [0, 1, 0], n);
    }
    // The LED panel at the back of the housing's side.
    rect(out, (f, y) => side(s, f, y), PANEL_FROM, PANEL_TO, PANEL_LOW, PANEL_HIGH, n, slot);
    LEDS.forEach((c, i) => {
      const f = LED_FIRST + i * LED_STEP;
      rect(
        out,
        (f, y) => side(s, f, y, LED_LIFT),
        f - LED_HALF,
        f + LED_HALF,
        LED_LOW,
        LED_HIGH,
        n,
        () => [c[0], c[1], -2, c[2]],
      );
    });
    // Screws on the body, under the red strip; a vent of slots on the butt.
    const fn: Vec3 = [s, 0, 0];
    for (const f of [BODY_SCREW_A, BODY_SCREW_B]) {
      screw(out, flank(s, f, BODY_SCREW_DROP), [0, 0, 1], [0, 1, 0], fn);
    }
    for (let k = 0; k < VENTS; k++) {
      const f = VENT_FIRST + k * VENT_STEP;
      rect(out, (u, h) => flank(s, u, h), f, f + VENT_LONG, VENT_LOW, VENT_HIGH, fn, slot);
    }
  }
};

/**
 * The laser rifle (the user, 2026-11-08), built once like gun(), after Halo's assault rifle held in
 * both hands: a long angular body from the butt at the shoulder past the grip (a bullpup), a tall
 * housing over the grip whose sloped back carries the counter (scope()), a square shroud to a red
 * lens, held from under it by the left hand, and a strip of red light along each side.
 */
export const rifle = (lod: number): number[] => {
  if (rifled[lod]) {
    return rifled[lod];
  }
  const [n, m] = lod ? [SIDES_NEAR, SMALL_NEAR] : [SIDES_FAR, SMALL_FAR];
  const out: number[] = [];
  // The body in one piece, the butt to the lens, its edges rounded: a trapezoid seen from the
  // side, tall at the butt, its underside rising toward the front and curving up into the end.
  tube(out, [[BUTT_TIP, PROFILE[0][1], 0, 0], ...PROFILE, [END_TIP, 0.079, 0, 0]], n, olive);
  // The housing on top: one block of polished grey metal along the top to the end of the barrel,
  // its back a flat sloping face that carries the counter.
  housing(out, lod);
  if (lod) {
    details(out);
  }
  // The lens at the end.
  tube(
    out,
    [
      [0.5, 0.079, 0, 0],
      [0.501, 0.079, 0.011, 0.01],
      [-RIFLE_MUZZLE[2], RIFLE_MUZZLE[1], 0, 0],
    ],
    m,
    red,
  );
  // The handguard (data/rifle.ts GUARD_HALF), the left hand under it.
  const [h0, h1] = [-GUARD_HALF, GUARD_HALF].map(d => -RIFLE_GRIP[2] + d);
  const guard = (f: number, a: number, b: number): Station => [
    f,
    RIFLE_GRIP[1] + RIFLE_RISE * (f + RIFLE_GRIP[2]),
    a,
    b,
  ];
  tube(
    out,
    [
      guard(h0 - GUARD_CAP, 0, 0),
      guard(h0, GUARD[0] - GUARD_ROUND, GUARD[1] - GUARD_ROUND),
      guard(h0 + GUARD_FLAT, ...GUARD),
      guard(h1 - GUARD_FLAT, ...GUARD),
      guard(h1, GUARD[0] - GUARD_ROUND, GUARD[1] - GUARD_ROUND),
      guard(h1 + GUARD_CAP, 0, 0),
    ],
    n,
    olive,
  );
  // The block is a grenade launcher (the user, 2026-11-10): its steel barrel comes 3.8 cm out of
  // the block's front to NADE_MUZZLE, a ring round its dark mouth, and its breech cap closes the back.
  tube(
    out,
    [
      guard(h1 - 0.004, 0.015, 0.015),
      guard(h1 + 0.03, 0.015, 0.015),
      guard(h1 + 0.031, 0.018, 0.018),
      guard(h1 + 0.0375, 0.018, 0.018),
      guard(h1 + 0.038, 0.0125, 0.0125),
    ],
    n,
    steel,
  );
  tube(
    out,
    [guard(h1 + 0.038, 0.0125, 0.0125), guard(h1 + 0.0382, 0, 0)],
    n,
    shade([0.004, 0.004, 0.005], [0.02, 0.02, 0.025]),
  );
  tube(
    out,
    [guard(h0 - 0.014, 0, 0), guard(h0 - 0.012, 0.016, 0.016), guard(h0 + 0.004, 0.016, 0.016)],
    m,
    steel,
  );
  // The pistol grip, upright (the user, 2026-11-25: it leaned back as the pistol's, 25 degrees,
  // too much for a gun held at the shoulder), in the fist that holds it (LONG_TILT).
  tube(
    out,
    [
      [0, 0.07, 0, 0],
      [0, 0.05, 0.013, 0.021],
      [0, 0, 0.013, 0.021],
      [0, -0.046, 0.013, 0.021],
      [0, -0.06, 0, 0],
    ],
    m,
    steel,
  );
  // A strip of red light along each side, on the body's middle line.
  for (const s of [-1, 1]) {
    tube(
      out,
      PROFILE.slice(2, 8).map(([f, y, a]): Station => [
        f,
        y,
        STRIP_A,
        STRIP_B,
        s * (a + STRIP_OUT),
      ]),
      STRIP_SIDES,
      red,
    );
  }
  return (rifled[lod] = out);
};
