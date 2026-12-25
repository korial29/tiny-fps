// The tactics simulation's numbers (moved from demo/rts/data.ts, which keeps the view's: camera,
// markers, clicks, cut-away). No DOM.
import { PAD_AT, PLANT_AT, RELAY_AT } from './buildings/data';
import type { Wounds } from '../room/wounds';
import type { Trait } from '../types';

// ---- The tactics layer (lot 1, 2026-12-19, decided by the main session after Ground Control):
// squads, orders, control points, an enemy commander; no base building, no respawn.

type Vec3 = [number, number, number];

/**
 * What a side buys with (the user, 2026-12-24, as in Dune 2000: no troops picked before the match):
 * a budget of BUDGET points, of which it starts with a squad of FIRST and, where there are motor
 * pools, a jeep (vehicles/shop.ts startOf()); the rest is its bank, for up to MAX_SQUADS squads of
 * the types below at once. `role` is the class (ROLE in shared/kit.ts: marine 0, ninja 1, hunter 4),
 * `size` the fighters a squad has, `cost` its price in points, `about` a line on it.
 */
export const [BUDGET, MAX_SQUADS, MAX_SIZE] = [300, 4, 4];
/** The name of the kind every side starts with a squad of, its own of that name. */
export const FIRST = 'Scouts';

/** Everyone: room for the biggest army a side may field, MAX_SQUADS squads of MAX_SIZE. */
export const ALL = 2 * MAX_SQUADS * MAX_SIZE;

/**
 * Seconds a server's match waits for its commanders to say they are ready (multiplayer lot 6,
 * 2026-12-21, chosen by the lot's agent): from the first seat taken, it then starts without the word
 * of a human seat, so that a page left open never holds the other side for good.
 */
export const READY_WAIT = 60;

/**
 * A kind of squad a side may buy. `rank` and `weapons` are its loadout (2026-12-20, so that
 * one class may field several kinds, e.g. three marine squads): the rank whose kit its fighters drop
 * with (DROP_RANK when unset) and, of that rank's weapons (rank/data.ts UNLOCKS), the ones they
 * carry (all when unset).
 */
export interface SquadKind {
  name: string;
  role: number;
  /** Fighters, MAX_SIZE at most. */
  size: number;
  cost: number;
  about: string;
  rank?: number;
  weapons?: readonly string[];
  /** What sets its fighters' bodies apart from their class's (the user, 2026-12-24). */
  trait?: Trait;
  /** Times CAPTURE's speed at which one of its fighters takes a point (points.ts capture()); 1 when unset. */
  capture?: number;
  /** How far its fighters lift the fog: FOG_R and SIGHT_R when unset. */
  eyes?: Eyes;
}
/** How far a fighter lifts the fog: `near` whatever stands between, `far` in his line of sight, metres. */
export interface Eyes {
  near: number;
  far: number;
}
/** The kinds a side picks from, by index (a Force's entries). */
export type Kinds = readonly SquadKind[];

export const SQUAD_TYPES: Kinds = [
  {
    name: 'Assault',
    role: 0,
    size: 4,
    cost: 80,
    about: 'Four marines: rifles and flak, the line.',
  },
  { name: 'Scouts', role: 1, size: 3, cost: 60, about: 'Three ninjas: fast, bows and bombs.' },
  { name: 'Heavy', role: 4, size: 4, cost: 110, about: 'Four hunters: harpoons and discs, tough.' },
];
/**
 * The enemy's share of its budget by the level played (Rules.botSkill, 0 to 7; the user, 2026-12-21:
 * the mode was hard to win, and played its bots at 4 whatever the level): 30 % less at 0
 * ("Rooftop tourist"), 15 % at 2 ("Run and gun"), whole from 4 up. The player's own troops keep
 * their level (heroes.ts SKILL).
 */
export const FOE_BUDGET: readonly number[] = [0.7, 0.78, 0.85, 0.93, 1, 1, 1, 1];
/** Metres from a control point's middle that count as in it, and how far over or under. */
export const [POINT_R, POINT_DY] = [5, 3];
/** Seconds one side alone in a point takes from neutral to owning it (twice from the other side's). */
export const CAPTURE = 8;
/**
 * Seconds the majority of the points must be held, all told, to win: 240 s (the main session,
 * 2026-12-20: 120 s gave 3.3-5.9 min matches once a wipe stopped winning, against 6-10 min aimed at).
 */
