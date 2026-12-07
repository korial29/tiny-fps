// The woman's helmet on the moon (the user, 2026-11-11: hers must be told from his at a glance,
// "like a Mandalorian's"; an idea of a shape, nothing copied): a smooth dome with straight cheeks
// down past the jaw and a lip at the bottom, a little smaller since (the user, 2026-11-11); a dark T for a visor, a slit across the eyes and a
// slot from its middle down to the lip, framed in the team's colour; a grey plate on each cheek; a
// crest in the team's colour over the top; a round cap on each ear, and a
// thin stalk with a sight on the right one, up past the dome. A pure function of the head joint's
// place, built once per level of detail in the head's own frame (metres, -z the front).
import { TAU } from '../shared/physics';
import { face, pow, sheet } from './helmet/maths';
import type { Spot } from './helmet/maths';
import { GLOSS, SHINE, cross, place, sub, unit } from './mesh';
import type { Vec3 } from './mesh';
import { turn } from './rig';
import type { Quat } from './rig';
import type { Out } from './verts';

/**
 * The dome: its middle (the widest ring, level with the brow), its half width, height over the
 * middle and depth, how square it is seen from above, how flat on top, and the height of its lip
 * under the chin. It holds the head of the skin (1.555 to 1.803 m, the head joint at 1.62): the
 * head fills 97 % of it at the cheekbones.
 */
export const DOME = {
  c: [0, 0.05, 0.003] as Vec3,
  r: [0.101, 0.128, 0.123] as Vec3,
  e: [2.5, 2.3] as [number, number],
  rim: -0.074,
  /** The cheeks draw in by this share half way down, and the lip flares out by this one: none, the bottom cut straight (the user, 2026-11-11). */
  waist: 0.02,
  flare: 0,
};

/**
 * The T: the slit's middle height and half height at the nose and at its ends, how far round it
 * goes (radians from the front), and the slot's half width (metres across the front).
 */
export const TEE = {
  y: 0.066,
  h: [0.017, 0.009] as [number, number],
  round: 1.12,
  slot: 0.016,
  /** The frame round it, in the team's colour: how much wider than the glass, and how far each stands off the dome. */
  frame: 0.007,
  off: [0.0015, 0.003] as [number, number],
};

/** The ear caps: their height on the dome, radius and thickness; the stalk's height over the cap and half width. */
export const EAR = { y: 0.045, r: 0.036, t: 0.014, stalk: 0.19, w: 0.005 };

/**
 * The cheek plates, grey, each side of the slot under the slit: how far round they go (radians),
 * the gap to the T's frame, how much their top edge falls to the back, and how far they stand off.
 */
export const CHEEK = { round: 1.3, gap: 0.012, fall: 0.05, off: 0.006 };

/** The crest, in the team's colour: a stripe from the brow over the top to the back of the dome, its half width and how far it stands off. */
export const CREST = { w: 0.015, off: 0.002, from: 0.112 };

const WHITE = [0.88, 0.89, 0.92];
const IRON = [0.25, 0.27, 0.3];
const PALE = [0.74, 0.76, 0.8];
const GLASS = [0.02, 0.025, 0.035];
/** Tinted with the team's colour when drawn. */
const TEAM = [1, 1, 1];
/** The slit widens from the nose to its ends this sharply (an exponent). */
const SLIT_SHARP = 1.5;
/** A band across the dome (strip()) in rows at these shares of its height, -1 to 1. */
const ACROSS = [-1, -0.5, 0, 0.5, 1];
/** The slot and the cheeks start this far over the dome's lip; the cheek plates down to this far over it. */
const OVER_LIP = 0.004;
const CHEEK_LIP = 0.002;
/** The cheek's top falls to the back up to this far round (of its outline's u). */
const CHEEK_BACK = 1.1;
/** The V's hollow: its three faces' shades of the white, the left, the right and the top. */
const PIT_SHADES = [0.62, 0.8, 0.7];
/** The crest runs over the top this far under the dome's crown. */
const CREST_UNDER = 0.004;
/**
 * The ear cap: its rim sunk this far in the dome, its lens this far out and this share of its
 * radius; the stalk this far back of its middle (a share of the radius), this half thick; the sight
 * on it this half wide, its top under and over the stalk's, this far ahead.
 */
