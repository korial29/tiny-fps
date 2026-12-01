import type { Rules } from './types';

// World units are metres. y is up; yaw 0 looks toward -z (see forward in physics.ts).

/** Physics steps per second: one client input per step, the host steps a player per input. */
export const TICK_HZ = 60;
/** A snapshot goes out every SNAP_EVERY host ticks: 60 / 2 = 30 Hz. */
export const SNAP_EVERY = 2;
/**
 * Render delay of the other players, interpolated between snapshots, in ms: about three snapshot
 * intervals, so one lost or late snapshot does not freeze them. The own player is predicted.
 */
export const INTERP_DELAY = 100;

/** Player cylinder. */
export const PLAYER_R = 0.4;
export const PLAYER_H = 1.8;
/** Camera height above the feet. */
export const EYE = 1.6;

/** Metres per second. */
export const RUN_SPEED = 6;
export const JUMP_SPEED = 7;
/** Swimming: top speed in m/s, the rate (1/s) at which the speed follows the wished one, the feet's depth under the surface and the camera height above the feet. */
export const SWIM_SPEED = 4;
export const SWIM_ACCEL = 6;
export const SWIM_DEPTH = 1.1;
export const SWIM_EYE = 1.35;
/** A swimmer who steers with no key drifts up to the surface at this speed (m/s); with FORWARD or BACK he dives and climbs where he looks, at SWIM_SPEED. */
export const SWIM_RISE = 1.5;
/** Metres per second squared. */
export const GRAVITY = 20;
/** Pitch is clamped to ±MAX_PITCH radians, just short of straight up or down. */
export const MAX_PITCH = 1.55;
/** A floor at most this much higher is walked onto; a higher one needs a jump. */
export const STEP_H = 0.5;

// Movement (physics.ts). Speeds in m/s, rates in m/s², durations in ticks of 1 / TICK_HZ s. The
// timers go on the wire in 3, 6 or 8 bits (protocol.ts): keep the coyote and buffer windows within 7,
// DASH_COOLDOWN and STUMBLE_TICKS within 63, the other times within 255.

/** Ground acceleration toward the wished direction: from standing to RUN_SPEED in 0.12 s. */
export const ACCEL = 50;
/** Ground deceleration with no direction held: strong, a stop takes about 0.15 s. */
export const FRICTION = 45;
/**
 * How fast the speed across the wished direction is killed on the ground. A gentle turn keeps
 * nearly all the speed, a turn of 90 degrees loses it all and starts again from RUN_SPEED.
 */
export const GRIP = 45;
/** How fast a speed above the current top speed falls back to it (sprint released, dash over). */
export const DECAY = 12;
/** Acceleration in the air toward the wished direction. The speed never grows from it, see AIR_SPEED. */
export const AIR_ACCEL = 14;
/** The speed air control may build up to; a faster player keeps his speed and only turns. */
export const AIR_SPEED = RUN_SPEED;

/** Top speed after about a second of sprinting forward (Shift held, forward held). */
export const SPRINT_SPEED = 9;
/** Acceleration from RUN_SPEED to SPRINT_SPEED: 3 m/s over 1 s. */
export const SPRINT_ACCEL = 3;

/** Dash: a burst of this speed in the wished direction (forward without a key), no gravity. */
export const DASH_SPEED = 16;
/** Ticks the burst lasts (0.17 s, about 2.7 m). */
export const DASH_TICKS = 10;
/** The speed left after the burst; it then falls to the top speed at DECAY. */
export const DASH_EXIT_SPEED = 10;
/** Ticks from one dash to the next dash, burst included (1 s). */
export const DASH_COOLDOWN = 60;

/** The extra jump in the air: weaker than the first one, so a walk and a double jump stay short. */
export const DOUBLE_JUMP_SPEED = 6;
/** Air jumps that landing, a wall-run and a ledge grab give back. */
export const AIR_JUMPS = 1;
/** Ticks after walking off an edge in which a jump still works (0.1 s). */
export const COYOTE_TICKS = 6;
/**
 * Ticks a jump press is remembered after its own (0.1 s): pressed this close to the ground, it
 * goes off on landing. The state counts it as JUMP_BUFFER_TICKS + 1, which must fit 3 bits.
 */
export const JUMP_BUFFER_TICKS = 6;

