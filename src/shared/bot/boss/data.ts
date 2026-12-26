// The bots' numbers in the Dictator's fight (bot/boss/, boss/; the main session's brief, 2026-12-20):
// his guards hold the palace's high ground and cover and push south, red's bots kill the guards,
// then spread round him in the duel and round his shell, whose balls they dodge; he duels with the
// katana. Distances in metres, times in ticks (TICK_HZ a second).
import type { Vec3 } from '../../nav';
import { GALLERY, ROSTRUM, PALACE_KEY } from '../../palace/data';

/**
 * Red's ranged bots in the duel keep DUEL_MIN to DUEL_MAX from him, at DUEL_R (the brief's 6 to 15 m:
 * out of his cuts and his lunge, near enough to hit him), each at its own angle about the way to red's
 * side, DUEL_SPREAD radians apart.
 */
export const [DUEL_MIN, DUEL_R, DUEL_MAX, DUEL_SPREAD] = [6, 10, 15, 0.9];

/**
 * Red's blades in the duel stand MELEE_R from him (inside a cut's 2.6 m), behind him, MELEE_SPREAD
 * radians apart: out of the front of his swing, not stacked in one arc.
 */
export const [MELEE_R, MELEE_SPREAD] = [2, 0.8];

/** Phase 1: red's ranged bots shoot a guard from STANDOFF, its blades run at him. */
export const STANDOFF = 9;

/**
 * The Dictator's choice of a foe in the duel (fight()'s score, metres off it): the one who aims at
 * him within DANGER_R counts DANGER metres nearer, one at LOW health or under LOW_PULL more.
 * The person (his nemesis) counts NEMESIS nearer in NEMESIS_SHARE of the windows of NEMESIS_TICKS
 * (drawn from the match's seed and the window): on purpose sometimes, never all the time.
 */
export const [DANGER_R, DANGER, DANGER_CONE] = [15, 4, 0.3];
export const LOW_PULL = 3;
export const [NEMESIS, NEMESIS_SHARE, NEMESIS_TICKS] = [12, 0.4, 8 * 60];

/**
 * He steps back RETREAT metres for RETREAT_TICKS when SURROUND reds or more stand within CROWD_R,
 * then fights at least RETREAT_GAP ticks before the next.
 */
export const [SURROUND, CROWD_R, RETREAT, RETREAT_TICKS, RETREAT_GAP] = [3, 3.5, 4, 40, 120];

/**
 * His katana in the duel (docs/BOSS.md): in reach (under REACH) light cuts across, from the left, from the
 * right, CUT_GAP ticks at least between two (no two blows within 0.6 s); the room counts them, then
 * tells his heavy blow (room/boss/saber.ts). ARC_FROM to ARC_TO off, now and then (ARC_SHARE a tick in
 * that band), an arc of energy (SPECIAL alone), one each ARC_GAP: his reach on the ranged, up to
 * ARC_UP metres over him (a gallery). No lunge, no dash at his mark any more (the user, 2026-12-24:
 * to be his target was a sure death): only the charge is fast, and it is told.
 */
export const REACH = 2.5;
/** In reach he cuts with his look within CUT_CONE radians of his foe: the across cuts' arc is 1.4. */
export const CUT_CONE = 0.9;
export const CUT_GAP = 38;
export const [ARC_FROM, ARC_TO, ARC_SHARE, ARC_GAP, ARC_UP] = [5, 13, 0.04, 150, 4];

/**
 * Red against his told blows: a bot sees a bolt's mark on the floor its Persona's reaction after it
 * shows, and leaves it for DODGE_WAY metres off, BOLT_CLEAR past the bolt's edge; it weighs each
 * heavy blow and charge once, and steps out of its line DODGE_SHARE of the time and its Persona's
 * `duck` more, when within DODGE_NEAR (a heavy) or DODGE_LANE metres of the charge's line.
 */
export const [DODGE_WAY, BOLT_CLEAR] = [2.6, 0.5];
/**
 * It weighs each mark once too, and leaves it MARK_SHARE of the time and its Persona's `duck` more:
 * bots that left every one took 4 hits a minute of 130 bolts, all four together (2026-12-24).
 */