const EAR_SINK = 0.01;
const LENS_OUT = 0.003;
const LENS = 0.55;
const STALK_BACK = 0.45;
const STALK_HALF = 0.004;
const SIGHT_HALF = 0.006;
const SIGHT_LOW = 0.012;
const SIGHT_HIGH = 0.006;
const SIGHT_AHEAD = 0.03;
/** The glass hides what lies this far behind it. */
const UNDER_GLASS = -0.002;
/** The dark ring under the lip in to the neck: this share of the lip's size. */
const NECK_IN = 0.62;

/** How far out the dome is at height y, as a share of its half width and depth. */
const girth = (y: number) => {
  const [, cy] = DOME.c;
  if (y >= cy) {
    const q = DOME.e[1];
    return Math.max(1 - ((y - cy) / DOME.r[1]) ** q, 0) ** (1 / q);
  }
  const s = (cy - y) / (cy - DOME.rim);
  return 1 - DOME.waist * Math.sin(Math.PI * Math.min(s, 1)) + DOME.flare * s ** 4;
};

/** The dome's surface at the turn `a` (radians from the front, + to the right) and height y. */
export const dome = (a: number, y: number): Vec3 => {
  const h = girth(y);
  const p = DOME.e[0];
  return [
    DOME.c[0] + DOME.r[0] * h * pow(Math.sin(a), 2 / p),
    y,
    DOME.c[2] - DOME.r[2] * h * pow(Math.cos(a), 2 / p),
  ];
};

/** The dome's top: under it the surface is taken by height, at it by its one point. */
const TOP = DOME.c[1] + DOME.r[1];

/** The point of the dome at (a, y) set `off` metres out along its normal, with that normal. */
export const onDome = (a: number, y: number, off = 0): Spot => {
  const h = 1e-4;
  const yy = Math.min(y, TOP - 2 * h);
  const p = dome(a, yy);
  let n = unit(cross(sub(dome(a + h, yy), dome(a - h, yy)), sub(dome(a, yy + h), dome(a, yy - h))));
  // Outward: away from the dome's axis, or up near its top.
  if (n[0] * (p[0] - DOME.c[0]) + n[2] * (p[2] - DOME.c[2]) + n[1] * (yy - DOME.c[1]) < 0) {
    n = [-n[0], -n[1], -n[2]];
  }
  return [[p[0] + n[0] * off, p[1] + n[1] * off, p[2] + n[2] * off], n];
};

/** An open strip of triangles between the rows of points `rows`, all of one length. */
const strip = (rows: Spot[][], col: number[], layer: number, out: number[]) => {
  rows.slice(1).forEach((row, r) => {
    for (let i = 0; i + 1 < row.length; i++) {
      const [a, b, c, d] = [rows[r][i], rows[r][i + 1], row[i], row[i + 1]];
      face(out, col, layer, [a, c, d]);
      face(out, col, layer, [a, d, b]);
    }
  });
  return out;
};

/** The slit's half height at the turn `a`: tall at the nose, thin at its ends. */
export const slit = (a: number) => {
  const t = Math.min(Math.abs(a) / TEE.round, 1);
  return TEE.h[0] + (TEE.h[1] - TEE.h[0]) * t ** SLIT_SHARP;
};

/** The turn at which the slot's edge is at height y: the dome's front is not a circle. */
const slotTurn = (y: number, half: number) => {
  let a = half / DOME.r[2];
  for (let i = 0; i < 6; i++) {
    a *= half / (Math.abs(dome(a, y)[0]) || half);
  }
  return a;
};

/** Whether the dome's point at (a, y) is under the T's glass grown by `grow` metres. */
export const glazed = (a: number, y: number, grow = 0) => {
  const t = Math.abs(a);
  const across = t <= TEE.round + grow / DOME.r[2] && Math.abs(y - TEE.y) <= slit(a) + grow;
  return across || (y < TEE.y && Math.abs(dome(a, y)[0]) <= TEE.slot + grow && Math.cos(a) > 0);
};