/** Height of the cylinder when sliding or crouching, and the eye in it. */
export const LOW_H = 0.9;
export const LOW_EYE = 0.7;
/** Speed from which a crouch is a slide (above RUN_SPEED: only a sprint slides). */
export const SLIDE_MIN_SPEED = 7.5;
/** A slide bleeds speed at this rate (a sprint of 9 m/s is down to 5 after a second)... */
export const SLIDE_DECEL = 4;
/** ...and ends under this speed, or after this many ticks (1 s), into a crouch or a stand. */
export const SLIDE_END_SPEED = 4.5;
export const SLIDE_TICKS = 60;
/** Top speed of a crouch walk. */
export const CROUCH_SPEED = 3;

/**
 * Wall-run: in the air with forward held, running at least WALLRUN_MIN_SPEED (m/s, a normal run is
 * 6) toward or along a wall within reach starts it; under WALLRUN_KEEP_SPEED it ends.
 */
export const WALLRUN_MIN_SPEED = 4.5;
export const WALLRUN_KEEP_SPEED = 3.5;
/** Speed lost along the wall, m/s². */
export const WALLRUN_DRAG = 1.5;
/** Longest run, in ticks (1.25 s). */
export const WALLRUN_TICKS = 75;
/**
 * Gravity during the run, as a share of GRAVITY. The start lifts the rise to at least
 * WALLRUN_LIFT and holds it to at most WALLRUN_VY_MAX (m/s).
 */
export const WALLRUN_GRAVITY = 0.15;
export const WALLRUN_LIFT = 2;
export const WALLRUN_VY_MAX = 3;
/** How far from the cylinder a wall still counts as next to it (m). */
export const WALL_REACH = 0.5;
/**
 * The share of the speed that may point into the wall for a run to start (0.75 is 49 degrees off
 * the wall), and the share that may point away from it. A run starting at an angle is turned
 * along the wall and keeps WALL_TURN_KEEP of its speed (a parallel one keeps all of it).
 */
export const WALL_PARALLEL = 0.75;
export const WALL_AWAY = 0.2;
export const WALL_TURN_KEEP = 0.9;
/** Speed at which a run draws the body in to the wall when it starts up to WALL_REACH away (m/s). */
export const WALL_PULL = 4;
/** A kick-off from the wall: speed away from it and upward, and a push along the run (m/s). */
export const WALL_KICK_SPEED = 6.5;
export const WALL_KICK_UP = 7.5;
export const WALL_KICK_BOOST = 2;

/** Ledge grab: a top this far above the feet (m) can be caught, if the player faces it (cosine). */
export const GRAB_MIN = 1.2;
export const GRAB_MAX = 2.4;
export const GRAB_FACING = 0.5;
/** A hand's reach beyond the cylinder (m), and the gap left between the hanging body and the wall. */
export const GRAB_REACH = 0.2;
export const GRAB_GAP = 0.03;
/** Feet this far under the ledge (m) when hanging, and how fast the body settles there (m/s). */
export const HANG_H = 2;
export const HANG_SNAP = 8;
/** A forward press climbs from this tick of the hang (0.1 s); with nothing held the hand slips at HANG_SLIDE. */
export const HANG_MIN_TICKS = 6;
export const HANG_SLIDE_TICKS = 30;
/** Climb: the body rises to the top at this speed (m/s), then moves CLIMB_INSET in from the edge. */
export const CLIMB_RISE = 8;
export const CLIMB_INSET = 0.2;
export const CLIMB_FWD_SPEED = 5.5;
/** Safety: a climb that has not ended after this many ticks ends where it is. */
export const CLIMB_MAX_TICKS = 40;
/** Speed forward when the climb ends (m/s). */
export const CLIMB_EXIT_SPEED = 3;
/** Jumping off a ledge facing away from it: speed away and upward (m/s). */
export const VAULT_SPEED = 4;
export const VAULT_UP = 6;

/**
 * The tackle (tackle.ts, room.ts): a dash or a slide into an enemy carrier. The tackler's body
 * reaches TACKLE_REACH metres past touching the carrier's, as the tackler drew him.
 */