export const WIN_HOLD = 240;
/**
 * Reinforcements (lot 2, 2026-12-20, after Ground Control): each side's points come in at
 * INCOME_BASE a second and INCOME_POINT more for each control point it holds. They buy new squads
 * alone, at their kind's price (recruit.ts): a squad's fallen do not come back (the user,
 * 2026-12-24, as in Dune 2000; until then a squad was topped up for 20 and a wiped one bought back
 * at half price). A squad lands DROP_DELAY seconds after the click at its side's landing zone,
 * LANDING metres from its base toward the middle. The generator (B) cuts the price by GENERATOR_CUT.
 */
// 4 and 1 (the user, 2026-12-24): the side behind can pay for Scouts again in 15 s, so it stays in the
// match. At 2 and 2, set the same day, 10 of 24 AI matches on the conquest's open maps ended in a wipe
// (332 s in the median); at 4 and 1 none did (342 s). The side that wins the first clash still wins.
// The points' three bonuses weakened together, none removed (the user, 2026-12-25): they made the side
// ahead win faster. 4 + 1 a point, a quarter off, drops as quick forward as at home and a 40 m radar
// became 4.75 + 0.25, 10 %, 10 s later and 25 m. On 14 staged fights of 120 s (one side just took two
// points of three), it held them 48 s against 59 (error 5), the side behind 37 against 31 (error 6); on 7
// AI matches they lasted 42 s more than before, seed by seed (error 12). Not confirmed on fresh seeds.
export const [INCOME_BASE, INCOME_POINT] = [4.75, 0.25];
export const DROP_DELAY = 15;
/** Seconds more a new squad takes to land on a flank its side holds than at home (drops.ts; 0 until 2026-12-25). */
export const FORWARD_DELAY = 10;
export const [GENERATOR_CUT, LANDING] = [0.1, 6];
/**
 * The side behind earns KILL_BOUNTY points for each enemy fighter it puts down, so that it can come
 * back (the user, 2026-12-25; a fighter costs 20 to 27). Behind: BEHIND_BY seconds of majority fewer
 * than the other, the score bar's count, so that it does not flicker (bounty.ts). On 14 staged
 * fights of 120 s, the side behind starting 40 s down, it held the majority 31 s without it (the other
 * 63, error 5), 41 at 5 points (53) and 46 at 10 (48), where it ended with twice the fighters: 5. On 14
 * fresh ones 5 moved no majority (43 s both), but left the side behind 9.1 fighters up against 6.5.
 */
export const [KILL_BOUNTY, BEHIND_BY] = [5, 10];
/**
 * A new squad's DROP_DELAY in two (training.ts, the user, 2026-12-23): the dropship's flight in
 * sight (dropship/data.ts FLIGHT.IN), and before it the loading its card shows.
 */
export const FLIGHT_TIME = 9;
export const TRAIN_TIME = DROP_DELAY - FLIGHT_TIME;
/**
 * A landing zone under open sky (zone.ts, lot 4, 2026-12-20: Tranquility's base is inside its
 * dome): the radius of level floor it needs, how level (metres), the height over the floor from
 * which a brush is a roof, the farthest from the base it is looked for and the step it is looked
 * for at.
 */
export const [ZONE_R, ZONE_LEVEL, ZONE_ROOF, ZONE_FAR, ZONE_STEP] = [6, 0.05, 2.5, 60, 1];
/**
 * No weapon kills a fresh fighter in one hit (the user, 2026-12-24: the ninjas' bows and the Hunters'
 * harpoon, which put anyone down through any armour in the other modes, decided the matches). An
 * arrow takes 2, 4 or 5 by its draw and a harpoon 5, the armour first; one hit from an enemy takes 6
 * at most, the head's and a double damage counted: the frailest, a conquest's Scouts, have 7 health.
 * Each pellet, shuriken or rocket of a volley is a hit. Falls, being run over, a crew's vehicle blown
 * up and a finishing move kill as before (room/wounds.ts).
 */
export const WOUNDS: Wounds = { arrow: [2, 4, 5], harpoon: 5, most: 6 };
/**
 * The fog over the enemy's markers (lot 2): an enemy shows within FOG_R metres of a fighter of
 * ours, or in his line of sight up to SIGHT_R. Seconds between two looks.
 */
