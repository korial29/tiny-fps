// The landing's numbers (mode 'assault', docs/ASSAULT.md). The mode, its phases (the bunkers, then
// the summit), the barge waves and the two rounds with sides swapped are the user's (2026-12-19);
// the figures are the main session's, on the user's delegation the same day (issue #968).
import { TICK_HZ } from '../constants/core';
import type { ClassKey, WeaponOf } from '../rank';

/** The team that attacks the first round (red); blue attacks the second, the sides swapped. */
export const FIRST_ATTACK = 0;

/** The rounds of a match, the sides swapped between them. */
export const ROUNDS = 2;

/** Seconds a round lasts at most: it ends sooner when the attackers take the summit. */
export const ROUND = 360;

/**
 * Seconds the one round of the conquest's landing lasts at most (Rules.landOnce; the user,
 * 2026-12-24: "one round only, it is too long; the attackers take the hill in 5 minutes and win, or
 * lose"). Battle and multiplayer keep ROUNDS rounds of ROUND seconds (the user, the same day).
 */
export const ONLY_ROUND = 300;

/** Seconds between two barge waves: a wave sets out on each lane every WAVE seconds of the round. */
export const WAVE = 10;

/** Seconds a barge runs from its lane's start to its grounding, where the ramp drops. */
export const RUN = 6;

/**
 * Seconds the round's first barges sail before that run, from further out: 15 in all to the sand (the
 * user, 2026-12-31: "the first landing must take longer", the chief's words and the bursts round the
 * hull in it; the figure is the main session's). The round lasts as much longer, its clock standing
 * meanwhile. Not a multiple of WAVE: no wave sets out as the run starts.
 */
export const LEAD = 9;

/**
 * The slots of a barge, standing, in metres in its frame: [across, back], `across` to the right of
 * its heading, `back` behind the bow (BargeLane.to). Four runners a barge, two by two.
 */
export const SLOTS: readonly (readonly [across: number, back: number])[] = [
  [-0.8, 2.5],
  [0.8, 2.5],
  [-0.8, 4.1],
  [0.8, 4.1],
];

/**
 * Seconds a grounded barge stays after its last rider has got off, its ramp down for the first of
 * them (the user, 2026-12-22: "keep the barge's door open until everybody has got off"; the figure
 * is the main session's, the same day).
 */
export const LINGER = 1.5;

/**
 * Seconds aground after which whoever is still aboard is set down on the sand, LAND_OUT metres past
 * the ramp's foot, so that an idle player does not hold a lane all round (the main session's
 * default, 2026-12-22).
 */
export const STAY = 20;
export const LAND_OUT = 0.8;

/**
 * The weapons each class comes with at every spawn of an unranked landing, by their ids in
 * rank/data.ts, full (assault/arms.ts); the racks give the others. The user, 2026-12-22: "everyone
 * starts with an assault rifle and a pistol, the Hunter blade and pistol, the xeno nothing". The
 * ninja, whom he did not name, is the main session's default the same day: his katana and shuriken.
 */
export const LAND_ARMS: { readonly [C in ClassKey]: readonly WeaponOf<C>[] } = {
  marine: ['rifle', 'pistol'],
  ninja: ['katana', 'shuriken'],
  hunter: ['blades', 'pistol'],
  xeno: [],
};

/** Seconds a bunker's zone must be held by the attackers alone, in total, for the bunker to fall. */
export const TAKE = 15;

/** Seconds the summit must be held by the attackers alone, in total, once unlocked, to win the round. */
export const HOLD = 10;

/**
 * Metres round a seat of the rear within which another living body makes a defender's draw take an
 * other one (assault/rear.ts): a spawn's SPAWN_CLEAR. The random draw is the user's (2026-12-22),
 * the figure the main session's.
 */
export const REAR_CLEAR = 2;

/**
 * Seconds a defender lies down before he comes back at the rear (Assault.rear): 10 since the user,
 * 2026-12-22 ("more time for the defenders to respawn: 10 s"; 5 before).
 */
export const DEFEND_DOWN = 10;

