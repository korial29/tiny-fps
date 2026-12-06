// The ninja's bow and its arrow (the user, 2026-12-02: a modern take-down recurve), in the bow's
// own frame as place() takes it (x right, y up, -z forward), its grip at the origin, once per
// level of detail (0 far, 1 near, 2 in hand). Moved out of arms.ts, which re-exports it.
import { TAU } from '../../shared/physics';
import { GLOSS, SHINE, add, aim, basis, place, solid, sub, unit } from '../mesh';
import { tube } from '../gun/loft';
import type { Paint, Station } from '../gun/loft';
import { SATIN, SATIN_ALONG, WOOD, WOOD_ALONG } from './glsl';
import type { Vec3 } from '../mesh';
import { once } from '../shape/cache';
import type { Lod } from '../shape/cache';
import { layer } from '../shape/emit';
import { lathe, ring, rod } from '../shape/lathe';
import { FEATHER, NINJA_IRON, NINJA_STEEL, scale } from './parts';

/**
 * The bow (the user, 2026-12-02: a modern take-down recurve, not a yumi; the name stays): a riser
 * `riser` tall each way from the grip's middle, limbs `limb` long along their curve, how high the
 * nock sits on the string above the grip's middle: the arrow rests on the top of the bow hand's
 * fist, clear of the fingers round the grip, and `side` right of the bow's middle there: through
 * the riser's window, not through it (the user, 2026-12-02). The string sits `bend` + 0.01 behind
 * the grip at rest (its brace) and comes `pull` further back drawn (view.ts, pose.ts).
 */
export const YUMI = { riser: 0.3, limb: 0.5, bend: 0.13, pull: 0.56, nock: 0.065, side: 0.02 };

/** The nocked arrow's heading in the bow's frame (x right, -z forward) for a nock `back` behind the grip: past the limb on its right. */
export const rested = (back: number): Vec3 => {
  const l = Math.hypot(YUMI.side, back);
  return [YUMI.side / l, 0, -back / l];
};

/**
 * The colours (the user, 2026-12-06, after The Finals' recurve, its decals left out; in steel and
 * titanium, to stand out against the black gloves): satin light grey limbs, matte enough not to
 * glint like chrome, bolted to a walnut riser whose wood is the grip too, a red band round the
 * upper limb, a thin dark string and its black serving, the brass nocking point, a carbon shaft.
 */
export const LIMB_STEEL = [0.9, 0.91, 0.93];
export const LIMB_RED = [0.55, 0.06, 0.06];
export const LIMB_TIP = [0.3, 0.31, 0.33];
/** How much lighter the bare metal of worn edges is. */
const WORN = 0.1;
/** The riser's wood: its tone as the vertex carries it (the shader's colour is its own, WOOD_GLSL). */
const WOOD_TONE = 0.4;
export const STRING = [0.16, 0.16, 0.17];
export const SERVING = [0.05, 0.05, 0.055];
export const BRASS = [0.78, 0.6, 0.25];
export const NOCK = [0.85, 0.2, 0.08];
export const CARBON = [0.09, 0.09, 0.1];
/** Where the red band runs along the upper limb (0 at the riser, 1 at the tip). */
const BAND = [0.18, 0.3];

/** Where along a limb (0 at the riser, 1 at the tip) it stops bending back and starts its recurve, and where the recurve ends in the straight tip. */
const [WORK, CURL] = [0.76, 0.92];
/** The limb's angle back from straight up as it leaves the riser, and its tip's lean forward at rest (rad). */
const [LEAVE, LEAN] = [0.24, -0.14];
/** How far forward of the grip the riser's ends hold the limbs. */
const POCKET = -0.024;

/** A limb's half width (across, x) and thickness at `u` along it: wide and flat, narrowing to the tip. */
const limbWidth = (u: number) => 0.036 - 0.021 * u ** 1.2;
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

/**
 * The riser up from the lower pocket to the upper: [y, x, z, half width, half depth], smoothly
 * interpolated between (smooth()): wide and thin at the pockets as the limbs it holds, slim at
 * the grip, a fist's hold seen in the own view enlarged (the user, 2026-12-06: the grip was too thick), narrower still, and off to the left, at the window over it.
 */
