// The xeno's skin lofts (ROLE.XENO): the man's lofts as they were before his body was
// reworked, and its own made from them (TRUNK_X, LEG_X, ARM_X), with its head's and pelvis' numbers.
import { TAU } from '../../shared/physics';
import {
  HEAD_SHRINK,
  LEG_FAR,
  LEG_LOBES,
  LEG_SECTIONS,
  PELVIS_CREASES,
  HIP_SIDES,
  PELVIS_TOP,
  TRUNK_ABS,
  TRUNK_PELVIS,
} from './data/pose';
import {
  ARM_BANDS,
  ARM_CREST,
  ARM_GROOVES,
  ARM_LOBES,
  ARM_CAP,
  ARM_MASS,
  TRUNK_LOBES,
} from './data/arm';
import { ARM, LEG, SIDE, SIDE_LOW, SPLIT, TRUNK, remake } from './lofts';
import type { Loft } from './lofts';
import { JACKET, TRIM, PANTS, FLESH, UPPER, SOLE, GLOVE, BELT, clamp } from './head';

// The lofts the xeno was shaped on: the man's as they were before his body was reworked (the
// user, 2026-11-17 and 18: muscled legs and arms, a waist). Its own shape is a scale of these
// (TRUNK_X, LEG_X, ARM_X), tuned on them, so they stay as they were.
export const TRUNK_0: Loft = {
  ...TRUNK,
  rings: [
    [0.93, 0, 0.013, 0.178, 0.111, 0, PANTS],
    [0.99, 0, 0.015, 0.176, 0.111, 0.25, BELT],
    [1.03, 0, 0.011, 0.165, 0.12, 0.5, JACKET, ...SIDE],
    [1.075, 0, 0.012, 0.159, 0.12, 0.75, JACKET, ...SIDE],
    [1.12, 0, 0.012, 0.156, 0.121, 1, JACKET, ...SIDE],
    [1.25, 0, 0.011, 0.158, 0.127, 1.73, JACKET, ...SIDE],
    [1.3, 0, 0.014, 0.162, 0.131, 1.85, JACKET, ...SIDE],
    [1.37, 0, 0.015, 0.166, 0.137, 1.97, JACKET, ...SIDE],
    [1.41, 0, 0.007, 0.172, 0.138, 2, JACKET, ...SIDE],
    [1.41, 0, 0.007, 0.249, 0.138, 2, JACKET],
    [1.445, 0, -0.003, 0.238, 0.135, 2, JACKET],
    [1.475, 0, -0.0085, 0.223, 0.1265, 2.03, JACKET],
    [1.495, 0, -0.0115, 0.205, 0.1165, 2.07, JACKET],
    [1.512, 0, -0.011, 0.173, 0.103, 2.1, JACKET],
    [1.532, 0, -0.01, 0.12, 0.085, 2.25, TRIM],
    [1.555, 0, 0, 0.068, 0.066, 2.6, FLESH],
  ],
};
export const LEG_0: Loft = {
  ...LEG,
  far: [0, 3, 8, 11, 15, 18, 20, 22],
  rings: [
    [0.93, 0.1, 0, 0, 0, 0, PANTS, ...SIDE_LOW],
    [0.85, 0.1, 0.006, 0.087, 0.103, 0.6, PANTS, ...SIDE_LOW],
    [0.79, 0.1, 0.002, 0.079, 0.093, 0.785, PANTS, ...SIDE_LOW],
    [0.72, 0.1, -0.002, 0.074, 0.084, 1, PANTS, ...SIDE_LOW],
    [0.66, 0.1, -0.002, 0.072, 0.086, 1.088, PANTS, ...SIDE_LOW],
    [0.6, 0.1, -0.003, 0.072, 0.088, 1.176, PANTS, ...SIDE_LOW],
    [0.55, 0.1, -0.003, 0.081, 0.081, 1.25, PANTS, ...SIDE_LOW],
    [0.52, 0.1, -0.004, 0.083, 0.082, 1.375, PANTS, ...SIDE_LOW],
    [0.49, 0.1, -0.004, 0.083, 0.082, 1.5, PANTS, ...SIDE_LOW],
    [0.455, 0.1, -0.001, 0.08, 0.079, 1.65, PANTS, ...SIDE_LOW],
    [0.425, 0.1, 0.002, 0.082, 0.08, 1.779, UPPER],
    [0.415, 0.1, 0.003, 0.079, 0.078, 1.811, UPPER],
    [0.375, 0.1, 0.007, 0.064, 0.068, 1.9, UPPER],
    [0.33, 0.1, 0.012, 0.057, 0.062, 2, UPPER],
    [0.26, 0.1, 0.008, 0.05, 0.058, 2.025, UPPER],
    [0.19, 0.1, 0.003, 0.054, 0.066, 2.05, UPPER],
    [0.105, 0.1, 0, 0.048, 0.05, 2.3, UPPER],
    [0.085, 0.1, 0.003, 0.048, 0.047, 2.5, UPPER],
    [0.065, 0.1, 0.02, 0.054, 0.108, 3, UPPER],
    [0.045, 0.1, 0.039, 0.057, 0.146, 3, UPPER],
    [0.026, 0.1, 0.059, 0.057, 0.164, 3, SOLE],
    [0.008, 0.1, 0.062, 0.037, 0.152, 3, SOLE],
    [0, 0.1, 0.062, 0, 0, 3, SOLE],
  ],
};
export const ARM_0: Loft = {
  ...ARM,
  // Its own wrist (WRIST_X), its closing point as it was.
  wrist: undefined,
  shut: false,
  far: [0, 2, 4, 7, 9, 10, 12, 14],
  rings: [
    [SPLIT, 0.195, 0, 0, 0, 0, JACKET],
    [1.36, 0.2, 0.004, 0.054, 0.063, 0.38, JACKET, ...SIDE],
    [1.31, 0.2, 0.006, 0.053, 0.061, 0.5, JACKET, ...SIDE],
    [1.225, 0.208, -0.002, 0.055, 0.063, 1.12, JACKET, ...SIDE],
    [1.18, 0.214, 0.003, 0.052, 0.062, 1.5, JACKET, ...SIDE],
    [1.135, 0.222, -0.002, 0.049, 0.056, 1.9, JACKET, ...SIDE],
    [1.09, 0.222, -0.001, 0.05, 0.058, 2, JACKET, ...SIDE],
    [1.05, 0.222, -0.001, 0.044, 0.055, 2, JACKET, ...SIDE],
    [1.01, 0.222, 0, 0.04, 0.049, 2, JACKET, ...SIDE],
    [0.975, 0.222, 0, 0.043, 0.048, 2.05, GLOVE],
    [0.935, 0.222, 0, 0.038, 0.04, 2.6, GLOVE],
    [0.885, 0.222, -0.004, 0.032, 0.046, 3, GLOVE],
    [0.84, 0.222, -0.008, 0.033, 0.05, 3, GLOVE],
    [0.795, 0.222, -0.012, 0.029, 0.042, 3, GLOVE],
    [0.772, 0.222, -0.014, 0, 0, 3, GLOVE],
  ],
};
/**
 * The growth of a loft's radius by muscles' `lobes` ([height, half spread; angle, half spread;
 * growth] each, LEG_LOBES) at height `at`, `q` radians round; `both` sides of a trunk alike.
 */