export const TACKLE_REACH = 0.3;
/** Ticks before a tackler may tackle again (0.5 s): one dash that carries through two carriers tackles one. */
export const TACKLE_COOLDOWN = 30;
/**
 * The stumble a tackle leaves (physics.ts, `stumble()`): the carrier cannot sprint, dash or jump
 * for STUMBLE_TICKS (0.8 s), walks at STUMBLE_SPEED at most, and is thrown STUMBLE_KNOCK m/s along
 * the tackler's way, a speed that slides out at STUMBLE_DRAG m/s² (about a metre).
 */
export const STUMBLE_TICKS = 48;
export const STUMBLE_SPEED = 2.5;
export const STUMBLE_KNOCK = 6;
export const STUMBLE_DRAG = 12;

/**
 * Host ticks the history of the players goes back (0.5 s): the host rewinds the others to the
 * view tick of an input, clamped to this.
 */
export const MAX_REWIND = 30;

/**
 * Host-side speed-hack guard: each player earns one input per host tick and may bank up to
 * INPUT_BURST of them; inputs beyond the bank are dropped (and not acked).
 */
export const INPUT_BURST = 10;

/** At most 16: the id of a tackler goes on the wire in 4 bits (protocol.ts). */
export const MAX_PLAYERS = 16;

/** Team names and colours (CSS), red then blue: the runners, the flags, the bases and the HUD wear them. */
export const TEAM_NAME = ['Red', 'Blue'];
export const TEAM_COLOR = ['#ff3d4f', '#2f80ff'];

/** Capture the flag. Reach: horizontal metres from a flag stand or a lying flag within which the player touches it. */
export const FLAG_REACH = 1.5;
/** A flag is as tall as this above its foot: a body touches it only if it overlaps that height. */
export const FLAG_H = 2.2;
/** Seconds a dropped flag lies before it goes home by itself. */
export const FLAG_RETURN = 10;
// The gun (gun.ts) and health. Ticks of 1 / TICK_HZ s. On the wire (protocol.ts) HP_MAX takes 4
// bits, SUPER_ARMOR 4, GUN_COOLDOWN 3, AMMO_MAX 7 bits less the no-gun value, DOWN_TICKS 7 bits.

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
  /** The xenomorph's (kit.ts): a swipe of the left claws, then of the right, while FIRE goes on. */
  CLAW_L: 4,
  CLAW_R: 5,
} as const;
/** A swipe of the claws: XENO_CLAW health (the user, 2026-11-16: they hurt; then 4 was too much). */
export const XENO_CLAW = 2;
// Quicker and wider since the user, 2026-11-28 (16 ticks, strike at 5, 1.8 m, 0.7 rad before): swipes missed.
const CLAW = { ticks: 14, strike: 5, reach: 2.4, arc: 1, hp: XENO_CLAW, hold: -1, knock: 0 };
export const PUNCHES = [
  PUNCH,
  PUNCH,
  { ticks: 28, strike: 9, reach: 1.5, arc: 0.9, hp: 1, hold: -1, knock: 1.4 },
  { ticks: 26, strike: 7, reach: 2.2, arc: 0.5, hp: 1, hold: -1, knock: 1.2 },
  CLAW,
  CLAW,
];
/**
 * The xenomorph's tail (the user, 2026-11-16: it fights as the katana does, slower, and its sting
 * kills). The right button (KEY.BLADE, input.ts) starts a strike by the keys as cutOf() reads them:
 * a STAB ahead with FORWARD, a SWEEP across from LEFT or RIGHT, else a LASH down from above. Held at
 * the top of its wind-up (`hold`) it charges as a cut does (HEAVY, swingOf()), and the strike takes
 * more the longer it charged (TAIL_HP, sting()). A double click of the right button (KEY.SPECIAL
 * with it) is its special: a sweep's is the SPIN, the tail whipped all round the body; the stab's
 * and the lash's the LEAP, up TAIL_LEAP m/s once released and down on the foe; each takes its own
 * `hp`. The xenomorph's `cut` reads this table: CLAW_L and CLAW_R are its claws, at their place in it.
 */
