import { JOINT as J, JOINTS } from '../rig';
import type { Grafts } from '../xeno/graft';

import { ARM_ROUND_ROWS, WRIST_END, WRIST_MAN, WRIST_ROUND } from './data/wrist';
import { JACKET, TRIM, PANTS, FLESH, UPPER, SOLE, GLOVE, STRIPE, STRIPE_LOW, BELT } from './head';

/**
 * A ring: where it is along the loft (y, or z), the centre of its ellipse across the loft (x, then
 * z, or y), its half widths in the same order (x first), `u` its place along the loft's chain of
 * joints (its integer part the joint, the rest the blend toward the next), the colour of the strip
 * after it, then rules for that strip: [limit, colour] pairs on the angle in degrees from the loft's
 * first side, beyond a positive limit, within a negative one. A ring with no radius is a point.
 */
export type Ring = number[];

export interface Loft {
  rings: Ring[];
  /** The joints u runs along. */
  chain: number[];
  /** Sides around, far, near then close (and the eye's); the rings kept in the far level. */
  n: [number, number, number];
  far: number[];
  /** Superellipse exponent of the cross-section, 2 an ellipse. */
  e?: number;
  /** The rings a sleeve with a hand of fingers ends in (near and close), its closing point last. */
  wrist?: Ring[];
  /** Its closing point does not bend the ring finer() adds before it. */
  shut?: boolean;
  /** Rings run along z, not y. */
  z?: boolean;
  /** Rings run along x (out to the right), across them y then z. */
  x?: boolean;
  /** Built twice, the second time mirrored for the left side. */
  m?: boolean;
  /**
   * How much a ring's radius grows at its height `at`, `q` radians round from its first side, on a
   * ring of `n` sides (fewer far: a fine relief left out there).
   */
  bulge?: (at: number, q: number, n?: number) => number;
}

/** The rest mesh: per vertex a position and a normal, two joints and the weight of the second. */
export interface Skin {
  v: Float32Array;
  j: Uint8Array;
  w: Float32Array;
  /** Three vertex indices per triangle, and the palette colour of each of its corners: the colour blends across it. */
  t: Uint16Array;
  c: Uint8Array;
  /** Per vertex the light it gets, 1 in the open and less in another part's shadow. */
  o: Float32Array;
  /** Per triangle the LIMB it comes off with, NONE for the trunk's. */
  l?: Uint8Array;
  /** Per corner a second palette colour and how much of it is blended into the first. */
  c2: Uint8Array;
  cm: Float32Array;
  /** Per vertex the KIND of part it is (features.ts). */
  g: Uint8Array;
  /** The SKELETON it is on (rig.ts), the man's when absent; and, for another, the man's rest mesh it was made from, as `v`: the armour's regions are written on him. */
  b?: number;
  u?: Float32Array;
  /** A part of a body cut up (sever()): the whole body, and per triangle its index there, -1 for a cut face's. */
  of?: { s: Skin; k: Int32Array };
  /** Some triangles of the skin `s`, on its vertices, from its corner `at` on (gash.ts maimed()): drawn out of what the GPU has of `s`. */
  part?: { s: Skin; at: number };
  /**
   * Per channel (CH in features.ts) the vertices it moves and, six floats each, how far at full
   * weight: the position's shift, then the normal's. skin() adds them to the rest mesh.
   */
  m: { i: Uint16Array; d: Float32Array }[];
  /** The xeno's: its lofts' vertices and its deltoids', which retarget() grows out of them (graft()). */
  d?: Grafts;
  /**
   * The eye's own body only: the vertices round its shoulders that skin() relaxes once posed, how
   * much (0 to 1), and per each (offsets into the lists) its neighbours and its triangles.
   */
  r?: {
    k: Uint32Array;
    g: Float32Array;
    no: Uint32Array;
    n: Uint32Array;
    to: Uint32Array;
    t: Uint32Array;
  };
}

// Metres, rest pose, +x the runner's right, the right limbs written and the left mirrored.
// The trunk's sections and the limbs' widths down to the wrists and ankles are measured on a rigged
// low-poly base mesh (the user, 2026-11-08), each limb along its own bone, carried onto this rig,
// then taken half way to a muscular soldier in a tactical vest (the user: toned down): broader
// shoulders and chest, thicker arms, knee pads. The arms hang a little further out to clear it.
// Trunk: from the crotch to the crown. Its first ring is the pelvis, whose halves are the tops of
// the legs. Two rings at the armpits' height, 10 cm under the shoulder joint, are the split: the
// first is the torso alone, the second takes in the shoulders, and the sleeves hang from the
// shoulders' sides, ending in the torso's own side vertices.
/**
 * Rules for a side stripe (angle 0 the front, 90 the sides), in the jacket's or the trousers'
 * stripe colour: their own but on a space suit.
 */