export const MARK_SHARE = 0.25;
export const [DODGE_SHARE, DODGE_NEAR, DODGE_LANE] = [0.3, 4.5, 1.8];
/** Against the Jarl (jarl.ts): stepping back, a bot goes AWAY_PAST his reach; its blades wait JARL_WAIT from him between his openings; no spot nearer than BOUND_IN to his arena's edge. */
export const [AWAY_PAST, JARL_WAIT, BOUND_IN] = [0.8, 5, 1];
/**
 * Against the Dreadnought (dread.ts): its blades strike from DREAD_BLADES off its axis (a hull of 1.1 m,
 * its own body and a hand's breadth), its guns from DREAD_GUNS; a bot ducks DUCK_AHEAD ticks before a beam is over it, till DUCK_PAST after.
 * A blade DWELT ticks at its feet steps out to DREAD_OUT before it stamps, then comes back.
 */
export const [DREAD_BLADES, DREAD_GUNS, DUCK_AHEAD, DUCK_PAST] = [2, 9, 16, 8];
export const [DWELT, DREAD_OUT] = [60, 4.4];
/**
 * Against Kazehime (kaze.ts): a priest leaves his shrine for a red within PRIEST_FAR of it. In the eye red keeps
 * EYE_IN from its edge, its guns EYE_GUNS from its middle, its blades EYE_BLADES, near the updrafts; up one, a bot
 * goes at her from RIDE_UP metres. It jumps a flat blade GALE_JUMP ticks before it comes, and leaves GALE_SIDE more
 * than a body's room beside an upright one.
 */
export const PRIEST_FAR = 8;
export const [EYE_IN, EYE_GUNS, EYE_BLADES, RIDE_UP] = [2, 5, 3.5, 3.5];
export const [GALE_JUMP, GALE_SIDE] = [13, 0.05];
/** Red's blades wait that far from the storm's middle, on red's side, till he sinks. */
export const STORM_WAIT = 8;

/**
 * Round his shell: red stands ORBS_AT from him while he throws, its blades too, where a ball is a
 * second's flight off and a gap a step wide; it closes in while he gathers, its guns to GATHER_AT, its
 * blades to BLADES_AT (out of the shell's shove, within a cut), and backs off the last GATHER_WARN.
 */
export const [ORBS_AT, GATHER_AT, BLADES_AT] = [9, 6, 2.65];
/** On its way across the hall a bot goes round the shell that far from its axis, a corner of SKIRT_TURN radians at a time. */
export const [SKIRT_R, SKIRT_TURN] = [3.6, 1.4];
/**
 * Red against his balls: a bot looks ahead ORB_AHEAD ticks each ORB_LOOK, by ORB_STEP, at the ways it could
 * run, and takes the one that meets no ball, or the last; it jumps a wave ORB_JUMP ticks before it comes. It
 * weighs each burst once, its Persona's reaction after it is told, and heeds it ORB_SHARE of the
 * time and its Persona's `duck` more.
 */
export const [ORB_AHEAD, ORB_LOOK, ORB_STEP, ORB_JUMP] = [48, 6, 6, 18];
export const ORB_SHARE = 0.4;

/**
 * Phase 1: a guard holds each post of its lane HOLD_MIN to HOLD_MAX ticks once within POST_AT of
 * it, then moves on south, toward red; past the last it hunts the nearest red. The blades (a guard
 * with no gun out) skip the posts and push at once.
 */
export const [HOLD_MIN, HOLD_MAX, POST_AT] = [180, 420, 2];

/** Where the bots go in the fight on a map: posts for the guards. */
export interface Ground {
  /** The guards' lanes (phase 1), each from north to south: a guard takes the lane of its id. */
  lanes: Vec3[][];
}

const mirror = ([x, y, z]: Vec3): Vec3 => [-x, y, z];
const gallery: Vec3 = [GALLERY.x + 2.5, GALLERY.top, -8];
const rostrum: Vec3 = [ROSTRUM.x + ROSTRUM.w / 2, ROSTRUM.top, ROSTRUM.z + ROSTRUM.d / 2];

/**
 * The palace's (palace/data.ts; reachable from both teams' spawns: boss.test.ts): the guards up the
 * rostrum and along the gallery east and west, or by the north cover then across the floor.
 */
export const GROUNDS: Record<string, Ground> = {
  [PALACE_KEY]: {
    lanes: [
      [rostrum, gallery, [gallery[0], gallery[1], 5]],
      [
        [0, 0, -17.5],
        [0, 0, -3],
        [4, 0, 12.6],
      ],
      [mirror(rostrum), mirror(gallery), [-gallery[0], gallery[1], 5]],
    ],
  },
};
