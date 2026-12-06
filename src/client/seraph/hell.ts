// Seraphfall's Hell (docs/SERAPH.md "Hell"), drawn: under each wing the crust, a plateau of basalt
// that runs on past the walls and hangs over the abyss on a cone of rock; the stair hewn in it; the
// islets, flat tops over inverted cones; on the centre line the river of lava and its two falls.
// Every vertex is basalt or lava (matter.ts): the plates, the cracks and their glow are the
// shader's (glsl.ts), so the shapes need few vertices. Red's and blue's are drawn from their own
// boxes with the same noise (read at the distance from the centre line): each is the other's mirror.
import { STRIDE, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { MID } from '../../shared/seraph/constants';
import type { Piece } from '../../shared/seraph/constants';
import { FRAME, LEVEL, WING } from '../../shared/seraph/frame';
import { CRAG, RIVER } from '../../shared/seraph/hell';
import { basalt, BASALT, MOLTEN } from './matter';
import { blend, grid, lerp, noise, rnd, soften, TAU, tone } from './mesh';
import type { Vert } from './types';

/** Basalt on a walked top (ash on it), on a face, and under an islet (scorched). */
const ASH: Vec3 = [0.15, 0.13, 0.125];
const ROCK: Vec3 = [0.1, 0.085, 0.08];
const SCORCH: Vec3 = [0.17, 0.085, 0.06];

/** Red's side of a piece (1) or blue's (-1), and a place in red's frame: x, the height, the distance from the centre line. */
const sideOf = (p: Piece) => (p.min[2] + p.max[2] > 2 * MID ? 1 : -1);
const world = (s: number, x: number, y: number, w: number): Vec3 => [x, y, MID + s * w];
/** A colour with the mottle of the rock at a place given in red's frame. */
const mottle = (rgb: Vec3, x: number, y: number, w: number, k = 0.35) =>
  tone(rgb, 1 - k + 2 * k * noise([x, y, w], 0.31));

/** A grid as grid() writes one, each vertex (i, j) given with its heat: its layer is basalt that hot. */
const hotGrid = (
  o: number[],
  rows: number,
  cols: number,
  at: (i: number, j: number) => [Vec3, Vec3, number[], number],
) => {
  const heat: number[] = [];
  const from = o.length;
  let k = 0;
  grid(
    o,
    rows,
    cols,
    (i, j) => {
      const [q, n, c, h] = at(i, j);
      heat[i * (cols + 1) + j] = h;
      return [q, unit(n), c];
    },
    BASALT,
    (i, j) => {
      o[from + k++ * STRIDE + 8] = basalt(heat[i * (cols + 1) + j]);
    },
  );
};

// ---------------------------------------------------------------------------------------------
// An islet.

/** The rounded square of an islet's top, `r` metres round at its corners, at the turn `t` (0 to 1): x and w. */
const square = (cx: number, cw: number, hx: number, hw: number, r: number, t: number) => {
  const a = t * TAU;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const sx = Math.abs(c) < 1e-9 ? 0 : Math.sign(c);
  const sw = Math.abs(s) < 1e-9 ? 0 : Math.sign(s);
  return [cx + sx * (hx - r) + r * c, cw + sw * (hw - r) + r * s];
};

/** The corners' round of an islet's top: 0.11 m off the box 0.4 m from a corner, under SKIN. */
const CORNER = 0.8;

/**
 * An islet's rings from its top down: how far in from the box's square (metres) or out round it
 * (the lip's circle, by its share `r`), the height under the top (or the share `u` of the way down
 * the cone to its tip), and how hot. The top's edge is rounded within SKIN; under the ledge a
 * runner's hands take, the rock bulges out to the lip, then hangs as a lobed cone.
 */
const RINGS: { in?: number; under?: number; r?: number; u?: number; heat: number }[] = [
  { in: 0.12, under: 0, heat: 0.4 },
  { in: 0, under: 0.12, heat: 0.4 },
  { in: 0, under: 0.45, heat: 0.3 },
  { r: 1.04, under: 0.95, heat: 0.45 },
  { r: 0.98, under: 1.6, heat: 0.55 },
  { r: 0.72, u: 0.3, heat: 0.65 },
  { r: 0.46, u: 0.55, heat: 0.75 },
  { r: 0.22, u: 0.78, heat: 0.88 },
  { r: 0.07, u: 0.93, heat: 0.97 },
  { r: 0, u: 1, heat: 1 },
];

/**
 * An islet over the box of `p`: its top the box's (a rounded square, the corners within SKIN where
 * a foot can be), its edge rounded and straight down the box's flank for a ledge's depth, then a
 * lip of rock bulging out and an inverted cone, lobed, twisting and leaning, down to a glowing tip,
 * with stalactites round its shoulder. The cone stays 2.3 m over the crust; over the river it
 * sinks into the lava, a rock the lava runs round.
 */
export const islet = (o: number[], p: Piece) => {
  const s = sideOf(p);
  const from = o.length;
  const cx = (p.min[0] + p.max[0]) / 2;
  const cw = s * ((p.min[2] + p.max[2]) / 2 - MID);
  const [hx, hw] = [(p.max[0] - p.min[0]) / 2, (p.max[2] - p.min[2]) / 2];
  const top = p.max[1];
  const big = hx > 3;
  const n = big ? 24 : 18;
  const seed = Math.round(cx * 7 + cw * 13);
  const tip = Math.max(top - (big ? 7 : 6), cw < RIVER ? LEVEL.lava - 2.5 : LEVEL.crust + 2.3);
  const shoulder = top - 1.6;
  const lean = [(rnd(seed, 1) - 0.5) * 1.6, (rnd(seed, 2) - 0.5) * 1.6];
  const r0 = Math.max(hx, hw) * 1.1;
  /** How far out the rock stands at the turn `a` on the ring `i`: lobes that twist down the cone, and lumps. */
  const lump = (a: number, i: number) =>
    1 +
    0.2 * Math.sin(4 * a + seed + 0.7 * i) +
    0.09 * Math.sin(7 * a + 2 * seed - 0.9 * i) +
    0.4 * (noise([Math.cos(a) * 1.7 + seed, i * 0.9, Math.sin(a) * 1.7], 1) - 0.5);
  const ring = (i: number, j: number): [Vec3, Vec3, number[], number] => {
    const g = RINGS[i];
    const a = (j / n) * TAU;
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    if (g.in !== undefined) {
      const [sx, sw] = square(cx, cw, hx - g.in, hw - g.in, CORNER - g.in, j / n);
      const y = top - g.under!;
      return [
        world(s, sx, y, sw),
        [ca, i ? 0 : 1, s * sa],
        mottle(i ? ROCK : ASH, sx, y, sw),
        g.heat,
      ];
    }
    const u = g.u ?? 0;
    const y = g.u === undefined ? top - g.under! : lerp(shoulder, tip, u);
    const r = r0 * g.r! * (g.r ? lump(a, i) : 1);
    // The lip eases the square toward its circle; under it the cone leans and twists.
    const [sx, sw] = square(cx, cw, hx, hw, CORNER, j / n);
    const k = i == 3 ? 0.4 : 1;
    const x = lerp(sx, cx + lean[0] * u * u + r * ca, k) + (i == 3 ? 0.15 * ca : 0);
    const w = lerp(sw, cw + lean[1] * u * u + r * sa, k) + (i == 3 ? 0.15 * sa : 0);
    return [
      world(s, x, y, w),
      [ca, i == 3 ? -0.2 : -0.5 - u, s * sa],
      mottle(blend(ROCK, SCORCH, u) as Vec3, x, y, w, 0.3),
      g.heat,
    ];
  };
  // The top: a fan from its middle, a hair over the box.
  hotGrid(o, 1, n, (i, j) =>
    i ? ring(0, j % n) : [world(s, cx, top + 0.03, cw), [0, 1, 0], mottle(ASH, cx, top, cw), 0.4],
  );
  hotGrid(o, RINGS.length - 1, n, (i, j) => ring(i, j % n));
  soften(o, from);
  // Stalactites round the shoulder, leaning out as they hang: five under a large islet, three under a small one.
  const count = big ? 5 : 3;
  for (let k = 0; k < count; k++) {
    const a = ((k + 0.5 * rnd(seed, 3 + k)) / count) * TAU;
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    const r = r0 * (0.62 + 0.18 * rnd(seed, 9 + k));
    const at = [cx + ca * r, shoulder - 0.2, cw + sa * r];
    const long = (shoulder - tip) * (0.3 + 0.3 * rnd(seed, 5 + k));
    const thick = (big ? 0.85 : 0.55) * (0.7 + 0.6 * rnd(seed, 7 + k));
    const at0 = o.length;
    hotGrid(o, 2, 5, (i, j) => {
      const b = (j / 5) * TAU + a;
      const f = [1, 0.45, 0][i];
      const q = world(
        s,
        at[0] + thick * f * Math.cos(b) + 0.5 * ca * (i / 2),
        at[1] - long * [0, 0.55, 1][i],
        at[2] + thick * f * Math.sin(b) + 0.5 * sa * (i / 2),
      );
      return [q, [Math.cos(b), -0.3, s * Math.sin(b)], tone(SCORCH, 0.9), 0.65 + 0.15 * i];
    });
    soften(o, at0);
  }
};

// ---------------------------------------------------------------------------------------------
// A step of the stair hewn in the crust.

/** A step's tread, front to back: metres behind its front edge, metres under its top, and its normal (out of the front, up). */
const TREAD = [
  [0.02, 0.4, -1, 0],
  [0, 0.09, -0.95, 0.3],
  [0.03, 0.02, -0.5, 0.86],
  [0.1, 0, 0, 1],
];

/** A step of `CRAG.rise` over the box of `p` (along x), a block down to the crust: its tread with a worn nosing, its riser, its flanks. */
export const crag = (o: number[], p: Piece) => {
  const s = sideOf(p);
  const way = p.down!;
  const front = way > 0 ? p.max[0] : p.min[0];
  const long = p.max[0] - p.min[0];
  const top = p.max[1];
  const [w0, w1] = [s * (p.min[2] - MID), s * (p.max[2] - MID)].sort((a, b) => a - b);
  const rows = [...TREAD, [long, 0, 0, 1]];
  // The tread: lighter where it is walked, down its middle and along its nosing.
  hotGrid(o, rows.length - 1, 2, (i, j) => {
    const [back, under, out, up] = rows[i];
    const x = front - way * back;
    const w = lerp(w0, w1, j / 2);
    const y = top - (i == 0 ? Math.min(CRAG.rise, under) : under);
    const worn = j == 1 ? 1.25 : 1;
    return [world(s, x, y, w), [-way * out, up, 0], tone(mottle(ASH, x, y, w), worn), 0.08];
  });
  // The flanks, from the tread down to the crust: one face a side, the shader's plates on them.
  for (const [w, k] of [
    [w0, -1],
    [w1, 1],
  ]) {
    hotGrid(o, 1, 1, (i, j) => {
      const x = j ? p.max[0] : p.min[0];
      const y = i ? p.min[1] : top;
      return [world(s, x, y, w), [0, 0, s * k], mottle(ROCK, x, y, w), 0.35 + 0.2 * (i ? 1 : 0)];
    });
  }
};

// ---------------------------------------------------------------------------------------------
// The crust.

/** How far the plateau runs on past the walls: toward the tail, toward the head (short of the hand that hangs there), past the wing's edge. */
const PAST = { tail: 22, head: 5, wide: 18, far: 22 };
/** The far edge of the crust's box from the centre line, and the play area's ends along x. */
const FAR = WING.edge - MID;
const [X0, X1] = [0, FRAME.wide];
/** Points round the plateau's outline, and its cone's rings under the lip: their share of the way to its axis and their height. */
const ROUND = 30;
const UNDER = [
  [0, LEVEL.crust - 0.3],
  [-0.03, LEVEL.crust - 1.6],
  [0.1, LEVEL.crust - 7],
  [0.32, LEVEL.crust - 18],
  [0.6, LEVEL.crust - 32],
  [1, LEVEL.crust - 50],
];

/** The plateau's outline at `u` (0 at the bank toward the tail, 1 at the bank toward the head), red's frame, and the edge of the box it stands off. */
const outline = (u: number): { o: number[]; box: number[]; out: number[] } => {
  const { tail, head, far } = PAST;
  const side = FAR - RIVER;
  const arcT = (Math.PI / 2) * Math.hypot(tail, far) * 0.75;
  const arcH = (Math.PI / 2) * Math.hypot(PAST.wide, far) * 0.75;
  const legs = [side, arcT, X1 - X0, arcH, side];
  const total = legs.reduce((a, b) => a + b, 0);
  let d = u * total;
  let k = 0;
  while (k < legs.length - 1 && d > legs[k]) {
    d -= legs[k];
    k++;
  }
  const f = Math.min(d / legs[k], 1);
  let o: number[];
  let box: number[];
  let out: number[];
  if (k == 0) {
    o = [X0 - tail, RIVER + side * f];
    box = [X0, o[1]];
    out = [-1, 0];
  } else if (k == 1) {
    const a = Math.PI - (f * Math.PI) / 2;
    o = [X0 + tail * Math.cos(a), FAR + far * Math.sin(a)];
    box = [X0, FAR];
    out = [Math.cos(a), Math.sin(a)];
  } else if (k == 2) {
    o = [X0 + (X1 - X0) * f, FAR + far];
    box = [o[0], FAR];
    out = [0, 1];
  } else if (k == 3) {
    const a = Math.PI / 2 - (f * Math.PI) / 2;
    o = [X1 + PAST.wide * Math.cos(a), FAR + far * Math.sin(a)];
    box = [X1, FAR];
    out = [Math.cos(a), Math.sin(a)];
  } else {
    // Short of the hand that hangs past the head by the river, wider away from it.
    const w = FAR - side * f;
    o = [X1 + head + (PAST.wide - head) * Math.min(1, Math.max(0, (w - RIVER - 6) / 14)) ** 2, w];
    box = [X1, o[1]];
    out = [1, 0];
  }
  // Ragged, more where it stands far off the walls; straight where it meets the bank.
  const room = Math.min(1, Math.hypot(o[0] - box[0], o[1] - box[1]) / 15);
  const bank = Math.min(1, (o[1] - RIVER) / 6);
  const j = (2 + 5 * noise([u * 9, 0.5, 3.7], 1)) * room * bank;
  return { o: [o[0] + out[0] * j, o[1] + out[1] * j], box, out };
};

/**
 * The crust over the box of `p`, a wing's: its top flat over the box (the shader's plates and
 * cracks on it), ridged past the walls; its lip round the outline; the cone under it down to the
 * haze, its flat side the river's bank. Only the top and the bank's ledge are within reach.
 */
export const crust = (o: number[], p: Piece) => {
  const s = sideOf(p);
  const top = p.max[1];
  const pts = Array.from({ length: ROUND + 1 }, (_, i) => outline(i / ROUND));
  // The top over the box: a fan from the bank's middle to the box's edge.
  const mid = (X0 + X1) / 2;
  // Hotter toward the river.
  const warm = (w: number) => 0.2 + 0.45 * Math.max(0, 1 - (w - RIVER) / 45);
  hotGrid(o, 1, ROUND, (i, j) => {
    const [x, w] = i ? pts[j].box : [mid, RIVER];
    return [world(s, x, top, w), [0, 1, 0], mottle(ASH, x, top, w), warm(w)];
  });
  // Past the walls: from the box's edge out to the lip, ridged and scattered with knolls.
  const from = o.length;
  const BAND = 3;
  hotGrid(o, BAND, ROUND, (i, j) => {
    const { o: e, box } = pts[j];
    const t = i / BAND;
    const x = lerp(box[0], e[0], t);
    const w = lerp(box[1], e[1], t);
    const wide = Math.min(1, Math.hypot(e[0] - box[0], e[1] - box[1]) / 18);
    // Flat along the bank, where the wall down to the lava meets it.
    const bank = Math.min(1, (e[1] - RIVER) / 8);
    const rise =
      i == 0 || i == BAND
        ? i == BAND
          ? UNDER[0][1] - top
          : 0
        : Math.sin(Math.PI * t) * wide * bank * (0.3 + 3 * noise([x, 0.3, w], 0.035) ** 3);
    const y = top + rise;
    return [world(s, x, y, w), [0, 1, 0], mottle(ASH, x, y, w, 0.45), warm(w) + 0.15 * t];
  });
  // The lip and the cone under the plateau, to a point under the bank's middle.
  hotGrid(o, UNDER.length - 1, ROUND, (i, j) => {
    const { o: e, out } = pts[j];
    const [k, y] = UNDER[i];
    const u = j / ROUND;
    // Lobes round the cone, none at its two ends on the bank, where its flat side is.
    const lobe =
      i == 0
        ? 0
        : Math.sin(Math.PI * u) *
          ((0.06 + 0.1 * k) * Math.sin(7 * TAU * u + 1.3) +
            0.14 * k * (noise([u * 13, k * 4, 1.1], 1) - 0.5));
    const kk = Math.min(1, k + lobe);
    const x = lerp(e[0], mid, kk) + (i == 1 ? out[0] * 0.8 : 0);
    const w = lerp(e[1], RIVER, kk) + (i == 1 ? out[1] * 0.8 : 0);
    return [
      world(s, x, y, w),
      [out[0], i == 0 ? 0.5 : -0.5 - k, s * out[1]],
      mottle(blend(ROCK, SCORCH, k) as Vec3, x, y, w, 0.3),
      0.35 + 0.6 * k,
    ];
  });
  soften(o, from);
  // The bank: a wall straight down from the top's edge along the river, to the cone's point.
  const ends = UNDER.map(([k, y], i) => {
    const [a, b] = [pts[0], pts[ROUND]];
    const lx = (e: (typeof pts)[0]) => lerp(e.o[0], mid, k) + (i == 1 ? e.out[0] * 0.8 : 0);
    return [lx(a), lx(b), y];
  });
  const rows = [[pts[0].o[0], pts[ROUND].o[0], top], ...ends];
  hotGrid(o, rows.length - 1, 8, (i, j) => {
    const [a, b, y] = rows[i];
    const x = lerp(a, b, j / 8);
    // Hot where the lava licks it.
    const lick = Math.exp(-(((y - LEVEL.lava) / 1.5) ** 2));
    return [world(s, x, y, RIVER), [0, 0, -s], mottle(ROCK, x, y, RIVER), 0.4 + 0.6 * lick];
  });
};

/**
 * On the centre line, drawn once: the river of lava between the two banks, along the whole crust,
 * and its falls off both ends of the plateau into the abyss, fading as they thin.
 */
export const river = (o: number[]) => {
  const [a, b] = [outline(0).o[0], outline(1).o[0]];
  const y = LEVEL.lava;
  const lava = (q: Vec3, n: Vec3, k: number) => [q, unit(n), [k, k, k]] as Vert;
  grid(
    o,
    12,
    4,
    (i, j) => lava([lerp(a, b, i / 12), y, MID + lerp(-RIVER, RIVER, j / 4)], [0, 1, 0], 1),
    MOLTEN,
  );
  // The falls: the whole river over the lip, then three streams down, narrowing, thinning and darkening.
  const LIP = [
    [0, 0, 1],
    [0.8, -0.7, 1],
  ];
  const FALL = [
    [0.8, -0.7, 1, 1],
    [1.5, -3.5, 0.95, 0.8],
    [1.8, -12, 0.75, 0.55],
    [1.2, -28, 0.3, 0.3],
  ];
  const STREAMS = 3;
  for (const [x, way] of [
    [a, -1],
    [b, 1],
  ]) {
    grid(
      o,
      1,
      12,
      (i, j) => {
        const [out, down, k] = LIP[i];
        return lava(
          [x + way * out, y + down, MID + lerp(-RIVER, RIVER, j / 12)],
          [way, 1 - i * 0.3, 0],
          k,
        );
      },
      MOLTEN,
    );
    for (let f = 0; f < STREAMS; f++) {
      const [z0, z1] = [f / STREAMS, (f + 1) / STREAMS].map(t => lerp(-RIVER, RIVER, t));
      const zc = (z0 + z1) / 2 + (rnd(f, way + 3) - 0.5) * 2;
      grid(
        o,
        FALL.length - 1,
        3,
        (i, j) => {
          const [out, down, k, pinch] = FALL[i];
          const z = zc + (lerp(z0, z1, j / 3) - zc) * pinch;
          return lava(
            [x + way * (out + 0.4 * rnd(f, i)), y + down, MID + z],
            [way, i ? 0 : 0.6, 0],
            k,
          );
        },
        MOLTEN,
      );
    }
  }
};