export const SIDE = [108, JACKET, 72, STRIPE];
export const SIDE_LOW = [108, PANTS, 72, STRIPE_LOW];

/** The height of the armpits, where the trunk splits into the shoulders and the arms hang. */
export const SPLIT = 1.41;

export const TRUNK: Loft = {
  chain: [J.PELVIS, J.SPINE, J.CHEST, J.NECK, J.HEAD],
  n: [8, 12, 20],
  e: 2.3,
  far: [0, 2, 4, 5, 8, 9, 10, 15],
  // A bare bust (the user, 2026-11-09: no pieces on the trunk, smooth, a human one): the waist, the
  // ribs, the chest fullest at 1.37 m under the armpits, which are at 1.41 (4 cm higher than they
  // were), the shoulders falling gently to the neck. Each ring's centre forward and half depth from
  // the front and the back it is measured to.
  // Flared (the user, 2026-11-18: less of a block, a trunk): 35 cm across under the armpits down to 29
  // at the waist, where it was 33 to 31, and the waist thinner front to back; the hips wider under it.
  // The belt at the waist and a stripe down each side (both only on a space suit: see palette()).
  rings: [
    [0.93, 0, -0.0055, 0.19, 0.1295, 0, PANTS],
    [0.99, 0, 0.0065, 0.182, 0.1195, 0.25, BELT],
    [1.03, 0, 0.0155, 0.152, 0.111, 0.5, JACKET, ...SIDE],
    [1.075, 0, 0.016, 0.146, 0.109, 0.75, JACKET, ...SIDE],
    [1.12, 0, 0.012, 0.147, 0.113, 1, JACKET, ...SIDE],
    [1.25, 0, 0.011, 0.161, 0.126, 1.73, JACKET, ...SIDE],
    [1.3, 0, 0.014, 0.169, 0.131, 1.85, JACKET, ...SIDE],
    [1.37, 0, 0.015, 0.175, 0.137, 1.97, JACKET, ...SIDE],
    [1.41, 0, 0.007, 0.179, 0.138, 2, JACKET, ...SIDE],
    [1.41, 0, 0.007, 0.249, 0.138, 2, JACKET],
    [1.445, 0, -0.003, 0.238, 0.135, 2, JACKET],
    [1.475, 0, -0.0085, 0.223, 0.1265, 2.03, JACKET],
    [1.495, 0, -0.0115, 0.205, 0.1165, 2.07, JACKET],
    [1.512, 0, -0.011, 0.173, 0.103, 2.1, JACKET],
    [1.532, 0, -0.01, 0.12, 0.085, 2.25, TRIM],
    [1.555, 0, 0, 0.068, 0.066, 2.6, FLESH],
  ],
};

