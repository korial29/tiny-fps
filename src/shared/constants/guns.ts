// The guns: the plasma gun, the Hunter's weapons, the balls, the packs and racks, the rail gun,
// the laser rifle and its grenades.
import { TICK_HZ } from './core';

/** Shots the rack loads. */
export const AMMO_MAX = 60;
/**
 * The magazines (the user, 2026-11-08): the gun fires from a battery in its grip, GUN_MAG shots,
 * the rail gun from a capsule on its top, RAIL_CAP ticks of lightning. An empty
 * one, or KEY.RELOAD, swaps it from what the player carries (`ammo`, `rail`): GUN_RELOAD and
 * RAIL_RELOAD ticks without firing. u8 each on the wire.
 */
export const GUN_MAG = 15;
/**
 * 1.47 s (the user, 2026-12-12: the duration may follow the motion; 2026-12-13: the open hand no
 * longer waits in the air after its slap, which took 0.2 s off). The raise out of aim to the palm's
 * slap on the battery takes 64 ticks of it, the swing back into aim the rest. 1.67 s for a day,
 * 1.3 s until then (2026-11-09).
 */
export const GUN_RELOAD = 88;
/** The Hunter's harpoon: 1.3 s still, as the gun's was until 2026-12-12. His pistol is the gun. */
export const HARPOON_RELOAD = 78;
/**
 * 145 ticks, 4.8 s of fire, shown 60 on the counters (charge(): ceil(145 * 99 / RAIL_MAX)) (the
 * user, 2026-12-18; it was 80, a third of a load, shown 33). The load stays RAIL_MAX.
 */
export const RAIL_CAP = 145;
export const RAIL_RELOAD = 90;
/**
 * Ticks between two shots while the trigger is held: 4 shots a second (the user, 2026-12-10: the
 * plasma pistol is a slow, very precise, long-range weapon; it was 7, 8.6 shots a second). `cool`
 * has 4 bits on the wire: 15 is its most. Every kit's `cool` is this: the harpoon's and the bow's
 * shots wait on their reload or nock (one in the hand) longer than that anyway.
 */
export const GUN_COOLDOWN = 15;
/**
 * Ticks after a plain shot of the pistol, fired on the press: every click fires (the user,
 * 2026-12-12), as fast as the player clicks. 1 lets a press on the very next step through, so the
 * ceiling is a press and a release, 2 steps. A charged shot and the burst keep GUN_COOLDOWN.
 */
export const GUN_TAP = 1;
/**
 * The aim opens as the pistol is clicked fast or the laser rifle's trigger is held (the user,
 * 2026-12-12; gun/spread.ts). `bloom` grows by PISTOL_BLOOM or RIFLE_BLOOM a shot, to BLOOM_MAX, and
 * loses 1 a tick: the first shot is dead on, 4 pistol shots a second (GUN_COOLDOWN apart) stay so,
 * and 0.3 s of rest closes it whole. A shot leaves up to PISTOL_STRAY or RIFLE_STRAY radians off
 * the look on each axis, times bloom / BLOOM_MAX. Held, the rifle's is at its widest, 5 / 6 of
 * RIFLE_STRAY, after 0.75 s; for its first 0.4 s it is tighter than the RIFLE_DRIFT every round
 * had before. The burst (G) and the charged shot stay dead on.
 */
export const BLOOM_MAX = 18;
export const PISTOL_BLOOM = GUN_COOLDOWN;
export const RIFLE_BLOOM = 4;
export const PISTOL_STRAY = 0.04;
export const RIFLE_STRAY = 0.024;
/**
 * What a plain shot of the pistol takes, a charged one as many times its shots (the user,
 * 2026-12-10: 2, from 1, with the slower cadence: about the same damage a second, a full charge
 * still puts any unarmoured foe down).
 */
export const PLASMA_HP = 2;
/**
 * The charged shot (the user, 2026-11-07): the press fires a plain shot at once (the user,
 * 2026-12-12), FIRE held on charges the next, and letting go fires it. Let go under two shots'
 * worth (powerOf()) it fires nothing more; from CHARGE_TAP ticks held it grows to CHARGE_MAX
 * shots' worth at CHARGE_TICKS (1 s), spends that many and takes that much health, so a full one
 * (HP_MAX) puts any foe down. The charge holds at the top until let go. u8 on the wire.
 */
export const CHARGE_TAP = 10;
export const CHARGE_TICKS = 60;
export const CHARGE_MAX = 5;
/**
 * The pistol's burst (the user, 2026-11-23): G or the right button with it in hand fires BURST plain
 * shots, BURST_GAP ticks apart, then waits twice its cooldown (15 ticks at most: `cool` has 4 bits).
 */
export const BURST = 3;
/** Ticks between a burst's shots (the user, 2026-12-15: twice as fast, 4 from half the cooldown's 8). */
export const BURST_GAP = 4;
/** Metres a shot reaches: a plasma ball that has flown this far is gone (the user, 2026-12-10: 200, from 80). */
export const GUN_RANGE = 200;
/** Metres the Hunter's shoulder cannon locks on within: the pistol's old range, kept when it grew. */
export const HUNTER_LASER_RANGE = 80;
/**
 * A shot is a plasma ball (the user, 2026-11-06, Doom-like): it leaves the eye along the look at
 * PLASMA_SPEED m/s, is a sphere of PLASMA_R metres, and bursts on the first brush or enemy body it
 * touches (teammates and the shooter let it through). It lives GUN_RANGE / PLASMA_SPEED s. The
 * laser rifle's rounds fly at RIFLE_SPEED. Both were 40 until the user, 2026-11-14: the pistol's
 * twice as fast, the rifle's ten times; the pistol's as fast as the rifle's since the user, 2026-12-01.
 * The pistol's 1000 since the user, 2026-12-10 (a long-range weapon): 16.7 m a tick, which fly()
 * sweeps whole against the brushes and the bodies, so it tunnels through nothing. The rifle keeps 400.
 */
