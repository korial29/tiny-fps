// The tactics' vehicles in numbers (the user, 2026-12-22: "jeeps and planes among the means
// available when the match is created, bought with points too, commanded in the tactics view; a good
// means of reinforcement and reconnaissance"; the plane, later that day, a last chance no one buys:
// chance.ts). Metres, seconds and m/s unless said. No DOM.
import { ALL } from '../data';

/** The jeeps a side may have at most, on top of its squads; the bodies kept for each one's crew. */
export const [MAX_VEHICLES, SEATS_OF] = [2, 2];
/** The place of a side's plane, after its jeeps', and a side's places in all. */
export const LAST = MAX_VEHICLES;
export const SLOTS = MAX_VEHICLES + 1;
/** The bodies of a room with vehicles kept for their crews: the ids after the squads' (ALL); a plane has its pilot alone. */
export const CREW = 2 * (MAX_VEHICLES * SEATS_OF + 1);
export const BODIES = ALL + CREW;

/** What a side may buy: `cost` in points, `crew` included in it, `about` a line on it. */
export interface VehicleKind {
  name: string;
  cost: number;
  crew: number;
  about: string;
}
/** The kinds, by the index the wire and the shop name them with. */
export const JEEP = 0;
export const PLANE = 1;
/**
 * Those for sale, by kind: the jeep alone, the plane being a last chance (the user, 2026-12-22). A
 * jeep's first prices, 70 then 50, made it a poor buy: a squad of about that price in its place won
 * 15 of 16 matches, AI against AI. Stronger instead of cheaper (the user, 2026-12-22): with GUNS,
 * PLATING and BLASTED a side with a jeep wins 11 of 24 against one with Scouts.
 */
export const VEHICLE_KINDS: readonly VehicleKind[] = [
  { name: 'Jeep', cost: 50, crew: 2, about: 'Driver and gunner: fast, fires on the move.' },
];

/**
 * The share of its price a lost jeep is bought again at. The squads had the same until the user's
 * 2026-12-24 (a lost squad is bought anew, at full price); the jeep keeps it.
 */
export const AGAIN_SHARE = 0.5;

/**
 * The last chance (chance.ts; the user, 2026-12-22): a side gets one free plane a match once the
 * enemy holds the majority of the points (all of them until 2026-12-23) and this share at most of
 * the most fighters it has had at once is left, up or on their way; it is on its pad COMES_IN
 * seconds later.
 */
export const [LEFT, COMES_IN] = [0.5, 5];
/**
 * The fighters a side must have had at once for that share to count (the user, 2026-12-24): a side
 * starts with one squad, and half of it lost in the first minute is no last stand. About two squads.
 */
export const RAISED = 8;
/**
 * The most fighters of the free squad that comes with the plane (the user, 2026-12-23: the plane
 * alone turned round no more matches than without it), by the usual drop, DROP_DELAY seconds on:
 * a new squad of the kind lost last while a slot is free, else the fallen of the neediest one (the
 * user, 2026-12-24).
 * Measured then: 6 lost matches of 34 won with it, 3 without; two squads brought back, 11 of 23.
 */
export const FREE_MEN = 4;

/** Seconds an arrival waits for someone standing on its spot, and the metres round it that count. */
export const [CLEAR_WAIT, CLEAR_R] = [3, 3.5];

// ---- The jeep (jeep.ts, grid.ts).

/** Metres of floor clear of any solid, step or drop round its middle: asked, and preferred. */
export const [WIDE, ROOMY] = [2.3, 4];
/** The least it counts on between two points of its way as it drives. */
export const NARROW = 1.6;
/** What a metre nearer to a solid than ROOMY costs a way, in shares of its length. */
export const TIGHT = 0.35;
/** The most two cells a metre apart may differ in height: a ramp's fifth and its micro-steps. */
export const SLOPE = 0.36;
/** The body over the floor: what a solid must reach, and stand under, to stop it. */
export const [SILL, ROOF] = [0.45, 1.9];
/** Metres kept clear round each plane's pad. */
export const PAD_CLEAR = 6;
/** Its speed on a straight way, the least through a bend, and the pull sideways it takes one with (m/s²). */
export const [FAST, BEND, GRIP] = [17, 5, 7];
/** Metres ahead on its way it steers at: at rest, and more for each m/s. */
export const [LOOK, LOOK_V] = [4, 0.3];
/** What it counts on its brakes for (m/s²), and the metres from its spot it is there at. */
export const [BRAKES, THERE] = [7, 2.5];
/** On an attack: it stops within this range of its foe once it sees him. */
export const RANGE = 24;
/** Seconds between two ways planned after a foe who moves, and the metres he must have moved. */
export const [REPLAN, MOVED] = [1, 5];
/** Stuck: slower than CRAWL for STUCK seconds under way, it backs out for BACK_UP seconds and plans afresh. */
export const [CRAWL, STUCK, BACK_UP] = [1, 1.2, 1.1];
/** Backed into a wall, or up to one, for this long (seconds) as it turns round: the other way. */
export const WALL = 0.35;
/** Metres ahead it looks for another vehicle in its way, and how far aside it goes round it. */
export const [MEET, ROUND] = [14, 3.2];

