// The xenomorph's shoulders and arms as muscle (ARM_X and TRUNK_X in skin/xeno.ts): heights on the
// man's rest arm and trunk, metres; angles round from the front, radians, outward positive.
//
// Pass 20 (the user, 2026-12-08, on the shoulder hood of pass 18: "it looks like an armour's
// pauldrons; harmonise it with the arms so it makes a single block, but show the muscle bands as
// on the model. The model is muscular"): the hood shell is gone, the shoulder is the skin's own
// deltoid, thick, on the arm's loft and the trunk's shoulder, its surface long faceted bands with
// grooves between them down to the elbow and down the forearm. Blocked out in Blender against the
// reference sculpt's 3/4 side and bust views: the upper arm about 0.4 of the chest's depth.

/**
 * How much thicker each ring of the arm is than the lean arm of 2026-12-08's reference passes:
 * [height, half spread, growth]: the deltoid over the joint, the biceps and triceps under it, the
 * forearm's muscles under the elbow (the brachioradialis' swell), each a gaussian in height.
 */
// Pass 20b (the user, 2026-12-08: "the arms are too muscular compared with the rest of the body,
// reduce"): about half way back to the lean arm, as lean as the thighs and the trunk ([1.33, 0.05,
// 0.5], [1.25, 0.05, 0.3], [1.1, 0.05, 0.35] and [1.04, 0.04, 0.15] on pass 20); the bands kept
// readable by deeper grooves (ARM_GROOVES), not bulk.
// Pass 20c (the user, 2026-12-08, on a new arm reference: "the shoulder forms a thick, muscular
// hump; then the arm is thinner, and the forearm swells again into a more muscular shape"): a big
// deltoid over the joint, the upper arm thinner than before, the elbow narrow, the forearm full in
// its upper third, narrowing to the wrist ([1.33, 0.05, 0.25], [1.25, 0.05, 0.15], [1.1, 0.05, 0.18]
// and [1.04, 0.04, 0.08] on pass 20b).
// Pass 20d (the user, 2026-12-08, on pass 20c: "too bulky, and raise the shoulder hump higher"):
// every section slimmer, the same profile ([1.335, 0.045, 0.55], [1.24, 0.04, -0.08], [1.18, 0.02,
// -0.06], [1.115, 0.04, 0.42] and [1.05, 0.04, 0.12] on pass 20c).
// Pass 20e (the user, 2026-12-08, on a bump under the shoulder of pass 20d: "remove this bump and
// increase the shoulder's size a little"): the bump was the arm's own deltoid ([1.345, 0.04, 0.35]),
// swelling again under the trunk's raised hump: gone, the hump (TRUNK_LOBES) the shoulder's only one.
// Pass 20i (the user, 2026-12-09: the shoulder set apart from the rest): a groove all round the
// arm under the shoulder's cap.
// 2026-12-10 (the user: two muscular balls at the shoulders, the arm and the shoulder one mass):
// the arm's top full under the deltoid (deltoid.ts), no groove ([1.335, 0.022, -0.16] before).
// 2026-12-09 (the user: the arms shorter and thinner, only the forearm muscular, "a muscle is not
// a straight tube"): the upper arm leaner ([1.24, 0.04, -0.14] before), the forearm's mass just
// under the elbow ([1.115, 0.04, 0.3] before) tapering into a slim wrist ([1.05, 0.04, 0.06]).
export const ARM_MASS = [
  [1.335, 0.04, 0.3],
  [1.24, 0.045, -0.26],
  [1.18, 0.02, -0.1],
  [1.125, 0.035, 0.26],
  [1.015, 0.035, -0.16],
];
/**
 * The bony knuckle of the ulna (its styloid) on the wrist's outer back, the little finger's side,
 * as ARM_LOBES: just over the cuff, faded out before it so the palm still meets its ring.
 */
export const ULNA_KNOB = [0.955, 0.012, 2.4, 0.45, 0.5];
/**
 * The muscles' lobes over the arm's rings (as LEG_LOBES): [height, half spread; angle, half
 * spread; growth]: the deltoid's cap swelling out and back over the joint, its front head, the
 * triceps' long head behind the upper arm, the forearm's extensors outside under the elbow.
 */
