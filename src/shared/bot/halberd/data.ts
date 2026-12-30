// How a guard fights with his halberd (bot/halberd/; the user, 2026-12-29: he closes in on foot, thrusts
// at the end of his reach, swings at who is near or beside him, and leaves a pause he can be struck in).
// Metres are between the two centres, a body's edge being PLAYER_R nearer; ticks of 1 / TICK_HZ s.

/**
 * He thrusts from `far` to `near`, within which he swings. The thrust reaches a centre 3.6 m
 * off. From where he starts it a man who stands still is out of it when he runs aside within 0.35 s of its start, or
 * dashes within 0.5 s.
 */
export const THRUSTS = { near: 2.7, far: 3.2 };
/** How far within the distance of his next attack he stops walking, metres: his run carries him on some 0.3 m, and past `near` he would only swing. */
export const HALT = { thrust: 0.05, swing: 0.3 };
/** A man more than this off his look is beside him: he swings, from so far. Radians, metres. */
export const BESIDE = { off: 0.35, far: 2.9 };
/** How near his look must be to a man he thrusts at, radians, and to one he swings at. */
export const FACED = { thrust: 0.12, swing: 1.1 };
/** The share of his attacks he walks in for, to swing, rather than thrust from the end of his reach. */
export const CLOSES = 0.4;
/** Ticks he rests after an attack, or after a parry has thrown him back: at least, and the spread. */
export const PAUSE = [40, 40] as const;
/** While he rests he lets a man come no nearer than this, metres: he steps back. */
export const ROOM = 2.2;
/**
 * Ticks from the start of a mate's attack before he starts his own: past its strike (36 or 33), so
 * that no two strike together and there is always one blow to read. Nor does he start on a man who
 * stumbles: that one would be struck again before he can move.
 */
export const APART = 40;
/**
 * Their chief once his men are down (bot/halberd/chief.ts; the user, 2026-12-30: "the boss to beat last"). At `full` health and
 * from half of it on, `low`: the share of his attacks he follows with a swing (`chain`), a second one after it for `third`
 * of those when low, and the share he first steps back from (`feint`), for `steps` ticks. `rest`: ticks he rests after them, at
 * least and the spread, times `blade` before a man with one in hand, `held` while he hangs back, when a man under `shies` metres off then has him dash away;
 * `reels`: after a stumble. `follows`: metres past which he lets a man go rather
 * than follow. `closes`: as CLOSES.
 */
export const BOSS = {
  full: { chain: 0.25, feint: 0.2 },
  low: { chain: 0.45, feint: 0.3 },
  third: 0.2,
  steps: 16,
  rest: { held: [150, 60], full: [170, 70], low: [140, 60] },
  blade: 1.7,
  shies: 5,
  reels: 14,
  follows: 5,
  closes: 0.4,
} as const;
/** How far he sees a man, metres, all round him: the whole clearing. */
export const CHIEF_SEES = 60;
