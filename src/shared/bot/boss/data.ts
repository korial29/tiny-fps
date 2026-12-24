// The bots' numbers in the Dictator's fight (bot/boss/, boss/; the main session's brief, 2026-12-20):
// his guards hold the palace's high ground and cover and push south, red's bots kill the guards,
// then spread round him in the duel and flank his bunker; he duels with the katana, then holds his
// bunker with rockets. Distances in metres, times in ticks (TICK_HZ a second).
import type { Vec3 } from '../../nav';
import { BUNKER, COVER, GALLERY, ROSTRUM, PALACE_KEY } from '../../palace/data';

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
/** Red's blades wait that far from the storm's middle, on red's side, till he sinks. */
export const STORM_WAIT = 8;

/**
 * His rockets in the bunker: he leads his target by the whole of its flight (BUNKER_LEAD of it, a
 * Persona's lead is a share), and counts each other red within CLUSTER_R of him CLUSTER metres
 * nearer: a blast takes them together.
 */
export const BUNKER_LEAD = 1;
/** The rockets he loads a volley with (rocket/: ROCKET_LOAD ticks each past the first). */
export const VOLLEY = 2;
export const [CLUSTER_R, CLUSTER] = [4, 5];

/**
 * Red's blades in the bunker phase go in by a door: to within DOOR_AT of the door spot nearest
 * them (a flank on his floor), through it to INSIDE metres from his seat, then at him once DOOR_IN
 * nearer his seat across than that spot (inside the walls).
 */
export const [INSIDE, DOOR_AT, DOOR_IN] = [2, 1.5, 3.5];

/** A climber on the bunker's roof within HATCH_IN of the hatch's middle walks into it (goal.ts hatch()). */
export const HATCH_IN = 3.5;

/** In the bunker phase a ranged red hit (its health down) takes cover for COVER_TICKS. */
export const COVER_TICKS = 150;

/**
 * Phase 1: a guard holds each post of its lane HOLD_MIN to HOLD_MAX ticks once within POST_AT of
 * it, then moves on south, toward red; past the last it hunts the nearest red. The blades (a guard
 * with no gun out) skip the posts and push at once.
 */
export const [HOLD_MIN, HOLD_MAX, POST_AT] = [180, 420, 2];

/** Where the bots go in the fight on a map: posts for the guards, flanks of the bunker, cover. */
export interface Ground {
  /** The guards' lanes (phase 1), each from north to south: a guard takes the lane of its id. */
  lanes: Vec3[][];
  /**
   * The spots from which red's ranged bots shoot into the bunker (phase 4), each with what it
   * costs over its distance: a flank (a door, the roof by the hatch) none, the slit's angles SLIT.
   */
  flanks: { at: Vec3; cost: number }[];
  /** Where a red hit in the bunker phase takes cover from his rockets. */
  covers: Vec3[];
}

/** Ticks at its bunker spot with nobody in sight before a red gun goes in at him (a door, the hatch). */
export const BLIND = 180;

/** What a spot in front of the slit costs over a flank, in metres: the brief's "not in front of the slit". */
export const SLIT = 12;

const door = (BUNKER.door[0] + BUNKER.door[1]) / 2;
const mirror = ([x, y, z]: Vec3): Vec3 => [-x, y, z];
const gallery: Vec3 = [GALLERY.x + 2.5, GALLERY.top, -8];
const rostrum: Vec3 = [ROSTRUM.x + ROSTRUM.w / 2, ROSTRUM.top, ROSTRUM.z + ROSTRUM.d / 2];
// Behind the cover by the bunker's east flank (COVER.east[1]), on red's side: hidden from the slit.
const flankCover: Vec3 = [(COVER.east[1][0] + COVER.east[1][1]) / 2, 0, COVER.east[1][3] + 1.2];
// East of the side aisle's cover (COVER.east[0]), hidden from the bunker by it.
const aisleCover: Vec3 = [COVER.east[0][1] + 0.9, 0, 1.5];

/**
 * The palace's (palace/data.ts; reachable from both teams' spawns and, for the flanks, in sight of
 * his bunker seat: boss.test.ts): the guards up the rostrum and along the gallery east and west, or
 * behind the cover before the bunker then across the floor; red at either door (10 m out of its
 * middle), on the roof beside the hatch, or at an angle on the slit; cover behind the slabs.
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
    flanks: [
      { at: [BUNKER.half + 2, 0, door], cost: 0 },
      { at: [-BUNKER.half - 2, 0, door], cost: 0 },
      { at: [2.2, BUNKER.roof, -27], cost: 0 },
      { at: [-2.2, BUNKER.roof, -27], cost: 0 },
      { at: [7, 0, -15], cost: SLIT },
      { at: [-7, 0, -15], cost: SLIT },
    ],
    covers: [flankCover, mirror(flankCover), aisleCover, mirror(aisleCover)],
  },
};

/** On a map with no ground of its own: a ring of RING spots RING_R about each place. */
export const [RING, RING_R] = [4, 8];
