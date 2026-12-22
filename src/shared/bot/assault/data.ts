// The bots' numbers in the landing (bot/assault/, mode 'assault', docs/ASSAULT.md "Bots"). The
// behaviours are the main session's, on the user's delegation (2026-12-19): a gully per attacker
// spread over the three, a marked shell spot avoided within 7 m, a gun's burst waited out behind
// cover, one defender a standing bunker's gun, an attacker on a fallen bunker's gun within 6 m. The
// other figures are this lot's own (issue #965), on the same delegation.

/** Metres from a marked shell's spot (Snapshot.assault.shells) a bot keeps off during its warning. */
export const SHELL_SHY = 7;

/** Metres past SHELL_SHY a bot flees to from a marked spot: out of the ring with room to spare. */
export const SHELL_PAST = 1.5;

/** Radians off straight away from a marked spot a bot tries in turn to flee to, clear of the other marks. */
export const FLEE_TURNS = [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8];

/**
 * The cover spots on the beach (coverOf()): sampled every COVER_GRID metres from the shore to the
 * gully's point, within COVER_LANE metres of its lane along z, kept where a crouched eye (LOW_EYE)
 * is hidden from every bunker's gun.
 */
export const COVER_GRID = 1;
export const COVER_LANE = 10;

/**
 * Metres from one cover spot to the next one aimed for along x (the rows stand about 9 m apart),
 * the least a next one is ahead, and how far ahead it may be before each metre counts twice.
 */
export const COVER_STEP = 9;
export const COVER_MIN = 4;
export const COVER_MAX = 15;

/** Metres along z a cover spot off the lane counts as metres along x away from the one aimed for. */
export const COVER_SIDE = 0.6;

/** Metres from a cover spot within which a bot is there (it waits there, crouched). */
export const AT_COVER = 1.2;

/** Seconds a bot waits at a cover spot, at most, for a gun to stop firing: it never stays pinned. */
export const WAIT_MAX = 5;

/** Ticks since a gun's heat last rose during which it counts as firing (its burst goes on). */
export const BURST_TICKS = 20;

/**
 * Off a grounded barge (ashoreYaw()): bodies slower than ASHORE_SLOW m/s within ASHORE_LOOK metres
 * ahead are in the way; ASHORE_WAYS are the ways past them, metres to the right of the deck's
 * middle, and a body ASHORE_WIDE metres to the side of one is clear of it.
 */
export const ASHORE_SLOW = 1;
export const ASHORE_LOOK = 2.4;
export const ASHORE_WAYS = [0, -1.2, 1.2];
export const ASHORE_WIDE = 0.9;

/** Metres short of a gully's point (AssaultDef.gullies) along x at which a bot is past the beach. */
export const PAST_WALL = 2;

/**
 * The way in to a gun (BunkerDef.door): metres from the door at which a bot is there and walks
 * straight in, and metres from it within which it is out of the bunker (insideOf()); metres up or
 * down from the gunner's place a bot inside stands at most.
 */
export const DOOR_AT = 2.5;
export const DOOR_OUT = 1;
export const DOOR_Y = 1.5;

/** Metres to the side of the straight walk from a nest's door to its gun at which a bot still goes by it (inNest()). */
export const NEST_SIDE = 1.2;

/**
 * Metres from a gunner's place within which a bot on its floor's level and in sight of it is inside
 * the bunker (insideOf()), the doorway included; the share of the way from that place to the door
 * at or past which it is (FRONT before it: outside the front wall, seen through the slit); and the
 * share at which the point in line with the door is (innerDoor()).
 */
export const INSIDE_R = 9.5;
export const FRONT = -0.1;
export const DOOR_INNER = 0.55;

/** Metres past a bunker's door, along the line from its gun, a bot going out walks to (exitOf()). */
export const EXIT_PAST = 4;
/**
 * Metres from the door past which it is no longer going out: it died inside and came back at a spawn
 * or in a barge (2026-12-22: it ran from the beach straight at the bunker's door, into the cliff).
 */
export const LEAVE_FAR = 14;

/** Metres from a fallen bunker's gunner's place within which an attacker goes to mount it. */
export const MOUNT_NEAR = 6;

/**
 * Seconds an attacker stays on a fallen bunker's gun with no foe in its arc before it gets off, and
 * seconds after that before it would mount one again.
 */
export const GUN_IDLE = 4;
export const GUN_REST = 20;

/**
 * The share of its Persona.shake a gunner's aim wanders round its target each tick (it turns at its
 * Persona.turn, and fires once its target has been in sight Persona.react ticks). The bolts are not
 * led: a runner across the arc is missed more than one who stands.
 */
export const GUN_SHAKE = 0.4;

/** Radians off its target within which a gunner holds FIRE. */
export const GUN_ON = 0.06;

/** Metres over a target's feet a gunner aims at: the chest. */
export const GUN_CHEST = 1.1;

/** Metres over the feet the sight lines that find a bot inside a bunker run (insideOf()). */
export const WAIST = 0.8;

/**
 * Before the summit: the attackers gather RALLY_BACK metres short of it, on the line from the first
 * fallen bunker, moving about within RALLY_R of the point, until RALLY_N of them are by it (fewer
 * when fewer are up ashore), or for RALLY_MAX seconds; then they go for it together.
 */
export const RALLY_BACK = 25;
/** Radians between two gullies' rally points round the summit (ralliesOf()). */
export const RALLY_FAN = 0.6;
export const RALLY_R = 8;
export const RALLY_N = 4;
export const RALLY_MAX = 20;

/**
 * Metres from a zone's edge a holder keeps its spots, ticks in the zone before it draws another,
 * and seconds more before it gives up one it does not get to.
 */
export const HOLD_EDGE = 1.5;
export const HOLD_TICKS = 90;
export const HOLD_GIVE = 6;

/** Metres over a zone's foot a holder's spot is at most. */
export const HOLD_UP = 1.5;

/** Spots drawn in a zone at most before its middle is taken. */
export const HOLD_TRIES = 48;

/** Metres from the wire a bot getting out of it is out: past the mesh's edge there (nav/geometry.ts), short of WIRE_PAST. */
export const WIRE_OFF = 0.7;
