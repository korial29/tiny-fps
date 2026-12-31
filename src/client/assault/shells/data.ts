// The landing's shell fire as seen and felt (issue #964, docs/ASSAULT.md "Shell fire"): the mark on
// the sand while a shell comes, its burst, the shake and the ringing, the craters left for the
// round. Metres and seconds; colours linear RGB. The figures are the main session's, on the
// user's delegation (2026-12-19).

/** The mark: a red ring on the sand round the deadly core (SHELL_CORE) and a fainter one at the reach (SHELL_R), tube radius. */
export const MARK_TUBE = 0.07;
export const MARK_RED = [1, 0.16, 0.08];
/** How bright the core ring glows as the shell is announced, and at the hit; the reach's share of it. */
export const MARK_GLOW: readonly [from: number, to: number] = [0.5, 2.2];
export const MARK_REACH = 0.35;
/** Pulses a second, at the warning's start and at its end: faster as the hit nears. */
export const MARK_PULSE: readonly [from: number, to: number] = [2, 9];
/** Metres the marks and craters stand over the sand: off it, no fight of depths. */
export const LIFT = 0.04;

/** The crater: a scorched disc and a low rim of thrown sand round it. */
export const CRATER_R = 1.6;
export const CRATER_SIDES = 14;
export const SCORCH = [0.16, 0.13, 0.1];
export const RIM = { R: 1.75, r: 0.3, flat: 0.4, rgb: [0.5, 0.43, 0.32] };
/** The craters kept a round; past them the oldest shrinks away in CRATER_GO seconds. */
export const CRATERS = 40;
export const CRATER_GO = 1.5;

/** Beyond this from the eye a mark or a crater is not drawn. */
export const FAR = 160;

/** The sand thrown up: puffs, their speed up and aside (m/s), their life (s), their size from and to (m), thickness. */
export const SAND = {
  puffs: 16,
  up: [7, 12],
  aside: 3,
  life: [1.1, 2],
  size: [0.5, 1.7],
  thick: 0.6,
};

/**
 * The whistles over one another (the user, 2026-12-22: more shells): the level of the next one, dB,
 * by how many are still heard, so that they never add up to more than about 1.5 dB over one; but one
 * coming down within WHISTLE_NEAR metres of the own player is always heard in full.
 */
export const WHISTLE_OVER = [0, -6, -9];
export const WHISTLE_NEAR = 10;

/** Metres from the burst at which the view is no longer shaken (Effects.quake() at 1 at the burst). */
export const SHAKE_R = 24;

/** The ringing's level at the burst, and its loss at SHELL_R, dB: not heard past SHELL_R. */
export const RING_DB: readonly [near: number, far: number] = [0, -14];
/** The hull knocked by a shell in the sea: at its level within `near` metres, down to `far` dB over the next `over`. */
export const KNOCK = { near: 5, over: 9, far: -9 } as const;
