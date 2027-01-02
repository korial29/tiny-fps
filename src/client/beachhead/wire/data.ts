// The landing's barbed wire in numbers (the user, 2027-01-01: "improve the details of the barbed wire so
// that one sees it better and avoids crossing it"; modern, not WWII's). Metres; colours are linear RGB.

/**
 * How it is drawn by distance (render/detail/steps.ts), by tiles of `tile` m: fine within `reach` m of the eye,
 * coarser and thicker to `end`, so that no thread is thinner than the picture holds, rough shapes past it.
 */
export const WIRE_LEVEL = { tile: 5, reach: 7.5, end: 30 };

/** One drawing of the coils: metres along a strip a turn takes, points a turn, the thread's radius, barbs a turn, and its steel's light: far off the pixel mode's ink darkens every thread whole. */
interface Coil {
  turn: number;
  points: number;
  thread: number;
  barbs: number;
  light: number;
}
/** The coils near, far and rough. */
export const COIL: Record<'near' | 'far' | 'rough', Coil> = {
  near: { turn: 0.68, points: 8, thread: 0.014, barbs: 2, light: 1.15 },
  far: { turn: 1, points: 7, thread: 0.022, barbs: 0, light: 2.1 },
  rough: { turn: 1.65, points: 5, thread: 0.036, barbs: 0, light: 2.1 },
};
/**
 * The rows of coils side by side across a strip: their middles off its line and how wide each is either
 * side, together the strip's 2 m; a thread wound the other way from the next row's; its turns `loose` uneven.
 */
export const ROWS = { at: [-1.32, 0, 1.32], half: 0.68, loose: 0.07 };
/** A barb: a blade this long either side of the thread and this wide at it. */
export const BARB = { long: 0.055, wide: 0.014 };

/**
 * The fence along a strip's edges, `inset` m in from where the wire starts to hold (none along a strip left `narrow` m wide): a picket every `each` m at
 * most, `half` thick, `over` the coils, `foot` in the ground, its `tip` painted; two threads between the
 * pickets at shares `strands` of its height, barbed every `barb` m; under its tips a hazard tape
 * `tape` m wide in stripes `stripe` m long, hanging `sag` m.
 */
export const FENCE = {
  inset: 0.05,
  narrow: 0.6,
  each: 2.6,
  half: 0.026,
  over: 0.1,
  foot: 0.3,
  tip: 0.14,
  strands: [0.34, 0.66],
  barb: 0.42,
  tape: 0.13,
  stripe: 0.2,
  sag: 0.07,
};
/** A danger plate on every `every`th picket, looking out of the strip: a triangle `side` m a side, its border, and barbed wire drawn on it. */
export const PLATE = { every: 2, side: 0.46, border: 0.035, thick: 0.008 };

/** Ground lower than this under the wire's top has wire drawn on it: an earth bank nearly as high buries it, and nobody on it is caught. */
export const LEAST = 0.1;
/** On such a bank the coils lie flat over it, this high at least, never more than `over` past what holds; the tape and plates stand `mark` m over it. */
export const LOW = { coil: 0.3, over: 0.08, mark: 0.7 };

/**
 * In the classic render, which inks no thread dark: the steel's light by step, mid-grey galvanised, and its rust, a
 * patch each `each` m or so, over `share` of it at most (the coordinator, 2027-01-01: it glared near white).
 */
export const CLASSIC = { near: 0.66, far: 0.78, rough: 0.78, blade: 0.7, each: 0.7, share: 0.55 };
export const RUST = [0.3, 0.14, 0.06];
export const STEEL = [0.66, 0.69, 0.72];
export const BLADE = [0.85, 0.87, 0.9];
export const POST = [0.3, 0.32, 0.33];
export const YELLOW = [0.9, 0.62, 0.03];
export const BLACK = [0.025, 0.025, 0.025];