const RISER: number[][] = [
  [-YUMI.riser, 0, POCKET, 0.036, 0.0095],
  [-0.24, 0, -0.019, 0.03, 0.014],
  [-0.17, 0, -0.012, 0.02, 0.016],
  [-0.11, 0, -0.006, 0.011, 0.0135],
  [-0.06, 0, -0.003, 0.0095, 0.0125],
  [0, 0, -0.002, 0.009, 0.012],
  [0.035, 0.001, -0.003, 0.0095, 0.0125],
  [0.085, -0.006, -0.009, 0.012, 0.018],
  [0.16, -0.006, -0.012, 0.012, 0.019],
  [0.22, 0, -0.016, 0.022, 0.015],
  [YUMI.riser, 0, POCKET, 0.036, 0.0095],
];
/** Small parts (a peg, a bead, a cap) at a level: one coarser than the bow's own. */
const small = (lod: Lod) => Math.max(0, lod - 1) as Lod;
/** Each level's sides round the riser and limbs, rings up the riser, and rings along a limb. */
const LOFT = [
  [6, 8, 5],
  [10, 14, 9],
  [18, 30, 20],
];

/**
 * A smooth curve through the points (xs, vs), xs increasing: monotone cubic (Fritsch and
 * Carlson), so that it never overshoots the stations into a bulge.
 */
const smooth = (xs: number[], vs: number[]) => {
  const n = xs.length;
  const d = xs.slice(1).map((x, i) => (vs[i + 1] - vs[i]) / (x - xs[i]));
  const m = xs.map((_, i) =>
    i == 0 ? d[0] : i == n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2,
  );
  for (let i = 0; i < n - 1; i++) {
    if (d[i] == 0) {
      m[i] = m[i + 1] = 0;
    } else {
      const [a, b] = [m[i] / d[i], m[i + 1] / d[i]];
      const h = a * a + b * b;
      if (h > 9) {
        m[i] = (3 * a * d[i]) / Math.sqrt(h);
        m[i + 1] = (3 * b * d[i]) / Math.sqrt(h);
      }
    }
  }
  return (x: number) => {
    const k = xs.findIndex(v => v > x);
    const i = Math.min(Math.max((k < 0 ? n : k) - 1, 0), n - 2);
    const hh = xs[i + 1] - xs[i];
    const t = (x - xs[i]) / hh;
    const [t2, t3] = [t * t, t * t * t];
    return (
      (2 * t3 - 3 * t2 + 1) * vs[i] +
      (t3 - 2 * t2 + t) * hh * m[i] +
      (-2 * t3 + 3 * t2) * vs[i + 1] +
      (t3 - t2) * hh * m[i + 1]
    );
  };
};

/** The riser's columns (x, z, half width, half depth) as smooth curves of y. */
const RISER_AT = [1, 2, 3, 4].map(c =>
  smooth(
    RISER.map(r => r[0]),
    RISER.map(r => r[c]),
  ),
);

/** Paints the riser's hardwood (WOOD, glsl.ts): its tone, and where it lies across and along. Defined after RISER_AT. */
const woodPaint: Paint = p => [
  WOOD_TONE,
  // Across from the riser's own middle, so that the plies keep to it where the window moves it aside.
  WOOD_TONE + p[0] - RISER_AT[0](p[1]),
  WOOD,
  WOOD_TONE - WOOD_ALONG * p[1],
];

/** Paints a limb's satin steel (SATIN, glsl.ts): lighter where it turns at its edges, worn there. */
const steelPaint: Paint = (p, n) => {
  const edge = Math.min(Math.max((Math.abs(n[0]) - 0.35) / 0.5, 0), 1);
  const tone = LIMB_STEEL[0] + WORN * edge;
  return [tone, tone + p[0], SATIN, tone - SATIN_ALONG * Math.abs(p[1])];
};
const redPaint: Paint = () => [LIMB_RED[0], LIMB_RED[1], -1, LIMB_RED[2]];

/** A limb's station `u` along it (0 the riser's end, 1 the tip) for a draw, as tube() takes it. */
const limbStation = (u: number, draw: number, sign: number): Station => {
  const [[, y, z]] = limb(u, draw, sign);
  return [-z, y, limbWidth(u), limbThick(u)];
};

