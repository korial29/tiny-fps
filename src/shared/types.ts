import type { Duel } from './caves/chief/state';
import type { CavesWire } from './caves/state';
import type { SneakState } from './infiltration/types';
import type { RevoltState } from './uprising/types';
import type { LaneState } from './assault/lanes';
import type { BossKind } from './boss/kinds';
import type { GameMode } from './mode';
import type { Perk } from './perks/data';

/** The two teams: an index into WorldDef.teams, TEAM_NAME and TEAM_COLOR. */
export const TEAM = { RED: 0, BLUE: 1 } as const;

/** Where a team's flag is: at its base, on a carrier's back, or on the ground where it was dropped. */
export const FLAG = { HOME: 0, CARRIED: 1, DROPPED: 2 } as const;

export interface Trait {
  /** His running and sprinting speeds, a multiple of his class's; under 1 his jumps keep their reach (takeOff()). */
  pace?: number;
  /** His health at most, a share of his class's. */
  health?: number;
  /** Armour points past his rank's at a spawn, SUPER_ARMOR at most in all. */
  armor?: number;
}

export interface PlayerInfo {
  id: number;
  name: string;
  /**
   * TEAM, set when the player joins and kept for the room's life; in deathmatch a number of his own,
   * from FFA (deathmatch/) up.
   */
  team: number;
  /** CSS colour: the team's (TEAM_COLOR); in survival its side's, in deathmatch his own. */
  color: string;
  /** BODY: the character he plays. Absent for the man, as before there was a choice. */
  body?: number;
  /** The skin tone he picked (an index of TONES, features.ts); absent, his id picks one. */
  tone?: number;
  /** The haircut he picked (look.ts); absent, his id picks one. */
  hair?: number;
  /** ROLE (kit.ts) on the maps that offer it; absent, the map's default (the marine, the astronaut on the moon). */
  role?: number;
  /**
   * His rank (rank/data.ts), 1 to RANK_MAX: the join's, a bot's from its skill (botRank()). In a
   * ranked room (Rules.ranked) it sets his weapons and health (kitOf()); every client reads it from
   * the roster (the user, 2026-12-16). Elsewhere it is carried and ignored.
   */
  rank?: number;
  /**
   * The conquest's region bonuses he holds (perks/data.ts), sent with a human's join; absent for a
   * bot and when none. Only a ranked room (Rules.ranked) plays them, in his kit (kitOf()) and his
   * escort (owed()); every client reads them from the roster (the user, 2026-12-18).
   */
  perks?: Perk[];
  /**
   * What sets his body apart from his class's (the user, 2026-12-24): his squad's in a conquest
   * army. In the roster, so that his page's kit is the host's (kitOf()). Absent everywhere else.
   */
  trait?: Trait;
  /** Played by the host (bot.ts). Absent for a human. */
  bot?: boolean;
  /** The capital's champion (Rules.champion): drawn in gold with his health over his head. */
  champion?: boolean;
  /** The conquest's nemesis (Rules.nemesis): marked in the name tag and the kill feed. */
  nemesis?: true;
  /** Survival's creature (KIND, survival/crawler/data.ts): a crawler, a zombie, or the caves' guard. Absent for the rest. */
  kind?: number;
  /** The chief of the caves' guards (the user, 2026-12-30: "the boss to beat last"; caves/data.ts CHIEF): the same man from his scene to his death. */
  chief?: true;
  /** A zombie's victim: the id of the player whose body it is. */
  of?: number;
}

/** What a player picks on the title screen: his body, his skin, his haircut and his class (PlayerInfo's); in a ranked room his rank too, whose armour he wears. */
export type Choice = Pick<PlayerInfo, 'body' | 'tone' | 'hair' | 'role' | 'rank'>;

/** The characters a player can be (PlayerInfo.body, the join's `body`): the look only, the game is the same for both. */
export const BODY = { MALE: 0, FEMALE: 1 } as const;

/** How many skin tones there are, and haircuts for each BODY (the client's TONES and look.ts). */
export const TONES_N = 6;
export const HAIRS_N = [4, 5];

/** Bits of Input.keys. Keys are read by KeyboardEvent.code, so WASD is ZQSD on AZERTY. */
export const KEY = {
  FORWARD: 1,
  BACK: 2,
  LEFT: 4,
  RIGHT: 8,
  JUMP: 16,
  /** Hold to sprint (with forward). */
  SPRINT: 32,
  /** Press to dash. */
  DASH: 64,
  /** Hold to crouch, or to slide when fast. */
  CROUCH: 128,
  /** Hold to charge the gun, let go to fire (see CHARGE_TICKS); with the katana in hand, a cut (see CUT). */
  FIRE: 256,
  /**
   * Set while the player wants the katana in hand (the client's choice: 1, 2 or the wheel), clear
   * for the gun. Ignored without the katana; without the gun the katana is in hand whatever it says.
   */
  BLADE: 512,
  /**
   * Set for one step by G or the right button (the client's choice): with the katana in hand, the
   * special of the cut the keys give (see CUT); with the laser rifle in hand, a grenade from its
   * launcher; with the pistol, a burst of BURST shots; with the rocket launcher, held to load
   * grenades; with the rail gun, a discharge all round
   * (RING_R).
   */
  SPECIAL: 1024,
  /**
   * Set while the player wants the rail gun in hand (the client's choice: 3 or the wheel), with
   * KEY.BLADE clear. Ignored without the rail gun. Set with KEY.RIFLE (and BLADE clear), the two
   * ask for the flak shotgun instead (the user, 2026-12-01: the u16 of keys is full, so its choice
   * is that pair of bits, and the input's wire format stays as it was). Set with KEY.BLADE, and
   * RIFLE clear, it asks for the rocket launcher.
   */
  RAIL: 2048,
  /** Press to swap the battery or the capsule of the gun in hand (see GUN_MAG). */
  RELOAD: 4096,
  /**
   * Set while the player wants the laser rifle in hand (4 or the wheel), with BLADE and RAIL clear.
   * Ignored without it. With RAIL set too: the flak shotgun (see KEY.RAIL).
   */
  RIFLE: 8192,
  /** Press to get into the rover at hand, or out of the one he rides. */
  USE: 16384,
  /** Select bare hands even while carrying a weapon. */
  FISTS: 32768,
  /**
   * The katana's guard, held (the user, 2026-12-26): KEY.BLADE with KEY.RIFLE, RAIL clear, a pair no
   * weapon is chosen by (guardKey(), gun/guard.ts): the u16 of keys is full.
   */
  GUARD: 512 | 8192,
} as const;