export const [FOG_R, SIGHT_R, FOG_EVERY] = [35, 120, 0.25];
/**
 * Identical flanks (the user, 2026-12-21, after AI-against-AI matches that blue won 35 of 48:
 * A near red only lifted the fog, which the AI never reads, while C near blue landed its drops
 * 47 m forward): each flank point, A and C alike, lends its holder a forward drop on it and a radar
 * that shows every enemy up within RADAR_R metres of it, across the ground (no line of sight). The
 * relay's old lift was the whole map; 40 m reads as the flank and its approaches, not the middle
 * (B lies 56 m from either flank on Highline). 25 m since 2026-12-25 (the user), with the other bonuses
 * (INCOME_POINT).
 */
export const RADAR_R = 25;
/** Seconds a match lasts at most (the room's clock): the points end it first. */
export const MATCH_TIME = 30 * 60;
/**
 * A squad sent onto a point it does not hold waits STAGE metres short of it until its fighters stand
 * within REGROUP of its leader (squads.ts staged(), after Ground Control). DROP_RANK: the rank whose
 * loadout every fighter is dropped with (rank/data.ts UNLOCKS: the marine's rifle and flak, the
 * ninja's bow and bombs, the Hunter's harpoon and disc; armour to the chest plate): the room's racks
 * are never visited under orders, and the marine with his pistol alone scored next to nothing.
 */
export const [STAGE, REGROUP, DROP_RANK] = [25, 6, 5];
/**
 * The formations (formation.ts): metres between neighbours, a spread's (one grenade, one fighter),
 * how far a place may sit above or below the order's floor (a roof's, not the street's), and the
 * step back toward the order's spot a place without floor takes.
 */
export const [FORMATION_GAP, SPREAD_GAP, LEVEL, FALLBACK_STEP] = [2.5, 5.5, 0.6, 0.5];
/**
 * Cover (cover.ts): metres round a fighter it looks for an obstacle in, out from the obstacle's
 * face its spot stands (a body's radius and a little), between two samples along a face, between
 * two fighters' spots; an obstacle's least height over the floor (a knee), the threat's eyes', a
 * fighter's chest standing and crouched (PLAYER_H 1.8, LOW_H 0.9).
 */
export const [COVER_R, COVER_OFF, COVER_STEP, COVER_GAP] = [10, 0.7, 1, 1.5];
export const [MIN_COVER, EYE_UP, STAND_UP, LOW_UP] = [0.8, 1.6, 1.4, 0.7];
/** Seconds between two looks at the squads' cover, and the metres a threat moves to take it afresh. */
export const [COVER_EVERY, COVER_MOVED] = [2, 8];
/** Metres a retreat goes at least: a held point nearer than that is the one it leaves (orders.ts). */
export const RETREAT_MIN = 15;
/** Metres between a squad's spot and its fighters' places (a loose ring). */
export const SLOT_R = 2.5;
/**
 * A follower farther than this many metres from the hero (Tab) runs straight for the hero's own
 * place, his way planned afresh every RUSH_REPLAN ticks, rather than for his place in the ring.
 */
export const [RUSH, RUSH_REPLAN] = [25, 30];
/** Seconds between the enemy commander's looks at the field. */
export const COMMAND_EVERY = 4;
/** Ticks a dead fighter's lying count is held at: no respawn in this mode, and enough to outlast a burst of inputs. */
export const HELD_DOWN = 30;

/**
 * The control points of each map, red's approach first (red's base is at Highline's high z): on
 * Highline the Midtown roofs before each tower, mirrored across z = 120, and the plaza's dais on the
 * centre line. A map not listed gets points between its bases (points.ts pointsOf()). Since lot 2
 * (2026-12-20, the user: "a strategic building, not an empty roof") each of Highline's is a
 * building (buildings/data.ts): A the radio relay, B the generator, C the landing pad, whose deck
 * lifts C's middle 0.9 m over A's.
 */
export const POINTS: Partial<Record<string, Vec3[]>> = {
  highline: [RELAY_AT, PLANT_AT, PAD_AT],
};

/**
 * The hero's takeover (the main session, 2026-12-20, after the user's play: a dead hero never came
 * back): no resurrection, but once DEATH_VIEW seconds of the death view are over the player takes
 * the nearest fighter of his army up (his squad first, takeover.ts). The Tab button (demo/rts/tab.ts)
 * blinks TAKEOVER_BLINK (demo/rts/data.ts) seconds after each takeover.
 */
export const DEATH_VIEW = 2;

/**
 * Seconds between two MSG_TACTICS frames to each team in a room (multiplayer lot 4, 2026-12-21,
 * view.ts): about twice a second, as protocol/tactics.ts plans it.
 */
export const FRAME_EVERY = 0.5;
