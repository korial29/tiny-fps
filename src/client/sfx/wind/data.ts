// The wind past the own player's ears: its tuned numbers. Read by wind/index.ts.

/**
 * The rush, the wind's body: silent up to FROM (m/s, a walk), then louder and higher up to TO, a
 * long fall's speed, as VOLUME · u^CURVE at a rate from RATE[0] to RATE[1] (u from 0 to 1). A
 * sprint (9 m/s) is a soft bed, a dash (16) a roar, a fall of 12 m or more (22 m/s under GRAVITY) the loudest.
 */
export const RUSH = { FROM: 3, TO: 22, VOLUME: 0.9, CURVE: 1.3, RATE: [0.6, 1.6] } as const;

/**
 * The whistle: the same noise played faster, so a bright hiss over the rush, from FROM (m/s, the
 * top of a sprint's dash exit) to TO; VOLUME at most, its rate from RATE[0] to RATE[1].
 */
export const WHISTLE = { FROM: 11, TO: 24, VOLUME: 0.35, RATE: [1.9, 2.7] } as const;

/**
 * The buffet: the rush's level sways by up to DEPTH of itself at full speed, by two waves laid
 * along the path (rad/m), so the sway quickens with the speed and never repeats exactly. Slow
 * enough (about 1 to 3 Hz at a dash) to pass the loop's easing of 0.08 s.
 */
export const BUFFET = { DEPTH: 0.3, WAVES: [0.55, 0.89] } as const;
