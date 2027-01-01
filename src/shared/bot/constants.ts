import { TICK_HZ } from '../constants/core';
import { KEY } from '../types';

export const { FORWARD, BACK, LEFT, RIGHT, JUMP, SPRINT, DASH, CROUCH, FIRE, BLADE, SPECIAL } = KEY;

/** How far a bot shoots, metres, and how far it sees an enemy to fight. */
export const RANGE = 35;
/** Radians off the target a bot still shoots. */
export const CONE = 0.06;
/** Half the angle a bot sees ahead of its look, radians, and metres all round it hears an enemy. */
export const VIEW = 1.1;
export const HEAR = 5;
/** Ticks a bot remembers an enemy it fought: met again within them, he gets no warning shot. */
export const MEMORY = 180;
/** Bots that shoot to hit the same enemy at once; the others shoot past him. */
export const TOKENS = 2;
/** Metres a second across a bot's view (its own speed with the target's) that double its aim's wander. */
export const CROSS = 6;
/** Metres a shot that is meant to miss passes beside the body. */
export const PAST = 1.6;
/**
 * The share of the shots a bot means to hit that it sends past instead, at skill 0 and at 7 (the
 * user, 2026-12-01: they were too precise, 40 % should miss, by the difficulty): straight between,
 * 0.48 at the default SKILL (Persona.fail). 0.6 and 0.25, so 0.4, before the user, 2026-12-24: a
 * little less precise.
 */
export const FAIL_NOVICE = 0.65;
export const FAIL_GODLIKE = 0.35;
/** The same against a ninja, at skill 0 and at 7: as before (the user, 2026-12-24: ninjas must get hurt). */
export const FAIL_NINJA = [0.6, 0.25] as const;
/**
 * A ninja bot is less precise still (the user, 2026-12-24: next to impossible to beat): the share of
 * its shots that go past on top of the above, the share of its katana's cuts that go wide at any
 * skill, and the radians aside they go, past the arc of every cut it makes (CUTS).
 */
export const NINJA_FAIL = 0.1;
export const NINJA_STRAY = 0.2;
export const STRAY_YAW = 1.1;
/**
 * The share of its shots a bot aims at the head (HEADSHOT, the user 2026-12-09), at skill 0 and at 7:
 * straight between, about 0.35 at the default SKILL (Persona.head). The rest go at the chest. Modest,
 * so that a bot's double damage stays rarer than a player's who aims for it.
 */
export const HEAD_NOVICE = 0.15;
export const HEAD_GODLIKE = 0.5;
/** The skill of a room's bots when its rules give none: 0 (novice) to 7 (godlike), as in UT2004. */
export const SKILL = 4;

/** One jump in DASHY that a fighting bot makes is a dash aside instead; metres it wants open for it. */
export const DASHY = 2;
export const ASIDE = 3;
/** Seconds ahead a bot looks for a ball coming at it, and how close it must pass, metres, to dash. */
export const WARN = 0.5;
export const CLOSE = 1.3;
/**
 * Ticks after it weighed a ball coming at it in which a bot weighs no other: its chance to dash
 * (Persona.duck) is drawn once a burst, not once a ball, or a burst made it dash every time (the
 * user, 2026-12-01).
 */
export const DUCK_GAP = 60;
/** Ticks without a metre of progress before a point close by counts as reached, and before a new way. */
export const STUCK_JUMP = 45;
/** Ticks a xeno pushes into a wall at its foot for a hold before the climb has failed. */
export const CLIMB_TRY = 30;
/** Ticks a swimmer swims at a top it climbs out onto (nav/swim.ts: the climb out takes fewer) before it has failed. */
export const SWIM_TRY = 240;
export const STUCK_PLAN = 180;
/**
 * Ticks a straight run to a goal is kept before a way is looked for again, and the metres the goal
 * may move before a new way: DRIFT, or that share of the way to it when it is farther.
 */
export const REPLAN = 120;
export const DRIFT = 4;
export const SHARE = 0.25;
/** Metres over the floor under a player in the air past which he is over a gap, not jumping on a roof. */
export const HOVER = 4;
/** How long a carrier waits at home for the team to break a flag exchange before joining the chase. */
export const FLAG_WAIT = 20 * TICK_HZ;
/** Metres from the enemy carrier a bot dashes into him: the tackle. */
export const TACKLE = 4;
/** Metres a bot without a gun goes out of its way to the rack. */
export const ARM = 30;
/** The keys that ask for the flak shotgun: the rail gun's and the rifle's together. */
export const FLAK = KEY.RAIL | KEY.RIFLE;
/**
 * Metres within which a bot fights with the flak shotgun, shards from one barrel, and within which
 * it fires both barrels' pellets at once when both are loaded. Farther, its other guns.
 */