/**
 * The katana's cuts (PlayerState.cut, constants CUTS), chosen by the keys held when FIRE starts
 * one: LEFT or RIGHT (one of them) cuts across from that side, else FORWARD thrusts, else (back or
 * no key) it slashes down from above. With SPECIAL (G or the right button) each has its special, the cut
 * plus SPECIAL_CUT: the thrust a LUNGE (a dash forward on the point), a cut across an ARC (a heavy
 * cut down across the body that throws an arc of energy ahead, see wave(), plasma.ts), the slash a
 * LEAP (a jump and a blow down on landing).
 */
export const CUT = {
  THRUST: 0,
  LEFT: 1,
  RIGHT: 2,
  SLASH: 3,
  LUNGE: 4,
  ARC_L: 5,
  ARC_R: 6,
  LEAP: 7,
} as const;
/** A cut plus this is its special; a cut's base cut is the cut less it. */
export const SPECIAL_CUT = 4;

/**
 * The limb a katana's cut takes off when it puts a player down (PlayerState.lost), by where the
 * blade crosses the body (see limbOf(), blade.ts). Sides are the victim's own.
 */
export const LIMB = {
  NONE: 0,
  HEAD: 1,
  ARM_L: 2,
  ARM_R: 3,
  LEG_L: 4,
  LEG_R: 5,
  /** The head a xeno's glory kill ate (GLORY_HP): gone, not thrown. */
  EATEN: 6,
  /** The head the fists' glory kill burst with its punch down (EXEC): gone in blood, not thrown. */
  BURST: 7,
} as const;

/**
 * How a player went down (bits 5-6 of PlayerState.fell), for the clients' fall: PLAIN as before,
 * SHOT thrown the way the hit went (a gun, a blast, a rover), STRUCK by a blade or the fists: on
 * his knees, then over on his side.
 */
export const FALL = { PLAIN: 0, SHOT: 1, STRUCK: 2 } as const;

/** The movement state of a player: what the body is doing, one of these. */
export const MODE = {
  /** Standing or running on a floor. */
  GROUND: 0,
  /** Off the floor: a jump, a fall, a dash. */
  AIR: 1,
  /** Running along a wall. */
  WALLRUN: 2,
  /** Hanging from a ledge. */
  HANG: 3,
  /** Pulling up onto a ledge. */
  CLIMB: 4,
  /** Sliding on the ground, low. */
  SLIDE: 5,
  /** Walking low. */
  CROUCH: 6,
  /** Seated in a rover (rover.ts): the body follows the seat, move() leaves it there. */
  RIDE: 7,
  /** The xeno on a wall (`wall` the side): it climbs, goes down and along it with no gravity. */
  CLING: 8,
  /** Swimming (WorldDef.water): afloat on the surface, slow, unarmed. */
  SWIM: 9,
  /** The ninja pulled to the wall his kusarigama's chain caught (ninja/grapple.ts), and hanging there by it. */
  TOW: 10,
  DANGLE: 11,
  /**
   * The roll out of a big drop (ROLL_DROP), crouch pressed before the touchdown (ROLL_WINDOW): low,
   * the speed kept (up to the sprint's), no jump, dash or shot for ROLL_TICKS, then running.
   */
  ROLL: 12,
  /** A big drop taken on the feet: the speed cut (HARD_KEEP), a stagger at a walk, no jump or dash, for HARD_TICKS. */
  HARD: 13,
  /**
   * A vault over a low obstacle while running (the user, 2026-12-08: automatic):
   * the hands on its top (`edge` its height, `wall` the SIDE it is on), the speed kept, then down
   * beyond it, or onto it when it is deep (physics/vault.ts).
   */
  VAULT: 14,
} as const;

/**
 * Which side of the player a wall or a ledge is on (PlayerState.wall). In the air it is the side
 * of the last wall-run or hang, which does not catch the player again until he lands. CEILING, with
 * MODE.CLING alone: the caves' brood hangs under one (physics/ceiling.ts).
 */
export const SIDE = { NONE: 0, EAST: 1, WEST: 2, SOUTH: 3, NORTH: 4, CEILING: 5 } as const;

/** Bits of PlayerState.ev: what happened in the last step. */
export const EV = {
  JUMP: 1,
  /** The extra jump in the air. */
  DOUBLE: 2,
  DASH: 4,
  /** Back on a floor: PlayerState.fall is the speed it came down at. */
  LAND: 8,
  GRAB: 16,
  /** The climb ended standing on the top. */
  CLIMB: 32,
  WALLRUN_START: 64,
  WALLRUN_END: 128,
  SLIDE_START: 256,
  SLIDE_END: 512,
  /** Fell under the kill floor and was put back at a spawn: the host drops a carried flag. */
  RESPAWN: 1024,
  /** A landing from a big drop rolled out (MODE.ROLL). */
  ROLL: 2048,
  /** A landing from a big drop taken on the feet (MODE.HARD). */
  HARD: 4096,
  /** A vault started (MODE.VAULT). */
  VAULT: 8192,
} as const;

/** One client step: what the player held during 1 / TICK_HZ s, and where they looked. */
export interface Input {
  /** Client step counter, u16, wraps. The host acks the last one it applied. */
  seq: number;
  /** KEY bits. */
  keys: number;
  /** Radians, [0, 2π). */
  yaw: number;
  /** Radians, [-MAX_PITCH, MAX_PITCH]. */
  pitch: number;
  /**
   * Host tick the client drew the others at when it sent this input, fractional (interpolation
   * between two snapshots), in [0, 65536): the host rewinds the other players to it (lag
   * compensation). The wire keeps 1/256 tick. Absent (no snapshot seen yet) goes out as 0: the host
   * clamps it to the oldest tick it keeps.
   */
  view?: number;
}

