// The classes (the user, 2026-11-12): the marine and the ninja on the city's maps, the astronaut on
// the moon's (a map with `helmets`), the xeno on both (the user, 2026-11-15). A kit is what a class changes in move() and step(): the host and
// the predictor take it from the player's `role` and the map, so both run the same numbers.
import { CROSSBOW_MAX } from './crossbow/constants';
import type { CeilingMoves } from './physics/control';
import {
  AMMO_MAX,
  GUN_COOLDOWN,
  GUN_MAG,
  RAIL_CAP,
  RIFLE_CLIP,
  RAIL_MAX,
  RIFLE_COOL,
  RIFLE_MAX,
  HUNTER_CELLS,
  HUNTER_CELL_TICKS,
} from './constants/guns';
import { DOUBLE_JUMP_SPEED, SPRINT_SPEED, WALLRUN_TICKS, DASH_SPEED } from './constants/movement';
import { FLAK_MAX } from './flak/constants';
import { REPEATER_ROCKETS, REPEATER_ROUNDS } from './repeater/constants';
import { ROCKET_MAX } from './rocket/constants';
import { HP_MAX, XENO_DASH, XENO_HP, XENO_PACE, XENO_STROKE, XENO_SWIM } from './constants/health';
import { JUMP_SPEED, RUN_SPEED, SWIM_ACCEL, SWIM_SPEED } from './constants/core';
import { PARRY } from './constants/blade';
import { ARROWS, BOMBS, BOMB_HAND, HOOK_COOL, SHURIKEN_FAN } from './ninja/constants';
import { LASER_ROCKETS_RANK } from './rank/data';
import { hpBonus } from './rank/ladder';
import { PERK_ARMOR, PERK_EARLY, PERK_HP } from './perks/data';
import { hasPerk } from './perks';
import type { Trait } from './types';
import type { WorldDef } from './world';

export const ROLE = { MARINE: 0, NINJA: 1, ASTRONAUT: 2, XENO: 3, HUNTER: 4 } as const;