export const lobed = (lobes: number[][], at: number, q: number, both = false): number =>
  lobes.reduce((k, [h, hw, a, aw, m]) => {
    const d = ((((q - a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
    const e = both
      ? Math.min(Math.abs(d), Math.abs(((((q + a + Math.PI) % TAU) + TAU) % TAU) - Math.PI))
      : d;
    return k + m * Math.exp(-(((at - h) / hw) ** 2) - (e / aw) ** 2);
  }, 1);
/**
 * Muscle bands (pass 20, the user 2026-12-08: the reference's long muscle bands, angular): on a
 * ring of `n` sides, `count` flat facets round it, a groove sunk at each one's edge and its crest
 * raised by ARM_CREST of that, as deep as `grooves` ([height, half spread, depth]) say at `at`;
 * none on a ring of too few sides (far).
 */
const banded = (count: number, grooves: number[][], at: number, q: number, n: number) =>
  facet(
    count,
    q,
    n,
    grooves.reduce((t, [h, w, m]) => t + m * Math.exp(-(((at - h) / w) ** 2)), 0),
  );
/** The facets of banded() on a ring of `n` sides, their grooves `d` of its radius deep. */
const facet = (count: number, q: number, n: number, d: number) => {
  if (n < 2 * count) {
    return 1;
  }
  const f = ((q * count) / TAU) % 1;
  // Close, the two points between on the flat facets.
  const off = Math.min(f, 1 - f);
  return off < 1e-3 ? 1 - d : Math.abs(off - 0.5) < 1e-3 ? 1 + ARM_CREST * d : 1;
};
// The xeno (ROLE.XENO, the user 2026-11-15): the runner's lofts made gaunt, on the same joints,
// so the gait and the skinning are the man's. A narrow waist under banded ribs, thin limbs with
// straight shins (a curve down them read as a bowed leg) over a long narrow foot, the neck closed
// under a skull of its own (CREST).
/**
 * Two more rings round the belly, between the man's at 1.12 and 1.25, for the abs (TRUNK_ABS,
 * 2026-12-10): a third and two thirds of the way. Not drawn far.
 */
const BELLY = [1 / 3, 2 / 3].map(t =>
  TRUNK_0.rings[4].map((v, j) => (j < 6 ? v + (TRUNK_0.rings[5][j] - v) * t : v)),
);
/**
 * Three more round the front of the pelvis, between the man's at 0.93, 0.99 and 1.03, for its
 * hollow, the hip bones and the creases (TRUNK_PELVIS, 2026-12-12), and one under them. Not drawn
 * far.
 */
const PELVIS = [
  [0, 1 / 3],
  [0, 2 / 3],
  [1, 1 / 2],
].map(([k, t]) =>
  TRUNK_0.rings[k].map((v, j) => (j < 6 ? v + (TRUNK_0.rings[k + 1][j] - v) * t : v)),
);
/**
 * The grooves `lines` ([top height, angle; bottom height, angle; half width, depth], both sides)
 * on a trunk at height `at`, `q` radians round: each sinks the radius by its depth, fading as a
 * bell with the distance off its segment (a centimetre of height counts as 0.1 radian).
 */
const creased = (lines: number[][], at: number, q: number): number => {
  const a = Math.abs(((((q + Math.PI) % TAU) + TAU) % TAU) - Math.PI);
  return lines.reduce((k, [h0, a0, h1, a1, w, m]) => {
    const [dx, dy] = [a1 - a0, (h1 - h0) * 10];
    const t = Math.min(Math.max(((a - a0) * dx + (at - h0) * 10 * dy) / (dx * dx + dy * dy), 0), 1);
    const d = Math.hypot(a - a0 - dx * t, (at - h0) * 10 - dy * t);
    return k + m * Math.exp(-((d / w) ** 2));
  }, 0);
};
/** How much of the pelvis' shaping holds at height `at`: all under PELVIS_TOP - 0.03, none over it. */
const pelvisFade = (at: number) => {
  const t = Math.min(Math.max((PELVIS_TOP - at) / 0.03, 0), 1);
  return t * t * (3 - 2 * t);
};
export const TRUNK_X = remake(
  {
    ...TRUNK_0,
    rings: [
      // Its bottom rounded in under the last, between the thighs' tops: no lip over them.
      TRUNK_0.rings[0].map((v, j) =>
        j == 0 ? v - 0.03 : j == 3 ? v * 0.65 : j == 4 ? v * 0.8 : v,
      ),
      TRUNK_0.rings[0],
      PELVIS[0],
      PELVIS[1],
      TRUNK_0.rings[1],
      PELVIS[2],
      ...TRUNK_0.rings.slice(2, 5),
      ...BELLY,
      ...TRUNK_0.rings.slice(5),
    ],
  },
  r => {
    const at = r[0];
    // One smooth scale by height (the user, 2026-11-15: harmonious shoulders): a starved waist
    // widening to the chest and the shoulders, then in to the neck. The torso's ring and the
    // shoulders' at the armpits' height take the same, and no ring under the neck is cut in alone:
    // steps there drew a line across the chest and a crease down each shoulder.
    const e = (a: number, b: number) => {
      const t = Math.min(Math.max((at - a) / (b - a), 0), 1);
      return t * t * (3 - 2 * t);
    };
    const [up, neck] = [e(1.1, 1.38), e(1.49, 1.56)];
    // Wide hips and a full rear under the starved waist (the user, 2026-11-15): wider and deeper
    // round the pelvis, the depth thrown back.
    const hip = Math.exp(-(((at - 0.95) / 0.09) ** 2));
    // Its shoulders narrower, the arm's start with them (the user, 2026-11-16: skeletal); narrower
    // again on the coordinator's third pass (2026-12-08: about 1.3 times the chest; 0.1 before).
    // Less on 2026-12-10 (0.15 before): with the armpits' hollow (TRUNK_PIT) it left the chest under
    // the shoulders a column 16 cm wide, and the shoulders' rings a shelf standing out over it.
    const sh = Math.exp(-(((at - 1.36) / 0.07) ** 2));
    // A bony girdle round the top of the pelvis (the user, 2026-11-17: a shape that carries the
    // hips' tubes, hips() in xeno.ts, clear of the thighs): a ledge over the top of the legs.
    // Its crests flare out at the sides at a sharp angle (the user, 2026-11-17: aggressive, angled
    // upward): widening slowly up from the legs to their point, cut in sharply over it.
    const girdle = Math.exp(-(((at - 1.03) / (at < 1.03 ? 0.07 : 0.02)) ** 2));
    // Gaunt after a reference sculpt (the user, 2026-12-08: everything thin and bony, no bulk): a
    // narrower chest, the hips' fullness mostly gone, and the waist starved between the cage and
    // the pelvis, its belly sunk back toward the spine (narrower again on 2026-12-08's fourth pass:
    // the chest tapering into it, no square; 0.14 before).
    const waist = Math.exp(-(((at - 1.15) / 0.07) ** 2));
    // The armpits hollow, the arms clear of the ribs (pass 20c, data/arm.ts): at the sides only
    // since 2026-12-10, a lobe of TRUNK_LOBES (narrowing the whole ring narrowed the chest too).
    // The chest wider round the cage's middle (pass 20i, the user 2026-12-09: "élargir la cage
    // thoracique aussi"), under the armpits' hollow.
    // Nearly thrice that, a little higher and deeper (the user, 2026-12-09: "the ribcage must be wider";
    // CAGE in xeno/data/body.ts; 0.1 about 1.23 over 0.07, no depth, before).
    const barrel = Math.exp(-(((at - 1.24) / 0.08) ** 2));
    const chest = 0.28 * barrel;
    // The shoulders' tops in toward the neck (2026-12-10, the user: no shelf, two balls): the
    // trapezius sloping under the deltoids (deltoidOf() in xeno/deltoid.ts), which stand out of it.
    const slope = Math.exp(-(((at - 1.47) / 0.04) ** 2));
    r[3] *=
      0.68 +
      0.2 * up -
      0.18 * neck +
      0.12 * hip -
      0.06 * sh +
      0.12 * girdle ** 2.2 -
      0.18 * waist +
      chest -
      0.2 * slope;
    // The pectorals a little flatter (the user, 2026-12-09: "reduce the pectorals a little"), and
    // flatter again (the user, 2026-12-10: reduce the pectorals; 0.07 before).
    const pecs = Math.exp(-(((at - 1.36) / 0.06) ** 2));
    r[4] *=
      0.8 +
      0.18 * up -
      0.15 * neck +
      0.1 * hip +
      0.1 * girdle -
      0.2 * waist +
      0.1 * barrel -
      0.13 * pecs;
    r[2] += 0.012 * waist - 0.008 * hip;
    // One chitin up to the skull: a lighter neck drew a collar's line round it, and the ribs are
    // xeno.ts's (painted strips under them read as a belt).
    return [...r.slice(0, 6), JACKET];
  },
  // More sides near and close: the shoulders' outline round, not in facets (14 near and 28 close
  // still drew their corners).
  {
    // The man's far rings, past the pelvis' four (PELVIS and the bottom's) and the belly's two, and
    // the neck's first.
    far: [
      ...TRUNK_0.far.map(i => i + 1 + (i < 2 ? i * 2 : 3) + (i > 4 ? BELLY.length : 0)),
      17 + PELVIS.length + BELLY.length,
    ],
    n: [8, 18, 36],
    // The trapezius and the armpits (pass 20, 2026-12-08; data/arm.ts), and light abs under the
    // ribs' carapace (2026-12-10, TRUNK_ABS).
    // The front of the pelvis under them (2026-12-12, TRUNK_PELVIS and PELVIS_CREASES).
    bulge: (at, q) =>
      lobed(TRUNK_LOBES, at, q, true) +
      lobed(TRUNK_ABS, at, q, true) +
      lobed(HIP_SIDES, at, q, true) -
      2 +
      pelvisFade(at) * (lobed(TRUNK_PELVIS, at, q, true) - 1 + creased(PELVIS_CREASES, at, q)),
  },
);
// The neck runs on up into the skull, where its top is hidden: no flat ring under the jaw.
// A long neck under the head carried high (xeno.ts: HEAD_UP), running up into it.
TRUNK_X.rings.push(
  // A muscled neck (the user, 2026-11-15). Thicker and its top forward into the throat, under
  // the jaw carried ahead (2026-12-08, the user: the neck far too long; the reference's is short,
  // thick and corded): 0.052, 0.049 and 0.044 wide, its middle 0.008, 0.012 and 0.014 back before.
  [1.6, 0, 0.004, 0.064, 0.058, 2.75, TRIM],
  [1.655, 0, -0.008, 0.062, 0.062, 2.9, TRIM],
  [1.715, 0, -0.03, 0.056, 0.058, 3, TRIM],
  [1.745, 0, -0.04, 0, 0, 3, TRIM],
);
// The leg ends at the ankle, closed: its foot is xeno.ts's metatarsal(), longer than the rig's.
export const LEG_X: Loft = {
  ...LEG_0,
  rings: [
    // Its top runs on up inside the pelvis (2026-12-12, the user: the thighs' tops read as flat
    // slabs; its dome at 0.93 stood out of the trunk's bottom): the thigh passes into the trunk's
    // skin along the groin's crease, hung on the pelvis as the trunk's bottom is.
    // Fuller and higher (2026-12-12, the user: the thigh up toward the hip; 0.96 m, 0.048 and
    // 0.085 before, its dome at 1.0 m).
    [1.03, 0.1, 0, 0, 0, 0, PANTS],
    [0.975, 0.096, 0.003, 0.056, 0.093, 0, PANTS],
    // Its sections (LEG_SECTIONS). Its knee bends over the 12 cm the sections blend the thigh into
    // the shin (8 cm until the eighth pass: a hard crease, the knee a block).
    ...LEG_SECTIONS.map(r => [...r, PANTS]),
    // Its end hidden in the ankle's arch (ankleOf() in xeno/ankle.ts), which goes on from its last
    // section: a ring on as straight, so the last section's normals are the leg's, not a dome's,
    // and no line shows where the arch takes over, then a dome.
    [0.143, 0.1, -0.015, 0.024, 0.031, 2, PANTS],
    [0.125, 0.1, -0.015, 0, 0, 2, PANTS],
  ],
  far: LEG_FAR,
  // More sides near and close for its muscles' lobes and grooves (12 and 22 before the ninth pass).
  n: [6, 16, 32],
  bulge: (at, q) => lobed(LEG_LOBES, at, q),
};
// Real shoulders (the user, 2026-11-15: no angle there): the deltoid's cap near the man's, round
// over the joint, then the arm thinning under it down to the wrist.
export const ARM_X = remake(
  ARM_0,
  r => {
    const at = r[0];
    const g = (c: number, w: number) => Math.exp(-(((at - c) / w) ** 2));
    // Full where it meets the shoulder, easing down to a lean bone (the user, 2026-11-16: the top of
    // the arm too thick, skeletal, an insect's; over 7 cm it left an edge down its side).
    const t = Math.min(Math.max((at - 1.2) / 0.17, 0), 1);
    const top = t * t * (3 - 2 * t);
    // Its skeleton showing through (the user, 2026-11-16: as a human skeleton's, no pieces laid on
    // it): the top as thick as the shoulder it hangs from (a thinner one left a slanting facet
    // there), then a lean shaft down to the elbow's knobs, wide across with its point behind, a
    // thin forearm and the wrist's knobs. The sides are the man's, so the first strip fans from the
    // shoulder's side evenly.
    // A lean biceps and forearm under it (the user, 2026-11-16: too thin, out of balance), each
    // swelling a little in its middle, the joints' knobs between.
    // Leaner again after a reference sculpt (the user, 2026-12-08: long thin arms): half the swell.
    // The upper arm's swell a third of that and the forearm's under the elbow (the user, 2026-12-09:
    // only the forearm muscular; 0.08 about 1.245 and 0.07 about 1.06 before).
    const meat = 0.03 * g(1.245, 0.05) * (1 - top) + 0.05 * g(1.12, 0.045);
    // Thinner, the wrist fine (the user, 2026-12-09: "the arms thinner, refine the wrists"; 0.58
    // and 0.6, the wrist's knobs 0.1 and 0.06 out, before).
    r[3] *= 0.52 + 0.3 * top + meat + 0.18 * g(1.175, 0.028) - 0.06 * g(0.955, 0.03);
    r[4] *= 0.54 + 0.3 * top + meat + 0.13 * g(1.17, 0.028) - 0.08 * g(0.955, 0.03);
    r[2] -= 0.005 * g(1.165, 0.025);
    // The wrist slim into the hand, no cuff round it (the user, 2026-12-09: refine the wrists).
    const wrist = 1 - 0.12 * g(0.95, 0.05);
    r[3] *= wrist;
    r[4] *= wrist;
    // Muscular (pass 20, the user 2026-12-08: "the model is muscular"): the deltoid, the upper arm
    // and the forearm thicker (ARM_MASS).
    const mass = ARM_MASS.reduce((k, [h, w, m]) => k + m * g(h, w), 1);
    r[3] *= mass;
    r[4] *= mass;
    // Its top drawn in with the narrower shoulder (TRUNK_X): out where it was, it stood past the
    // shoulder's side, an edge down it.
    // In further (the coordinator's third pass, 2026-12-08: the shoulders about 1.3 times the
    // chest's width; 0.02 before).
    r[1] -= 0.012 * g(1.36, 0.09);
    return [...r.slice(0, 6), r[0] < 0.98 ? GLOVE : JACKET];
  },
  {
    // Sides for its bands near and close (10 and 24 before pass 20).
    n: [4, 16, 32],
    // The man's, and the cap's ring.
    far: [0, ...ARM_0.far.map(i => i + 1)],
    bulge: (at, q, n = 0) => lobed(ARM_LOBES, at, q) * banded(ARM_BANDS, ARM_GROOVES, at, q, n),
  },
);
// The arm's top closing in under the deltoid's ball, toward the hole it starts from (ARM_HOLE).
ARM_X.rings.splice(1, 0, [...ARM_CAP, JACKET]);
/**
 * The exponent of the xeno's dome's sections (dome.ts) and of its face's (head.ts), 2 an
 * ellipse: over it, a flatter top and fuller corners (the user, 2026-11-24: flatten the top a
 * little, no egg). 2026-12-08, the user: head reshaped after a reference sculpt; the dome is a
 * rigid piece of its own (dome() in xeno/dome.ts), no longer a loft of the skin.
 */
export const CREST_E = 2.5;
/**
 * How much larger its head is than it was drawn (the user, 2026-11-16: a bigger head, 2026-11-24:
 * a little bigger still; 2026-12-08, 15% bigger: too small for the body), about the head joint: the
 * face's and the dome's pieces (grow() in xeno/head.ts). 10% bigger again with the short neck
 * (2026-12-08, the user: the neck far too long; the reference stands about 2.3 dome lengths
 * tall, ours 2.6; 1.38 before). Smaller (the user, 2026-12-09: head 0.365 H to match
 * the reference proportions; 1.52 before, HEAD_SHRINK in data/pose.ts).
 */
export const HEAD_K = 1.52 * HEAD_SHRINK;
/** And how much narrower (the user, 2026-11-16: less round, the sides in), across it alone. */
// Narrower again (the user, 2026-11-24: a narrower head, as the reference seen from the front).
export const HEAD_X = 0.78;

/**
 * The xeno's armpit blend, the trunk's skin shared with the arm: [where the arm's side starts
 * across, metres; how fast it falls off toward the front, per metre of depth; toward the back; how
 * wide the blend is]. The human's is [0.19, 1.2, 1.2, 0.13]. Wider (the user, 2026-11-15: a fold in
 * front of the armpit as its arms reach forward), round its narrower shoulders. Then cut off at the
 * front (the user, 2026-12-10: the chest's skin, half the arm's, stretched from the pec's side to
 * the front of the arm as a dark bar; 0.6 before, as at the back): the arms hang back (#728) and the
 * shoulders sit lower (#733) now, and the run's and crawl's reach brought no fold back.
 */
export const PIT_X = [0.175, 6, 0.6, 0.22];

/** How high the xeno's hip bones rise at their outer ends, metres. */
export const WING = 0.05;
/** How deep the front of its pelvis is sunk in at the middle, metres. */
export const BOWL = 0.05;
/**
 * How far its trunk's skin is moved up and back at (x, y, z) round the pelvis. Its hip bones rise at
 * the sides (the user, 2026-11-17: the hips go up): the girdle lifted the further out it is, a wing
 * each side over the waist. Its pelvis is open in front as a skeleton's (the same day: a hollow in
 * the middle, between the hip bones): the front sunk in toward the middle, under the belly.
 */
export const girdled = (x: number, y: number, z: number): [wing: number, bowl: number] => {
  const ax = Math.abs(x);
  return [
    WING * clamp((ax - 0.07) / 0.085) ** 3 * Math.exp(-(((y - 1.01) / 0.045) ** 2)),
    z < 0 ? BOWL * (1 - clamp(ax / 0.11)) ** 1.5 * Math.exp(-(((y - 0.99) / 0.05) ** 2)) : 0,
  ];
};