/** The T as two strips set `off` out of the dome, grown by `grow`: the slit across, the slot down. */
const tee = (grow: number, off: number, n: number, col: number[], layer: number) => {
  const out: number[] = [];
  const round = TEE.round + grow / DOME.r[2];
  const turns = Array.from({ length: n + 1 }, (_, i) => -round + (2 * round * i) / n);
  strip(
    ACROSS.map(k => turns.map(a => onDome(a, TEE.y + k * (slit(a) + grow), off))),
    col,
    layer,
    out,
  );
  const rows = Math.max(3, n >> 2);
  const [low, high] = [DOME.rim + OVER_LIP - grow, TEE.y];
  strip(
    Array.from({ length: rows + 1 }, (_, r) => {
      const y = low + ((high - low) * r) / rows;
      const a = slotTurn(y, TEE.slot + grow);
      return ACROSS.map(k => onDome(a * k, y, off));
    }),
    col,
    layer,
    out,
  );
  return out;
};

/** The cheek's outline at (u, v): u 0 at the slot's frame to 1 round toward the ear, v 0 at the lip to 1 under the slit, its top falling to the back. */
const outline = (u: number, v: number): [a: number, y: number] => {
  const low = DOME.rim + OVER_LIP;
  const y0 = TEE.y - slit(0) - TEE.frame - CHEEK.gap - CHEEK.fall * Math.min(u, CHEEK_BACK) ** 2;
  const y = low + (y0 - low) * v;
  const a0 = slotTurn(y, TEE.slot + TEE.frame + CHEEK.gap);
  return [a0 + (CHEEK.round - a0) * u, y];
};

/**
 * The cheeks (the user, 2026-11-11, after a Mandalorian helmet, an idea and nothing copied): the
 * dome is whole but for a V carved in each cheek, no panel and no line round it. The V is upside
 * down: its top edge just under the slit, from the slot back across the cheek, its inner side
 * straight down along the slot (the helmet's middle line), its point low by the jaw. Its top edge
 * rises to the back, under the ear (the user, 2026-11-13: the V wider toward the back, its branch by
 * the eyes spread out, more angular and aggressive). Each corner is [u, v] on the outline
 * (outline()).
 */
export const CUT = {
  tip: [0.12, 0.12] as [number, number],
  arms: [
    [0.12, 0.9],
    [1.25, 1.2],
  ] as [number, number][],
};

/** The V's hollow: its deepest point (u, v) inside the V, and how deep, metres. */
export const PIT = { at: [0.4, 0.62] as [number, number], depth: 0.015 };
/** How far the hollow and its skirt stand over the dome where flush with it; the skirt's reach past the V, in u and v; each face cut in SPLIT². */
const FLUSH = 0.0006;
const SPLIT = 6;
/**
 * The patch round each V, in the outline's (u, v): the dome is left out where a triangle has a
 * point in LEFT_OUT, and the patch, flush with it, covers PATCH, a dome triangle wider all round.
 */
const LEFT_OUT = [-0.08, -0.02, 1.45, 1.32];
const PATCH = [-0.24, -0.06, 1.85, 1.9];

/** The corners of the V on the outline: its point, then its arms' feet. */
const vee = (): [number, number][] => [CUT.tip, ...CUT.arms];

/** Where the turn a (either side) and height y fall in the outline's (u, v). */
const uvOf = (a: number, y: number): [number, number] => {
  const a0 = slotTurn(y, TEE.slot + TEE.frame + CHEEK.gap);
  const u = (Math.abs(a) - a0) / (CHEEK.round - a0);
  const [, yl] = outline(u, 0);
  const [, yh] = outline(u, 1);
  return [u, (y - yl) / (yh - yl)];
};

/** Whether the dome's point at the turn a and height y is in a V's hollow: the dome is left out there. */
const pitted = (a: number, y: number) => {
  if (Math.cos(a) <= 0) {
    return false;
  }
  const [u, v] = uvOf(a, y);
  const [u0, v0, u1, v1] = LEFT_OUT;
  return u > u0 && u < u1 && v > v0 && v < v1;
};

