// Health, armour, falls and the blows: fists, the xeno's claws and tail.
import { TICK_HZ } from './core';

// The gun (gun.ts) and health. Ticks of 1 / TICK_HZ s. On the wire (protocol.ts) HP_MAX takes 4
// bits, SUPER_ARMOR 4, GUN_COOLDOWN 4 (15 at most), AMMO_MAX 7 bits less the no-gun value, DOWN_TICKS 7 bits.

/** Health of a player; a hit takes 1, so HP_MAX hits put him down (8 since the user, 2026-11-14: 5 before). */
export const HP_MAX = 8;
/**
 * Armour (the user, 2026-11-14): points on top of the health, spent first, 1 per point of damage.
 * An armour pickup (WorldDef.armor) fills it to ARMOR_MAX for a player short of it, then it is
 * gone ARMOR_BACK s. Going down loses it; a spawn starts without.
 */
export const ARMOR_MAX = 3;
export const ARMOR_BACK = 10;
/**
 * The two power-ups (the user, 2026-11-28), one of each a map, where they are seen but hard to
 * reach (WorldDef.furies, WorldDef.plates): the double damage (FURY) doubles all the damage its
 * taker deals for FURY_TICKS; the super armour fills his armour to SUPER_ARMOR. Both are lost when
 * he goes down, and each is back BOON_BACK s after it was taken.
 */
export const FURY_TICKS = 20 * TICK_HZ;
export const SUPER_ARMOR = 8;
export const BOON_BACK = 60;
/**
 * Fall damage (the user, 2026-11-13): a landing faster than FALL_SAFE m/s (a 10 m drop at full
 * gravity; Highline's routes land at 18.4 at most) takes 1 hp, and 1 more each FALL_HP m/s past it.
 * By the speed, not the height: the moon's half gravity lands softer from as high.
 */
export const FALL_SAFE = 20;
export const FALL_HP = 2;
/**
 * A punch (the user, 2026-11-11): FIRE with no weapon at all. A swing of `ticks` that strikes at
 * `strike` whoever is within `reach` of his centre less PLAYER_R, inside `arc` round his look (the
 * katana's strike test, blade.ts). It takes half a point of health: every PUNCH_HITS punches a
 * player takes cost him 1 hp (the host counts; the wire's health is whole). The PUNCH_STUN-th he
 * takes within PUNCH_MEMORY ticks of the one before stuns him: a stumble as a tackle's, thrown the
 * way the puncher faces, and he drops the flag he carries.
 */
export const PUNCH = { ticks: 20, strike: 6, reach: 1.4, arc: 0.6, hp: 0, hold: -1, knock: 0 };
/**
 * The blows of the fists (the user, 2026-11-13), the `cut` of a swing with no weapon: the JAB is the
 * punch above, the left fist. A fresh FIRE press after a blow's strike, while its swing runs, throws
 * the next of the chain at once: the CROSS (the right fist), then the HOOK (the left, swung round),
 * which ends the chain. A blow started at a sprint on the ground, in a slide or in a dash's burst is
 * the LUNGE, a long straight right. `hp` 0 is half a point (PUNCH_HITS), 1 a whole one; a blow with
 * a `knock` throws whoever it hits as a tackle does, `knock` times as hard, and drops his flag.
 */
export const BLOW = {
  JAB: 0,
  CROSS: 1,
  HOOK: 2,
  LUNGE: 3,
  /** The xeno's (kit.ts): a swipe of the left claws, then of the right, a click each. */
  CLAW_L: 4,
  CLAW_R: 5,
} as const;
/** A swipe of the claws: XENO_CLAW health (the user, 2026-11-16: they hurt; then 4 was too much). */
export const XENO_CLAW = 2;
/**
 * The claws' charge (the user, 2026-12-22): one click is one swipe, and FIRE held keeps the swipe at
 * the top of its wind-up (CLAW's `hold`) and charges it as the tail's (HEAVY_TAP, HEAVY_MAX). Let go
 * at a full charge it takes XENO_CLAW_FULL health, XENO_CLAW before a charge, between with it.
 */
export const XENO_CLAW_FULL = 5;
/**
 * The charged swipe's own timer from its release (the user, 2026-12-22): its ticks, its strike's,
 * and how many metres further than a click's it reaches. The arc is the click's.
 */
export const CLAW_HEAVY = { ticks: 22, strike: 4, far: 0.4 };
/**
 * The speed a full charge's release throws it forward at, m/s (the user, 2026-12-22: a short bound),
 * from the ground only; the floor's FRICTION stops it over about 1.2 m. The square of the speed goes
 * as the charge, so the distance does. Under its sprint (11.25 m/s): a run adds CLAW_SURGE instead.
 */