export const RIFLE_SPEED = 400;
export const PLASMA_SPEED = 1000;
export const PLASMA_R = 0.12;
/** Ball.power of the Hunter's harpoon: its own projectile kind in snapshots. */
export const HARPOON = 8;
/**
 * The bolt reaches its target almost at once, like a sniper round (the user, 2026-11-24): 10 m a
 * tick, the full HARPOON_RANGE in 0.15 s. It was 72.
 */
export const HARPOON_SPEED = 600;
/** 250 m since the user, 2026-12-10 (90 before). */
export const HARPOON_RANGE = 250;
export const HARPOON_R = 0.08;
/**
 * What a harpoon's hit takes: anyone it reaches goes down, through any armour, his limbs and head
 * off (the user, 2026-11-29: a one-shot). Infinity since the user, 2026-12-10 (99 before): through
 * any armour, super armour, class share or double damage (harm()); it takes off the head or the limb
 * it hits, nothing for the chest (pieceOf()), no longer all of them.
 */
export const HARPOON_HP = Infinity;
/**
 * The head of a headshot (headshot/line.ts; the user, 2026-12-09: only the real head, not the whole
 * top of the cylinder): the shot's line within HEAD_R metres of the body's axis, at HEAD_FROM of his
 * height or over (the chin on a 1.80 m body; a crouch lowers it with heightOf()).
 */
export const HEAD_R = 0.15;
export const HEAD_FROM = 0.85;
/**
 * What an aimed shot's hit on the head (headshot/line.ts's headOn()) multiplies its damage by (the
 * user, 2026-12-09): the pistols' plasma, the laser rifle's rounds (a head hit counts HEADSHOT toward
 * RIFLE_HITS), the rail gun's bolt, the Hunter's harpoon and disc, the vehicles' bolts and the
 * ninja's shuriken and arrows. Never a blast, a flak shard or pellet, a blade or an arc.
 */
export const HEADSHOT = 2;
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
 * Ball.power of a landing's mounted gun's bolt (assault/gun.ts), past the rockets': a vehicle's bolt but for
 * its speed, a rifle round's (the user, 2026-12-24: "the lasers must be as fast as bullets"; 120 m/s
 * before), and its own sound.
 */
export const GUN_BOLT = 24;
export const GUN_BOLT_SPEED = RIFLE_SPEED;
/** Whether `power` names a laser bolt, a vehicle's or a mounted gun's. */
export const boltKind = (power?: number): boolean => power === BOLT || power === GUN_BOLT;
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

/**
 * The rail gun (rail.ts, the user, 2026-11-07), a Tesla gun: taken at the team's third rack with
 * RAIL_MAX ticks of lightning, it throws a bolt RAIL_RANGE metres to the first wall or enemy on
 * every step FIRE is held, one tick spent each RAIL_SPEND steps (8 s in all, the user 2026-11-08). The longer it holds an enemy, the
 * faster it hurts (tesla/link.ts, the user, 2026-12-04). Ticks are u8 on the wire.
 */
export const RAIL_MAX = 240;
export const RAIL_SPEND = 2;
/** Ticks of lightning a rail cell gives (WorldDef.cells), up to RAIL_MAX: a third of a load. */
export const RAIL_CELL = 80;
export const RAIL_RANGE = 30;
/**
 * The rail gun's bolt seeks its target (the user, 2026-12-12): an enemy whose body comes within a
 * margin of the look is held too, as long as the eye sees the point of him nearest the look. The
 * margin grows along the look, RAIL_SEEK_NEAR metres at the muzzle to RAIL_SEEK_FAR at RAIL_RANGE.
 */
export const RAIL_SEEK_NEAR = 0.2;
export const RAIL_SEEK_FAR = 0.8;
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
 * cool; 6 m again since 2026-12-04, the user: 4 m was seldom felt in a fight). Every enemy within RING_R metres on the floor plane and RING_H of his height, in sight of
 * his chest, takes 1 hp, then 1 more each RAIL_DRAIN ticks for RAIL_TICKS (3 s), slowed under SLOW_SPEED, and is
 * shocked as a katana shocks (SHOCK_TICKS), thrown outwards at RING_KNOCK.
 */
export const [RING_COST, RING_R, RING_H] = [20, 6, 2.5];
/** How fast the ring throws them, m/s: about a metre and a half on the ground. */
export const RING_KNOCK = 12;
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
 * is a red ball at RIFLE_SPEED, RIFLE_RANGE metres along the look, off it by up to RIFLE_STRAY radians as
 * the fire is held, in a pattern of the shot count (RIFLE_DRIFT for the Hunter's wrist laser, always); every RIFLE_HITS of them that enter an enemy take 1 hp from him.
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