export interface Kit {
  run: number;
  sprint: number;
  jump: number;
  double: number;
  /** Ticks a wall-run lasts at most. */
  wallrun: number;
  /** Dashes in a row before the full DASH_COOLDOWN; 1 is the old rule: one in the air, any on the ground. */
  dashes: number;
  /** A dash's burst, m/s: its length goes with it, the burst's ticks being everyone's. */
  dash: number;
  /** Swing ticks a swing runs down per step, the katana's cuts apart: they go one a step for all (gun/swing.ts). */
  haste: number;
  /** What the racks fill and the packs top up to: the gun's shots, the rail gun's lightning, the rifle's rounds. */
  ammo: number;
  rail: number;
  rifle: number;
  /** Ticks between two shots of the gun and of the rifle. */
  cool: number;
  rifleCool: number;
  /** What the gun's battery, the rail gun's capsule and the rifle's cell hold. */
  mag: number;
  cap: number;
  clip: number;
  /** What a hit of his guns takes, of their damage (the host's: room.ts). */
  damage: number;
  /** What a hit of his pistol's plasma takes on top, a multiple of a half (room.ts); 1 if unset. */
  pistol?: number;
  /** The shots of his pistol's burst (gun.ts); BURST if unset. */
  burst?: number;
  /**
   * The shells the flak rack gives him (FLAK_MAX), 0 or unset for a class that never takes the flak
   * shotgun: the marine's alone (the user, 2026-12-01), not the xeno's. The Hunter's are his
   * wrist laser's rounds (REPEATER_ROUNDS).
   */
  flak?: number;
  /** The rockets his wrist laser carries (`shells`): REPEATER_ROCKETS, none under LASER_ROCKETS_RANK. The Hunter's alone. */
  laserRockets?: number;
  /** The rockets the rocket rack gives him (ROCKET_MAX), the ninja's crossbow's bolts (CROSSBOW_MAX), 0 or unset for a class that takes no rocket launcher: the marine's and the astronaut's. */
  rocket?: number;
  /** His running speeds with a gun in hand, of his own. */
  slow: number;
  /** The ground's accelerations (ACCEL, SPRINT_ACCEL), as a share of the marine's. */
  accel: number;
  /** In the water: the top speed (m/s) and the rate (1/s) the speed follows the wished one (swim()). */
  swim: number;
  stroke: number;
  /** What his katana's cuts and arcs take, of their hp (the host's: room/melee.ts, room/shots.ts). */
  blade: number;
  /** The chance his katana, or his sabre's shield, strikes back a ball that comes at him from in front, no guard held (gun/shield.ts). */
  parry: number;
  /** What an enemy's hit takes from him, of its damage (the host's: harm(), room/harm.ts). */
  frail: number;
  /** Health at a spawn, and what the packs heal up to; in a ranked room plus its rank's (rank/). */
  hp: number;
  /**
   * The player's rank (rank/data.ts) in a ranked room (Rules.ranked, conquest): each spawn gives
   * its weapons (rank/index.ts grant()) and no rack is laid. Unset on the classes' own kits
   * (KITS), which every other room plays: the racks give the weapons.
   */
  rank?: number;
  /** Armour points his region bonus adds to his rank's at each spawn (grant(); perks/data.ts). Absent reads 0. */
  armor?: number;
  /** Armour points of his trait past his rank's, over ARMOR_MAX too (grant(); Trait.armor). Absent reads 0. */
  plate?: number;
  /** His trait's multiple of the class's speeds, already in `run` and `sprint` (Trait.pace). Absent reads 1. */
  pace?: number;
  /** Ticks his count down (DOWN_TICKS) ends sooner, from his region bonus (gun.ts step(); perks/data.ts). Absent reads 0. */
  early?: number;
  /** Whether the racks give him their weapons and he wears the armour pickups. */
  gear: boolean;
  /**
   * false: he walks past the racks as if there were none (a tactics fighter nobody plays by hand,
   * room/supply.ts; the user, 2026-12-24). Unset: they serve him as `gear` says.
   */
  racks?: false;
  /** Carries a katana from spawn. */
  katana?: boolean;
  /**
   * The marine's and the astronaut's: the blade they find (PlayerState.blade) is the laser sabre with its arm shield, never a
   * katana (the user, 2026-12-31), and the shield meets shots (gun/shield.ts). Not the Dictator's guards' (room/waves.ts) nor a
   * boss's (room/boss/keys.ts), of the same class.
   */
  sabre?: boolean;
  /**
   * The Dictator's guards' alone (caves/data.ts GUARD): the blade `katana` gives them is a halberd, with
   * its own two attacks (halberd/). No class has it, no rack and no rank gives it.
   */
  halberd?: true;
  /** Ticks after a halberd's strike from which FIRE starts the next attack, what is left of this one dropped (halberd/ flows()): their chief's. Unset, none starts before the end. */
  flow?: number;
  /** The exile's in the caves (caves/kit.ts): his spawns give what he has found, not his rank's weapons. */
  captive?: true;
  /**
   * The xeno's body: claws and a tail for weapons (PUNCHES from BLOW.CLAW_L), clinging to the
   * walls (MODE.CLING), a dash's burst that pins an enemy it reaches, acid for blood (room.ts).
   */
  xeno: boolean;
  /** The caves' brood (docs/CAVES.md "Walls and ceiling"): its hold on a wall goes on under the ceiling by these moves, which come with the caves' chunk (physics/ceiling.ts HANG). No player's. */
  ceiling?: CeilingMoves;
  /** The Hunter's class identity, used for its weapons and alternate vision modes. */
  hunter?: boolean;
  /** The ninja's: his own weapons on the racks (ninja/constants.ts), none of the marine's. */
  ninja?: boolean;
  /**
   * A glory kill's spacing (room.ts feast()): metres this body stands further from the other one
   * than a man's would, front to back, so the two do not go into each other (the user, 2026-11-24).
   */
  girth?: number;
  /** His body's size to a man's (the Hunter's model is 1.2 times as tall): the xeno climbs him to scale. */
  size?: number;
  /** Survival's crawler (survival/crawler/): a small xeno that leaps at a face. */
  crawler?: boolean;
  /** Survival's zombie (survival/crawler/): claws, no acid, no clinging to walls, no dash, its run's speed in the air too. */
  zombie?: boolean;
}