// Halved on pass 20b with ARM_MASS (the user, 2026-12-08: the arms too muscular; 0.25, 0.12,
// 0.12 and 0.12 before).
// Pass 20c (the user, 2026-12-08: the thick muscular hump at the shoulder, the forearm muscular):
// the deltoid's cap out and back twice as full, the triceps' long head thinner, and a bony ridge
// down the forearm's back and outside as on the reference (0.14, 0.06, 0.06 and 0.06 on pass 20b,
// no ridge), the upper arm's inside hollowed under it for the armpit.
// Pass 20d (the user, 2026-12-08, on pass 20c: "too bulky, and raise the shoulder hump higher"):
// the deltoid's cap and front head smaller, up the arm's top (0.55 at 1.34 and 0.25 on pass 20c).
// Pass 20e (the user, 2026-12-08, on a bump under the shoulder of pass 20d: "remove this bump and
// increase the shoulder's size a little"): the deltoid's cap on the arm gone with ARM_MASS's
// ([1.355, 0.045, 1.65, 1.1, 0.28] on pass 20d), the bump under the hump.
// Pass 20f (the user, 2026-12-08, on pass 20e: "better! but the armpit line must go higher: the
// arms look glued to the ribs"): the upper arm's inside hollowed higher
// and deeper ([1.27, 0.05, -1.57, 0.8, -0.18] on pass 20c).
// 2026-12-09 (the user: the forearm well drawn, an anatomical profile): the brachioradialis and
// the extensors bulging high on its outside and top under the elbow ([1.11, 0.05, 1.3, 0.7, 0.08]
// before), the flexors lower on its inside front (an S down its side), its inside flatter, a
// groove between the two masses, and the ulna's ridge behind finer (0.22 before).
export const ARM_LOBES = [
  [1.32, 0.06, -1.57, 0.8, -0.25],
  [1.35, 0.04, 0.5, 0.6, 0.15],
  [1.25, 0.05, 2.7, 0.6, 0.02],
  [1.125, 0.035, 1.0, 0.65, 0.3],
  [1.07, 0.04, -0.6, 0.5, 0.12],
  [1.07, 0.07, -1.9, 0.45, -0.14],
  [1.085, 0.06, 0.2, 0.12, -0.1],
  [1.07, 0.08, 2.3, 0.22, 0.12],
  ULNA_KNOB,
];
/**
 * The bands along the arm (the user prefers angular, faceted shapes to round ones): how many round
 * it, each a flat facet with a groove at its edge sunk by the share of the radius at a height
 * ([height, half spread, depth]): down the shoulder and the upper arm, and down the forearm. Only
 * near and close (16 sides or more): far keeps the plain mass.
 */
export const ARM_BANDS = 8;
// Pass 20b (the coordinator, 2026-12-08: the bands barely read at the bust cameras): deeper, the
// crest sharper ([1.29, 0.11, 0.2], [1.08, 0.08, 0.17] and a crest of 0.5 before).
// Deeper again on the leaner arm of pass 20b (the user, 2026-12-08: arms too muscular, reduce;
// [1.3, 0.12, 0.3] and [1.08, 0.08, 0.24] on the thicker arm).
// The forearm's bands run on down into the wrist (the user, 2026-12-15: the wrists read as balls),
// then on along the back of the hand as its tendons (glove.ts).
export const ARM_GROOVES = [
  [1.3, 0.12, 0.36],
  [1.08, 0.08, 0.3],
  [0.965, 0.025, 0.14],
];
/**
 * The xenomorph's wrist, near and close, under its forearm's last ring (lofts.ts takes them for the
 * man's round [0.95, 0.035, 0.036] ring and CUFF; the user, 2026-12-15: "les poignets du xeno
 * ressemblent à des boules"): [height, centre across, centre ahead, half depth (x, the back of the
 * hand's way), half width (z, the thumb's way), bone]. Tapered from the forearm and flattened, wider
 * than deep as a wrist's bones are (WRIST_FLAT at the cuff, 1.59), where the palm starts (glove.ts).
 */
