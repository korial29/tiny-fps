import { CUTS } from '../../../shared/constants/blade';
import { EXEC } from '../../../shared/constants/health';
import { CUT } from '../../../shared/types';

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
   * once the killer's camera is back in his eye (KILLCAM.HOLD and BLEND).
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
 * The katana's execution as drawn (EXEC, the user 2026-11-17): its victim turns to the swordsman as
 * he dashes in (TURN ticks), drops on the strike of the thrust (KNEEL: from that tick, over so
 * many) onto one knee, the right, the left foot ahead (STEP, metres), his hips LOW metres lower,
 * bent over in pain (BOW, radians: spine, chest, neck) with his hands on his belly (BELLY: across,
 * ahead and over his pelvis), panting (PANT: radians of the chest's heave, beats a second) and his
 * head shaking no (NO: radians each way, shakes a second); the swordsman runs him through, draws
 * the blade out, raises it over his head in both hands (RAISE: from that tick, over so many),
 * holds it there and brings it down on the bowed neck (the user, 2026-11-19: a samurai's
 * execution, a thrust first, no turn on himself); on the thrust a spurt of WOUND drops of blood, and when
 * his head goes NECK drops, then BLEED a second from the neck for BLEEDING seconds.
 */
export const EXECUTE = {
  TURN: 8,
  KNEEL: [EXEC.CUTS[0] + CUTS[CUT.THRUST].strike, 10],
  STEP: 0.4,
  /** The kneeling leg over the floor, metres: the knee joint, the ankle and the toes' joint. */
  SOLE: [0.09, 0.15, 0.06],
  LOW: 0.42,
  BOW: [0.25, 0.4, 0.2],
  BELLY: [0.08, 0.2, 0.1],
  PANT: [0.07, 2.6],
  NO: [0.4, 1.4],
  RAISE: [EXEC.CUTS[0] + CUTS[CUT.THRUST].ticks, 14],
  /** The beheaded body, still on its knee, tips over onto its right side about it: in so many seconds, so far (radians). */
  FALL: [0.7, 1.45],
  /** Its bounce on the floor: a share of the fall, how fast it dies out, its rate (rad/s); and the seconds it takes to go limp. */
  SETTLE: [0.06, 5, 14],
  LIMP: 1.1,
  WOUND: 25,
  NECK: 45,
  BLEED: 60,
  BLEEDING: 0.8,
} as const;

/**
 * The fists' execution as drawn (EXEC, the user 2026-11-17: a glory kill for everyone, the victim's
 * kneel the katana's, the killer's blows his own), in ticks of the lock: turned to his victim over
 * TURN, the right fist drawn back low by the hip (GUT: cocked, still cocked), driven up into his
 * belly on the strike of the katana's thrust, so the victim kneels on it (home), buried there as he
 * folds (held), back to the guard (back); the left hand on the back of his bowed head, holding it
 * (GRAB: from, on); the right fist raised high over the shoulder (SMASH: from, raised), held there a
 * beat, brought down onto his head on the lock's last tick, as it bursts. Past the lock, the punch
 * follows through and the guard comes back (AFTER: ticks of each). The body turns behind the blows:
 * the chest's TWIST, the trunk's BEND forward (radians) and the hips' SINK (metres) at the gut punch
 * and at the smash, the trunk leaning back RISE as the fist is raised. Places are across, ahead and
 * up from the killer's feet: the GUARD by the chin (right, left), the fist COCKED by the hip, RAISED
 * over the shoulder and through, PAST, after the head; on the victim: the fist on his belly, ahead of
 * his spine (BELLY), and on the front of his head (FACE: toward the killer, up from its joint); the
 * left hand on the back of it (NAPE).
 */
export const PUMMEL = {
  TURN: 6,
  GUT: [24, 31, EXECUTE.KNEEL[0], 44, 54],
  GRAB: [50, 60],
  SMASH: [58, 74, 80, EXEC.TICKS],
  AFTER: [8, 24],
  TWIST: [0.45, 0.55],
  BEND: [0.35, 0.45],
  SINK: [0.08, 0.16],
  RISE: 0.08,
  GUARD: [
    [0.15, 0.3, 1.36],
    [-0.13, 0.34, 1.4],
  ],
  COCKED: [0.3, -0.1, 0.98],
  RAISED: [0.26, -0.16, 1.98],
  PAST: [0.1, 0.5, 0.72],
  BELLY: 0.19,
  FACE: [0.12, 0.06],
  // Over the crown on his side, where the arm reaches at EXEC.FIST (the user, 2026-11-24).
  NAPE: [-0.1, 0.12],
  /** Drops of blood as the head bursts, and how fast they fly; a spurt from the belly and the mouth on the gut punch. */
  BURST: [140, 4.5],
  SPURT: [14, 8],
  /**
   * His way in (the user, 2026-11-17: not a slide, and a leap that looks like one): a fighter's
   * bound over the host's dash (GLORY_DASH ticks). He dips and pushes off the back foot, is in the
   * air from tick OFF to ON, TOP metres up at the middle (a parabola), the left knee driven up ahead
   * and the right leg folded behind, the left foot reaching down to land first and the right one
   * stepping in after; the knees take the landing. Keys [tick, value] of each foot (metres ahead of
   * his feet and up from them, the flight's lift apart), of the hips (metres down) and of the lean
   * forward (radians); the last of each his fighting stance, the feet under him whatever the gait
   * left behind, WIDE apart.
   */
  LEAP: { OFF: 3, ON: 19, TOP: 0.3, WIDE: 0.13 },
  LEAD: [
    [0, 0.13, 0],
    [3, 0.08, 0.03],
    [8, 0.32, 0.26],
    [14, 0.36, 0.18],
    [19, 0.2, 0],
    [21, 0.13, 0],
  ],
  TRAIL: [
    [0, -0.16, 0],
    [3, -0.36, 0],
    [7, -0.46, 0.22],
    [13, -0.34, 0.3],
    [19, -0.28, 0.06],
    [24, -0.16, 0],
  ],
  HIPS: [
    [0, 0.05],
    [2, 0.15],
    [4, 0.02],
    [11, 0.06],
    [19, 0.04],
    [22, 0.2],
    [27, 0.12],
    [34, 0.05],
  ],
  LEAN: [
    [0, 0],
    [2, 0.12],
    [5, 0.3],
    [14, 0.15],
    [21, 0.32],
    [30, 0.06],
    [36, 0],
  ],
} as const;