/**
 * The bow's body as one smooth loft (the user, 2026-12-06: no bulges): the lower limb from its tip,
 * the riser, the upper limb to its tip, each piece a tube of its own where its finish changes
 * (wood, steel, the red band), the ends of each the same ring as the next's start.
 */
const body = (out: number[], lod: Lod, draw: number) => {
  const [sides, rings, along] = LOFT[lod];
  const us = Array.from({ length: along + 1 }, (_, i) => i / along);
  const limbUs = (from: number, to: number) => [
    from,
    ...us.filter(u => u > from + 1e-3 && u < to - 1e-3),
    to,
  ];
  // The lower limb, tip first, closed past the tip.
  const lower = limbUs(0, 1)
    .reverse()
    .map(u => limbStation(u, draw, -1));
  tube(out, [[lower[0][0], lower[0][1] - 0.004, 0, 0], ...lower], sides, steelPaint);
  // The riser.
  const riser: Station[] = Array.from({ length: rings + 1 }, (_, i) => {
    const y = -YUMI.riser + (2 * YUMI.riser * i) / rings;
    const [x, z, a, b] = RISER_AT.map(f => f(y));
    return [-z, y, a, b, x];
  });
  tube(out, riser, sides, woodPaint);
  // The upper limb: steel, the red band, steel, closed past the tip.
  const parts: [number, number, Paint][] = lod
    ? [
        [0, BAND[0], steelPaint],
        [BAND[0], BAND[1], redPaint],
        [BAND[1], 1, steelPaint],
      ]
    : [[0, 1, steelPaint]];
  for (const [from, to, paint] of parts) {
    const st = limbUs(from, to).map(u => limbStation(u, draw, 1));
    if (to == 1) {
      const last = st[st.length - 1];
      st.push([last[0], last[1] + 0.004, 0, 0]);
    }
    tube(out, st, sides, paint);
  }
};

/**
 * The bow upright, its grip at the origin, drawn by `draw` (0 to 1): a laminated hardwood riser
 * with a sculpted grip and a window cut over it for the arrow, wide flat steel limbs bolted to its ends,
 * the upper one banded red, tapering to recurved tips, the string served in the middle and at the ends,
 * a brass nocking point, and an arrow nocked when `nocked`.
 */
export const yumi = (lod: Lod, draw = 0, nocked = false): number[] => {
  const make = () => {
    const out: number[] = [];
    const side: Vec3 = [1, 0, 0];
    // The riser and the limbs, one smooth body.
    body(out, lod, draw);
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
    // The limbs' tips: a rounded cap past each end, the string's nock cut in it.
    for (const sign of [1, -1]) {
      if (!lod) {
        continue;
      }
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
 * The yumi's sight (the user, 2026-12-01; kept on the new bow, 2026-12-06), in the bow's frame: a
 * steel bar off the left of the riser, ending in a bright bead at `bead` seen end on, a ring round
 * it. Drawn only in the own view, where the bead sits on the look with the bow raised (view.ts
 * SIGHT), on the bow drawn `size` times its own (the bar starts at its riser's side).
 */
export const bowSight = (lod: Lod, bead: Vec3, size = 1): number[] =>
  once(`sight ${lod} ${bead.join()} ${size}`, () => {
    const out: number[] = [];
    const R = 0.014;
    const [x, y, z] = bead;
    // From the riser's left side, a little inside it, to the bead seen end on; the ring guards it.
    const at = y / size;
    const from: Vec3 = [
      (RISER_AT[0](at) - 0.7 * RISER_AT[2](at)) * size,
      y,
      RISER_AT[1](at) * size,
    ];
    rod(out, lod, from, [x, y, z], [0, 1, 0], 0.004, NINJA_STEEL, SHINE);
    ring(out, R, 0.0016, lod, bead, basis(0, 0), NINJA_STEEL, SHINE);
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

/** An arrow: a thick carbon shaft, a leaf head of steel, a bright nock, three feathers by it, one coloured. */
export const arrow = (lod: Lod): number[] =>
  once(`arrow ${lod}`, () => {
    const out: number[] = [];
    rod(out, lod ? 1 : 0, [0, 0, -0.012], [0, 0, -ARROW_LONG + 0.04], [1, 0, 0], 0.007, CARBON);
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