/**
 * One player, float32 where it is a number with a fraction. All of it but the last two fields goes
 * on the wire (see protocol.ts) and is what move() needs to continue from.
 */
export interface PlayerState {
  id: number;
  /** Feet position. */
  x: number;
  y: number;
  z: number;
  /** Speed, m/s. */
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  pitch: number;
  /**
   * The landing's gun he holds (its index in gunsOf(), assault/gun.ts), on the client's drawn copy
   * alone (client/assault/gun/rider.ts mounted()): never sent, never simulated.
   */
  gun?: number;
  /** On a floor, derived from mode (ground, slide, crouch): not sent. */
  ground: boolean;
  /** MODE, and the ticks spent in it (saturates at 255). */
  mode: number;
  t: number;
  /** SIDE of the wall being run on, the ledge hung from, or the last one (see SIDE). */
  wall: number;
  /** Height of the ledge top being hung from or climbed, else 0. */
  edge: number;
  /** Extra jumps and air dashes left: refilled on landing, a wall-run and a ledge grab. */
  jumps: number;
  dashes: number;
  /** Ticks to the next dash; the first DASH_TICKS of DASH_COOLDOWN are the burst. */
  dash: number;
  /** Ticks of stumble left after a tackle (STUMBLE_TICKS at the start): no sprint, dash or jump, and slow. */
  stun: number;
  /** Ticks left in which a jump still works after walking off an edge, and in which a press is kept. */
  coyote: number;
  buffer: number;
  /**
   * Ticks left in which a landing from a big drop rolls (ROLL_WINDOW): set while crouch is held in
   * the air, counting down once it is let go. Absent reads 0.
   */
  tuck?: number;
  /** KEY.JUMP, KEY.DASH and KEY.USE as held in the last step, to tell a press from a hold. */
  held: number;
  /** Health, 0 to HP_MAX. */
  hp: number;
  /** Armour, 0 to SUPER_ARMOR (ARMOR_MAX from a vest), spent before the health; the host's alone, like hp. Absent: none. */
  armor?: number;
  /** Ticks left of a double damage (FURY_TICKS from the pickup), the host's alone; on the wire only whether it runs. Absent: none. */
  fury?: number;
  /** Shots left in the gun; -1 without the gun (taken at the team's rack, lost on death). */
  ammo: number;
  /** Ticks to the next shot. */
  cool: number;
  /** Shots in the gun's battery, of `ammo` (GUN_MAG at most). Absent reads 0. */
  mag?: number;
  /** Ticks of lightning in the rail gun's capsule, of `rail` (RAIL_CAP at most). Absent reads 0. */
  cap?: number;
  /** Ticks left swapping the battery or the capsule of the gun in hand, 0 when not. Absent reads 0. */
  reload?: number;
  /** Rounds left in the laser rifle; absent or -1 without it (taken at the team's fourth rack, lost on going down). */
  rifle?: number;
  /** Rounds in the laser rifle's power cell, of `rifle` (RIFLE_CLIP at most). Absent reads 0. */
  clip?: number;
  /** Grenades left in the laser rifle's launcher (NADE_MAX at its rack, none without the rifle). Absent reads 0. */
  nades?: number;
  /** Ticks before the launcher fires again (NADE_COOL after a grenade). Absent reads 0. */
  lob?: number;
  /**
   * Ticks before the weapon put away for a parkour move is drawn back and fires again (gun/stow.ts
   * DRAW_TICKS, more after a wall jump's push). Absent reads 0.
   */
  draw?: number;
  /** The laser rifle is in hand (see KEY.RIFLE). Absent reads false. */
  rifled?: boolean;
  /** Standing inside the circle of the team's rifle rack as of the last step. Absent reads false. */
  inRifle?: boolean;
  /**
   * Shells carried for the flak shotgun, those in its barrels included; absent or -1 without it
   * (taken at a flak rack, lost on going down). FLAK_MAX at most. The Hunter's wrist laser's rounds,
   * REPEATER_ROUNDS at most. The ninja's crossbow's bolts carried, those in its magazine included,
   * CROSSBOW_MAX at most (crossbow/constants.ts): no shotgun.
   */
  flak?: number;
  /** Shells in the flak shotgun's barrels, of `flak`: 0 to FLAK_LOAD; the Hunter's wrist laser's rockets. Absent reads 0. */
  shells?: number;
  /** The flak shotgun, or the Hunter's wrist laser, is in hand (KEY.RAIL with KEY.RIFLE). Absent reads false. */
  flaked?: boolean;
  /** Standing inside the circle of a flak rack as of the last step. Absent reads false. */
  inFlak?: boolean;
  /** Rockets carried for the rocket launcher, those loaded for the next volley included; absent or -1 without it (rocket/constants.ts). The bolts in the magazine of the ninja's crossbow, of `flak`. */
  rockets?: number;
  /** Barrels loaded for the volley under way, of `rockets`: 0 to ROCKET_TUBES; the ninja's stays 0. Absent reads 0. */
  tubes?: number;
  /** What the volley is of: VOLLEY. Absent reads NONE. */
  volley?: number;
  /** The volley's rockets will fly as one bundle: the other button was pressed while they loaded. Absent reads false. */
  tight?: boolean;
  /** Ticks to the next rocket in its barrel, or, after a launch, to the next press; ROCKET_LOAD at the start of each. Absent reads 0. */
  loading?: number;
  /** The rocket launcher is in hand. Absent reads false. */
  rocketed?: boolean;
  /**
   * The fields of the launcher above, and `flak`, are the ninja's crossbow's (crossbow/constants.ts). The
   * client's drawing sets it from the class (client/ninja/crossbow/marked.ts); the simulation reads
   * the kit. Not on the wire. Absent reads false.
   */
  crossbow?: boolean;
  /** Standing inside the circle of a rocket rack as of the last step. Absent reads false. */
  inRocket?: boolean;
  /** Ticks FIRE has been held with the gun, up to CHARGE_TICKS, 0 when not charging. Absent reads 0. */
  charge?: number;
  /** Shots left in the pistol's burst (G), 0 to BURST - 1, or in the Hunter's wrist laser's salvo. Absent reads 0. */
  burst?: number;
  /** The strength of the last shot, 1 to CHARGE_MAX: the shots it spent and the health it takes; for the flak shotgun the shells it fired. Set by the step that fires; not on the wire. */
  power?: number;
  /** How open his aim is from shots fired fast, 0 to BLOOM_MAX (gun/spread.ts). Absent reads 0. */
  bloom?: number;
  /** Radians the last shot may leave off the look on each axis. Set by the step that fires; not on the wire. */
  stray?: number;
  /** The speed (m/s) of the ninja's bomb just thrown, by its charge (ninja/throw.ts flingOf()). Set by the step that throws; not on the wire. */
  fling?: number;
  /** Standing inside the circle of the team's rack as of the last step: the gun is filled on arrival only. Absent reads false. */
  rack?: boolean;
  /** Ticks left lying down after the health ran out; at 0 the player is back at a spawn. 0 when up. */
  down: number;
  /** Shots fired and hits landed (a plasma ball or a cut), u8 counters that wrap: the clients flash the muzzle and play the hit sound on each change. */
  shots: number;
  hits: number;
  /** Has the katana (taken at the team's katana rack, lost on going down). Absent reads false. */
  blade?: boolean;
  /** The katana is in hand rather than the gun (see KEY.BLADE). Absent reads false. */
  wield?: boolean;
  /** Bare hands selected explicitly; carried weapons remain available. */
  fists?: boolean;
  /**
   * The Hunter's pistol (the user, 2026-11-26: the gun with his own skin, on his key 2, apart from
   * his harpoon, which keeps `ammo` and `mag`): its shots left, absent or -1 until he finds it on a
   * gun rack and again once he goes down. Absent reads -1.
   */
  side?: number;
  /** Shots in the Hunter's pistol's battery, of `side` (GUN_MAG at most). Absent reads 0. */
  sideMag?: number;
  /** The Hunter's pistol is in hand (KEY.FISTS picks it: he has no fists). Absent reads false. */
  sided?: boolean;
  /** Ticks left in the katana's swing, CUTS[cut].ticks at its start, 0 when ready. Absent reads 0. */
  swing?: number;
  /** CUT of the running or last swing. Absent reads 0. */
  cut?: number;
  /** The katana's next cut is asked for: it starts as the running one ends (chained(), blade.ts). Absent reads false. */
  chain?: boolean;
  /**
   * The katana's guard (gun/guard.ts): the ticks it has been up, GUARD_FULL at most; from GUARD_DOWN
   * on, its rest once let go. Absent reads 0.
   */
  guard?: number;
  /** The running stumble (`stun`) is a katana's shock, not a tackle. Absent reads false. */
  zap?: boolean;
  /**
   * The running stumble (`stun`) is a bump's (tackle.ts): his hands stop while it runs, no shot,
   * reload, swing, switch, throw or charge (gun.ts). Absent reads false.
   */
  bump?: boolean;
  /** Ticks before this player may bump again (BUMP_COOLDOWN after a bump), 0 when he may. Absent reads 0. */
  ram?: number;
  /**
   * Ticks left in a saber lock (LOCK_TICKS at its start, held at 1 until the host parts it), 0 when
   * not locked; while locked the keys do not move him, FIRE presses push (`pushes`).
   * `foe` is the id of the one he is locked with, and `pressed` whether FIRE
   * was held at the last step, to tell a press. All absent read 0 or false.
   */
  lock?: number;
  foe?: number;
  pushes?: number;
  pressed?: boolean;
  /** In a katana's glory kill rather than a saber lock: EXEC.KILLER or EXEC.VICTIM. Absent reads 0. */
  exec?: number;
  /**
   * Survival: the ticks left in a zombie's rise from the body it took (survival/crawler/zombie.ts),
   * lying, then up: it neither moves nor strikes. Absent reads 0.
   */
  rise?: number;
  /**
   * Survival: a crawler (KIND), whose body hits meet is its own (survival/crawler/body.ts). Not on the
   * wire: the host sets it each tick, a client from the roster. Absent reads false.
   */
  crawler?: boolean;
  /**
   * The Jarl (boss/jarl/), whose body hits meet is his own, 2.6 m tall (survival/crawler/body.ts). Not
   * on the wire: the host sets it each tick, a client from the roster. Absent reads false.
   */
  giant?: boolean;
  /**
   * The Dreadnought (boss/dread/), whose body hits meet and men walk into is its own, 4 m tall
   * (survival/crawler/body.ts, physics/crowd.ts). Not on the wire: the host sets it each tick, a client
   * from the roster. Absent reads false.
   */
  dread?: boolean;
  /**
   * Kazehime (boss/kaze/), whose body hits meet is her own, 3 m tall, and one of her shrines, a body that
   * never moves nor plays (survival/crawler/body.ts). Not on the wire: the host sets them each tick, a
   * client from the roster and Snapshot.boss. Absent reads false.
   */
  kaze?: boolean;
  shrine?: boolean;
  /**
   * The blade in his hands is a guard's halberd (halberd/, Kit.halberd): `cut` and `swing` are its attacks'.
   * Not on the wire: step() sets it from his kit, a client from the roster. Absent reads false.
   */
  halberd?: boolean;
  /** Ticks of lightning left in the rail gun; absent or -1 without it (taken at the team's rail rack, lost on going down). */
  rail?: number;
  /** The rail gun is in hand (see KEY.RAIL). Absent reads false. */
  railed?: boolean;
  /** Standing inside the circle of the team's rail rack as of the last step: it fills on arrival only. Absent reads false. */
  inRail?: boolean;
  /** The rail gun's bolt went out on the last step. Absent reads false. */
  zapping?: boolean;
  /** The rail gun's heat, 0 to HEAT_MAX, and whether it overheated and cannot fire until it cools (gun.ts). Absent reads 0. */
  heat?: number;
  hot?: boolean;
  /** Ticks left drained by the rail gun's ring: slowed under SLOW_SPEED, and the host takes 1 hp each RAIL_DRAIN. Absent reads 0. */
  slow?: number;
  /** Ticks left dazed by a melee hit (DAZE_TICKS), the speed held under a cap that climbs back. Absent reads 0. */
  daze?: number;
  /**
   * Ticks left resting after a saber lock (LOCK_REST at its end): the hands stop while more than
   * LOCK_REST - LOCK_CALM are left, and no lock starts until 0 (constants/blade.ts). Absent reads 0.
   */
  rest?: number;
  /** While down: the bolt's drain put him down, and he is disintegrated. Absent reads false. */
  fried?: boolean;
  /** The katana's cut is a charged one let go (see HEAVY): its swing is the heavy release's. Absent reads false. */
  heavy?: boolean;
  /** While down after a katana's cut put him down: the LIMB it took off, for the clients to draw. Up, NONE, or the arm a rifle's round burst off a living xeno (room/maim.ts). Absent reads NONE. */
  lost?: number;
  /**
   * While down: a Hunter's weapon put him down, and the head and all four limbs went (the user,
   * 2026-11-29): severed and thrown by the harpoon (`lost` HEAD), burst by his pistol's plasma or
   * his shoulder cannon (`lost` BURST). Absent reads false.
   */
  shred?: boolean;
  /** While down: bits 5-6 the FALL, bits 0-4 the way the hit went, a yaw in 32nds of a turn (felled() in gun.ts). Absent reads 0. */
  fell?: number;
  /**
   * The ninja's grapple (ninja/grapple.ts): the ticks before his chain can catch a wall again, or
   * TOW_OUT while it flies to one. Absent reads 0.
   */
  tow?: number;
  /** The point of the wall it caught, in 1/32 m. Absent reads 0. */
  biteX?: number;
  biteY?: number;
  biteZ?: number;
  /** Carries a flag, as of the host's last tick: no grapple. Absent reads false. */
  laden?: boolean;
  /** For the animation, not sent: the EV bits of the last step, and the speed of a landing. */
  ev: number;
  fall: number;
}

