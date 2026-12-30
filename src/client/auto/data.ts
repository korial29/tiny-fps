// The numbers of Auto, which picks the display settings by what this machine draws (the user,
// 2026-12-29: a match never lags because of settings too heavy). Times are for a whole frame, ms.
// Measured on the M2 (10 GPU cores, 1440 x 900 at 2x), 2026-12-29, by the burst itself.

/**
 * Raised by hand when a frame's cost changes enough to choose again (a new pass, a lighter shader):
 * every machine then measures once more. Not the game's version, which moves several times a day.
 */
export const MEASURE_VERSION = 2;

/** A frame at 60 fps. */
export const FRAME_MS = 1000 / 60;
/**
 * The dearest burst frame a setting may cost, on the heaviest map: 10 % of a frame is left for what the
 * burst does not draw (the own arms, the shots, the HUD). The M2 takes 13 ms in High on Landfall,
 * where its matches hold 60 fps (monkey, 2026-12-29).
 */
export const LIMIT_MS = 15;
/**
 * High's cost, on the heaviest map, over which a machine is lowered at its first measure: it misses every
 * other frame of 60 fps. Any less waits for a second measure in a row (settle.ts), as another program can do
 * it to a fast machine: the M2, busy, read 17.6 to 18.5 ms on Landfall for 13 (2026-12-29), so this is
 * near twice the worst of those.
 */
export const SLOW_MS = 2 * FRAME_MS;
/** Ultra's, a clear margin: a third of the frame is left. The M2 takes 24 to 30 ms. */
export const ULTRA_MS = 11;
/**
 * High's cost over which Ultra is not even tried: it takes 2.4 times High's on the M2, and trying it
 * links its programs, a tenth of a second there.
 */
export const ULTRA_TRY_MS = 8;

/**
 * How much more than on the map measured a frame costs on the heaviest one, Landfall, by the map's scenery
 * (WorldDef.scenery): the choice holds for them all, whichever is played first. The M2 in High, at the
 * loading screen: city 9.2, moon 12.4, seraph 10, palace 9.1, beach 12.9; fort 9.9 and the caves' first
 * part 26, in the match.
 */
export const HEAVIER: Record<string, number> = {
  city: 1.4,
  moon: 1.05,
  beach: 1,
  seraph: 1.3,
  palace: 1.4,
  fort: 1.27,
  caves: 0.48,
};

/**
 * What a lower Details or Shadows takes off a frame, as a share of it. Little, on the M2: 320 marks in
 * view cost 0 to 4 %, the fine shadows 0 to 3 %. The quality's pixels are what costs.
 * TODO: `details` is from before the light in the air (shafts/) joined High, 2026-12-30: Medium and Low save it too, unmeasured yet.
 * Until then Medium is thought dearer than it is, and Auto may go down a rung too many. HEAVIER is from before it too.
 */
export const SAVES = {
  details: { high: 0, medium: 0.02, low: 0.04 },
  shadows: { fine: 0, standard: 0.02 },
} as const;
/** The share of High's cost that does not follow the pixels, where Low was not measured (M2, Landfall). */
export const FIXED = 0.45;

/** Views of the turn a burst draws, one a frame: the whole circle, so that no wall in front decides. */
export const VIEWS = 12;
/** The views of a machine so slow that a turn would take too long: a third of them. */
export const FEW = 4;
/** The fighters in each view, metres ahead of the eye and to its right: a close fight's pixels. */
export const FIGHTERS: readonly (readonly [ahead: number, right: number])[] = [
  [2.6, -0.9],
  [4, 0.8],
  [7, -0.4],
];
/** Frames drawn before the clock counts: the first makes the targets, the second what it left. */
export const COLD = 2;
/** The least time spent drawing at the first setting: an idle GPU's clock takes a while to rise. */
export const WARM_MS = 250;
/**
 * The time given to High's bursts while they read over the limit: another program on the GPU makes them so,
 * for a moment (15.3 ms once for 13 on the M2, 2026-12-29), and the best of them is the machine's.
 */
export const DOUBT_MS = 700;
/** Two bursts in a row within this share of each other are believed. */
export const AGREE = 0.06;
/** A burst longer than this draws FEW views. */
export const LONG_MS = 300;
/** The whole measure stops there. */
export const MAX_MS = 1500;
/**
 * The same two for the test the player asks for, whose result applies at once: a load that passes in a second
 * or two must not lower it. Only a machine that reads over the limit takes that long.
 */
export const TEST_DOUBT_MS = 2500;
export const TEST_MAX_MS = 4000;
/** The time that must be left to try Ultra. */
export const ULTRA_LEFT_MS = 700;
/** Measures that came to nothing in a row before the safe choice is kept. */
export const TRIES = 2;

/** Renderers that draw on the processor: nothing to measure, the lowest settings. */
export const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render/i;

/**
 * A match that lags lowers the next one's choice (late.ts): a frame over LATE times the display's period
 * is late, a window of WINDOW_MS with more than SHARE of them is bad, and BAD bad windows are a match that lags.
 */
export const LATE = 1.5;
export const WINDOW_MS = 10_000;
export const SHARE = 0.1;
export const BAD = 3;
/** Longer than this, ms, is a hitch or a tab put away, not the settings. */
export const HITCH_MS = 250;