/**
 * The tail's strike (the user, 2026-11-16, after Aliens versus Predator, 1999: held, it charges; let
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
 * The xenomorph (the user, 2026-11-15; kit.ts). XENO_HP health. It clings to a wall it faces with
 * forward and the sprint held (MODE.CLING, physics.ts; the sprint since the user, 2026-11-16):
 * up, down or along it at a walk (CLING_WALK of its run), with the sprint key at its run then its
 * sprint as on a floor (the user, 2026-11-16) while the wall rises CLING_HOLD m over its feet; a jump kicks it off along the look at CLING_LEAP
 * m/s. It dashes as a man does, XENO_DASH times as fast so as far, three in a row (kit.ts; the
 * user, 2026-11-16: no more charged pounce); an enemy its dash's burst reaches is pinned (room.ts):
 * POUNCE_HP health, his flag dropped, a stumble of POUNCE_STUN ticks, once per TACKLE_COOLDOWN. An
 * enemy whose katana or fists hit it loses ACID_HP.
 */
export const XENO_HP = 12;
export const CLING_FACING = 0.6;
export const CLING_HOLD = 0.4;
export const CLING_LEAP = 10;
/** Its walk on a wall, a share of its run: the sprint key runs there (the user, 2026-11-16). */
export const CLING_WALK = 0.5;
/** 1.4: a step of its burst stays under PLAYER_R, so it cannot tunnel through a thin brush (physics.ts). */
export const XENO_DASH = 1.4;
export const [POUNCE_HP, POUNCE_STUN] = [2, 60];
/**
 * The glory kill (the user, 2026-11-16, after DOOM 2016): an enemy with GLORY_HP health or less, up,
 * flashes to anyone but the xenomorph, who executes him on E within GLORY_REACH metres (the user,
 * 2026-11-17: the fists for everyone, the katana with it in hand; EXEC). The
 * xenomorph's takes any enemy up, with no flash (the user, 2026-11-16): E within GLORY_REACH metres
 * of him too (the user, 2026-11-17: only very close; 8 m before), in sight, and GLORY_ARC radians
 * of its look locks the two (`lock`, `foe`, as a saber
 * lock) for GLORY_TICKS, where he does not move and it dashes to him, then it eats his head: he
 * goes down through his armour (LIMB.EATEN), a frag of FRAG.GLORY. 2 s, the time to see it climb
 * on him and bite (the user, 2026-11-16: 0.9 s before).
 */
export const [GLORY_HP, GLORY_REACH, GLORY_ARC, GLORY_TICKS] = [3, 2.5, 1, 120];
/**
 * The ticks a glory kill's killer dashes to its prey over, at the start of the lock: the xenomorph
 * to a metre of him, the swordsman to EXEC.REACH.
 */
export const GLORY_DASH = 20;
/** The health the xenomorph gets back for a foe it ate (the user, 2026-11-17), up to XENO_HP. */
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
/** How much faster than a man the xenomorph runs (the user, 2026-11-16: a little, not twice). */
export const XENO_PACE = 1.25;
export const ACID_HP = 1;
/** Shots the rack loads. */
export const AMMO_MAX = 60;
/**
 * The magazines (the user, 2026-11-08): the gun fires from a battery in its grip, GUN_MAG shots,
 * the rail gun from a capsule on its top, RAIL_CAP ticks of lightning (a third of a load). An empty
 * one, or KEY.RELOAD, swaps it from what the player carries (`ammo`, `rail`): GUN_RELOAD and
 * RAIL_RELOAD ticks without firing. u8 each on the wire.
 */
export const GUN_MAG = 15;
/** 1.3 s (the user, 2026-11-09: a slower swap, the battery placed, a pause, then the slap). */
export const GUN_RELOAD = 78;
export const RAIL_CAP = 80;
export const RAIL_RELOAD = 90;
/** Ticks between two shots while the trigger is held: 8.6 shots a second. */
export const GUN_COOLDOWN = 7;
/**
 * The charged shot (the user, 2026-11-07): FIRE held with the gun charges it, and letting go fires
 * one ball. Let go before CHARGE_TAP ticks it is a plain shot; held on, it grows to CHARGE_MAX
 * shots' worth at CHARGE_TICKS (1 s), spends that many and takes that much health, so a full one
 * (HP_MAX) puts any foe down. The charge holds at the top until let go. u8 on the wire.
 */
export const CHARGE_TAP = 10;
export const CHARGE_TICKS = 60;
export const CHARGE_MAX = 5;
/**
 * The pistol's burst (the user, 2026-11-23): G or the right button with it in hand fires BURST plain
 * shots, half its cooldown apart, then waits twice its cooldown (15 ticks at most: `cool` has 4 bits).
 */
