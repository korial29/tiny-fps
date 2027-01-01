export const FEAST = {
  /** The tick of the lock its lunge starts on (its dash is over at GLORY_DASH, 20), and the ticks it takes. */
  LEAP: [18, 18],
  /** Seconds it takes to let go of him after the kill. */
  DROP: 0.5,
  /** Its hop back off him after the kill (the user, 2026-11-17): how high it arcs, metres. */
  HOP: 0.45,
  /** Its pelvis in front of his feet, toward it, and how far it climbs, metres: a little, its head over his (the user, 2026-11-16). */
  CLING: 0.5,
  LIFT: 0.35,
  /** The tip back of its pelvis that stands its bent back up against him, radians. */
  UPRIGHT: 0.05,
  /** Its feet on the front of his thighs: across from his middle, toward it, and up; its knees forward and apart, as a knee bends. */
  FEET: [0.17, 0.22, 0.6],
  /** Its claws over his shoulders: across, toward it (negative: behind his front), and up. */
  CLAWS: [0.19, -0.08, 1.52],
  /** His bend back under its weight, spine to head (radians), and how far his hips sink (metres). */
  BEND: [0.16, 0.2, 0.12, 0.22],
  SINK: 0.1,
  /** His head thrown about in panic: the most it turns (radians) left and right, up and down, and over. */
  PANIC: [0.55, 0.35, 0.3],
  /**
   * His body fighting it (the user, 2026-11-16): the jerk back as it seizes him (radians, at the
   * middle of its lunge), then his chest twisting and his trunk rocking (radians), his hands shoving (metres).
   */
  STARTLE: 0.35,
  STRUGGLE: [0.3, 0.12, 0.07],
  /** Its head shaken left and right as it eats (the user, 2026-11-16): the most it turns (radians) and how often (Hz). */
  CHEW: [0.32, 6],
  /** Drops of blood a second from his head as it eats, and in the burst when his head goes. */
  GORE: [110, 40],
  /** His hands raised against it, at its neck and its chest, to tear it off him (the user, 2026-11-17): across, toward it, and up. */
  PUSH: [0.2, 0.36, 1.78],
  /** His hands clawing at it, each its own way: metres up and down, and across. */
  CLAW: [0.06, 0.04],
  /**
   * His hands on its belly as drawn (the user, 2026-11-17: on it, not through it): across from its
   * middle, off it toward him (its belly's radius), and up; they shove by pulling back off it.
   */
  HOLD: [0.1, 0.16, 0.04],
  /**
   * The two rocking left and right together as they fight (the user, 2026-11-17): metres aside,
   * radians of lean, and beats a second, on the lock's own ticks so both screens agree.
   */
  SWAY: [0.07, 0.12, 1.7],
  /** Drops of blood a second from his thighs while its feet grip them, and where: across and up. */
  GRIP: [30, 0.17, 0.62],
  /**
   * Seconds it keeps its head down at his after the kill, chewing, turned to him, and the last of
   * them lifting it slowly as the chewing dies out (the user, 2026-11-17: not all at once), only
   * once its killer's view is its own again (eyes/data.ts HOLD and OUT).
   */
  FEED: [2.2, 0.8],
  /** How far down its head stays once it has lifted it (devour()'s scale: 0.7 in him), and the seconds it then takes to come up the rest (the user, 2026-11-17: it went too high). */
  LOW: [0.3, 1.2],
  /**
   * Its low hunting crouch at the end, as its head comes up from eating, as a cat's (the user,
   * 2026-11-17: standing first, on the hunt again only at the end): how far its hips sink and go back (metres); its back bent forward (radians:
   * spine, chest) and its neck lifting the head back up level; its claws ahead and low (metres
   * ahead of its pelvis, over the floor, across).
   */
  CROUCH: [0.3, 0.12, 0.35, 0.3, 0.45, 0.5, 0.35, 0.22],
} as const;

/**
 * A body down on its right knee, the left foot ahead (STEP, metres), its hips LOW metres lower: a boss's
 * (jarl/acts/), and a crawler's prey (survival/crawler/struggle.ts); how one beheaded tips over from it; and
 * the blood of a neck: NECK drops as the head goes where no move has its own, then BLEED a second for BLEEDING seconds.
 */
export const EXECUTE = {
  STEP: 0.4,
  /** The kneeling leg over the floor, metres: the knee joint, the ankle and the toes' joint. */
  SOLE: [0.09, 0.15, 0.06],
  LOW: 0.42,
  /** The beheaded body, still on its knee, tips over onto its right side about it: in so many seconds, so far (radians). */
  FALL: [0.7, 1.45],
  /** Its bounce on the floor: a share of the fall, how fast it dies out, its rate (rad/s); and the seconds it takes to go limp. */
  SETTLE: [0.06, 5, 14],
  LIMP: 1.1,
  NECK: 45,
  BLEED: 60,
  BLEEDING: 0.8,
} as const;