/**
 * Once the summit is unlocked a defender lies DEFEND_LATE seconds instead of DEFEND_DOWN (2026-12-20,
 * the main session on the user's delegation, issue #965: 8 s then). 14 s, and HOLD 10 s for 20,
 * since 2026-12-22, the main session's figures: every wave now crosses the beach, all round (the
 * user: "the beach must be the main challenge of the map"), and no longer comes back at a fallen
 * bunker, so fewer attackers reach the top at a time.
 */
export const DEFEND_LATE = 14;

/** How high a zone (HoldZone) reaches over its foot, metres: a body whose feet are higher is out. */
export const HOLD_H = 4;

/** How far under a zone's foot feet still count, metres: the hill slopes away round it. */
export const HOLD_BELOW = 2;

/**
 * Rules.timeLimit in this mode, seconds: both rounds and a second to spare. The rounds end the match
 * themselves (Assault.done), never this clock.
 */
export const ASSAULT_TIME = ROUNDS * (LEAD + ROUND) + 2;

/** Rules.timeLimit of a landing of one round (Rules.landOnce), a second to spare as ASSAULT_TIME. */
export const ONLY_TIME = LEAD + ONLY_ROUND + 2;

/** No summit taken: the round's time on the wire (AssaultState.first) and in Assault.took. */
export const NONE = -1;

// The bunkers' and the nests' laser machine guns (assault/gun.ts, issue #961): mounted by a player or a bot, never
// automatic, a 100° arc, about 4 s of fire before it overheats, about 3 s to cool (the user,
// 2026-12-19). The figures are the main session's, on the user's delegation the same day.

/** Metres from a body's feet to the gunner's place (gunSpot()) within which USE mounts the gun. */
export const GUN_REACH = 1.5;

/**
 * Radians the gun turns either side of its seat's yaw (±50°: the 100° arc), tilts up (25°) and down:
 * 45° since the user, 2026-12-22 (25° before): on the cliffs, floor at y 30, it reaches the sand as
 * far as the seawall; the rock's lip before the slit keeps the cliffs' foot out of its fire.
 */
export const GUN_YAW = (50 * Math.PI) / 180;
export const GUN_PITCH = (25 * Math.PI) / 180;
export const GUN_DOWN = (45 * Math.PI) / 180;

/** Metres the pivot (BunkerDef.gun) stands over the gunner's feet, and ahead of them along its yaw. */
export const GUN_UP = 1.4;
export const GUN_BACK = 0.7;

/**
 * Bolts a second while FIRE is held, and the health each takes from whom it hits. 2026-12-19
 * (the main session, on the user's delegation): 1, not the ticket's 9, which was written for a
 * 100-point health; HP_MAX is 8, so a held burst downs a bare runner in under a second, while the
 * bolts' travel and the arc leave a runner between cover a chance. 2 since 2026-12-22 (the user:
 * "raise their damage"; the figure is the main session's): four hits down a bare runner. 3, three
 * hits, since later that day (the user allowed it if the bunkers are taken too fast; the main
 * session's figure): with the defenders 10 s down the attack won every round. 2, four hits, since
 * 2026-12-24 (the user: the bolts as fast as bullets, "but reduce the damage a little"). 1, eight
 * hits, since 2026-12-31 (the user: the landing is too hard, "reduce the bunkers' guns' damage").
 */
export const GUN_RATE = 12;
export const GUN_HP = 1;

/**
 * Metres from the pivot to the muzzles, along the aim, and a bolt's range: 130 since 2026-12-22 (90
 * before), the beach made longer (the user: "make the beach longer"): from a bunker's gun, at y 31 and
 * x 101, a runner at the new shore (x -20) is 125 m off.
 */
export const GUN_MUZZLE = 1.1;
export const GUN_RANGE = 130;

/**
 * Seconds of fire that overheat the gun, and seconds an overheated gun takes to cool. Its heat is
 * whole: a tick of fire adds GUN_COOL, a tick without takes GUN_FIRE, so that GUN_FIRE seconds of
 * fire fill GUN_HEAT and GUN_COOL seconds empty it, with no fraction for the host and the client to
 * round apart: 720.
 */