export const BURST = 3;
/** Metres a shot reaches: a plasma ball that has flown this far is gone. */
export const GUN_RANGE = 80;
/**
 * A shot is a plasma ball (the user, 2026-11-06, Doom-like): it leaves the eye along the look at
 * PLASMA_SPEED m/s, is a sphere of PLASMA_R metres, and bursts on the first brush or enemy body it
 * touches (teammates and the shooter let it through). It lives GUN_RANGE / PLASMA_SPEED s. The
 * laser rifle's rounds fly at RIFLE_SPEED. Both were 40 until the user, 2026-11-14: the pistol's
 * twice as fast, the rifle's ten times; the pistol's as fast as the rifle's since the user, 2026-12-01.
 */
export const RIFLE_SPEED = 400;
export const PLASMA_SPEED = RIFLE_SPEED;
export const PLASMA_R = 0.12;
/** Ball.power of the Hunter's harpoon: its own projectile kind in snapshots. */
export const HARPOON = 8;
/**
 * The bolt reaches its target almost at once, like a sniper round (the user, 2026-11-24): 10 m a
 * tick, the full HARPOON_RANGE in 0.15 s. It was 72.
 */
export const HARPOON_SPEED = 600;
export const HARPOON_RANGE = 90;
export const HARPOON_R = 0.08;
/**
 * What a harpoon's hit takes: anyone it reaches goes down, through any armour, his limbs and head
 * off (the user, 2026-11-29: a one-shot).
 */
export const HARPOON_HP = 99;
/** Ball.power values for a Hunter's returning disc (outbound, then returning). */
export const DISK = 9;
export const DISK_RETURN = 10;
export const DISK_SPEED = 52;
export const DISK_RANGE = 28;
export const DISK_R = 0.16;
/**
 * How far from a body the disc still hits it (the user, 2026-11-25: DISK_R alone was too hard to
 * land). Only bodies: against the map it keeps DISK_R, so it does not catch on every corner.
 */
export const DISK_REACH = 0.5;
export const DISK_HP = 3;
/**
 * Ticks a thrown disc may stay out (the user, 2026-11-24): it can be thrown again only once it is
 * back in the hand, and one that has not come back by then (stuck) is in the hand again. Counted
 * down in the Hunter's `clip` (gun.ts), which his disc's slot takes from the laser rifle.
 */
export const DISK_LOST = 2 * 60;
/** Ticks a Hunter must keep a target in the shoulder laser's sight to lock on. */
export const HUNTER_LASER_LOCK = 3 * TICK_HZ;
/** Damage dealt by a locked Hunter shoulder laser. */
export const HUNTER_LASER_HP = 3;
/** Ticks between two shots of the shoulder cannon held down; `cool` is 4 bits on the wire, so 15 at most. */
export const HUNTER_LASER_COOL = 15;
/**
 * The shoulder cannon's battery (the user, 2026-11-23): its shots when full, kept in `cap`, and
 * the ticks without firing that bring one back, counted down in `rail` (both u8 on the wire).
 */
export const HUNTER_CELLS = 15;
export const HUNTER_CELL_TICKS = 90;
/** Plasma balls in flight in a room at most: past it the oldest bursts. They go on the wire. */
export const PLASMA_MAX = 64;
/** Ball.power of a vehicle's laser bolt (rover.ts): past CHARGE_MAX, so it names the bolt. It flies at BOLT_SPEED m/s. */
export const BOLT = 6;
export const BOLT_SPEED = 120;
/**
 * What a vehicle's bolts take (the user, 2026-11-16: stronger, they grazed like the rifle's rounds):
 * BOLT_HP from a player each one that hits him, and 1 from a hull every BOLT_GRAZE on it.
 */