const MARINE: Kit = {
  run: RUN_SPEED,
  sprint: SPRINT_SPEED,
  jump: JUMP_SPEED,
  double: DOUBLE_JUMP_SPEED,
  wallrun: WALLRUN_TICKS,
  dashes: 1,
  dash: DASH_SPEED,
  haste: 1,
  ammo: AMMO_MAX,
  rail: RAIL_MAX,
  rifle: RIFLE_MAX,
  cool: GUN_COOLDOWN,
  rifleCool: RIFLE_COOL,
  mag: GUN_MAG,
  cap: RAIL_CAP,
  clip: RIFLE_CLIP,
  flak: FLAK_MAX,
  rocket: ROCKET_MAX,
  damage: 1,
  slow: 1,
  accel: 1,
  swim: SWIM_SPEED,
  stroke: SWIM_ACCEL,
  blade: 1,
  // The ninja's, with the sabre in hand (the user, 2026-12-31).
  parry: PARRY,
  sabre: true,
  frail: 1,
  hp: HP_MAX,
  gear: true,
  xeno: false,
};

/**
 * Faster, higher, twice as long on a wall, three dashes in a row and twice as quick with the blade.
 * The katana in hand strikes balls back (PARRY). He takes none of the marine's guns: the racks give
 * him his own (the user, 2026-11-30; ninja/constants.ts), in their fields: the yumi's arrows in the
 * gun's (`ammo`, one nocked in `mag`), the kusarigama in the rail gun's (`cap` 1 when ready, `rail` the wait),
 * the bombs in the rifle's (`rifle`, `clip`), the shuriken in the Hunter pistol's, the crossbow in
 * the rocket launcher's (`rockets`, its magazine) and the shotgun's (`flak`, the bolts carried). Only drawing the
 * bow slows him (`slow`).
 */
const NINJA: Kit = {
  run: RUN_SPEED * 1.2,
  sprint: SPRINT_SPEED * 1.2,
  jump: JUMP_SPEED * 1.3,
  double: DOUBLE_JUMP_SPEED * 1.3,
  wallrun: WALLRUN_TICKS * 2,
  dashes: 3,
  dash: DASH_SPEED,
  haste: 2,
  ammo: ARROWS,
  rail: HOOK_COOL,
  rifle: BOMBS,
  // His crossbow's bolts carried, in `flak` (crossbow/): `flak` here stays unset, no shotgun for him.
  rocket: CROSSBOW_MAX,
  cool: GUN_COOLDOWN,
  rifleCool: RIFLE_COOL,
  mag: 1,
  cap: 1,
  clip: BOMB_HAND,
  damage: 1,
  burst: SHURIKEN_FAN,
  slow: 0.55,
  accel: 1,
  swim: SWIM_SPEED,
  stroke: SWIM_ACCEL,
  // His katana's share (0.9) and the tenth more he took (1.1), both of 2026-12-24, went with its
  // doubled speed (the user, 2026-12-27).
  blade: 1,
  parry: PARRY,
  frail: 1,
  katana: true,
  ninja: true,
  hp: HP_MAX,
  gear: true,
  xeno: false,
};

/**
 * No weapon, no armour, more health; it climbs any wall, so it needs no wall-run of its own.
 * XENO_PACE as fast as a man on the ground, a little only, or no one could fight it (the user,
 * 2026-11-16), getting there as quickly, and its jumps twice as high: a jump's height goes as the
 * square of its speed. It dashes as a man does, further (XENO_DASH) and three in a row (the user,
 * 2026-11-16, in place of the charged pounce). It swims nearly as fast as it runs (XENO_SWIM).
 */
const XENO: Kit = {
  ...MARINE,
  run: RUN_SPEED * XENO_PACE,
  sprint: SPRINT_SPEED * XENO_PACE,
  jump: JUMP_SPEED * Math.SQRT2,
  double: DOUBLE_JUMP_SPEED * Math.SQRT2,
  dashes: 3,
  dash: DASH_SPEED * XENO_DASH,
  accel: XENO_PACE,
  swim: XENO_SWIM,
  stroke: XENO_STROKE,
  ammo: 0,
  rail: 0,
  rifle: 0,
  mag: 0,
  cap: 0,
  clip: 0,
  flak: 0,
  rocket: 0,
  hp: XENO_HP,
  gear: false,
  parry: 0,
  sabre: false,
  xeno: true,
  // Its head, hunched forward, comes out ahead of its feet.
  girth: 0.1,
};

/** The Hunter starts with the wrist blades and carries the harpoon and shoulder laser loadout. */
const HUNTER: Kit = {
  ...MARINE,
  katana: true,
  parry: 0,
  sabre: false,
  hunter: true,
  flak: REPEATER_ROUNDS,
  laserRockets: REPEATER_ROCKETS,
  rocket: 0,
  ammo: 12,
  mag: 1,
  // The shoulder cannon's battery and its recharge count (gun.ts), in the rail gun's fields.
  cap: HUNTER_CELLS,
  rail: HUNTER_CELL_TICKS,
  // His pistol hits as a heavy hand cannon, half again the marine's, and bursts two shots (the
  // user, 2026-11-28).
  pistol: 1.5,
  burst: 2,
  // Taller and broader, and armoured (hunter.ts `stature`).
  girth: 0.25,
  size: 1.2,
};

