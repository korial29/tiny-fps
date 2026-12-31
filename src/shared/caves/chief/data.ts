// The special attacks of the guards' chief once he fights alone (docs/CAVES.md "The chief"; the user, 2026-12-30: "do it
// like a boss with a visible health bar in yellow and special attacks"). Times in ticks from the start of the attack,
// distances in metres. Each is told by a stance of its own, 0.8 s or more, and leaves him open after it. The rest of his
// numbers: CHIEF in ../data.ts, BOSS in bot/halberd/data.ts.
import type { Wave } from '../../boss/dread/ring';
import { TICK_HZ } from '../../constants/core';

const secs = (s: number): number => Math.round(s * TICK_HZ);

/** What he does (Duel.act). */
export const SPECIAL = { NONE: 0, SLAM: 1, CRESCENT: 2, WHIRL: 3 } as const;

/**
 * The slam at a man within `far`: he crouches with the halberd up for `warn`, leaps, and strikes the ground as he lands, at
 * `strike`: a ring runs out from him, to be jumped. Below half his health he strikes again `gap` later. Then `after` open.
 */
export const SLAM = {
  ...{ warn: secs(0.8), strike: secs(1.55), gap: secs(0.85), after: secs(1), far: 13, hit: 3 },
};
/** Its ring: a jump is over it for half a second, and it passes in a tenth. */
export const RING: Wave = { from: 0.4, range: 16, pace: 8, h: 0.5, half: 0.4, level: 1.5 };

/**
 * The crescent at a man `near` to `far` off: the halberd back over his shoulder for `warn`, his aim set from `set` on, then
 * a blade of light flies flat at `v` to `range`, `half` wide each side and `h` high: a step aside, a jump or a rock. Below half his
 * health a second, `gap` later. Then `after` open. A katana's parry sends it back, `back` times as fast, for `returned` hp and a stumble.
 */
export const CRESCENT = {
  ...{ warn: secs(0.8), set: secs(0.6), gap: secs(0.8), after: secs(0.8), near: 6, far: 24 },
  ...{ v: 12, range: 28, half: 1.3, h: 0.55, hit: 3 },
  ...{ back: 1.6, returned: 4 },
};

/**
 * The whirl at a man within `far`: he gathers speed on the spot for `warn`, then comes at him at `pace` m/s, under a run (6),
 * turning his way by `turn` radians a second at most, for `ticks`: who is within `r` takes `hit`, once in `spare`, thrown off at `push` m/s for
 * `stun`. Then he is out of breath for `after`: the opening. `spin`: radians a second he turns.
 * `lands`: once his blade hits no more he slows down and stops facing where the man was as it did (the user, 2026-12-31), by `short` radians
 * more than a turn at most, then stays so: walking round him pays.
 */
export const WHIRL = {
  ...{ warn: secs(0.9), ticks: secs(2.5), after: secs(1.5), far: 13 },
  ...{ pace: 4.5, turn: 1, spin: 14, r: 2.5, hit: 2, spare: secs(0.75), push: 6, stun: 12 },
  ...{ lands: secs(0.55), short: 0.3 },
};

/** Ticks between two of them, at least and the spread, at full health and from half of it on; one of the two blows comes between, or `most` have gone by. */
export const EVERY = { full: [100, 50], low: [70, 40], most: secs(6), first: secs(1.2) } as const;