export const WRIST_X = [
  [0.95, 0.222, 0, 0.0165, 0.0245, 2.6],
  [0.925, 0.222, 0, 0.016, 0.0255, 3],
];
/** The cuff's width over its depth (WRIST_X's last ring), at least 1.3: no round ball. */
export const WRIST_FLAT = WRIST_X[1][4] / WRIST_X[1][3];
/** How far each band's crest (its middle) stands out, as a share of the groove's depth: a ridge, angular. */
export const ARM_CREST = 0.6;
/**
 * The trunk's lobes (TRUNK_X), as ARM_LOBES, the angle round both sides: the deltoid's cap over
 * the shoulder's point (the arm's side of the trunk's shoulder rings), and the trapezius rising
 * from the shoulder to the neck behind, so the bust reads as a muscular body.
 */
// Pass 20b (the coordinator, 2026-12-08: the trapezius thick up toward the skull): one more lobe
// up the back of the neck.
// The deltoid's cap at its pass-20 size or less (the user, 2026-12-08: the arms too muscular;
// 0.16 on pass 20). A hump again on pass 20c (the user, 2026-12-08: "the shoulder forms a thick,
// muscular hump"; 0.1 on pass 20b).
// Pass 20d (the user, 2026-12-08, on pass 20c: "too bulky, and raise the shoulder hump higher"):
// the hump's peak up near the neck's base, narrower round ([1.42, 0.055, 1.57, 0.65, 0.38] on
// pass 20c).
// Pass 20e (the user, 2026-12-08, on a bump under the shoulder of pass 20d: "remove this bump and
// increase the shoulder's size a little"): the hump about 15% larger, as high
// ([1.47, 0.045, 1.57, 0.45, 0.22] on pass 20d).
// Pass 20i (the user, 2026-12-09: the shoulder a rounded mass of muscle bands, set apart from the
// rest; this game's own design): the cap rounder, wider round, and a groove at its front and its
// back, sunk between it and the chest and the back ([1.47, 0.05, 1.57, 0.5, 0.28] alone before).
// 2026-12-10 (the user: the shoulders a flat horizontal shelf; "two muscular balls where the arm
// meets the trunk"): the cap is a ball of its own (deltoidOf() in xeno/deltoid.ts), none on the
// trunk's rings ([1.44, 0.05, 1.57, 0.42, 0.3] before); the grooves
// in front of it and behind it up round the ball (at 1.43 before); the armpits' hollow at the sides
// (TRUNK_PIT before); and the trapezius' foot wider round the neck's sides.
export const TRUNK_LOBES = [
  [1.46, 0.05, 1.0, 0.2, -0.12],
  [1.46, 0.05, 2.15, 0.2, -0.12],
  [1.32, 0.07, 1.57, 0.55, -0.32],
  [1.555, 0.025, 1.57, 0.6, 0.55],
  [1.53, 0.035, 2.3, 0.7, 0.35],
  [1.555, 0.03, 2.1, 0.7, 0.45],
  [1.6, 0.03, 2.3, 0.6, 0.3],
  // The lower cage in at the flanks (2026-12-10, the user: it stood out at the sides): the ribs
  // hug this skin (xeno/hug.ts), so the cage tapers in toward the waist under the chest as a
  // human ribcage does, its front (the margin's V, the abs) and its middle kept.
  // Narrower again (2026-12-10, the user: the cage's bottom narrower than [1.2, 0.06, 1.57, 0.6,
  // -0.28]): a deeper lobe there changed nothing seen from the front, its 0.6 round leaving the
  // ribs' front quarter (about 1 radian round), which then drew the outline, as wide; now a
  // radian round and on the cage's lowest rows (1.20 to 1.26 m at the flank), 2 to 3 cm a side.
  [1.22, 0.05, 1.57, 1.0, -0.35],
  // The cage's rows just under the pecs given back most of that (2026-12-10, the user: the ribs
  // under the pecs carry the pecs' breadth down, the taper kept from 1.24 m down); wider again
  // (2026-12-10, the user picked the sweep's widest; 0.07 before): about 0.5 cm a side at 1.28 to
  // 1.30 m.
  [1.275, 0.025, 1.57, 0.6, 0.16],
];
// The trunk's narrowing under the arms round the armpits (pass 20c, the user 2026-12-08: "redo the
// armpits, which now look completely welded to the ribs. It needs air"; pass 20f: "the armpit line
// must go higher"; TRUNK_PIT, [1.32, 0.07, 0.3], a share of the whole ring) is a lobe of
// TRUNK_LOBES at the sides since 2026-12-10: narrowing the whole ring narrowed the chest's front
// under the shoulders too, and the shoulders' rings stood out over it as a shelf.
/**
 * Which of the trunk's skin goes out with the xenomorph's shoulder joints (XENO_SHOULDER in
 * rig.ts; retarget() in skin/pose.ts), on the man's rest mesh: from half width x0 (none) to x1
 * (all), from height y0 up: the arms' openings and the shoulders' tops, not the ribs under them.
 */
