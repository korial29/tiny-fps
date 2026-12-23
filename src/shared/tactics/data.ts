// The tactics simulation's numbers (moved from demo/rts/data.ts, which keeps the view's: camera,
// markers, clicks, cut-away). No DOM.
import { PAD_AT, PLANT_AT, RELAY_AT } from './buildings/data';

// ---- The tactics layer (lot 1, 2026-12-19, decided by the main session after Ground Control):
// squads, orders, control points, an enemy commander; no base building, no respawn.

type Vec3 = [number, number, number];

/**
 * The requisition (Claude's design, 2026-12-20, after Ground Control): before the first drop each
 * side picks 1 to MAX_SQUADS squads of the types below on a budget of BUDGET points. `role` is the
 * class (ROLE in shared/kit.ts: marine 0, ninja 1, hunter 4), `size` the fighters a squad has,
 * `cost` its price in points, `about` the line the requisition screen shows. What is not spent goes
 * to the bank at the drop; a wiped squad is bought back for REBUY_SHARE of its type's price.
 */
export const [BUDGET, MAX_SQUADS, MAX_SIZE, REBUY_SHARE] = [300, 4, 4, 0.5];

/** Everyone: room for the biggest force a side may requisition, MAX_SQUADS squads of MAX_SIZE. */
export const ALL = 2 * MAX_SQUADS * MAX_SIZE;

/**
 * Seconds a server's requisition waits for its commanders (multiplayer lot 6, 2026-12-21, chosen by
 * the lot's agent): from the first seat taken, a human seat not ready by then deploys
 * DEFAULT_FORCE, so that a page left open never holds the other side for good.
 */
export const READY_WAIT = 60;

/**
 * A kind of squad a side may requisition. `rank` and `weapons` are its loadout (2026-12-20, so that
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
/** Today's force (Assault, Scouts, Heavy: 250 points), the screen's first pick: Deploy keeps the old match. */
export const DEFAULT_FORCE: readonly number[] = [0, 1, 2];
/**
 * The forces the enemy commander picks from, by index into SQUAD_TYPES, each within BUDGET
 * (force.test.ts): today's, 2 Assault and a Heavy (270), 2 Assault and 2 Scouts (280), a Heavy and
 * 2 Scouts (230).
 */
export const ENEMY_FORCES: readonly (readonly number[])[] = [
  [0, 1, 2],
  [0, 0, 2],
  [0, 1, 1, 0],
  [2, 1, 1],
];
/** The forces it picks from when its budget pays for none of those (a low level's, FOE_BUDGET). */
export const SMALL_FORCES: readonly (readonly number[])[] = [
  [0, 1, 1],
  [0, 0],
  [2, 1],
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
 * INCOME_BASE a second and INCOME_POINT more for each control point it holds. A squad with
 * TOP_UP_AT fighters up or fewer is topped up for TOP_UP; one wiped out is bought back whole for
 * REBUY_SHARE of its type's cost (force.ts rebuyOf()); they land DROP_DELAY seconds later at its side's landing zone, LANDING metres from its
 * base toward the middle. The generator (B) cuts the price by GENERATOR_CUT.
 */
export const [INCOME_BASE, INCOME_POINT] = [1, 1];
// TOP_UP_AT 3 (the main session, 2026-12-20; 2 at first): a squad one short may be topped up.
export const [TOP_UP_AT, TOP_UP, DROP_DELAY] = [3, 20, 15];
export const [GENERATOR_CUT, LANDING] = [0.25, 6];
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
 * The enemy commander spends its bank as soon as it covers a buy (lot 4, 2026-12-20: buying at
 * most every COMMAND_EVERY seconds, it banked up to ~588 points): a wiped squad first, then the
 * weakest. A top-up keeps RESERVE (the dearest rebuy, Heavy's) in the bank while another squad is down to NEAR_WIPE
 * fighters or fewer, close to wiping, so that its buy-back is not starved.
 */
export const NEAR_WIPE = 1;
export const RESERVE = Math.max(...SQUAD_TYPES.map(t => Math.round(t.cost * REBUY_SHARE)));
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
 * (B lies 56 m from either flank on Highline).
 */
export const RADAR_R = 40;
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