/** Procedural textures, generated by the client. A brush names one for its top and one for its sides. */
export const TEX = {
  BRICK: 0,
  TILE: 1,
  LAVA: 2,
  STONE: 3,
  /** Smooth steel plates of 1 m, fine seams between them. */
  METAL: 4,
  /** Planks, the grain running along u. */
  WOOD: 5,
  /** Stone blocks with moss in the joints. */
  MOSS: 6,
  /** Metal floor grating over darkness. */
  GRATE: 7,
  /** White precast concrete in 1 m panels: the roofs and walls. */
  CONCRETE: 8,
  /** Dark blue glass in steel frames; the shader adds the sky's reflection. */
  GLASS: 9,
  /** Brushed steel. */
  STEEL: 10,
  /** A near white painted panel: the brush tint is its colour. */
  PAINT: 11,
  /** Dark basalt: mottled, speckled with pits and light flecks, a few fine cracks. The moon's boulders. */
  ROCK: 12,
  /** Woven seat cloth, near white so a tint is its colour: a twill and a small printed motif. Airliners' seats and carpets. */
  FABRIC: 13,
  /** Grained leather, near white so a tint is its colour, stitched in panels. Seats and luggage. */
  HIDE: 14,
  /** Smooth satin composite panels, 1 m by 2 m, with fine seams: the moon base's floors. */
  HULL: 15,
  /** A uniform off-white satin coat, no seams, slightly shiny: the moon base's walls inside. */
  WALL: 16,
} as const;