// The user, 2026-12-08 ("the arms are sunk too far into the body"), chose the arms shifted out
// with the skin fixed: the chest's skin round the openings left behind drew a web to the arms.
export const SHOULDER_OUT = [0.07, 0.13, 1.4];
/**
 * The xenomorph's arm's root on the man's rest mesh, where the trunk's ring at the split makes the
 * inside of the arm's opening (shape/lofts.ts): its centre's half width, and its half width and
 * half depth there, metres.
 */
// The user, 2026-12-08, chose the real fix for "the arms look glued to the ribs": that ring was the
// trunk's whole side, from the chest's front to its back, and the arm's first strip drew a web
// from it to the arm (a funnel, its front and back faces under the hump).
// Wider on 2026-12-10, the deltoid's seat over it ([0.185, 0.04, 0.06] before).
export const ARM_ROOT = [0.195, 0.05, 0.07];
/**
 * The arm's opening on the skins that have the deltoid's ball (all but the eye's own, which keeps
 * ARM_ROOT): a small hole under the ball, round the joint, on the man's rest mesh: [its middle's
 * half width, its height, its half width, its half depth], metres.
 */
// 2026-12-13 (the user: "remove the black bars under its armpits"): ARM_ROOT's opening sagged under
// the flank once the shoulders came down (STAND_* poses), its front and back corners 4 cm in on the
// chest, and the arm's first strip ran from there to the arm below the ball, a bar. The trunk's
// side now goes on up into the ball, the arm's top closes in under it (ARM_CAP), and they meet here.
export const ARM_HOLE = [0.19, 1.45, 0.025, 0.03];
/** Its front and back ends, round the trunk from the middle of the chest and of the back, in turns of 360. */
export const ARM_HOLE_END = 40;
/**
 * The arm's own ring over its first (1.36 m), inside the ball: a ring of ARM_X (height, middle's
 * half width and depth, half width, half depth, joints). The arm rises to it as a straight cone, so
 * the shoulder and the arm stay one mass: lower or thinner, the arm's top was a second ball.
 */
export const ARM_CAP = [1.44, 0.194, 0, 0.042, 0.056, 0.2];
// The shoulder's own bands (pass 20i, the user 2026-12-09: the shoulder "forme sphérique avec des
// bandes musclées", a rounded shape of muscle bands, this game's own layout; SHOULDER_BANDS 9 and
// SHOULDER_GROOVE [1.44, 0.05, 1.57, 0.45, 0.18], the trunk's rings faceted over the cap) are the
// deltoid's own since 2026-12-10 (DELTOID_BANDS in xeno/data/deltoid.ts), on its ball.

/**
 * The man's armpit (issue #753): the trunk's side under the arm's opening, its floor (the trunk's
 * own side vertices at the split, which the arm's first strip ends on) and the rows under it.
 * Wholly on the chest, a raised arm (the yumi's full draw) rose 20 cm over them and turned that
 * strip inside out: a flat dark sheet under the arm. The share of the arm's swing they take, how
 * far out of the trunk's middle it starts and the width it grows over (m), the half depth it fades
 * to nothing at (m), and how far under the split and over it it reaches (m). Weights only: the body
 * at rest is unchanged. The ninja's skins alone (body()'s `pit`): on the marine's, the plates cut
 * along the armhole under his bells moved with it and opened cuts (the user, 2026-12-11).
 */
export const PIT_FLOOR = { share: 1, from: 0.12, grow: 0.06, depth: 0.2, drop: 0.08, over: 0.02 };
