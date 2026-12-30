// The marine's gloves in his own eyes as numbers (fitted.ts, finger()'s `fit`), after the user,
// 2026-12-30: "améliorer les poings du marine en 1st person, on voit des boules quand il a le
// pistolet": each finger's bones swelled between pinched joints, a string of balls. Metres, or
// against the finger's half thickness.

/**
 * A fitted finger's thickness against FINGER_R, root to tip, nearly even: the first bone, the first
 * bend's two ends, the glove's edge, past it, the second bend's two ends, the last bone, the tip's pad
 * and its end.
 */
export const FIT = {
  root: 0.96,
  bend1: [0.96, 0.94],
  edge: 0.94,
  bare: 0.935,
  bend2: [0.93, 0.91],
  last: 0.9,
  pad: 0.83,
  tip: 0.6,
};
/** How much of the finger's half thickness a straight finger and what a full grip's bend adds press out of the inside of a joint: the back and sides keep their line. */
export const FIT_PRESS = [0.22, 0.14];
/** How square a fitted finger's back is across (the power of its ring's cosines, 1 a round one): in its glove, bare. */
export const FIT_SQUARE = 0.62;
export const FIT_SQUARE_BARE = 0.85;
/** The first of a finger's rings that is square: those before it meet the webs and the weld, round. */
export const FIT_FROM = 5;
/**
 * The padded panels on a finger's back: from and to where along it (its rings, with fractions), how far
 * they stand out, the share of that at their edge, and where round it they run (the ring's sides, of
 * FINGER_SIDES: 2.5 the middle of the back).
 */
export const PANELS = [
  [2.6, 4.3],
  [8.1, 11.1],
  [14.3, 16.1],
];
export const PANEL_OUT = 0.0011;
export const PANEL_EDGE = 0.15;
export const PANEL_ROUND = [0.75, 1.3, 2, 3, 3.7, 4.25];
/** Rows along a panel, 0 to 1. */
export const PANEL_ROWS = [0, 0.12, 0.88, 1];
/** The seam down a finger's side toward the thumb, the one its eyes see: where round it, from and to which rings, half their width, and how far their middle stands out. */
export const SEAM = 0.1;
export const SEAM_SPAN = [7, 14];
export const SEAM_WIDE = 0.0007;
export const SEAM_OUT = 0.0007;
/** A fitted thumb's thickness against the others': its inside joint not deeper in the rifle it holds. */
export const FIT_THUMB = 0.94;
/** Past this cup (hand()'s `cup`, up a rifle's handguard) a thumb has no panels: they stood on its outline, notches. */
export const CUP_PLAIN = 0.5;
/** How many sides round the thumb's panels are turned: onto its outer side, the one its eyes see round a grip. */
export const THUMB_TURN = -4;
/** The panels' and the seams' colours against the glove's, with what each adds: a black glove's still show. */
export const PANEL_TONE = [1.6, 0.12];
export const SEAM_TONE = [1.8, 0.16];