/** One player in a snapshot: the state (its ev and fall read 0) and the ack. */
export interface SnapPlayer extends PlayerState {
  /** Seq of the last input of this player the host applied: the client replays the ones after. */
  ack: number;
  /** While `stun` runs: the id of the player who tackled this one (4 bits), else 0. Not part of the movement. */
  by: number;
}

/** A plasma ball as a snapshot carries it (plasma.ts). */
export interface Ball {
  /** The shooter's `shots` count after the shot that fired it, u8: with `by`, it names the ball. */
  id: number;
  /** The shooter's player id. */
  by: number;
  /** Its centre, metres (the wire keeps 1/32 m), and its unit direction of flight. */
  x: number;
  y: number;
  z: number;
  dx: number;
  dy: number;
  dz: number;
  /** It burst where it is: the last snapshot that carries it. */
  burst: boolean;
  /** Its strength, 1 to CHARGE_MAX: the health it takes. Absent reads 1. 0 is a laser rifle's, BOLT a rover's, NADE a grenade, HARPOON a Hunter's harpoon, FLAK_SHARD and FLAK_PELLET the flak shotgun's, ROCKET and BOUNCER the rocket launcher's. */
  power?: number;
  /** A grenade's speed along its direction, m/s (the wire keeps whole m/s, 63 at most). Absent for the rest. */
  v?: number;
  /** An arc of energy, not a ball: the CUT that threw it (ARC_L or ARC_R). Absent for a ball. */
  arc?: number;
  /** A ship's missile (power NADE): it flies straight, and its blast reaches MISSILE_R. */
  missile?: boolean;
  /** A ninja's smoke bomb (power NADE): its burst hurts no one and leaves a cloud. */
  smoke?: boolean;
  /** A Hunter disc which is steering back to its owner. */
  returning?: boolean;
}

/** The flag of a team as a snapshot carries it: only the fields of its state are meaningful, the rest read 0. */
export interface FlagState {
  /** FLAG. */
  state: number;
  /** CARRIED: the carrier's player id. */
  by: number;
  /** DROPPED: where it lies, metres (the wire keeps 1/16 m), and the whole seconds left before it goes home. */
  x: number;
  y: number;
  z: number;
  left: number;
}

/** A seat nobody is in (Rover.driver, Rover.rider). */
export const NOBODY = 255;

/**
 * A rover (rover.ts): thirteen float32 and its two seats, all a drive() needs to carry on from, so
 * a snapshot is enough and the driver's replay is exact. Nothing is kept per wheel. With `ship`
 * set it is a spaceship (ship.ts) instead: one seat, `steer` -1 on a floor and 0 in flight.
 */