// Muscled and shapely (the user, 2026-11-17: they were sausages, a tube of a thigh over a knee wider
// than it): a full thigh, its quadriceps forward, tapering to a lean knee; a calf bulging behind the
// shin under it, lean again down to the ankle.
// The knee (the user, 2026-11-17): its cap stands forward of the thigh's end and the shin's top, a
// little wider there over the joint's knobs, a hollow under it.
// Boots (the user, 2026-11-17: model boots): a lip round the shaft's top under the knee, a stouter
// ankle, a shorter foot with a round toe box, and a thick sole as wide at the ground as at its welt
// (it tapered to a point, a slipper's).
// It bends in one place (the user, 2026-11-17: the fold's break): the thigh and the shin blend over
// the 15 cm round the joint, not the 40 they did, which bent the leg in a curve.
// Muscled buttocks (the user, 2026-11-17: they were flat): the pelvis' ring and the top two of each
// leg stand 5 cm further back (then more), each cheek round on its own leg, a fold under them where the thigh
// starts; the small of the back over them drawn in, so they stand out from it.
// Rounder (the user, 2026-11-17: round the thighs and the buttocks): the thighs as wide as they are
// deep nearly, the hips wider over them, the back of the thigh full under the buttock.
// A little smaller (the user, 2026-12-29: reduce the marine's behind a little, rebalance): the seat
// stands 4 cm out behind the small of the back, not 5.5, the waist's ring and the back of the thigh
// eased with it; each ring's centre moved forward by what its half depth lost, so the front stays.
// A leg to the sole: the shoe is its last rings. Its first ring is the pelvis' half, and it is not
// written here.
export const LEG: Loft = {
  chain: [J.PELVIS, J.THIGH_R, J.SHIN_R, J.FOOT_R, J.TOE_R],
  n: [6, 10, 16],
  m: true,
  far: [0, 3, 7, 9, 13, 16, 18, 20],
  rings: [
    [0.93, 0.1, 0, 0, 0, 0, PANTS, ...SIDE_LOW],
    [0.85, 0.1, -0.00975, 0.098, 0.12375, 0.6, PANTS, ...SIDE_LOW],
    [0.79, 0.1, 0.0005, 0.097, 0.1155, 0.785, PANTS, ...SIDE_LOW],
    [0.72, 0.1, 0.004, 0.091, 0.106, 1, PANTS, ...SIDE_LOW],
    [0.6, 0.1, 0.003, 0.074, 0.087, 1.03, PANTS, ...SIDE_LOW],
    [0.55, 0.1, 0.001, 0.064, 0.075, 1.12, PANTS, ...SIDE_LOW],
    [0.52, 0.1, 0.005, 0.064, 0.078, 1.3, PANTS, ...SIDE_LOW],
    [0.49, 0.1, 0.006, 0.063, 0.078, 1.5, PANTS, ...SIDE_LOW],
    [0.455, 0.1, 0, 0.057, 0.068, 1.72, PANTS, ...SIDE_LOW],
    [0.425, 0.1, -0.005, 0.064, 0.074, 1.9, UPPER],
    [0.375, 0.1, -0.01, 0.064, 0.076, 2, UPPER],
    [0.33, 0.1, -0.011, 0.061, 0.074, 2, UPPER],
    [0.26, 0.1, -0.005, 0.051, 0.061, 2.025, UPPER],
    [0.19, 0.1, 0, 0.045, 0.054, 2.05, UPPER],
    [0.105, 0.1, 0, 0.047, 0.053, 2.3, UPPER],
    [0.085, 0.1, 0.004, 0.05, 0.055, 2.5, UPPER],
    [0.065, 0.1, 0.022, 0.054, 0.098, 3, UPPER],
    [0.045, 0.1, 0.045, 0.057, 0.132, 3, UPPER],
    [0.026, 0.1, 0.058, 0.059, 0.146, 3, SOLE],
    [0.008, 0.1, 0.058, 0.055, 0.143, 3, SOLE],
    [0, 0.1, 0.058, 0, 0, 3, SOLE],
  ],
};

/**
 * Two joints of the skin's own after the rig's, the right then the left: the upper arm without its
 * turn about itself, which the deltoid over the shoulder takes (skin() makes them). A humerus
 * turns in its socket under the shoulder's cap; the turn shows down the arm, to the elbow.
 */
export const [SWING_R, SWING_L] = [JOINTS, JOINTS + 1];