/**
 * A cheek on the side `sx` (the user, 2026-11-11: in the V, carve angles): the V's hollow, three
 * flat faces sinking from its edges, flush with the dome there, to PIT; a patch flush with the
 * dome round it over where the dome was left out.
 */
const cheek = (sx: number, out: number[]) => {
  const at = (u: number, v: number, e: number): Vec3 => {
    const [a, y] = outline(u, v);
    return onDome(sx * a, y, FLUSH - e)[0];
  };
  const [T, L1, L2] = vee();
  const corners: [number, number, number][] = [
    [T[0], T[1], 0],
    [L1[0], L1[1], 0],
    [L2[0], L2[1], 0],
  ];
  const K: [number, number, number] = [PIT.at[0], PIT.at[1], PIT.depth];
  const faces: [[number, number, number][], number[]][] = [
    [[corners[0], corners[1], K], WHITE.map(c => c * PIT_SHADES[0])],
    [[corners[0], K, corners[2]], WHITE.map(c => c * PIT_SHADES[1])],
    [[corners[1], corners[2], K], WHITE.map(c => c * PIT_SHADES[2])],
  ];
  for (const [[A, B, C], col] of faces) {
    const P = (i: number, j: number): Vec3 => {
      const [wa, wb, wc] = [1 - (i + j) / SPLIT, i / SPLIT, j / SPLIT];
      const m = [0, 1, 2].map(k => A[k] * wa + B[k] * wb + C[k] * wc);
      return at(m[0], m[1], m[2]);
    };
    const [pa, pb, pc] = [P(0, 0), P(SPLIT, 0), P(0, SPLIT)];
    let n = unit(cross(sub(pb, pa), sub(pc, pa)));
    const o: Vec3 = [pa[0] - DOME.c[0], 0, pa[2] - DOME.c[2]];
    n = n[0] * o[0] + n[2] * o[2] < 0 ? [-n[0], -n[1], -n[2]] : n;
    const tri = (p: Vec3[]) =>
      face(
        out,
        col,
        GLOSS,
        p.map(q => [q, n] as Spot),
      );
    for (let i = 0; i < SPLIT; i++) {
      for (let j = 0; i + j < SPLIT; j++) {
        tri([P(i, j), P(i + 1, j), P(i, j + 1)]);
        if (i + j + 1 < SPLIT) {
          tri([P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]);
        }
      }
    }
  }
  // The patch: from the V's sides out to the PATCH's edges, ring by ring, flush with the dome and
  // lit as it is. Each ring goes round the V's middle; a ray from it meets the V and the edge.
  const mid: [number, number] = [0, 1].map(k => (T[k] + L1[k] + L2[k]) / 3) as [number, number];
  const hit = (poly: [number, number][], du: number, dv: number): [number, number] => {
    let best = Infinity;
    poly.forEach((a, k) => {
      const b = poly[(k + 1) % poly.length];
      const [eu, ev] = [b[0] - a[0], b[1] - a[1]];
      const den = du * ev - dv * eu;
      if (Math.abs(den) < 1e-12) {
        return;
      }
      const t = ((a[0] - mid[0]) * ev - (a[1] - mid[1]) * eu) / den;
      const w = ((a[0] - mid[0]) * dv - (a[1] - mid[1]) * du) / den;
      if (t > 0 && w >= -1e-9 && w <= 1 + 1e-9) {
        best = Math.min(best, t);
      }
    });
    return [mid[0] + du * best, mid[1] + dv * best];
  };
  const [pu0, pv0, pu1, pv1] = PATCH;
  const box: [number, number][] = [
    [pu0, pv0],
    [pu1, pv0],
    [pu1, pv1],
    [pu0, pv1],
  ];
  const N = 96;
  const RINGS = 6;
  const rays = Array.from({ length: N + 1 }, (_, i) => {
    const t = (i / N) * TAU;
    const [du, dv] = [Math.cos(t), Math.sin(t)];
    return [hit([T, L1, L2], du, dv), hit(box, du, dv)];
  });
  const rings = Array.from({ length: RINGS + 1 }, (_, r) =>
    rays.map(([a, b]): Spot => {
      const k = r / RINGS;
      const [u, v] = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      const [ang, y] = outline(u, v);
      return onDome(sx * ang, Math.max(y, DOME.rim + CHEEK_LIP), FLUSH);
    }),
  );
  strip(rings, WHITE, GLOSS, out);
};