export interface Rover {
  /** The body's centre at hub height: metres. */
  x: number;
  y: number;
  z: number;
  /** m/s. */
  vx: number;
  vy: number;
  vz: number;
  /** Where the nose points, as a player's yaw, radians in [0, 2π). */
  yaw: number;
  /** Nose up is positive, radians. */
  pitch: number;
  /** Right side down is positive, radians. */
  roll: number;
  /** The rates of yaw, pitch and roll, rad/s. */
  wy: number;
  wp: number;
  wr: number;
  /** The front wheels' angle, radians, positive to the right. */
  steer: number;
  /** The player ids at the wheel and beside it, or NOBODY. */
  driver: number;
  rider: number;
  /** A spaceship, not a rover. Absent: a rover. */
  ship?: boolean;
  /** Its health, VEHICLE.HP when parked afresh (and when absent). The host's alone: no step reads it. */
  hp?: number;
  /** Ticks its wreck still lies there before it is parked afresh: 0 while it is whole. */
  wreck?: number;
  /** A ship's missiles left. */
  nades?: number;
}

export interface Snapshot {
  /** Host tick, u16, wraps. */
  tick: number;
  players: SnapPlayer[];
  /** Captures per team, red then blue (u8). */
  score: [number, number];
  /** Whole seconds to the end of the match, or, once it is over, to the next one (15 bits). */
  clock: number;
  /** The match is over: the end screen shows until the clock runs out. */
  over: boolean;
  /** The flag of each team, red then blue. */
  flags: [FlagState, FlagState];
  /**
   * Bit n set: pack n is there to take, the health packs of WorldDef.packs first, then the ammo
   * packs of WorldDef.ammo (bit packs.length + n), then the rail cells of WorldDef.cells, then the
   * armours of WorldDef.vests. PACK_BITS bits, past the 32 of the bitwise operators: read a bit with arithmetic.
   * Absent: none.
   */
  packs?: number;
  /** The plasma balls in flight, and those that burst since the last snapshot. Absent: none. */
  balls?: Ball[];
  /** The map's rovers, in the order of WorldDef.rovers. Absent: none. */
  rovers?: Rover[];
  /** How far each of WorldDef.doors is open, 0 shut to 1, in sixteen steps on the wire. Absent: none. */
  doors?: number[];
  /** The orbital station's mission (station.ts). Absent: the map has no station. */
  station?: StationState;
  /**
   * King of the hill: who holds the zone (HOLD in zone/data.ts: 0 red, 1 blue, 2 contested, 3
   * nobody); `score` is then each team's whole seconds held. Absent: the room plays another mode.
   */
  zone?: number;
  /** The Dictator's fight (boss/): its phase, wave, guards standing and his health. Absent: another mode. */
  boss?: BossState;
  /** The landing (assault/): its round, the attacking team, the bunkers, the summit and the round's clock. Absent: another mode. */
  assault?: AssaultState;
  /** The infiltration (infiltration/): the guards' state, the player's lives, the officer seen or not. Absent: another mode. */
  sneak?: SneakState;
  /** The uprising (uprising/): the player's lives, the relays and the leader's gate. Absent: another mode. */
  revolt?: RevoltState;
  /** The caves (caves/): how far he is, what he found, the scene that plays. Absent: every other game. */
  caves?: CavesWire;
}

/**
 * The landing as a snapshot carries it (assault/, protocol/assault.ts). Ticks are host ticks
 * (TICK_HZ): the round's clock `t` and the lanes' times place the barges and who is on them
 * (assault/barge.ts).
 */
export interface AssaultState {
  /** The round, 1 or 2. */
  round: number;
  /** The match has this round alone, of ONLY_ROUND seconds (Rules.landOnce). Absent: two rounds. */
  only?: true;
  /** The team that lands this round, 0 red or 1 blue. */
  attack: number;
  /** Ticks into the round (0 at its first tick). */
  t: number;
  /**
   * Each bunker of AssaultDef.bunkers: the ticks its zone was held by the attackers alone, and
   * whether it fell.
   */
  bunkers: { held: number; fallen: boolean }[];
  /** Each gun, the bunkers' then the nests' (gunsOf()): its gunner (NOBODY: none), heat (0 to GUN_HEAT) and overheat. */
  guns: { gunner: number; heat: number; hot: boolean }[];
  /** Each lane of AssaultDef.barges: when its barge set out, and when it and the one before back off. */
  lanes: LaneState[];
  /** A wave is owed the next lane freed (Assault.owed): who is down boards then, not at the next wave. */
  owed: boolean;
  /** The summit is locked: every bunker still holds. */
  locked: boolean;
  /** Ticks the summit was held by the attackers alone, this round. */
  summit: number;
  /** Ticks the first round's attackers took to take the summit; -1 (NONE) when they did not, or it is still on. */
  first: number;
  /** Bunkers the first round's attackers took (the current count while it runs). */
  firstFell: number;
  /**
   * The shells coming down on the beach (assault/shells.ts), each once announced (SHELL_WARN before
   * its hit), in the order of their hits: its spot on the ground, to the centimetre, and the round's
   * tick it hits.
   */
  shells: { x: number; y: number; z: number; hit: number }[];
}

/** A bolt of the Dictator's lightning about to fall: where, on the floor, and the ticks before it does. */
export interface Strike {
  x: number;
  y: number;
  z: number;
  /** Ticks left (255 at most). The snapshot after it fell no longer lists it: a client draws the bolt then. */
  t: number;
}

/** Balls of energy thrown at once by the Dictator (boss/orbs.ts orbsOf() places each of them). */
export interface Burst {
  /** BURST: which pattern's. */
  kind: number;
  /** Ticks since it was told, exact on the wire (4,095 at most). */
  t: number;
  /** Where it is thrown, radians, in the wire's steps. */
  yaw: number;
  pitch: number;
  /** A byte: bit 0 the way its balls curl. */
  seed: number;
}

/**
 * A boss's fight as a snapshot carries it (boss/, protocol/boss.ts): its PHASE (which says whose), the throne
 * 1's wave (0 to 3) and the guards standing (15 at most), and the health left of his phase's own
 * bar (each phase past the throne has one, the user, 2026-12-24).
 */