// A sleeve to the glove. Its first ring is the shoulder's, and it is not written here either.
// Shaped on the arm under it: the deltoid at the shoulder, the biceps' belly, a narrower elbow
// with its point a little behind, the forearm's muscles swelling just below it and tapering to the
// wrist. Each segment hangs on its own bone alone; only the rings around the elbow blend the arm
// and the forearm, and those around the wrist the forearm and the hand, so a bent elbow folds in
// one place and both segments stay straight.
// Muscled (the user, 2026-11-17: the elbow, the muscles, the fold): a full shoulder and a biceps
// that stands forward over a lean arm above the elbow; the elbow narrow, its point behind; the
// forearm's belly just under it, wider than it is deep, tapering to a lean wrist; the fold a little
// tighter round the joint. The forearm leaner (the user, 2026-11-17: too big for the wrist and the
// hand): 9 cm across under the elbow, 6.5 at the wrist, with no wide cuff over the glove.
export const ARM: Loft = {
  chain: [SWING_R, J.ARM_R, J.FOREARM_R, J.HAND_R],
  // More sides than the shoulder's side it hangs from (4, 8, 16) near and close: rounder (the user,
  // 2026-11-08); close, the eye's own arms included, 24 (17 until the user, 2026-11-09: fewer angles).
  n: [4, 10, 24],
  m: true,
  far: [0, 2, 5, 8, 10, 11, 13, 15],
  rings: [
    [SPLIT, 0.195, 0, 0, 0, 0, JACKET],
    // Its front no further forward than it was: 7 mm more came inside the own view's near plane
    // as he hangs from a ledge (body.view.test.ts). The fuller arm is behind, the triceps.
    [1.36, 0.2, 0.001, 0.057, 0.066, 0.38, JACKET, ...SIDE],
    [1.31, 0.2, 0, 0.056, 0.068, 0.5, JACKET, ...SIDE],
    [1.225, 0.208, 0.002, 0.047, 0.055, 1, JACKET, ...SIDE],
    // The fold (the user, 2026-11-17: the arms' folds): a ring close each side of the elbow's, so the
    // arm and the forearm blend over 4 cm and the arm breaks there, not in a curve over 9.
    [1.2, 0.211, -0.002, 0.044, 0.052, 1.2, JACKET, ...SIDE],
    [1.18, 0.214, -0.006, 0.041, 0.049, 1.5, JACKET, ...SIDE],
    [1.16, 0.218, -0.004, 0.043, 0.048, 1.8, JACKET, ...SIDE],
    [1.135, 0.222, 0, 0.045, 0.048, 2, JACKET, ...SIDE],
    [1.05, 0.222, 0, 0.037, 0.04, 2, JACKET, ...SIDE],
    [1.01, 0.222, 0, 0.033, 0.035, 2, JACKET, ...SIDE],
    // The wrist flattened into the hand (2026-12-30, WRIST_MAN): 3.3 and 3.5, then 3 and 3.1 before.
    [0.975, 0.222, 0, 0.0305, 0.0345, 2.05, GLOVE],
    [0.935, 0.222, 0, 0.027, 0.0345, 2.6, GLOVE],
    [0.885, 0.222, -0.004, 0.032, 0.046, 3, GLOVE],
    [0.84, 0.222, -0.008, 0.033, 0.05, 3, GLOVE],
    [0.795, 0.222, -0.012, 0.029, 0.042, 3, GLOVE],
    [0.772, 0.222, -0.014, 0, 0, 3, GLOVE],
  ],
  wrist: [...WRIST_MAN, WRIST_END].map(r => [...r, GLOVE]),
  shut: true,
};

/** The ring where a sleeve ends in the glove, which body.ts starts the palm on, and its sides: the close ones (the eye's body is close), and the near ones. */
export const CUFF = WRIST_MAN[WRIST_MAN.length - 1];
/** The Hunter's, the round wrist the man had. */
export const CUFF_ROUND = WRIST_ROUND[1];
export const CUFF_SIDES = ARM.n[2];
export const CUFF_NEAR = ARM.n[1];

/**
 * The rings with one more between each two, on a Catmull-Rom curve through them, for the near
 * level. None across a split (two rings at one height) or out of a limb's first ring (the trunk's
 * row), nor out of its second with `cap` (the xeno's arm, a straight cone under its deltoid);
 * the new ring takes the colour and the rules of the strip it splits. With `shut` the closing point
 * does not bend the strip before it (it swelled the wrist of the eye's own arm).
 */
export const finer = (rings: Ring[], limb: boolean, cap = false, shut = false): Ring[] => {
  const gap = (k: number) => rings[k][0] == rings[k + 1]?.[0] || (limb && !k) || (cap && k == 1);
  return rings.flatMap((b, k) => {
    const c = rings[k + 1];
    if (!c || gap(k)) {
      return [b];
    }
    const a = k && !gap(k - 1) ? rings[k - 1] : b;
    const d = rings[k + 2] && !gap(k + 1) && !(shut && !rings[k + 2][3]) ? rings[k + 2] : c;
    const mid = b.map((v, i) =>
      i < 5 ? (9 * (v + c[i]) - a[i] - d[i]) / 16 : i == 5 ? (v + c[i]) / 2 : v,
    );
    return [b, mid];
  });
};

export const LOFTS = [TRUNK, LEG, ARM];

/** A loft with its rings remade by `f`, the rest as `L`'s, or as `more` says. */
export const remake = (L: Loft, f: (r: Ring) => Ring, more: Partial<Loft> = {}): Loft => ({
  ...L,
  rings: L.rings.map(r => f([...r])),
  ...more,
});

/** The arm on the round wrist the man had until 2026-12-30: the Hunter keeps it (rounded() in pose.ts, hunter/seat.ts). */
export const ARM_ROUND: Loft = remake(
  ARM,
  ([y, x, z, rx, rz, ...rest]) => [y, x, z, ...(ARM_ROUND_ROWS[y] ?? [rx, rz]), ...rest],
  { wrist: WRIST_ROUND.map(r => [...r, GLOVE]), shut: false },
);
export const LOFTS_ROUND = [TRUNK, LEG, ARM_ROUND];
