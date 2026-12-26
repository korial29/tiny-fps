// The electric katana's numbers (blade.ts).
// The electric katana (blade.ts). Ticks of 1 / TICK_HZ s; on the wire a swing's ticks take 6 bits.

/**
 * The cuts, by CUT. A swing lasts `ticks`, during which no other starts, and strikes once, `strike`
 * ticks after its start. `hold` is the top of its wind-up, where FIRE held keeps it (a charge; -1:
 * a special, which does not charge). It hits every enemy whose body comes within `reach` metres of the
 * attacker's (centre to centre less PLAYER_R, on the floor plane), within `arc` radians either side
 * of his look, at a height his body overlaps, with no brush between. A hit takes `hp`.
 */
export const CUTS = [
  // The four cuts are some 15 % quicker and reach further and wider since the user, 2026-11-28
  // (cuts missed too often; a quarter quicker was too fast): 28/10, 34/13 and 40/16 ticks to the
  // end and the strike, 2.65 and 2.15 m, arcs of 0.3, 1.2 and 0.45 rad before.
  /** THRUST: quick and the longest, a narrow line. */
  { ticks: 24, strike: 8, reach: 3, arc: 0.4, hp: 2, hold: 6 },
  /** LEFT, then RIGHT: across, a wide arc. */
  { ticks: 29, strike: 11, reach: 2.6, arc: 1.4, hp: 2, hold: 3 },
  { ticks: 29, strike: 11, reach: 2.6, arc: 1.4, hp: 2, hold: 3 },
  /** SLASH: down from above, the slowest and the hardest. */
  { ticks: 34, strike: 14, reach: 2.6, arc: 0.65, hp: 3, hold: 9 },
  /** LUNGE: thrown forward on the point (LUNGE_SPEED), the longest reach (3.2 m before 2026-11-28). */
  { ticks: 36, strike: 12, reach: 3.6, arc: 0.3, hp: 3, hold: -1 },
  /**
   * ARC_L, then ARC_R (the user, 2026-11-08): a heavy cut down across, from high on its side to low
   * on the other. It strikes no one itself: at its strike it throws an arc of energy (wave(),
   * plasma.ts) that takes `hp` and floors the foe it meets (FLOOR_TICKS). Its reach and arc count
   * only for a saber lock.
   */
  { ticks: 46, strike: 20, reach: 2.15, arc: 0.6, hp: 3, hold: -1 },
  { ticks: 46, strike: 20, reach: 2.15, arc: 0.6, hp: 3, hold: -1 },
  /** LEAP: up (LEAP_SPEED) and down on the foe as he lands, the hardest blow. */
  { ticks: 58, strike: 40, reach: 2.4, arc: 0.6, hp: 4, hold: -1 },
];
/**
 * The charged cut (the user, 2026-11-08): FIRE held on a cut keeps it at the top of its wind-up
 * (`hold`), counting `charge` up to HEAVY_MAX. Let go after HEAVY_TAP ticks, the rest of the cut is
 * heavy: HEAVY times as slow (its own swing timer), HEAVY_HP more health, HEAVY_REACH metres
 * further, an arc HEAVY_ARC times as wide, a shock HEAVY times as hard. Let go sooner, it goes on
 * as it was.
 */
export const [HEAVY, HEAVY_TAP, HEAVY_MAX] = [1.8, 15, 60];
export const [HEAVY_HP, HEAVY_REACH, HEAVY_ARC] = [2, 0.5, 1.4];
/**
 * The share of a cut's hp a ninja's katana takes (Kit.blade), its heavy cuts and energy arcs too
 * (the user, 2026-12-24: the ninjas were too strong): he cuts twice as fast as the marine (Kit.haste), whose katana takes it all. A fresh
 * foe takes five plain cuts, four before. A saber lock and an execution are as they were.
 */
export const NINJA_BLADE = 0.9;
/**
 * The arc of energy an ARC cut throws: it leaves the eye along the look at ARC_SPEED m/s, flies
 * ARC_RANGE metres at most, stops on the first brush, and meets a body ARC_R metres off its line
 * (it is about 1.5 m wide). The foe it meets is floored: a stumble of FLOOR_TICKS (a second on the
 * ground, no move: floored(), physics.ts; the stun field holds 63 at most), thrown ARC_KNOCK m/s the way it flies, and he drops the flag.
 * ARC_RANGE / ARC_SPEED stays under an ARC cut's ticks: one arc is gone before the next is thrown.
 */
export const [ARC_SPEED, ARC_RANGE, ARC_R] = [24, 15, 0.6];
export const [FLOOR_TICKS, ARC_KNOCK] = [63, 7];
/** The lunge's throw along the look (m/s), held for the burst of a dash: it spends the dash. */
export const LUNGE_SPEED = 13;
/**
 * The step in (the user, 2026-12-26): a plain cut that starts on the floor steps toward a foe just
 * out of a comfortable distance, STEP_IN metres at most, to STEP_NEAR metres between the two
 * centres. It fades to nothing STEP_FADE metres past STEP_NEAR + STEP_IN and at STEP_ARC radians
 * off the look, so that a foe the client draws a little off steps the prediction a little off, not
 * by a whole step. The floor's friction (FRICTION) stops it before the strike or just after.
 */
