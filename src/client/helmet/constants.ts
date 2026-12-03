import type { Vec3 } from '../mesh';

/**
 * The shell, a superellipsoid in the head joint's frame: its centre and half width, height and
 * depth, its exponents across (square seen from above) and up (flat on top), and its rim, the
 * height it is cut at under the chin. It holds the ellipsoid of the same half axes, which holds the
 * head of the skin (skin.ts, 1.555 to 1.803 m, the head joint at 1.62) from the jaw up.
 */
export const SHELL = {
  c: [0, 0.05, 0.003] as Vec3,
  r: [0.114, 0.1495, 0.139] as Vec3,
  e: [3.2, 3] as [number, number],
  rim: -0.08,
};

/**
 * The visor's opening, wrapped round the shell: a rounded band in (u, y), u the arc round the
 * shell from the front (the turn times `WRAP`, metres-like, + to the right): its centre and half
 * width and height. Across the eyes (at 0.07 over the head joint) and round to the sides, its lower
 * edge curving up there by `rise` at its ends while its top stays level (the user, 2026-11-10:
 * curved on the sides, then curved up). The visor is a plate on the shell `LIFT` over it; the rim
 * round it stands out, most at the brow.
 */
export const VISOR = {
  c: [0, 0.068] as [number, number],
  r: [0.124, 0.052] as [number, number],
  rise: 0.052,
  /** How much lower its upper edge is in the middle than at its ends: a frown under the brow. */
  frown: 0.012,
  /** The notch in its lower edge where the guard comes up (the user: the mouth rises in the middle): how high, and the half widths of its flat top and of its foot. */
  up: 0.034,
  notch: [0.028, 0.062] as [number, number],
};
/**
 * The whole helmet is drawn this much smaller than built, about the shell's middle (the user,
 * 2026-11-10: a little smaller overall); the head still has room inside (its crown, the nearest,
 * is at 0.89 of the shell).
 */
export const SCALE = 0.93;

/** A point of the helmet as built to where it is drawn, in the head's frame. */
export const shrunk = (p: Vec3): Vec3 =>
  [0, 1, 2].map(k => SHELL.c[k] + (p[k] - SHELL.c[k]) * SCALE) as Vec3;

/** Metres of u a radian of turn round the shell. */
export const WRAP = 0.125;
/** The visor's corners: the exponent of its superellipse. */
export const CORNER = 7;
export const LIFT = 0.003;
/** How far past the visor's edge its rim covers the shell (it is RIM[0] + 0.6 RIM[2] wide). */
export const COVER = 0.012;
/** The rim: how wide it is round the visor, how far it stands out, and how much more at the brow. */
export const RIM = [0.006, 0.005, 0.016];

/**
 * The mouth guard: rings from its top under the visor to the chin, each [height, half width at its
 * front and at its back, front, back] (y, x, z): a snout jutting well ahead (the user, 2026-11-10),
 * its front a rounded trapezoid, narrow at the top; wider behind, boxy (superellipses of
 * `GUARD_E`). Its back is inside the shell.
 */
export const GUARD = [
  [0.05, 0.018, 0.03, -0.146, -0.085],
  [0.034, 0.03, 0.046, -0.166, -0.085],
  [0.004, 0.034, 0.056, -0.172, -0.085],
  [-0.05, 0.034, 0.058, -0.172, -0.085],
  [-0.074, 0.03, 0.054, -0.162, -0.085],
  [-0.086, 0.024, 0.046, -0.146, -0.085],
];
export const GUARD_E = 12;

/**
 * The cheek blocks (the user, 2026-11-10): a raised band on each side, along the ear plate's front
 * edge straight down, then at a right angle forward along the jaw to the guard. Its path in (u, y) (see
 * VISOR) for the right side, the corner's radius, its half width and how far it stands out.
 */
export const CHEEK = {
  path: [
    [0.172, 0.04],
    [0.172, -0.045],
    [0.082, -0.045],
  ],
  round: 0.01,
  w: 0.017,
  h: 0.024,
};

/**
 * The air intakes (the user, 2026-11-10: more vents on top and on the sides): framed openings
 * standing out of the shell, dark inside, crossed by slats. Each [u, y, half width, half height,
 * slats, slats upright, how far it stands out]: one each side of the visor. Those low on the
 * cheeks beside the guard are gone (the user, 2026-11-11: not coherent). The big one on top is a
 * block of its own (ROOF).
 */
/**
 * The vent block on top (the user, 2026-11-10: just that on top, no crest, one block the helmet's
 * whole length with a grille at its front only): a slab lying on the crown from the brow to the
 * back, following its curve; its half width, its front and back (z), how far it stands over the
 * shell, the grille's slats and how far back from the front the grille goes.
 */
// Smaller since 2026-11-11 (the user: reduce the block on top): two thirds as wide and as high, and shorter at the back.
export const ROOF = { w: 0.046, z: [-0.1, 0.08], h: 0.018, slats: 4 };

/** The height of the shell's top at (x, z). */
export const topAt = (x: number, z: number) => {
  const [A, B, D] = SHELL.r;
  const [p, q] = SHELL.e;
  const g = Math.abs(x / A) ** p + Math.abs((z - SHELL.c[2]) / D) ** p;
  return SHELL.c[1] + B * Math.max(1 - g ** (q / p), 0) ** (1 / q);
};

/** How deep in the shell the intakes' walls start, so a big one meets the curve all round. */
export const FOOT = -0.03;
export const INTAKES = [
  [0.142, 0.082, 0.008, 0.028, 3, 0, 0.006],
  [-0.142, 0.082, 0.008, 0.028, 3, 0, 0.006],
];

/** The ear plates: centre (y, z), half height and depth, and from where in the shell out to where. */
export const PLATE = { c: [0.035, 0.022], r: [0.086, 0.046], x: [0.09, 0.138] };

/**
 * Sides around and rows up of the shell; points round the visor's edge; sides of the guard, the
 * plates; whether there are vents and the collar. The far helmet is the shell and the visor.
 */
export const DETAIL = [
  {
    shell: [12, 4],
    visor: 28,
    guard: 0,
    plate: 0,

    vents: false,
    collar: 0,
  },
  {
    shell: [20, 8],
    visor: 40,
    guard: 12,
    plate: 12,

    vents: false,
    collar: 12,
  },
  {
    shell: [32, 12],
    visor: 56,
    guard: 20,
    plate: 20,

    vents: true,
    collar: 20,
  },
];

export const WHITE = [0.88, 0.89, 0.92];
export const PALE = [0.74, 0.76, 0.8];
export const GREY = [0.5, 0.52, 0.56];
/** The side blocks: darker than the shell, so their volumes read in the moon's hard light. */
export const BLOCK = [0.6, 0.62, 0.66];
export const IRON = [0.25, 0.27, 0.3];
export const VENT = [0.05, 0.05, 0.06];
export const LIGHT = [0.97, 0.98, 1];
export const TINT = [0.02, 0.1, 0.06];
