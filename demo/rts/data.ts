// The tactics camera's numbers (a proof of concept, 2026-12-19: does the engine draw a Ground
// Control-like view of a match?). Heights are over the flags' mean height, the level the fights
// keep to on every map (Highline's roofs stand 94 m over its street).
import { PAD_AT, PLANT_AT, RELAY_AT } from './buildings/data';

/** Metres over the fights' level: the closest and the farthest zoom, and the start. */
export const [LOW, HIGH, START] = [15, 70, 40];
/** Pitch down, radians: at the closest zoom and at the farthest (steeper from higher up), within PITCH. */
export const [PITCH_LOW, PITCH_HIGH] = [(40 * Math.PI) / 180, (60 * Math.PI) / 180];
export const PITCH = [(40 * Math.PI) / 180, (65 * Math.PI) / 180] as const;
/** Degrees added to the game's 70° field of view: a longer lens flattens the view as a tactics game's. */
export const FOV_ADD = -20;
/** Pan speed in heights a second (a fixed share of what is seen, whatever the zoom). */
export const PAN = 1.2;
/** Turn speed (Q/E), radians a second; the mouse's radians a pixel with the right button held. */
export const TURN = 1.6;
export const DRAG_TURN = 0.006;
/** The zoom's factor a wheel notch (deltaY 100). */
export const ZOOM = 1.15;
/** CSS pixels from the window's edge that pan. */
export const EDGE = 8;
/** Metres the target may stray past the brushes' box and the bases' box, each. */
export const [MARGIN, BASES_MARGIN] = [10, 60];
/** The key that switches between the tactics view and the hero's eyes (free in the game, input.ts). */
export const SWITCH = 'Tab';
/** CSS pixels a pixel of the markers (marks.ts), their outline and the hero's colour. */
export const MARK_PX = 2;
export const OUTLINE = '#14161c';
export const HERO_COLOR = '#ffd23f';
/** The sun's shadow window in the tactics view: centred on the target, this many heights a side, SUN_AREA at least. */
export const SHADOW_SPAN = 2.6;
/** The fog's density in the tactics view, times the map's: from 70 m up Highline's haze washed the city out. The hero's eyes keep the map's. */
export const FOG = 0.35;

// ---- The tactics layer (lot 1, 2026-12-19, decided by the main session after Ground Control):
// squads, orders, control points, an enemy commander; no base building, no respawn.

type Vec3 = [number, number, number];

/** Squads a side and fighters a squad: 3 × 4, 12 a side. */
export const [SQUADS, SQUAD_SIZE] = [3, 4];
/** Each squad's class (ROLE in shared/kit.ts: marine 0, ninja 1, hunter 4) and its name. */
export const SQUAD_ROLES = [0, 1, 4] as const;
export const SQUAD_NAMES = ['Assault', 'Scouts', 'Heavy'] as const;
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
 * REBUY; they land DROP_DELAY seconds later at its side's landing zone, LANDING metres from its
 * base toward the middle. The generator (B) cuts the price by GENERATOR_CUT.
 */
export const [INCOME_BASE, INCOME_POINT] = [1, 1];
// TOP_UP_AT 3 (the main session, 2026-12-20; 2 at first): a squad one short may be topped up.
export const [TOP_UP_AT, TOP_UP, REBUY, DROP_DELAY] = [3, 20, 40, 15];
export const [GENERATOR_CUT, LANDING] = [0.25, 6];
/**
 * The enemy commander spends its bank as soon as it covers a buy (lot 4, 2026-12-20: buying at
 * most every COMMAND_EVERY seconds, it banked up to ~588 points): a wiped squad first, then the
 * weakest. A top-up keeps RESERVE (one REBUY) in the bank while another squad is down to NEAR_WIPE
 * fighters or fewer, close to wiping, so that its buy-back is not starved.
 */
export const [NEAR_WIPE, RESERVE] = [1, REBUY];
/**
 * The fog over the enemy's markers (lot 2): an enemy shows within FOG_R metres of a fighter of
 * ours, or in his line of sight up to SIGHT_R; the relay (A) shows them all. Seconds between two
 * looks.
 */
export const [FOG_R, SIGHT_R, FOG_EVERY] = [35, 120, 0.25];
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
/** Metres between a squad's spot and its fighters' places (a loose ring). */
export const SLOT_R = 2.5;
/**
 * A follower farther than this many metres from the hero (Tab) runs straight for the hero's own
 * place, his way planned afresh every RUSH_REPLAN ticks, rather than for his place in the ring.
 */
export const [RUSH, RUSH_REPLAN] = [25, 30];
/** Seconds between the enemy commander's looks at the field. */
export const COMMAND_EVERY = 4;
/** Seconds the move flag stands where an order lands. */
export const FLAG_TIME = 1.5;
/** CSS pixels of a mouse travel under which a press is a click, not a drag. */
export const CLICK_PX = 5;
/** CSS pixels from a marker a click picks it within. */
export const PICK_PX = 14;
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