/** The crest: up the front from over the slit, over the top and down the back to the dome's middle. */
const crest = (n: number) => {
  const high = TOP - CREST_UNDER;
  const ys = Array.from({ length: n + 1 }, (_, i) => i / n);
  const rows = [
    ...ys.map(t => [CREST.from + (high - CREST.from) * t, 0] as const),
    ...ys.map(t => [high + (DOME.c[1] - high) * t, 1] as const),
  ].map(([y, back]) => {
    const a = slotTurn(y, CREST.w);
    return ACROSS.map(k => onDome(back ? Math.PI - a * k : a * k, y, CREST.off));
  });
  return strip(rows, TEAM, GLOSS, []);
};

/** A round cap on the ear at side `sx` (1 the right), and on the right one the stalk and its sight. */
const ear = (sx: number, n: number, out: number[]) => {
  const [c] = onDome((sx * TAU) / 4, EAR.y);
  const x0 = c[0] - sx * EAR_SINK;
  const x1 = c[0] + sx * EAR.t;
  const ring = (x: number, r: number, m: (t: number) => Vec3): Spot[] =>
    Array.from({ length: n }, (_, i) => {
      const t = (i / n) * TAU;
      return [[x, c[1] + r * Math.sin(t), c[2] + r * Math.cos(t)], m(t)] as Spot;
    });
  const side = (t: number): Vec3 => [0, Math.sin(t), Math.cos(t)];
  const flat = (): Vec3 => [sx, 0, 0];
  sheet([ring(x0, EAR.r, side), ring(x1, EAR.r, side)], WHITE, GLOSS, out);
  sheet([ring(x1, EAR.r, flat), ring(x1 + sx * LENS_OUT, EAR.r * LENS, flat)], PALE, GLOSS, out);
  sheet(
    [ring(x1 + sx * LENS_OUT, EAR.r * LENS, flat), [[[x1 + sx * LENS_OUT, c[1], c[2]], flat()]]],
    IRON,
    -1,
    out,
  );
  if (sx > 0) {
    // The stalk: a thin box up the back of the cap, a sight across its top.
    const box = (lo: Vec3, hi: Vec3) => {
      const q = (k: number, s: number, u: number[], v: number[]): void => {
        const p = (a: number, b: number): Vec3 => {
          const w: Vec3 = [0, 0, 0];
          w[k] = s > 0 ? hi[k] : lo[k];
          w[(k + 1) % 3] = a;
          w[(k + 2) % 3] = b;
          return w;
        };
        const m: Vec3 = [0, 0, 0];
        m[k] = s;
        const spots = [p(u[0], v[0]), p(u[1], v[0]), p(u[1], v[1]), p(u[0], v[1])].map(
          w => [w, m] as Spot,
        );
        face(out, IRON, -1, [spots[0], spots[1], spots[2]]);
        face(out, IRON, -1, [spots[0], spots[2], spots[3]]);
      };
      for (let k = 0; k < 3; k++) {
        const [u, v] = [(k + 1) % 3, (k + 2) % 3];
        q(k, 1, [lo[u], hi[u]], [lo[v], hi[v]]);
        q(k, -1, [lo[u], hi[u]], [lo[v], hi[v]]);
      }
    };
    const z = c[2] + EAR.r * STALK_BACK;
    box([x1 - STALK_HALF, c[1], z - EAR.w], [x1 + STALK_HALF, c[1] + EAR.stalk, z + EAR.w]);
    box(
      [x1 - SIGHT_HALF, c[1] + EAR.stalk - SIGHT_LOW, z - SIGHT_AHEAD],
      [x1 + SIGHT_HALF, c[1] + EAR.stalk + SIGHT_HIGH, z + EAR.w],
    );
  }
};

