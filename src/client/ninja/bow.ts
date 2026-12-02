// The ninja's bow and its arrow (the user, 2026-12-02: a modern take-down recurve), in the bow's
// own frame as place() takes it (x right, y up, -z forward), its grip at the origin, once per
// level of detail (0 far, 1 near, 2 in hand). Moved out of arms.ts, which re-exports it.
import { TAU } from '../../shared/physics';
import { GLOSS, SHINE, WEAVE, add, aim, basis, place, solid, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import {
  BAMBOO,
  FEATHER,
  NINJA_IRON,
  NINJA_STEEL,
  lathe,
  layer,
  once,
  ring,
  rod,
  scale,
} from './parts';
import type { Lod } from './parts';

/**
 * The bow (the user, 2026-12-02: a modern take-down recurve, not a yumi; the name stays): a riser
 * `riser` tall each way from the grip's middle, limbs `limb` long along their curve, how high the
 * nock sits on the string above the grip's middle: the arrow rests on the top of the bow hand's
 * fist, clear of the fingers round the grip, and `side` right of the bow's middle there: through
 * the riser's window, not through it (the user, 2026-12-02). The string sits `bend` + 0.01 behind
 * the grip at rest (its brace) and comes `pull` further back drawn (view.ts, pose.ts).
 */
export const YUMI = { riser: 0.3, limb: 0.43, bend: 0.13, pull: 0.5, nock: 0.065, side: 0.02 };

/** The nocked arrow's heading in the bow's frame (x right, -z forward) for a nock `back` behind the grip: past the limb on its right. */
export const rested = (back: number): Vec3 => {
  const l = Math.hypot(YUMI.side, back);
  return [YUMI.side / l, 0, -back / l];
};

/** The riser's laminated woods, the limbs' dark glass, the grip's leather, the string and its serving, the brass nocking point. */
export const WOOD_LIGHT = [0.74, 0.52, 0.3];
export const WOOD_DARK = [0.3, 0.16, 0.08];
export const LIMB_GLASS = [0.06, 0.05, 0.045];
export const LIMB_TIP = [0.2, 0.19, 0.18];
export const LEATHER = [0.12, 0.075, 0.05];
export const STRING = [0.88, 0.86, 0.8];
export const SERVING = [0.08, 0.08, 0.09];
export const BRASS = [0.78, 0.6, 0.25];
export const NOCK = [0.85, 0.2, 0.08];

/** Where along a limb (0 at the riser, 1 at the tip) it stops bending back and starts its recurve, and where the recurve ends in the straight tip. */
const [WORK, CURL] = [0.76, 0.92];
/** The limb's angle back from straight up as it leaves the riser, and its tip's lean forward at rest (rad). */
const [LEAVE, LEAN] = [0.24, -0.14];
/** How far forward of the grip the riser's ends hold the limbs. */
const POCKET = -0.024;

/** A limb's width (across, x) and thickness at `u` along it: wide and flat, narrowing to the tip. */
const limbWidth = (u: number) => 0.033 - 0.021 * u ** 1.3;
const limbThick = (u: number) => 0.0085 - 0.0035 * u;

/**
 * The upper limb's centre line at `u` along it (0 at the riser, 1 at the tip) for a bend back
 * `work` and a recurve `curl` (rad per limb length): [y, z, angle back from up]. It bends back
 * evenly to WORK, forward through the recurve to CURL, then runs straight to the tip.
 */
const trace = (u: number, work: number, curl: number): Vec3 => {
  const steps = Math.max(1, Math.ceil(u * 64));
  let [y, z] = [YUMI.riser, POCKET];
  const turn = (v: number) =>
    LEAVE + work * Math.min(v, WORK) - curl * Math.max(0, Math.min(v, CURL) - WORK);
  for (let i = 0; i < steps; i++) {
    const a = turn(((i + 0.5) * u) / steps);
    y += (Math.cos(a) * YUMI.limb * u) / steps;
    z += (Math.sin(a) * YUMI.limb * u) / steps;
  }
  return [y, z, turn(u)];
};

/** How far the string lies off a limb's centre at its tip: half the limb, half the string. */
const OFF = limbThick(1) / 2 + 0.0016;

/**
 * The limbs' bend at rest: the recurve leaves the tip leaning LEAN, and the bend back is what
 * lays the string on the tip's belly at its brace (bend + 0.01 behind the grip).
 */
const REST = (() => {
  const brace = YUMI.bend + 0.01;
  const curlOf = (work: number) => (LEAVE + work * WORK - LEAN) / (CURL - WORK);
  let [lo, hi] = [0, 2];
  for (let i = 0; i < 40; i++) {
    const work = (lo + hi) / 2;
    const [, z, a] = trace(1, work, curlOf(work));
    if (z + OFF * Math.cos(a) < brace) {
      lo = work;
    } else {
      hi = work;
    }
  }
  return { work: lo, curl: curlOf(lo) };
})();

/**
 * A limb's centre line at `u` along it (0 the riser's end, 1 the tip), `sign` 1 the upper, -1 the
 * lower, for a draw of 0 to 1: [point, unit direction out along it, unit normal toward the
 * archer]. Drawn, it bends further back and its recurve opens.
 */
export const limb = (u: number, draw: number, sign = 1): [Vec3, Vec3, Vec3] => {
  const [y, z, a] = trace(u, REST.work * (1 + 1.1 * draw), REST.curl * (1 - 0.4 * draw));
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return [
    [0, sign * y, z],
    [0, sign * c, s],
    [0, -sign * s, c],
  ];
};

/** A pill from `a` to `b`, `r` round: rounded both ends (for small parts, where it is not stretched). */
const pill = (out: number[], lod: Lod, a: Vec3, b: Vec3, r: number, rgb: number[], l = -1) => {
  const d = sub(b, a);
  const len = Math.hypot(...d);
  const from = out.length;
  const f = unit(d);
  const side: Vec3 = Math.abs(f[0]) > 0.9 ? [0, 1, 0] : [1, 0, 0];
  place(out, solid(lod, +len.toFixed(4), [r, r]), a, aim(f, side), [0, 0, 0], 1, rgb);
  layer(out, from, l);
};

/** Riser stations up from the lower pocket: [y, x, z, half width, half depth]. */
const RISER: number[][] = [
  [-YUMI.riser - 0.01, 0, POCKET, 0.015, 0.011],
  [-0.2, 0, -0.014, 0.016, 0.017],
  [-0.08, 0, -0.01, 0.016, 0.022],
  [0.045, 0.002, -0.01, 0.017, 0.023],
  [0.057, -0.006, -0.01, 0.011, 0.023],
  [0.17, -0.006, -0.012, 0.011, 0.02],
  [0.205, 0, -0.013, 0.015, 0.018],
  [YUMI.riser + 0.01, 0, POCKET, 0.015, 0.011],
];
/** The stations each level keeps: far, the shelf's step is not seen. */
const STATIONS = [
  [0, 2, 4, 5, 7],
  [0, 1, 2, 3, 4, 5, 6, 7],
  [0, 1, 2, 3, 4, 5, 6, 7],
];
/** The pieces (from the station) striped with the darker wood: in hand alone, not the shelf's step. */
const STRIPED = [0, 1, 2, 4, 5, 6];
/** Small parts (a peg, a bead, a cap) at a level: one coarser than the bow's own. */
const small = (lod: Lod) => Math.max(0, lod - 1) as Lod;

/** Where each level cuts a limb, more through the recurve. */
const CUTS = [
  [0, 0.45, WORK, 1],
  [0, 0.3, 0.6, WORK, 0.86, 1],
  [0, 0.2, 0.4, 0.6, WORK - 0.06, WORK, 0.83, 0.88, CURL, 1],
];

/**
 * The bow upright, its grip at the origin, drawn by `draw` (0 to 1): a riser of laminated light and
 * dark woods with a sculpted leather grip and a window cut over it for the arrow, flat dark limbs
 * bolted to its ends, tapering to recurved tips, the string served in the middle and at the ends,
 * a brass nocking point, and an arrow nocked when `nocked`.
 */
export const yumi = (lod: Lod, draw = 0, nocked = false): number[] => {
  const make = () => {
    const out: number[] = [];
    const side: Vec3 = [1, 0, 0];
    // The riser: light wood, a dark lamination either side of its middle showing on its sides.
    const kept = STATIONS[lod];
    for (let j = 0; j + 1 < kept.length; j++) {
      const i = kept[j];
      const [[y0, x0, z0, w0, d0], [y1, x1, z1, w1, d1]] = [RISER[i], RISER[kept[j + 1]]];
      const [a, b]: Vec3[] = [
        [x0, y0, z0],
        [x1, y1, z1],
      ];
      rod(out, lod, a, b, side, [w0, d0], WOOD_LIGHT, -1, [1, w1 / w0]);
      if (lod > 1 && STRIPED.includes(i)) {
        // Each dark ply a thin flat rod a little proud of the sides, off the middle.
        for (const k of [-0.42, 0.42]) {
          const [sa, sb]: Vec3[] = [
            [x0, y0, z0 + k * d0],
            [x1, y1, z1 + k * d1],
          ];
          rod(out, 1, sa, sb, side, [w0 * 0.95, d0 * 0.26], WOOD_DARK, -1, [1, w1 / w0]);
        }
      }
    }
    // The arrow rest: a short round peg off the window's wall, under the arrow.
    if (lod) {
      pill(
        out,
        small(lod),
        [0.004, 0.054, -0.004],
        [0.024, 0.054, -0.004],
        0.0028,
        NINJA_IRON,
        SHINE,
      );
    }
    // The grip: sculpted leather behind the riser, its throat narrowest, ending under the arrow
    // (YUMI.nock) so that it passes over it, not through it (the user, 2026-12-02).
    const top = YUMI.nock - 0.024;
    rod(
      out,
      lod,
      [0, -0.075, 0.004],
      [0, top, 0.006],
      side,
      [0.017, 0.021],
      LEATHER,
      WEAVE,
      lod > 1 ? [0.85, 1, 1.03, 0.95, 0.8] : [0.85, 1, 0.8],
    );
    // The limbs: flat, wide side to the archer, in pockets at the riser's ends, a bolt behind each.
    for (const sign of [1, -1]) {
      const cut = CUTS[lod];
      for (let i = 0; i + 1 < cut.length; i++) {
        const [u0, u1] = [cut[i], cut[i + 1]];
        const [[p0, f0], [p1, f1]] = [limb(u0, draw, sign), limb(u1, draw, sign)];
        // A millimetre past each cut: the flat ends of two pieces meet at an angle round a bend.
        const a = add(p0, scale(f0, u0 ? -0.002 : -0.012));
        const b = add(p1, scale(f1, u1 < 1 ? 0.002 : -0.004));
        const [w, t] = [limbWidth(u0), limbThick(u0)];
        rod(out, lod, a, b, side, [w, t], LIMB_GLASS, GLOSS, [1, limbWidth(u1) / w]);
      }
      if (!lod) {
        continue;
      }
      // The tip: a rounded cap past the limb's end, the string's nock cut in it.
      const [tip, f] = limb(1, draw, sign);
      const from = out.length;
      place(
        out,
        solid(small(lod), 0, [1, 1]),
        add(tip, scale(f, -0.006)),
        aim(f, side),
        [0, 0, 0],
        [limbWidth(1) * 0.52, OFF * 1.1, 0.012],
        LIMB_TIP,
      );
      layer(out, from, GLOSS);
      // The pocket: a dark collar where the limb goes into the riser, its bolt behind.
      const [base, fb] = limb(0, draw, sign);
      rod(
        out,
        small(lod),
        add(base, scale(fb, -0.02)),
        add(base, scale(fb, 0.012)),
        side,
        [0.019, 0.0125],
        NINJA_IRON,
        SHINE,
      );
      if (lod > 1) {
        lathe(
          out,
          [
            [0, 0],
            [0.008, 0.001],
            [0.008, 0.004],
            [0.005, 0.006],
            [0, 0.006],
          ],
          lod,
          [0, sign * (YUMI.riser - 0.02), POCKET + 0.008],
          NINJA_STEEL,
          SHINE,
          basis(Math.PI, 0),
          1,
          0,
        );
      }
    }
    // The string: tip to nock to tip, on the tips' bellies, the nock pulled straight back.
    const ends = [1, -1].map(sign => {
      const [p, f, n] = limb(1, draw, sign);
      return add(add(p, scale(n, OFF)), scale(f, -0.01));
    });
    const nock: Vec3 = [0, YUMI.nock, YUMI.bend * (1 + 0.45 * draw) + YUMI.pull * draw + 0.01];
    for (const end of ends) {
      rod(out, 0, end, nock, side, 0.0016, STRING);
      if (lod) {
        // Served: a darker, thicker wrap where the arrow's nock and the fingers sit, and at the loops.
        const d = sub(end, nock);
        const l = Math.hypot(...d);
        const along = (k: number) => add(nock, scale(d, k / l));
        rod(out, 0, along(0), along(end[1] > 0 ? 0.08 : 0.05), side, 0.0024, SERVING);
        if (lod > 1) {
          rod(out, 0, along(l - 0.05), along(l - 0.004), side, 0.0022, SERVING);
        }
      }
    }
    if (lod > 1) {
      // The nocking point: a brass bead just over the arrow's nock.
      pill(out, lod, add(nock, [0, 0.009, 0]), add(nock, [0, 0.015, 0]), 0.0034, BRASS, SHINE);
    }
    if (nocked) {
      // From the nock on the string to its rest beside the riser (rested()).
      const [x, , z] = rested(nock[2]);
      place(out, arrow(lod), nock, basis(Math.atan2(-x, -z), 0), [0, 0, 0], 1);
    }
    return out;
  };
  // Built once per twelfth of a draw: drawing it moves the limbs in steps too small to see.
  const step = Math.round(draw * 12);
  draw = step / 12;
  return once(`yumi ${lod} ${step} ${+nocked}`, make);
};

/** The sight's bead: a bright pin, seen against sky and wall alike. */
export const BEAD = [1, 0.78, 0.12];

/**
 * The yumi's sight (the user, 2026-12-01), in the bow's frame: a dark iron bar off the left of the
 * grip, ending in a bright bead at `bead` seen end on, a ring round it. Drawn only in the own
 * view, where the bead sits on the look with the bow raised (view.ts SIGHT).
 */
export const bowSight = (lod: Lod, bead: Vec3): number[] =>
  once(`sight ${lod} ${bead.join()}`, () => {
    const out: number[] = [];
    const R = 0.014;
    const [x, y, z] = bead;
    // The bar ends in the bead, seen end on from the eye; the ring guards it.
    rod(out, lod, [-0.012, y, z], [x, y, z], [0, 1, 0], 0.004, NINJA_IRON);
    ring(out, R, 0.0016, lod, bead, basis(0, 0), NINJA_IRON);
    lathe(
      out,
      [
        [0, 0],
        [0.005, 0.0025],
        [0.005, 0.0075],
        [0, 0.01],
      ],
      lod,
      [x, y, z + 0.005],
      BEAD,
      -1,
      basis(0, 0),
      1,
      4,
    );
    return out;
  });

/** An arrow's length (m): its nock at the origin, its head forward. */
export const ARROW_LONG = 0.85;

/** An arrow: a thick bamboo shaft, a leaf head of steel, a bright nock, three feathers by it, one coloured. */
export const arrow = (lod: Lod): number[] =>
  once(`arrow ${lod}`, () => {
    const out: number[] = [];
    rod(out, lod ? 1 : 0, [0, 0, -0.012], [0, 0, -ARROW_LONG + 0.04], [1, 0, 0], 0.007, BAMBOO);
    lathe(
      out,
      [
        [0, 0],
        [0.0075, 0.004],
        [0.0165, 0.022],
        [0, 0.055],
      ],
      lod,
      [0, 0, -ARROW_LONG + 0.04],
      NINJA_STEEL,
      SHINE,
      basis(0, 0),
      [1, 0.35, 1],
    );
    // The nock: a bright plastic bulb over the shaft's end, round its back.
    lathe(
      out,
      [
        [0, 0],
        [0.0065, 0.003],
        [0.0082, 0.01],
        [0.0074, 0.016],
      ],
      lod,
      [0, 0, 0.004],
      NOCK,
      GLOSS,
      basis(0, 0),
      1,
      lod > 1 ? 0 : -2,
    );
    for (let k = 0; k < 3; k++) {
      // Each feather a long flat half-leaf off the shaft, the cock feather in the nock's colour.
      const a = (k * TAU) / 3;
      const from = out.length;
      place(
        out,
        solid(lod ? 1 : 0, 0.12, [0, 0.022, 0.017, 0], [0, 0]),
        [Math.cos(a) * 0.009, Math.sin(a) * 0.009, -0.03],
        basis(0, 0, a),
        [0, 0, 0],
        [1, 0.1, 1],
        k ? FEATHER : NOCK,
      );
      layer(out, from, -1);
    }
    return out;
  });