export const [STEP_IN, STEP_NEAR, STEP_FADE, STEP_ARC] = [0.9, 1.7, 1, 0.5];
/**
 * The guard (the user, 2026-12-26: the right button held; gun/guard.ts): a cut that comes from
 * within GUARD_ARC radians of his look takes nothing and pushes him back at GUARD_PUSH m/s; a
 * charged one goes through. He runs at GUARD_PACE of his speeds, and does not sprint. Within the
 * first GUARD_PARRY ticks (0.2 s) it parries: the attacker's cut ends and he stumbles OPEN_TICKS,
 * thrown back at OPEN_KNOCK m/s. PlayerState.guard counts to GUARD_FULL while it is up; GUARD_DOWN
 * and the ticks left of GUARD_REST once it is let go.
 */
export const [GUARD_ARC, GUARD_PUSH, GUARD_PACE] = [1.1, 5, 0.4];
export const [GUARD_PARRY, GUARD_FULL, GUARD_DOWN, GUARD_REST] = [12, 20, 32, 24];
export const [OPEN_TICKS, OPEN_KNOCK] = [36, 3];
/** The leap's jump (m/s up), from a floor only: 1.4 m up and down in 45 ticks, the blow (LEAP's strike) just before the landing. */
export const LEAP_SPEED = 7.5;
/**
 * Where a finishing cut crosses the body, as a share of its height from the feet, picks the limb
 * (limbOf(), blade.ts): above NECK the head, below HIPS a leg, between them an arm. A thrust or a
 * slash whose line passes within MIDLINE metres of the body's middle takes no arm: the slash takes
 * the head, the thrust nothing unless it is above NECK.
 */
export const [NECK, HIPS, MIDLINE] = [0.82, 0.45, 0.12];
/**
 * A cut that does not put the enemy down shocks him: a stumble (`stumble()`, physics.ts) of
 * SHOCK_TICKS (0.4 s), thrown SHOCK_KNOCK m/s the way the blade goes.
 */
export const SHOCK_TICKS = 24;
/**
 * Dazed by a melee hit (the user, 2026-11-28): a foe a katana's cut, a blow of the fists or a
 * swipe of the claws or tail hits and does not put down is slowed for DAZE_TICKS steps (`daze`),
 * his speed on the floor plane held under a cap that climbs back from DAZE_SPEED to SPRINT_SPEED
 * as the steps run out (physics.ts). The count waits while he stumbles, so a knock still throws
 * him. u8 on the wire.
 */
export const [DAZE_TICKS, DAZE_SPEED] = [60, 2];
export const SHOCK_KNOCK = 4;
/**
 * The ninja's parry (the user, 2026-11-16): with the katana in hand, a ball (not a grenade or an arc)
 * that comes at him within PARRY_ARC radians of his facing is struck back PARRY of the time (Kit.parry),
 * along his look (0.7 before the user, 2026-12-24: the katana must not
 * parry everything), at PARRY_PACE m/s at most: his run (7.2), not his sprint nor a dash; PARRY_WIDE of those (the user, 2026-11-16: so the foe in front is not killed too
 * easily) go off to his left or right instead, PARRY_SIDE radians off the look.
 */
export const PARRY = 0.2;
export const PARRY_PACE = 7.5;
export const PARRY_ARC = 1.2;
export const PARRY_WIDE = 0.3;
export const PARRY_SIDE = 1.2;

/**
 * The saber lock (the user, 2026-11-07, after Jedi Outcast; its rule 2026-12-04): two foes whose
 * cuts strike within LOCK_WINDOW ticks (0.15 s) of each other, each in the other's reach and facing
 * him (within LOCK_FACING radians of his look), lock blades instead of cutting. Neither can cut or
 * walk off until it is settled: each FIRE press pushes, and after LOCK_TICKS (2 s; the user,
 * 2026-12-11: 5 s → 2 s, #715, the bots' locks stalled Seraphfall's flags) the one with the most
 * presses wins. The other takes LOCK_HP and the katana's shock; as many each, both are thrown
 * apart at LOCK_KNOCK m/s, unharmed. They are drawn together to LOCK_GAP metres,
 * chest to chest (times their mean size). LOCK_LEAD presses ahead fill the HUD's gauge. A side whose ticks are up waits for the
 * other's at most LOCK_WAIT ticks (his inputs may be late). The ticks take 9
 * bits on the wire, the presses wrap at 256.
 */
export const LOCK_WINDOW = 9;
export const LOCK_FACING = 0.9;
export const LOCK_LEAD = 8;
export const LOCK_HP = 3;
export const LOCK_TICKS = 120;
export const LOCK_GAP = 1;
export const LOCK_KNOCK = 12;
export const LOCK_WAIT = 30;
/**
 * After a saber lock (the user, 2026-12-18: the bots locked again and again, and struck at once
 * when one ended): both sides start LOCK_REST ticks of rest (`rest`). Over its first LOCK_CALM
 * ticks (2 s) their hands stop, as in a bump: no cut, shot, throw, switch or charge. Until it runs
 * out (4 s in all) a cut that meets theirs hits instead of locking: no two locks in a row. u8 on
 * the wire.
 */
export const LOCK_REST = 240;
export const LOCK_CALM = 120;