export const GUN_FIRE = 4;
export const GUN_COOL = 3;
export const GUN_HEAT = GUN_FIRE * GUN_COOL * TICK_HZ;

// Shell fire on the beach (issue #964, docs/ASSAULT.md "Shell fire"): explosions at random spots of
// the beach that hurt both teams, announced by a whistle and a mark (the user, 2026-12-19). The
// figures are the main session's, on the user's delegation the same day, in this game's health:
// HP_MAX 8 and an armour of 3, so SHELL_HP at the centre downs a body through full armour.

/**
 * Seconds between two shells' hits, at least and at most: each gap drawn from the match's seed. A
 * hit about every second since 2026-12-22 (the user: "raise the shells' frequency", "the beach must be
 * the main challenge of the map"; the figures are the main session's); 3 to 4 before.
 */
export const SHELL_GAP: readonly [min: number, max: number] = [0.8, 1.3];

/** Metres between two shells announced at once: there is always a way between the marks (the main session, 2026-12-22). */
export const SHELL_APART = 8;

/** Seconds a shell is announced (Snapshot.assault.shells: its mark and its whistle) before it hits. */
export const SHELL_WARN = 1.5;

/** The health a shell takes within SHELL_CORE metres, falling in a line to nothing at SHELL_R. */
export const SHELL_HP = 12;
export const SHELL_CORE = 2;
export const SHELL_R = 6;

/** Metres a shell's spot keeps off a barge lane's grounding point (BargeLane.to) and every spawn. */
export const SHELL_CLEAR = 8;

/**
 * Metres a shell's spot keeps off the box of every cover on the beach, and how high over the ground a
 * brush rises to be one (the user, 2026-12-22: the random shells never fall where there is cover).
 * The figures are the main session's rule, measured that day: 4.1 m leaves 28 % of the band (25 % at
 * least was asked; 5 m leaves 19 %), and a runner tight against his cover, 0.4 m off its box, stands
 * 3.7 m off at the nearest: 7 of his 8 health at most, where 4 m would take all 8.
 */
export const SHELL_COVER = 4.1;
export const SHELL_COVER_H = 0.6;

/**
 * Spots drawn for a shell before it is given up (all too near a grounding, a spawn or a cover): 48
 * from 24 on the cliffs' map, where 12 % of the band is free (2026-12-22), so that under 1 % of the
 * shells are skipped. 63 at most (rear.ts).
 */
export const SHELL_TRIES = 48;

/** Metres over the sand the burst is, so that the sand itself hides no one from it. */
export const SHELL_UP = 0.3;

/**
 * The blast's throw within SHELL_CORE, falling off as the damage does: SHELL_KNOCK m/s away from
 * the burst along the ground (stumble(), the Hunter's ring's and the katana's throw, for
 * SHELL_STUN ticks) and SHELL_LIFT m/s up, a rocket jump's toss. The rocket's blast pushes no one
 * in this game (rocket/), so the shell takes the stumble every other blow uses.
 */
export const SHELL_KNOCK = 10;
export const SHELL_LIFT = 5;
export const SHELL_STUN = 24;

// Barbed wire (AssaultDef.wires, assault/wire.ts): the wire itself is the user's (2026-12-22: "barbed
// wire, so that the attackers do not get into the bunker too easily"); the figures are the main
// session's, the same day.

/** The speed on the floor plane, m/s, a body caught in the wire is held to. */
export const WIRE_SPEED = 1.5;

/** The health the wire takes for each second spent in it. */
export const WIRE_HP = 1;

/** Metres under the wire's ground line feet are still caught: the ground dips under it. */
export const WIRE_BELOW = 1;

/** Metres past the wire's edge a bot caught in it makes for (bot/assault/): 1 until 2026-12-22, when it stopped short of it, at the mesh's edge. */
export const WIRE_PAST = 2;

/** Seconds at most the match's first barges wait for a first person to load and to enter the game: a room where nobody plays yet is held by nobody (2026-12-31). */
export const FIRST_WAIT = 60;