export const CLAW_LUNGE = 10.8;
/**
 * The bound on the run (the user, 2026-12-22: it pushes at a full sprint too): from half a charge up
 * the release adds to its speed ahead, `half` of its sprint there to `full` at a full charge (1.35
 * times its sprint, 15.2 m/s; its dash is 22.4), nothing under half. The speed holds for `hold` ticks
 * from the release, then comes down to the sprint's by the end of the swing (CLAW_HEAVY). Off the
 * floor, or cut short by the next swipe, it is the sprint's at once: a jump carries none of it.
 */
export const CLAW_SURGE = { half: 0.1, full: 0.35, hold: 16 };
// Quicker and wider since the user, 2026-11-28 (16 ticks, strike at 5, 1.8 m, 0.7 rad before): swipes missed.
const CLAW = { ticks: 14, strike: 5, reach: 2.4, arc: 1, hp: XENO_CLAW, hold: 3, knock: 0 };
export const PUNCHES = [
  PUNCH,
  PUNCH,
  { ticks: 28, strike: 9, reach: 1.5, arc: 0.9, hp: 1, hold: -1, knock: 1.4 },
  { ticks: 26, strike: 7, reach: 2.2, arc: 0.5, hp: 1, hold: -1, knock: 1.2 },
  CLAW,
  CLAW,
];
/**
 * The xeno's tail (the user, 2026-11-16: it fights as the katana does, slower, and its sting
 * kills). The right button (KEY.BLADE, input.ts) starts a strike by the keys as cutOf() reads them:
 * a STAB ahead with FORWARD, a SWEEP across from LEFT or RIGHT, else a LASH down from above. Held at
 * the top of its wind-up (`hold`) it charges as a cut does (HEAVY, swingOf()), and the strike takes
 * more the longer it charged (TAIL_HP, sting()). A double click of the right button (KEY.SPECIAL
 * with it) is its special: a sweep's is the SPIN, the tail whipped all round the body; the stab's
 * and the lash's the LEAP, up TAIL_LEAP m/s once released and down on the foe; each takes its own
 * `hp`. The xeno's `cut` reads this table: CLAW_L and CLAW_R are its claws, at their place in it.
 */
/**
 * The tail's strike (the user, 2026-11-16: held, it charges; let
 * go, it strikes as hard as it charged; full, it hurts a lot but kills no one fresh): TAIL_HP[0]
 * health let go before a charge (HEAVY_TAP), up to TAIL_HP[1] at a full one (HEAVY_MAX), under HP_MAX.
 */
export const TAIL_HP = [2, 6] as const;
export const STING = { STAB: 0, SWEEP_L: 1, SWEEP_R: 2, LASH: 3, SPIN: 6, LEAP: 7 } as const;
export const TAILS = [
  { ticks: 52, strike: 26, reach: 3.4, arc: 0.25, hp: TAIL_HP[0], hold: 18, knock: 0 },
  { ticks: 50, strike: 26, reach: 2.8, arc: 1.1, hp: TAIL_HP[0], hold: 16, knock: 0 },
  { ticks: 50, strike: 26, reach: 2.8, arc: 1.1, hp: TAIL_HP[0], hold: 16, knock: 0 },
  { ticks: 54, strike: 28, reach: 3.1, arc: 0.4, hp: TAIL_HP[0], hold: 20, knock: 0 },
  CLAW,
  CLAW,
  { ticks: 60, strike: 30, reach: 2.6, arc: Math.PI, hp: 3, hold: 18, knock: 0 },
  { ticks: 63, strike: 52, reach: 2.8, arc: 0.6, hp: 5, hold: 32, knock: 0 },
];
export const TAIL_LEAP = 10;
/**
 * The tail's charged release (the user, 2026-11-23: let go, it goes far at full power): no slower
 * than a tap but TAIL_FAST times its time from the top, and TAIL_FAR metres further, where the
 * katana's heavy release is HEAVY times as slow and HEAVY_REACH further (swingOf()).
 */
export const [TAIL_FAST, TAIL_FAR] = [0.75, 1];
export const [PUNCH_HITS, PUNCH_STUN, PUNCH_MEMORY] = [2, 3, 180];
/**
 * The xeno (the user, 2026-11-15; kit.ts). XENO_HP health. It clings to a wall it faces with
 * forward and the sprint held (MODE.CLING, physics.ts; the sprint since the user, 2026-11-16):
 * up, down or along it at a walk (CLING_WALK of its run), with the sprint key at its run then its
 * sprint as on a floor (the user, 2026-11-16) while the wall rises CLING_HOLD m over its feet; a jump kicks it off along the look at CLING_LEAP
 * m/s. It dashes as a man does, XENO_DASH times as fast so as far, three in a row (kit.ts; the
 * user, 2026-11-16: no more charged pounce); an enemy its dash's burst reaches is pinned (room.ts):
 * POUNCE_HP health, his flag dropped, a stumble of POUNCE_STUN ticks, once per TACKLE_COOLDOWN. An
 * enemy whose katana or fists hit it loses ACID_HP.
 */