export interface BossState {
  phase: number;
  wave: number;
  left: number;
  hp: number;
  /** ACT: what he is doing. */
  act: number;
  /** Ticks left in `act`, 0 for one with no end (1020 at most; the wire keeps 4 ticks). */
  t: number;
  /** The id of the red he hunts (his mark), -1 for none. */
  foe: number;
  /** The lightning about to fall (STRIKES_MAX at most). */
  strikes: Strike[];
  /** The stones of his shell in place, a bit each (boss/stones.ts stoneAt()); all of them before SHELL. */
  stones: number;
  /** The balls of energy he has thrown, by bursts, the oldest first (BURSTS_MAX at most). */
  bursts: Burst[];
  /** The guards' chief, his men of the last wave down, while he fights alone (caves/chief/; the user, 2026-12-31), as CavesWire.chief. */
  chief?: Duel;
  /** The Jarl's own (boss/jarl/), in his phases (HUNT, RAGE) alone. */
  jarl?: JarlState;
  /** The Dreadnought's own (boss/dread/), in its phases (FORTRESS, CORE) alone. */
  dread?: DreadState;
  /** Kazehime's own (boss/kaze/), in her phases (SUMMONING, EYE) alone. */
  kaze?: KazeState;
}

/** The Jarl's axe thrown (docs/JARL.md), its middle now. */
export interface Axe {
  x: number;
  y: number;
  z: number;
  /** The way it was thrown, radians: it flies back the other way, to his hand. */
  yaw: number;
  /** On its way back. */
  back: boolean;
}

/** Whom the Jarl holds up, and where his feet are: he hangs there, on the host and at his client alike. */
export interface Held {
  id: number;
  /** To the centimetre, as the wire keeps them. */
  x: number;
  y: number;
  z: number;
}

/** What a snapshot carries of the Jarl beside his act (protocol/boss.ts). */
export interface JarlState {
  /** His axe in flight; absent, it is in his hand (HUNT) or broken (RAGE). */
  axe?: Axe;
  /** Where his leap lands, on the floor, and the ticks before it does. */
  mark?: Strike;
  /** The red he holds. */
  held?: Held;
  /** The sweep goes the other way. */
  back: boolean;
  /** The points his claws gave back to his bar this phase (FEED_MAX at most): one more, and it is seen on it. */
  fed: number;
}

/** A ring running out on the floor from where the Dreadnought struck it, `t` ticks ago (exact): its radius is boss/dread/ring.ts ringR(). */
export interface Ring {
  x: number;
  y: number;
  z: number;
  t: number;
}

/** The last hit on the Dreadnought, for its sparks and its sound: a new one has a new `n`. */
export interface Struck {
  /** Counts the hits, 0 to 255 and round again. */
  n: number;
  /** Who struck, by id. */
  by: number;
  /** PLATE (boss/dread/data.ts): the front's armour, the side's, or none. */
  plate: number;
  /** Where it came from, as a bearing from its axis, radians. */
  yaw: number;
}

/** What a snapshot carries of the Dreadnought beside its act (protocol/dread.ts). */
export interface DreadState {
  /** Attacks since it last vented, HEAT_MAX at most: the reactor's glow. */
  heat: number;
  /**
   * The way of what it tells or does now, radians: its gun's line (SPIN: where the sweep starts), its
   * charge's, its laser's. Its look (PlayerState.yaw) turns to the first two, never to the laser.
   */
  line: number;
  /** The radians that line still turns by, positive to its left; 0 for a charge. */
  arc: number;
  /** Two beams, one each way of `line`. */
  twin: boolean;
  rings: Ring[];
  hit?: Struck;
}

/** Blades of wind Kazehime threw at once (boss/kaze/gales.ts): one throw, whose blades are told, then run over the floor. */
export interface Gale {
  /** GALE: a flat or an upright crescent, a fan of feathers, the wheel. */
  kind: number;
  /** Ticks since it was told, exact on the wire (4,095 at most). */
  t: number;
  /** Where it is thrown, in the wire's steps (boss/orbs.ts yawOff()); the middle of a door for the wheel. */
  yaw: number;
  /** Where it leaves from, to the centimetre: her hands' height, over the floor it comes down to. */
  x: number;
  y: number;
  z: number;
}

/** A gust (boss/kaze/wind.ts): it blows toward `yaw`, in the wire's steps; `t` ticks left, exact, told first, then blowing for the last GUST.ticks. */
export interface Gust {
  yaw: number;
  t: number;
}

/** An updraft (boss/kaze/wind.ts): a column of wind that stands at (x, z), to the centimetre, `t` ticks since it was told, exact. */
export interface Draft {
  x: number;
  z: number;
  t: number;
}

/** One of Kazehime's shrines: the id of its body in the room (-1: broken), its priest's (-1: he is down, and it may be broken), its health left. */
export interface Shrine {
  id: number;
  priest: number;
  hp: number;
}

/** The circle of the cyclone's eye, to the centimetre: outside it, the storm hurts. */
export interface Eye {
  x: number;
  z: number;
  r: number;
}

/** Her dive's lane on the floor: from (x, z) along `yaw` for `run` metres. */
export interface Lane {
  x: number;
  z: number;
  yaw: number;
  run: number;
}

/** What a snapshot carries of Kazehime beside her act (protocol/kaze.ts). */
export interface KazeState {
  /** The shrines raised so far, 3 at most: with the third broken she stays touchable. */
  round: number;
  /** The three of this round, or none. */
  shrines: Shrine[];
  gales: Gale[];
  gust?: Gust;
  /** EYE alone. */
  eye?: Eye;
  drafts: Draft[];
  /** DIVE_WIND and DIVE. */
  lane?: Lane;
}

/** The orbital station's mission as a snapshot carries it: the PHASE, the team that armed it (31 at most), whole seconds left in the phase (127 at most). */
export interface StationState {
  phase: number;
  team: number;
  left: number;
  /** The sides that have armed it this match, a bit each (Station.used): the client's armable(). */
  used: number;
}

