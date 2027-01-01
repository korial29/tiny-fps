// The Dreadnought's numbers (docs/DREADNOUGHT.md; the user, 2026-12-25: "a dreadnought, a big robot").
// The figures are the main session's proposals, tuned by bot matches. What it shares with the other
// bosses (posture, knee, stun, rise, hunt) is in ../acts.ts, its bars in ../data.ts BARS. Times in ticks
// (TICK_HZ a second), distances in metres, health in points, arcs in radians either side.
import { TICK_HZ } from '../../constants/core';
import { DECK, DREAD_AT, FLOOR, GUARDS_AT } from '../../yard/data';
import type { Lair } from '../data';

const secs = (s: number): number => Math.round(s * TICK_HZ);
const rad = (degrees: number): number => (degrees * Math.PI) / 180;

/** Its body: what hits meet, what stops at a wall or a cover, and what a man walks into: its radius and its height. */
export const DREAD_BOX = [1.1, 4] as const;

/** How much more than a man's its killer stands off at an execution (Kit.girth): his fists at its plates. */
export const DREAD_GIRTH = 0.9;

/** The highest step it takes: it climbs nothing, and stays back from an edge that deep. */
export const TREAD = 0.3;

/** The fight's start: its reactor lights up, untouchable. */
export const WAKE = secs(2);

/** Its pace by phase, m/s, and how fast it turns, radians a tick (1.2 a second). */
export const [WALK, WALK_CORE] = [2.5, 4];
export const TURN = 1.2 / TICK_HZ;
/** It walks no nearer to its mark than that. */
export const NEAR = 4;

/** Metres over or under its feet its blows still meet a body. */
export const LEVEL = 1.8;

/** What a shot that kills any man outright takes from it (a full-drawn arrow, a harpoon), before its armour: as the Jarl's BRUNT. */
export const DREAD_BRUNT = 8;

// --- The armour (armour.ts).

/** Half the angle of its back, where the reactor is, and of its front. */
export const [BACK_ARC, FRONT_ARC] = [rad(50), rad(60)];

/** Where a hit falls (DreadState.hit): on the front plates, on the thin ones of the sides, on none. */
export const PLATE = { FRONT: 0, SIDE: 1, BARE: 2 } as const;
/** The share of a hit each lets through, by PLATE. */
export const RATE = [0.25, 0.5, 1] as const;

// --- What it does between two attacks.

/** Attacks before it overheats, and the time it vents in each phase: still, taking everything from everywhere. */
export const HEAT_MAX = 3;
export const [VENT, VENT_CORE] = [secs(4), secs(3.5)];
/** Between two attacks it only walks and turns, that long. */
export const PAUSE = secs(1);
/** The most its mark may stand aside of its look for it to tell the gun or the charge: it can turn that much while it tells them. */
export const FACING = 1;

// --- FORTRESS.

/**
 * The rotary gun, at a mark within `range`: told `wind` ahead by its line on the floor, then the line sweeps
 * for `ticks`, at `pace` m/s where the mark stood (under a run) but `turn` radians a second at most, from a
 * `lead` share of the arc before him. From `y` over its feet; it takes `hit` from who is within `r` of its line, a body's radius over.
 * One hit each SPARE (0.6 s) at most on the same red, as every boss's blow: 0.4 s at first, against the rule.
 */
export const GUN = {
  ...{ wind: secs(1), ticks: secs(3), hit: 1, range: 40 },
  ...{ pace: 4.5, turn: 0.6, lead: 0.35, y: 1.8, r: 0.1 },
} as const;

/** The missiles: `n` marks on the floor, told `wind` ahead, falling `gap` ticks one after the other; within `r`, `hit`. The act lasts `ticks`. */
export const MISSILES = {
  ...{ n: 6, wind: secs(1.2), gap: 8, r: 1.8, hit: 3 },
  /** Metres over or under its floor a body still takes one; where the marks that aim at nobody fall round its mark, and how far from another. */
  ...{ level: 2.5, near: 4, far: 9, apart: 3.8 },
  ticks: secs(1.2),
} as const;

/** The stomp: a red within `from` for `dwell` brings it, told `wind` ahead; within `from` then, `hit` and thrown off at `push` m/s for `stun`. */
export const STOMP = {
  ...{ from: 3.5, dwell: secs(1.5), wind: secs(0.8), ticks: 24 },
  ...{ hit: 2, push: 9, stun: 40 },
} as const;

// --- CORE.

/**
 * The charge at a mark `from` to `to` off: told `wind`, its way fixed at the start; straight on at `pace`
 * m/s, `past` metres past where he stood. Who comes within `r` of it takes `hit` and stumbles aside. A wall
 * or a cover within `feel` of its body ends it on its knee.
 */
export const RAM = {
  ...{ from: 2.5, to: 24, wind: secs(0.9), pace: 12, past: 5 },
  ...{ r: 1.7, hit: 4, feel: 0.35 },
} as const;

/**
 * The ground slam at a mark within `from`: told `wind`, then a ring `h` metres high runs out at `pace` m/s to
 * `range`; `hit` from whose feet are in it, `half` its width and a body's. Covers stop it. Under half the bar
 * a second `gap` ticks after the first. The act lasts `ticks` after its last.
 */
export const SLAM = {
  ...{ from: 14, wind: secs(0.8), ticks: 30, gap: secs(0.9) },
  ...{ pace: 8, range: 16, h: 0.5, half: 0.45, hit: 2 },
} as const;

/**
 * The turning laser: told `wind`, then a beam `y` metres over its floor, over who crouches, turns once in
 * `ticks`, starting behind it from its mark; under half the bar two of them, once in `slow`. `hit` within `r` of
 * it, a body's radius over, up to `range`; a wall or a cover stops it.
 */
export const BEAM = {
  ...{ wind: secs(1.2), ticks: secs(5), slow: secs(7) },
  ...{ y: 1.25, r: 0.1, hit: 3, range: 30 },
} as const;

/**
 * Its places by map key (Rules.map): Highline's is its yard (yard/, maps.ts DENS), inside its walls. No
 * throne: it stands before its hangar from the start.
 */
const SPOT: Lair['arena'] = [DREAD_AT[0], DECK, DREAD_AT[1], Math.PI];
export const DREAD_LAIRS: Readonly<Record<string, Lair>> = {
  highline: { throne: SPOT, arena: SPOT, bounds: FLOOR, guards: GUARDS_AT },
};