export const XENO_HP = 12;
/**
 * The chance that an assault rifle round which wounds a xeno at an arm (burstOf()) bursts that arm off it
 * while it lives, once a life (the user, 2026-12-29; room/maim.ts). Looks only. One rifle emptied at the
 * chest does it to about six survival xenos in ten, and to eight of the class's in ten.
 */
export const ARM_BURST = 0.25;
export const CLING_FACING = 0.6;
export const CLING_HOLD = 0.4;
export const CLING_LEAP = 10;
/** Its walk on a wall, a share of its run: the sprint key runs there (the user, 2026-11-16). */
export const CLING_WALK = 0.5;
/**
 * The caves' brood under a ceiling (MODE.CLING, SIDE.CEILING; docs/CAVES.md): its body lies flat against
 * the rock, so every hit meets a cylinder as wide as it is long and as deep as it hangs, its feet's
 * height (`y`) at the bottom of it, the eye in it; and its head as a ball, so far ahead of the middle and
 * under the rock, as the page draws it (src/client/xeno/ceiling.test.ts).
 */
export const CEILING = { R: 0.55, H: 0.6, EYE: 0.3 };
export const CEILING_HEAD = { AHEAD: 0.32, UNDER: 0.45, R: 0.2 };
/** 1.4: a step of its burst stays under PLAYER_R, so it cannot tunnel through a thin brush (physics.ts). */
export const XENO_DASH = 1.4;
export const [POUNCE_HP, POUNCE_STUN] = [2, 60];
/**
 * The glory kill (the user, 2026-11-16, after DOOM 2016): an enemy with GLORY_HP health or less, up,
 * flashes to anyone but the xeno, who executes him on E within GLORY_REACH metres (the user,
 * 2026-11-17: the fists for everyone, the katana with it in hand; EXEC). The
 * xeno's takes any enemy up, with no flash (the user, 2026-11-16): E within GLORY_REACH metres
 * of him too (the user, 2026-11-17: only very close; 8 m before), in sight, and GLORY_ARC radians
 * of its look locks the two (`lock`, `foe`, as a saber
 * lock) for GLORY_TICKS, where he does not move and it dashes to him, then it eats his head: he
 * goes down through his armour (LIMB.EATEN), a frag of FRAG.GLORY. 2 s, the time to see it climb
 * on him and bite (the user, 2026-11-16: 0.9 s before).
 */
export const [GLORY_HP, GLORY_REACH, GLORY_ARC, GLORY_TICKS] = [3, 2.5, 1, 120];
/**
 * The ticks a glory kill's killer dashes to its prey over, at the start of the lock: the xeno
 * to a metre of him, the swordsman to EXEC.REACH.
 */
export const GLORY_DASH = 20;
/** The health the xeno gets back for a foe it ate (the user, 2026-11-17), up to XENO_HP. */
export const XENO_FEED = 1;
/**
 * The katana's glory kill, an execution (room.ts feast(), the user 2026-11-17: 1.5 s, not at once):
 * E locks the two for EXEC.TICKS (`exec` KILLER and VICTIM); the swordsman dashes in front of him,
 * to EXEC.REACH metres, over GLORY_DASH ticks, runs him through (CUT.THRUST, the user 2026-11-19) at EXEC.CUTS[0] and drops him
 * to his knees, then raises the blade over his head and cuts down (CUT.SLASH, the user
 * 2026-11-19: a samurai's execution, no spin) at EXEC.CUTS[1], whose strike is the lock's last
 * tick: his head goes (LIMB.HEAD) and the body, still on its knee, tips over where it
 * is (feast.ts topple()). Without the katana in hand it is the fists' (the user, 2026-11-17): the
 * same lock, dashing to EXEC.FIST metres, a punch in the belly on the thrust's strike drops him on
 * his knee the same, and a punch down on his head on the lock's last tick bursts it (LIMB.BURST).
 * The fists strike nothing on the host: their blows are drawn (feast.ts pummel()).
 */
export const EXEC = {
  TICKS: 88,
  REACH: 1.3,
  // 0.7 before: the kneeling victim's head went into the killer's belly (the user, 2026-11-24).
  FIST: 0.85,
  // The slash's strike (14 ticks in) on the lock's last tick.
  CUTS: [26, 73],
  KILLER: 1,
  VICTIM: 2,
} as const;
/** How much faster than a man the xeno runs (the user, 2026-11-16: a little, not twice). */
export const XENO_PACE = 1.25;
/**
 * The xeno in the water (the user, 2026-12-06: "xenos should swim better than that"): its top
 * speed (m/s) and the rate (1/s) its speed follows the wished one, against a man's SWIM_SPEED and
 * SWIM_ACCEL. A little slower than its run, quicker off the mark.
 */
export const [XENO_SWIM, XENO_STROKE] = [7, 10];
export const ACID_HP = 1;