interface Kit {
  /** What keeps its colours, and what is tinted with the team's. */
  plain: number[];
  team: number[];
}

/** Round the dome and up it, and across the T, at the far, near and close levels. */
const DETAIL = [
  [14, 8, 8],
  [28, 16, 20],
  [48, 28, 36],
];
const kits = new Map<number, Kit>();

const kit = (lod: number): Kit => {
  const level = Math.min(lod, 2);
  let k = kits.get(level);
  if (k) {
    return k;
  }
  const [lon, lat, across] = DETAIL[level];
  const plain: number[] = [];
  // The dome from its lip to its top: half the rows under the middle, by height, and half over it, by latitude.
  const below = lat >> 1;
  const heights = [
    ...Array.from({ length: below }, (_, r) => DOME.rim + ((DOME.c[1] - DOME.rim) * r) / below),
    ...Array.from(
      { length: lat - below },
      (_, r) =>
        DOME.c[1] + DOME.r[1] * Math.sin(((TAU / 4) * r) / (lat - below)) ** (2 / DOME.e[1]),
    ),
  ];
  const ring = (y: number, off = 0) =>
    Array.from({ length: lon }, (_, i) => onDome((i / lon) * TAU, y, off));
  const crown: Spot = [
    [DOME.c[0], TOP, DOME.c[2]],
    [0, 1, 0],
  ];
  const whole = sheet([...heights.map(y => ring(y)), [crown]], WHITE, GLOSS);
  // The triangles all under the glass are left out: none is left just behind it to flicker through.
  for (let i = 0; i < whole.length; i += 30) {
    const hidden = [0, 10, 20].every(j => {
      const [x, y, z] = whole.slice(i + j, i + j + 3);
      return glazed(Math.atan2(x - DOME.c[0], DOME.c[2] - z), y, UNDER_GLASS);
    });
    // In the V's hollows, where they are drawn, the dome is theirs: the triangles with a corner in one (their skirts cover the rest).
    // Under the patches round the V's, where they are drawn, the dome is theirs.
    const pit =
      level > 0 &&
      [0, 10, 20].some(j => {
        const [x, y, z] = whole.slice(i + j, i + j + 3);
        return pitted(Math.atan2(x - DOME.c[0], DOME.c[2] - z), y);
      });
    if (!hidden && !pit) {
      plain.push(...whole.slice(i, i + 30));
    }
  }
  // Under the lip: a dark ring in to the neck.
  const neck = ring(DOME.rim).map(
    ([p]) =>
      [
        [p[0] * NECK_IN, DOME.rim + OVER_LIP, DOME.c[2] + (p[2] - DOME.c[2]) * NECK_IN],
        [0, -1, 0],
      ] as Spot,
  );
  sheet([ring(DOME.rim).map(([p]) => [p, [0, -1, 0]] as Spot), neck], IRON, -1, plain);
  plain.push(...tee(0, TEE.off[1], across, GLASS, SHINE));
  const team = tee(TEE.frame, TEE.off[0], across, TEAM, GLOSS);
  team.push(...crest(lat));
  if (level) {
    for (const sx of [1, -1]) {
      ear(sx, lon >> 1, plain);
      cheek(sx, plain);
    }
  }
  kits.set(level, (k = { plain, team }));
  return k;
};

/**
 * Appends her helmet at level of detail `lod` (0 far, 1 near, 2 and up close) on the head joint at
 * `at` turned by `q`, the frame of its T in `rgb`, the team's colour (0 to 1). The far one has no
 * ear caps and no cheek plates.
 */
export const helm = (out: Out, at: Vec3, q: Quat, rgb: number[], lod: number) => {
  const k = kit(lod);
  const axes = [turn(q, [1, 0, 0]), turn(q, [0, 1, 0]), turn(q, [0, 0, -1])];
  place(out, k.plain, at, axes, [0, 0, 0], 1);
  place(out, k.team, at, axes, [0, 0, 0], 1, rgb);
};