export const FLAK_NEAR = 20;
export const FLAK_BLAST = 6;
/** Metres of path at most an attacker goes out of its way to a rack it lacks. */
export const RACK_WAY = 14;
/**
 * The flak rack's detour (BotGoal.onWay()): metres off the bot at most, metres the way to the enemy
 * flag grows by it at most, and the distance to that flag under which the bot goes straight on.
 */
export const FLAK_WAY = 14;
export const FLAK_OFF = 6;
export const FLAK_FLAG = 40;
/** Metres off a bot that takes no gun goes for an enemy in sight, and the most he may be above or below. */
export const HUNT = 15;
export const HUNT_Y = 2;
/** Metres from the middle of a narrow top (WorldDef.perches) a body on it stands at most. */
export const ON_TOP = 0.8;
/**
 * Metres ahead a walking bot looks for a wall or a drop, the seconds of its speed it looks for the
 * floor further on (it does not stop at once), and the share of the drop that hurts it will walk into.
 */
export const AHEAD = 1.5;
export const BRAKE = 0.3;
export const SAFE = 0.8;
/** The turns off its way a walking bot tries round a wall or a drop, radians, nearest first: back a little, last. */
export const DETOURS = [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2];
/** Metres before something low from which a bot ducks. */
export const DUCK_FROM = 0.8;
/** Metres between two looks at a stair's floor: less than its treads are deep. */
export const TREAD = 0.25;
/** The highest box a bot jumps onto on its way, metres (a standing jump lands on 1.7 m), and the floor it wants behind its edge. */
export const HOP = 1.6;
export const HOP_DEPTH = 2.5;
/** The most a walking bot turns in a tick (12 rad/s), and the turn past which it stops sprinting to strafe. */
export const WALK_TURN = 0.2;
export const SWING = 0.6;
/** Metres of open floor a bot wants ahead to dash, the least way left to bother, and ticks between two of its dashes. */
export const DASH_RUN = 7;
/** Metres more a dash on a route's run wants before the run's end: its speed takes that to fall back. */
export const LEG_ROOM = 6;
/** Metres of floor a dash wants each side of its run. */
export const WIDE = 1.2;
export const DASH_FAR = 8;
export const DASH_GAP = 120;
/** Metres of floor a bot wants on the side it strafes to. */
export const SIDE = 1.5;
/** Health a player is in trouble at or under, and metres off him an enemy makes it trouble. */
export const LOW = 3;
export const NEAR = 12;
/** Metres a bot goes out of its way to a health pack when it is in trouble, or to help a teammate. */
export const MEND = 30;
/**
 * Metres a bot's hold on what it does outweighs a teammate's lead to a job (squad()) and the way
 * to its health pack (mend()). Without it two bots at like distances from home swap the guard
 * every few ticks, and a bot whose way to a pack first leads away from it drops the pack at
 * MEND's edge and takes it back: both stand dithering. Soft collision between players (the
 * user, 2026-12-11) bunched the bots out of their spawn, and these blocks on Highline rose from
 * 6 to 15 a match; a guard on its round (ROUND) keeps its job.
 */
export const KEEP = 5;
/** Times MEND a bot keeps going for the pack it went for (mend()): its way there may lead away first. */
export const MEND_KEEP = 2;
/**
 * Metres a xeno goes out of its way to a power-up there now (Landfall's spires; the user,
 * 2026-12-06): it swims to the rock and climbs it, where a man has the columns' jumps to make.
 */
export const BOON = 45;
export const HELP = 40;
/** Ticks a bot leaves alone an enemy on a top it has no way up to from the water (a column in Landfall's lagoon). */
export const GIVE_UP = 20 * TICK_HZ;

/** Metres round its flag a guard walks, the points of its round, and the ticks it stands at one. */
export const ROUND = 5;
export const POSTS = 8;
export const PAUSE = 90;

/** Metres off its flag the ways in are watched from, and radians a guard's look sweeps either side. */
export const ENTRY = 12;
export const SWEEP = 0.35;

/** Ticks between two looks of a bot under an order for a farther point of its way straight ahead (nav/short.ts). */
export const GLANCE = 10;

/**
 * The katana's guard (the user, 2026-12-26: the bots guard, more or less by difficulty): how long
 * it is held (ticks), how often the chance of it is drawn, that chance from a novice to a godlike
 * bot, and the chance of parrying a cut seen to start.
 */
export const [GUARD_HOLD, GUARD_EVERY] = [30, 20];
/** The keys that hold it (KEY.GUARD). */
export const { GUARD } = KEY;
export const GUARD_SHARE = [0.05, 0.25];
export const PARRY_SHARE = [0, 0.2];
