// The Dictator's numbers (boss/, the conquest's final fight; the phases by the user, 2026-12-19: he
// watches from his throne while his guards attack in waves, comes down to fight with the saber, then
// falls back to his bunker and fires rockets; the storm between the two, 2026-12-24). Those of what
// he does in each (his acts, his hunt, his lightning) are in acts.ts.
import { ROLE } from '../kit';
import { PALACE_KEY, SPOTS } from '../palace/data';

/** The players' team (red): the player and his bots. */
export const ATTACKERS = 0;

/** The Dictator's team (blue): he and his guards, bots all. */
export const DICTATOR = 1;

/**
 * The fight's phases in order, as Snapshot.boss tells them (1 to 4; 0 on the wire is no boss). STORM
 * (the user, 2026-12-24): between the saber and the bunker he levitates and sends intermittent
 * lightning.
 */
export const PHASE = { THRONE: 1, SABER: 2, STORM: 3, BUNKER: 4 } as const;

/**
 * What he is doing, as Snapshot.boss tells it with the ticks left in it (the user, 2026-12-24: he
 * attacked without a pause and to be his target was a sure death; he must pause, kneel under
 * repeated hits, and be stunned as in DOOM for a brutal execution before each next phase). The
 * main session's design:
 *
 * - FIGHT: his phase's plain play. REST: out of breath after an attack, slow, no blow.
 * - WINDUP: his heavy blow told ahead, his aim held at its start; HEAVY: the blow. Dodged, it leaves
 *   him in a long REST. In his bunker, WINDUP tells the shove.
 * - AIM: his charge told ahead, its way fixed at its start; CHARGE: the straight run; a column or a wall in the way stops it
 *   and puts him on his knee.
 * - KNEEL: one knee down, after hits in a row (his posture broken): he takes more, does nothing.
 * - BROKEN: his phase's bar is empty: on his knees, stunned, flashing: E executes him.
 * - RISE: back up into the next phase, untouchable, throwing back whoever stands near.
 * - HOVER: high over the floor, between two volleys; CAST: arms up, his lightning falling;
 *   SINK: spent, low over the floor, within a blade's reach.
 */
export const ACT = {
  FIGHT: 0,
  REST: 1,
  WINDUP: 2,
  HEAVY: 3,
  CHARGE: 4,
  KNEEL: 5,
  BROKEN: 6,
  RISE: 7,
  HOVER: 8,
  CAST: 9,
  SINK: 10,
  AIM: 11,
} as const;

/**
 * The Dictator's health by PHASE, a bar each (the user, 2026-12-24: at each phase its bar must be
 * emptied). One pool of 1,760 before (the user, 2026-12-19: "an enormous lot of health"), which made
 * a long and repetitive fight. It is his own pool (Throne.hp), sent in its own snapshot field (16
 * bits): a PlayerState's 5 bits of health hold no more than 31. Cut from
 * 420 / 300 / 380 on `npm run botmatch` (docs/BOTS.md): 7 minutes a fight before, 6 now, waves included.
 */
export const BARS: Readonly<Record<number, number>> = {
  [PHASE.SABER]: 360,
  [PHASE.STORM]: 250,
  [PHASE.BUNKER]: 230,
};

/** The guards of each wave of phase 1, in order: the next comes once the last is all down. */
export const WAVES = [3, 4, 5] as const;

/** The classes a guard is drawn from (the match's seed): the factions' three fighters. */
export const GUARD_ROLES = [ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER] as const;

/** The Dictator's class: the marine's kit carries both the katana and the rocket launcher. */
export const BOSS_ROLE = ROLE.MARINE;

/** Rules.scoreLimit in this mode: red's score is 1 once the Dictator is beaten, which ends the match. */
export const BOSS_DOWNS = 1;

/**
 * Seconds a fight lasts (Rules.timeLimit in this mode): at the end the Dictator wins. 600, not
 * 480: twelve guards, then his bars take longer than a capture the flag match (the main session's
 * estimate, 2026-12-19).
 */
export const BOSS_TIME = 600;

/**
 * Metres off his bunker seat past which he walks back to it (room/boss.ts bossKeys(), bot/boss/):
 * a blast or a lock's knock throws him, and from off it the doors and the hatch no longer see him.
 */
export const OFF_SEAT = 0.75;

/** The rockets he carries in his bunker, given again each tick: he never runs out. */
export const BUNKER_ROCKETS = 24;

/** A point of the map, x, y (up), z in metres, and the yaw he faces there. */
export type Seat = [x: number, y: number, z: number, yaw: number];

/** Where the Dictator stands in each phase on a map. */
export interface Lair {
  /** Phase 1: his throne, raised, where he watches the fight. */
  throne: Seat;
  /** Phase 2: the floor of the arena, where he comes down to fight; the storm hangs over it. */
  arena: Seat;
  /** The last phase: his bunker, where he falls back and fires rockets. */
  bunker: Seat;
}

/**
 * The map the boss mode plays unless its rules name another (Rules.map): the Dictator's palace
 * (palace/, the user, 2026-12-19: a new throne room), an arena out of the maps' rotation.
 */
export const BOSS_MAP = PALACE_KEY;

/**
 * The Dictator's places by map key (Rules.map): his palace's (palace/data.ts SPOTS), and a map with
 * none takes its teams' points (lairOf()). Placeholders on Highline, checked standing
 * and over a floor by boss.test.ts: the throne on blue's deck behind its flag (26 m), the arena on
 * the plaza by its cells (15 m), the bunker on blue's rifle terrace, 4 m off the rack (19 m). He faces
 * south (yaw π), toward red.
 */
export const LAIRS: Record<string, Lair> = {
  [PALACE_KEY]: {
    throne: [...SPOTS.throne, Math.PI],
    arena: [...SPOTS.arena, Math.PI],
    bunker: [...SPOTS.bunker, Math.PI],
  },
  highline: {
    throne: [32, 26, 12, Math.PI],
    arena: [24, 15, 120, Math.PI],
    bunker: [52, 19, 84, Math.PI],
  },
};