/** By ROLE. The astronaut moves and fights as the marine: the moon's gravity is the map's. */
export const KITS: readonly Kit[] = [MARINE, NINJA, MARINE, XENO, HUNTER];

/** Ticks after a dash's start before the next of a chain: the burst and a breath. */
export const DASH_GAP = 16;

/**
 * The classes a map offers, the first one the default: on a map with space helmets the astronaut
 * and the xeno, who breathes none.
 */
export const rolesOf = (def: Pick<WorldDef, 'helmets'>): number[] =>
  def.helmets
    ? [ROLE.ASTRONAUT, ROLE.XENO, ROLE.HUNTER]
    : [ROLE.MARINE, ROLE.NINJA, ROLE.XENO, ROLE.HUNTER];

/** The class a player plays on the map: his `role` when the map offers it, else the map's default. */
export const roleOf = (role: number | undefined, def: Pick<WorldDef, 'helmets'>): number => {
  const all = rolesOf(def);
  return all.includes(role ?? -1) ? role! : all[0];
};

/**
 * The build (BODY) a player is drawn with: the one picked, but the xeno's skin is cut on the
 * man's skeleton (the user, 2026-11-16: no gender for it). The choice is kept for another class.
 */
export const buildOf = (
  p: { role?: number; body?: number },
  def: Pick<WorldDef, 'helmets'>,
): number => (roleOf(p.role, def) == ROLE.XENO ? 0 : (p.body ?? 0));

/** The ranked kits, built once each: by ROLE, then by rank and region bonuses. */
const RANKED: Map<string, Kit>[] = KITS.map(() => new Map());

/** The kit of class `r` at `rank` with the region bonuses `perks`; the class's own without a rank. */
const rankedKit = (r: number, rank?: number, perks?: readonly string[]): Kit => {
  if (rank === undefined) {
    return KITS[r];
  }
  const key = `${rank}${perks?.length ? ` ${perks.join()}` : ''}`;
  let kit = RANKED[r].get(key);
  if (!kit) {
    kit = {
      ...KITS[r],
      rank,
      ...(KITS[r].hunter && rank < LASER_ROCKETS_RANK ? { laserRockets: 0 } : {}),
      hp: KITS[r].hp + hpBonus(rank) + (hasPerk(perks, 'landfall') ? PERK_HP : 0),
      ...(hasPerk(perks, 'highline') ? { armor: PERK_ARMOR } : {}),
      ...(hasPerk(perks, 'seraphfall') ? { early: PERK_EARLY } : {}),
    };
    RANKED[r].set(key, kit);
  }
  return kit;
};

/** The kits of the traits (the user, 2026-12-24), built once for each kit and trait object: the host asks every tick. */
const SHAPED = new WeakMap<Trait, Map<Kit, Kit>>();

/** `kit` with a trait's speeds, health and armour. */
const shaped = (kit: Kit, trait: Trait): Kit => {
  let made = SHAPED.get(trait);
  if (!made) {
    SHAPED.set(trait, (made = new Map()));
  }
  let out = made.get(kit);
  if (!out) {
    const { pace = 1, health = 1, armor = 0 } = trait;
    out = {
      ...kit,
      run: kit.run * pace,
      sprint: kit.sprint * pace,
      hp: Math.round(kit.hp * health),
      pace,
      plate: armor,
    };
    made.set(kit, out);
  }
  return out;
};

/**
 * The kit of the class a player plays on the map; in a ranked room (conquest), at his `rank`, its
 * health and the weapons each spawn gives (rank/), with his region bonuses (`perks`, perks/data.ts:
 * landfall's health, highline's armour, seraphfall's sooner respawn). Without a rank, the class's
 * own (KITS), bonuses ignored. With a `trait` (PlayerInfo.trait), that kit shaped by it.
 */
export const kitOf = (
  role: number | undefined,
  def: Pick<WorldDef, 'helmets'>,
  rank?: number,
  perks?: readonly string[],
  trait?: Trait,
): Kit => {
  const kit = rankedKit(roleOf(role, def), rank, perks);
  return trait ? shaped(kit, trait) : kit;
};