// ---- The plane (plane.ts).

/**
 * Its height over the ground (the user, 2026-12-22: 20 to 25 m), one level for each side's.
 * Which side takes the first is drawn for each match (fleet.ts
 * `low`): the lower of two planes meeting comes out better, and red, always the lower, lost 2 of
 * them to blue's 11 in 80 mirrored openings (13 to 3 with the levels exchanged, 2026-12-22).
 */
export const LEVELS: readonly number[] = [21, 24];
/** Its speed on a straight way, and round a patrol or a foe. */
export const [CRUISE, TURN_V] = [30, 18];
/** The radius it circles a patrol's spot or a foe at, and how far round it ahead of itself it flies at (radians). */
export const [CIRCLE, CARROT] = [24, 0.5];
/** Metres kept from the map's edge. */
export const EDGE = 14;
/** The climb and the sink at most, and the sink's last metres. */
export const [CLIMB, SINK, TOUCHDOWN] = [8, 6, 1.6];
/** Metres off a pad's middle it comes down within. */
export const OVER_PAD = 1;
/** Metres round it it keeps other ships out of, level and in height. */
export const [APART, APART_Y] = [18, 4];
/**
 * Two planes on their way through one another (within MEETS metres, in SOON seconds): the higher one
 * goes over, HOP metres up for the while. Their levels alone let banked wings touch.
 */
export const [MEETS, SOON, HOP] = [16, 2.5, 5];
/** The ground a plane lifts the fog from, whatever stands on it: a fighter's is FOG_R 35. */
export const PLANE_FOG = 55;

// ---- Their lasers (guns.ts).

/**
 * A jeep's, then a plane's: ticks between two bursts, the salvos of two bolts in one, the ticks
 * between these, the reach in metres and the error (radians, side to side). Far below the trigger
 * held down, 7 salvos a second.
 * A plane's three times as often and a salvo longer (every 40, burst 3) wiped a Scouts squad in 16
 * fights of 16, once unhurt, and still turned round only 2 lost matches of 23 (2026-12-22). With
 * the majority's trigger the side given this one won 5 matches of 36, 7 without it; every 60, burst
 * 3, spread 0.02, PLATING 8 and COMES_IN 2 won 6 of 24, 2 without, but a Scouts squad in 32 fell
 * to it unhurt (2026-12-23).
 */
export const GUNS: readonly {
  every: number;
  burst: number;
  gap: number;
  range: number;
  spread: number;
}[] = [
  { every: 120, burst: 2, gap: 10, range: 45, spread: 0.04 },
  { every: 120, burst: 2, gap: 10, range: 60, spread: 0.04 },
];

// ---- The fighters against them.

/**
 * The hp of shots a jeep's hull, then a plane's, turns into one (Room.plating): without it four
 * marines downed a plane in a second (measured, 2026-12-22), for they fire at one hull together.
 * A plane's 10 (15 while it was bought) lets one Assault squad alone down it in 10 to 15 s (the
 * user, 2026-12-22): 12 s in the middle of 16 fights.
 */
export const PLATING: readonly [number, number] = [4, 10];
/** The share of a blast (a rocket, a grenade) a jeep's, then a plane's, takes: two grenades downed a jeep. */
export const BLASTED: readonly [number, number] = [0.5, 0.5];
/**
 * The hp a Hunter's harpoon or disc counts for against the plating (Room.pierce): the harpoon goes
 * through a man, yet as one hp it took 40 to down a jeep, and Heavy never did (measured, 2026-12-22).
 */
export const PIERCE = 16;

/**
 * A squad sent after a vehicle, a jeep then a plane, stands within REACH of it, on the ground, and
 * follows it past FAR_OFF: farther for a plane, which circles over it.
 */
export const REACH: readonly [number, number] = [18, 20];
export const FAR_OFF: readonly [number, number] = [28, 38];

// ---- The AI commander (ai.ts).

/** The squads it wants on the field before it buys a jeep (the user, 2026-12-24). */
export const ARMY = 3;
/** Seconds between two jeeps it buys during the match, and the points it leaves in the bank beside its reserve. */
export const REST = 45;
/**
 * Metres ahead of its strongest squad, toward where that goes, its jeep and its plane keep: sent
 * straight to the point they got there alone, long before it, and died there (measured, 2026-12-22).
 */
export const AHEAD: readonly [number, number] = [6, 22];
/** Metres its jeep leaves its squad by for an enemy it sees. */
export const FORAY = 40;
