// The Jarl's numbers (docs/JARL.md; the user, 2026-12-25: "a very tall and murderous chief"). The
// figures are the main session's proposals, tuned by bot matches. What he shares with the Dictator
// (posture, knee, stun, rise, hunt) is in ../acts.ts, his bars in ../data.ts BARS. Times in ticks
// (TICK_HZ a second), distances in metres, health in points, arcs in radians either side of his look.
import { walked } from '../../beach/ground';
import { TICK_HZ } from '../../constants/core';
import { FLOOR, GUARDS_AT, JARL_AT } from '../../den/data';
import type { Lair } from '../data';

const secs = (s: number): number => Math.round(s * TICK_HZ);

/** The body hits meet: its radius and its height (survival/crawler/body.ts); against walls he is a man's. */
export const GIANT_BOX = [0.58, 2.6] as const;

/** His head's radius round the body's axis: a man's (HEAD_R) by his height over a man's. */
export const GIANT_HEAD = 0.22;

/** What a shot that kills any man outright takes from him (a full-drawn arrow, a harpoon): a marine's whole health. */
export const BRUNT = 8;

/** The fight's start: he roars, untouchable. */
export const ROAR = secs(2);

/** His pace, m/s: under a man's run (6); the same with his hands empty. Out of breath, acts.ts REST_PACE. */
export const JARL_PACE = 5.4;

/** Out of breath after a string that hit, and after a leap that missed. */
export const REST_AFTER = secs(1.2);
export const REST_LEAP = secs(2);

/** Metres over or under his feet his blows still meet a body. */
export const LEVEL = 1.8;

// --- HUNT: the great axe.

/** The sweep: told, the act, the blow's tick in it, its reach and its arc: behind him is out of it. Within SWEEP_FROM he starts one. */
export const SWEEP = {
  ...{ wind: secs(0.7), ticks: 24, at: 6, hit: 3 },
  ...{ reach: 3.6, arc: 1.7, from: 3 },
} as const;

/**
 * The throw at a mark `from` to `to` off, one each `gap` at least: told, then the axe flies at `pace` m/s,
 * `range` metres at most, from `hand` over his feet, and back to his hand; it takes `hit` from who comes
 * within `r` of its middle, once each way.
 */
export const THROW = {
  ...{ wind: secs(0.8), from: 8, to: 22, gap: secs(7) },
  ...{ pace: 16, range: 22, hand: 1.4, r: 0.6, hit: 3 },
} as const;
/** The damage he takes with his axe out, over the plain. */
export const BARE_HURT = 1.25;
/** The act's own length at most: out and back, and he walks away from it. The axe in his hand ends it. */
export const BARE = secs(6);

/** A leap: told `wind`, in the air `air`, `up` metres over the straight line, at a mark `from` to `to` off, `gap` between two. */
export interface Leap {
  wind: number;
  air: number;
  up: number;
  from: number;
  to: number;
  gap: number;
}
export const LEAP: Leap = { wind: secs(0.8), air: 39, up: 2.6, from: 7, to: 15, gap: secs(6) };
/** Its mark on the floor: whoever is within LEAP_R of it as he lands takes LEAP_HIT and stumbles. */
export const [LEAP_R, LEAP_HIT] = [2.5, 3];

/**
 * The grab: within `reach`, told by an open hand, `arc` before him; one each `gap`. He holds the red `ticks`,
 * `at` metres before him, `up` over his feet, `hit` each `every`, never the last one; FREE damage from
 * the others frees him. Then he throws him, `push` m/s for `stun` ticks: THROWN metres. Alone, the
 * player is let go after `alone`.
 */
export const GRAB = {
  ...{ wind: secs(0.7), reach: 2.2, arc: 0.9, gap: secs(12) },
  ...{ ticks: secs(2.5), alone: secs(1.2), hit: 1, every: secs(0.6) },
  ...{ at: 0.9, up: 0.8, free: 20, push: 11.5, stun: 60 },
} as const;
export const THROWN = 8;

// --- RAGE: two claws.

/**
 * The flurry on a mark within `from`: `cuts` cuts `every` ticks apart, the first told as long, moving
 * forward at `pace` m/s till `near` him, his look turning by `turn` radians a tick but for the last `fixed` ticks before a cut. `turn` was 0.03 (2026-12-25): of
 * 87 first cuts 63 had their mark in reach, 48 of those out of the arc, gone round him.
 */
export const FLURRY = {
  ...{ from: 4, cuts: 4, every: secs(0.6), hit: 2 },
  ...{ reach: 2.6, near: 1.2, arc: 0.8, pace: 4, turn: 0.07, fixed: 15 },
} as const;
/** Every cut dodged: out of breath that long, and that much posture gone. */
export const [FLURRY_REST, FLURRY_POSTURE] = [secs(3), 12];
/** A cut that lands gives him FEED of his bar back, FEED_MAX in the phase at most. */
export const [FEED, FEED_MAX] = [6, 30];

/** The pounce: the leap, quicker; two in a row under half the bar. */
export const POUNCE: Leap = { wind: secs(0.6), air: 33, up: 2.2, from: 5, to: 15, gap: secs(5) };

/** The howl: told, with no rest after it so that his next blow is told on reds it still slows; heard within `r` by whoever sees him: slowed for `slow` ticks, unhurt. One each `gap`. */
export const HOWL = {
  wind: secs(0.8),
  ticks: secs(0.8),
  r: 6,
  slow: secs(2),
  gap: secs(20),
} as const;

/** The highest drop, metres, under his feet where he still sets a foot, lands, or throws a red. */
export const DROP = 1.5;
/** The deepest water, metres, he or a red he throws may stand in. */
export const WET = 0.4;

/**
 * His places by map key (Rules.map): Landfall's is his den (den/, maps.ts DENS), inside its fence. No
 * throne: he stands in the arena from the start.
 */
const SPOT: Lair['arena'] = [JARL_AT[0], walked(...JARL_AT), JARL_AT[1], Math.PI];
export const JARL_LAIRS: Readonly<Record<string, Lair>> = {
  landfall: { throne: SPOT, arena: SPOT, bounds: FLOOR, guards: GUARDS_AT },
};