export const [BOLT_HP, BOLT_GRAZE] = [1, 2];
/** Radians the view kicks up per shot (client side: the kick is in the pitch the inputs carry). */
export const RECOIL = 0.012;
/** Ticks a player lies down after the health ran out, then he is back at a spawn of his team. */
export const DOWN_TICKS = 120;
/** Health a pack gives, up to HP_MAX, and seconds before a taken pack is back. */
export const PACK_HP = 2;
export const PACK_BACK = 20;
/** Shots an ammo pack gives, up to AMMO_MAX, and seconds before a taken one is back. */
export const AMMO_PACK = 20;
export const AMMO_BACK = 10;
/** Health packs, ammo packs, rail cells, armours and power-ups a map has at most: the bits of Snapshot.packs. */
export const PACK_BITS = 48;
/** Metres from a pack or a rack, feet to point on the floor plane, that take it. */
export const PACK_R = 0.9;
export const RACK_R = 1.2;
/** Metres the feet may be above or below a pack or a rack to take it. */
export const PICK_H = 1;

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
 * along his look; PARRY_WIDE of those (the user, 2026-11-16: so the foe in front is not killed too
 * easily) go off to his left or right instead, PARRY_SIDE radians off the look.
 */
export const PARRY = 0.7;
export const PARRY_ARC = 1.2;
export const PARRY_WIDE = 0.3;
export const PARRY_SIDE = 1.2;

/**
 * The saber lock (the user, 2026-11-07, after Jedi Outcast): two foes whose cuts strike within
 * LOCK_WINDOW ticks (0.15 s) of each other, each in the other's reach and facing him (within
 * LOCK_FACING radians of his look), lock blades instead of cutting. Each FIRE press pushes, and the
 * first to lead by LOCK_WIN presses wins: the other takes LOCK_HP and the katana's shock. LOCK_TICKS
 * (4 s) without a winner part them, stumbling; LOCK_BREAK ticks (0.4 s) of a side or back key held
 * step one out and free both. Ticks and presses are u8 on the wire.
 */
export const LOCK_WINDOW = 9;
export const LOCK_FACING = 0.9;
export const LOCK_WIN = 8;
export const LOCK_HP = 3;
export const LOCK_TICKS = 240;
export const LOCK_BREAK = 24;

/**
 * The rail gun (rail.ts, the user, 2026-11-07), a Tesla gun: taken at the team's third rack with
 * RAIL_MAX ticks of lightning, it throws a bolt RAIL_RANGE metres to the first wall or enemy on
 * every step FIRE is held, one tick spent each RAIL_SPEND steps (8 s in all, the user 2026-11-08). An enemy the bolt touches is drained while it
 * does and RAIL_TICKS (3 s) after: 1 hp at the first touch, then 1 more each RAIL_DRAIN ticks, his
 * speed on the floor plane held under SLOW_SPEED. Ticks are u8 on the wire.
 */
export const RAIL_MAX = 240;
export const RAIL_SPEND = 2;
/** Ticks of lightning a rail cell gives (WorldDef.cells), up to RAIL_MAX: a third of a load. */
export const RAIL_CELL = 80;
export const RAIL_RANGE = 30;
/**
 * The rail gun overheats (the user, 2026-11-08): `heat` grows by 1 each step its bolt goes out and
 * cools by HEAT_COOL each step it does not. At HEAT_MAX (2 s of fire, under a capsule's 2.7 s, so
 * a capsule cannot be emptied in one go) it is `hot` and cannot fire until it has cooled, 1 a
 * step, to HEAT_LOCK: 2 s. Full, it cools in 1 s. u8 on the wire.
 */
export const HEAT_MAX = 120;
export const HEAT_COOL = 2;
export const HEAT_LOCK = 0;
/**
 * The rail gun's ring (the user, 2026-11-23): G or the right button with it in hand spends RING_COST
 * ticks of the capsule in one discharge round the player, which overheats the gun (HEAT_MAX, 2 s to
 * cool; the user asked for a smaller one than the first 6 m). Every enemy within RING_R metres on the floor plane and RING_H of his height, in sight of
 * his chest, takes 1 hp, is drained as the bolt drains (RAIL_TICKS, slowed under SLOW_SPEED) and
 * shocked as a katana shocks (SHOCK_TICKS, thrown out of the ring).
 */
export const [RING_COST, RING_R, RING_H] = [20, 4, 2.5];
export const RAIL_TICKS = 180;
export const RAIL_DRAIN = 60;
export const SLOW_SPEED = 3;

/**
 * Landfall's fires (WorldDef.fires, the user, 2026-11-25): a body in the flames takes FIRE_HP at
 * once, then again each FIRE_TICKS while it stays in them. Nobody's hit, as a hard landing.
 */