/** Room rules, set by the host. Defaults in constants.ts (RULES). */
export interface Rules {
  maxPlayers: number;
  /** Captures that end the match at once; in deathmatch, one player's frags (FRAG_LIMIT when absent). */
  scoreLimit: number;
  /** Seconds a match lasts: the team with more captures wins (in deathmatch the player with more frags), a tie is a draw. */
  timeLimit: number;
  /** The map's key in MAPS (maps.ts); an unknown one plays 'highline'. */
  map?: string;
  /**
   * A generated variant of the map, drawn from this seed (gen/, mapOf()): the conquest's lesser
   * territories (the user, 2026-12-16). Absent, or a map with no generator: the hand-made map.
   */
  seed?: number;
  /**
   * The map stays rules.map for the room's life: the host's { t: 'map' } picks are ignored. For a
   * page that picks the map itself (an embedding app's admin), not the players.
   */
  lockMap?: boolean;
  /** Bots fill the room up to this many players while a human is in it (bot.ts). Absent, none. */
  bots?: number;
  /** The bots' skill, 0 (novice) to 7 (godlike) as in UT2004 (bot.ts's SKILL when absent). */
  botSkill?: number;
  /**
   * The class (a ROLE number) the room's bots play, for the solo conquest (the user, 2026-12-16).
   * `mates`: a bot that joins a team with a human on it (survival: the humans' side). `foes`: the
   * classes, taken in turn by the bot's name, of a bot on a team with no human and of every bot in
   * deathmatch (mercenaries or rebels of several factions). Survival's xenos keep theirs. A
   * missing field leaves that choice as it was (even classes in capture the flag, by name
   * elsewhere); the class still goes through the map's roleOf() fallback.
   */
  botRoles?: { mates?: number; foes?: readonly number[] };
  /**
   * The bots' ranks around the human's, for the solo conquest (the user, 2026-12-18): a bot takes
   * the lead human's rank plus these offsets in turn, counted apart on each side (bots with a human
   * on their team, the others), so both teams get the same ranks. Clamped to 1..RANK_MAX. Absent, a
   * bot's rank comes from its skill (botRank()). Survival's xenos keep theirs.
   */
  botRankSpread?: readonly number[];
  /**
   * A conquest capital's champion (the user, 2026-12-18): the first foe bot in comes this many
   * ranks over the lead human's (clamped to RANK_MAX) and is flagged in the roster
   * (PlayerInfo.champion). Absent, none. Survival has none.
   */
  champion?: number;
  /**
   * The team that lands the first round of the landing (the user, 2026-12-19: "Landfall partout"):
   * a conquest counter-attack on Landfall's capital has the rival, team 1, land from the sea while
   * the player defends. Absent: team 0, the first human's.
   */
  landFirst?: number;
  /**
   * The landing is one round of ONLY_ROUND seconds: the attackers win with the summit, else the
   * defenders do (the user, 2026-12-24, for the conquest alone). Absent: two rounds, sides swapped.
   */
  landOnce?: true;
  /**
   * Assassination played as an infiltration (the user, 2026-12-28, docs/INFILTRATION.md): one human
   * alone, by night, against the officer and his guards in their fort. The conquest's alone.
   * Absent: two teams, as in multiplayer.
   */
  infiltration?: true;
  /**
   * Assassination played as an uprising (the user, 2027-01-01, docs/UPRISING.md): one human alone, by night,
   * against a city's rebels, their relays and their leader. Absent: two teams, or the infiltration.
   */
  uprising?: true;
  /**
   * Survival played as the conquest's first level, the way up out of the caves (the user, 2026-12-28,
   * docs/CAVES.md): the map's ambushes in place of the waves, one human alone, no clock. Absent: none.
   */
  escape?: true;
  /** The part of the caves (caves/types.ts PART) it starts at, with what is found by then: the dev URL's alone. Absent: the first. */
  escapeStep?: number;
  /**
   * A conquest's nemesis (the user's delegation, 2026-12-18): the bot that downed the human most in
   * his last lost match comes back, with this name, class (ROLE) and rank, as the first foe bot of
   * that class (the champion keeps priority). He is flagged in the roster (PlayerInfo.nemesis).
   * Absent, none. Survival has none.
   */
  nemesis?: { name: string; role: number; rank: number };
  /**
   * The game: capture the flag (the default), survival (survival/), deathmatch (deathmatch/),
   * king of the hill (zone/, its scoreLimit and timeLimit in seconds held and played) or
   * assassination (assassination/, its scoreLimit the officer's downs that win a round).
   */
  mode?: GameMode;
  /** Mode 'boss': who is fought (boss/kinds.ts BOSSES). Absent, the Dictator. */
  boss?: BossKind;
  /**
   * Survival: the match is won once this many waves are over, cleared or held out (the conquest's
   * goal, the user, 2026-12-16). Absent, only the clock and being overrun end it.
   */
  waves?: number;
  /** The conquest's progression rules: rank loadouts, rank HP, class lock, escort; off everywhere else (the user, 2026-12-16). */
  ranked?: boolean;
  /** A debug switch of survival: 'only' makes every bot of every wave a crawler (survival/crawler/), from wave 1. */
  crawlers?: 'only';
  /**
   * A tactics match on the server (multiplayer lot 6, 2026-12-21, src/server/tactics.ts): the
   * server builds it (tactics/match.ts createMatch()) in place of a plain room, two commander
   * seats. `map` a MAPS key, `open` the seed of its open map (tactics/open.ts; absent, the room
   * draws one), `seed` the match's draws (tactics/tactics.ts createTactics()).
   */
  tactics?: { map: string; open?: number; seed: number };
}

/**
 * The subset of WebSocket the client relies on. A real WebSocket (with
 * binaryType 'arraybuffer') and the local BroadcastChannel socket both fit.
 */
export interface SocketLike {
  binaryType: string;
  onopen: (() => void) | null;
  onclose: (() => void) | null;
  onmessage: ((ev: { data: string | ArrayBuffer }) => void) | null;
  send(data: string | ArrayBuffer): void;
  close(): void;
}

/** Calls cb every ms milliseconds until the returned function is called. */
export type Every = (cb: () => void, ms: number) => () => void;

/** One connected peer, as the room sees it. Transport-agnostic. */
export interface Conn {
  send(data: string | ArrayBuffer): void;
}
