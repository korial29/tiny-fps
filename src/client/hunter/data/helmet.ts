// The Hunter's helmet as numbers (model/head.ts builds it, model/shell.ts its shell): the user,
// 2026-12-25, "the helmet must wrap his head well toward the back, even if its height goes down". The
// shell was a cap tilted back, its rear edge 11 cm over the nape. Metres in the build space
// (before fit()), -z ahead; angles in radians from the front.
import type { Vec3 } from '../../mesh';

/**
 * The shell's belt, where it is widest: `front`, its height over the nose; how much it climbs from there
 * to the back (`climb`) and off the bridge at once (`bridge`, over `within`), as the visor and the jaw
 * read it; behind the ears, from the angle `level`, the climb dies out over `over`.
 */
export const BELT = {
  ...{ front: 1.731, climb: 0.116, bridge: 0.022, within: 0.55 },
  ...{ level: 1.5, over: 0.5 },
};
/**
 * The shell round the skull: half its width (before HELM_WIDTH), its depth ahead and behind of the
 * head's axis, the crown's height (2.01 before) and how far behind the axis it is: over the middle of
 * the skull. `lean`: how much flatter than round the brow slopes back.
 * `tail`: how much longer it is behind the ears (the user, 2026-12-25: "slightly longer at the back").
 */
export const SHELL = {
  ...{ wide: 0.153, ahead: 0.181, behind: 0.204 },
  ...{ crown: 1.945, back: 0.012, lean: 0.22, tail: 0.02 },
};
/**
 * Under the belt, behind the jaw, the shell goes on down the occiput to the nape: how far, the angles
 * it comes down between, behind the jaw's end, and how much it closes in there (1 as round as over the belt).
 */
export const NAPE_GUARD = { drop: 0.103, from: 1.75, to: 2.35, tuck: 0.2 };
/** The rim along the edge: how far it turns in under the shell, ahead and at the nape, and up. */
export const RIM = { in: [0.006, 0.016], up: 0.003 };
/**
 * The temple rails, a blade laid on the shell from the brow to behind the ears: the angle they end at, how
 * far they rise over the belt on the way (`rise`), then over the nose, at the temples and at the tip,
 * how high they are and how far their upper edge stands out (`foot` of it at the lower one, over the rim).
 * They meet over the nose in a point. `ledge`: how far over that edge they go back into the shell, `sunk` in it, so no tip stands off it.
 */
export const RAIL = {
  ...{ end: 2.5, rise: 0.084, temple: 0.6, foot: 0.12 },
  high: [0.018, 0.07, 0.003],
  out: [0.014, 0.023, 0.004],
  ...{ ledge: 0.008, sunk: 0.012 },
};
/**
 * The rangefinder on the rail at his left temple (the user, 2026-12-25: "his laser floats in the air on
 * the right side"; it was 8 cm off the shell): the angle of its middle and how far up the rail's face it
 * is, how far its axis is off the metal, how far it turns in from straight ahead and dips, to lie along
 * it; its back and front ends from its middle, its radii between, its light's. The plate under it: its
 * half angle and half height, of the rail's, how far its edge is in the metal and its face off it. The
 * two clamps: where, half their width, their radii.
 */
export const POD = {
  ...{ at: [1.36, 0.45], off: 0.0135, toe: 0.12, dip: 0.12, long: [-0.054, 0.058] },
  ...{ radii: [0.009, 0.0145, 0.0145, 0.012], light: 0.0065 },
  plate: { half: [0.28, 0.34], out: [-0.003, 0.007] },
  clamps: { at: [-0.022, 0.024], half: 0.005, radii: [0.0155, 0.0172, 0.0155] },
};
/**
 * The black floor that closes the jaw round the neck, so its bright inside does not show from behind:
 * how far in from the jaw's lower edge it starts and ends, and the height it rises to there.
 */
export const JAW_FLOOR = { in: [0.002, 0.035], top: 1.7, tint: [0.03, 0.035, 0.035] as Vec3 };
/**
 * The locks' roots under the edge at the back: the angle from which they are the shell's (the ones by
 * the jaw stay), how far over the edge they start, how far in from the shell their middle is, and how
 * far under the edge they still go straight down. `off`: how much further off his back they pass then.
 */
export const ROOTED = { from: 1.75, over: 0.04, in: 0.037, under: 0.085, off: 0.03 };