export const [FIRE_HP, FIRE_TICKS] = [1, 20];

/**
 * The laser rifle (the user, 2026-11-08), held in both hands, after Halo's assault rifle: taken at
 * the team's fourth rack with RIFLE_MAX rounds, it fires while FIRE is held, one round each
 * RIFLE_COOL ticks (20 a second) from a power cell of RIFLE_CLIP (RIFLE_RELOAD to swap). Each shot
 * is a red ball at RIFLE_SPEED, RIFLE_RANGE metres along the look, drifted by up to RIFLE_DRIFT radians in a
 * pattern of the shot count; every RIFLE_HITS of them that enter an enemy take 1 hp from him.
 * Rounds and the cell are u8 on the wire.
 */
export const RIFLE_MAX = 240;
export const RIFLE_CLIP = 60;
export const RIFLE_RELOAD = 96;
export const RIFLE_COOL = 3;
export const RIFLE_RANGE = 60;
export const RIFLE_DRIFT = 0.012;
export const RIFLE_HITS = 2;

/**
 * The laser rifle's grenade launcher (the user, 2026-11-10: "a double click and it sends an
 * explosive grenade at range, like on an M16"): the block under the barrel. The rifle's rack loads
 * NADE_MAX grenades with the rounds. G (KEY.SPECIAL; a double click until the user, 2026-11-10) with the rifle in hand launches
 * one from the eye along the look at NADE_SPEED m/s, NADE_COOL ticks after the last, and the rifle
 * holds its fire NADE_HOLD ticks. It falls under the map's gravity and bursts on the first brush or
 * enemy body, or after NADE_RANGE metres of flight. The burst takes NADE_HP at its centre, falling
 * off to nothing NADE_R metres away, from every enemy and from its owner (no teammate), unless a
 * brush hides him. NADE is its Ball.power, past BOLT. NADE_COOL fits 6 bits and NADE_MAX 2 on the
 * wire, NADE_HOLD the 3 of `cool`.
 */
export const NADE = 7;
export const NADE_MAX = 3;
export const NADE_COOL = 60;
export const NADE_HOLD = 7;
export const NADE_SPEED = 36;
export const NADE_RANGE = 150;
export const NADE_R = 8;
/**
 * A ship's missile (Ball.missile, rover.ts's missile()): a grenade that flies straight, no gravity,
 * and whose blast reaches MISSILE_R metres (the user, 2026-11-14; the grenade's went 5 to 8 m).
 */
export const MISSILE_R = 14;
export const NADE_HP = 5;

/** Seconds a carrier who is made to drop the flag cannot take it again: he would pick it up where he stands. */
export const FLAG_LOCK = 2;
/** Seconds the end screen of a match stays, then a new match starts. */
export const END_SCREEN = 10;

/** Longest player name, in characters (code points). */
export const MAX_NAME = 16;

export const RULES: Rules = {
  maxPlayers: MAX_PLAYERS,
  scoreLimit: 3,
  timeLimit: 480,
  map: 'highline',
};

/**
 * A vehicle's health (the user, 2026-11-12), a rover's and a ship's alike: HP when parked afresh;
 * at 0 it blows up, its crew goes down with it and its wreck lies WRECK ticks (5 s), falling apart
 * over the last FADE of them, before it is parked afresh. A plasma ball takes its power, a cut its
 * hp, a blast what it takes from a body; of the laser bolts and the rifle's rounds every GRAZE that
 * meet the hull take 1; the rail gun's bolt drains it as it does a player. The wire holds HP in 7
 * bits and WRECK / 4 in a byte. A rover's wreck keeps SKID of its speed along the ground each tick:
 * from top speed it skids under 5 m and lies there.
 */
export const VEHICLE = { HP: 10, WRECK: 300, FADE: 60, GRAZE: 4, SKID: 0.92 } as const;

/**
 * Space over the moon (the user, 2026-11-14): SEAM metres up is the edge of space, where a ship
 * fights only ships. A shot that crosses it either way bursts there, so the ground and the sky never
 * hit each other. TOP is the highest a ship climbs, under the 1024 m a ball's height has on the
 * wire. Over the seam the moon is drawn as a globe seen from ALT metres at TOP (altitude()).
 */
export const ORBIT = { SEAM: 300, TOP: 960, ALT: 250_000 } as const;
