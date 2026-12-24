// Each class's weapons as its bots use them (the user, 2026-12-04): hand to hand close by, what they
// throw and shoot farther, each within its own distances. The ninja's and the Hunter's kits hold
// theirs in the marine's fields (kit.ts, ninja/constants.ts), so the keys and the fields are his.
import {
  CHARGE_TAP,
  CHARGE_TICKS,
  DISK_RANGE,
  DISK_SPEED,
  HARPOON_SPEED,
  NADE_R,
  NADE_SPEED,
  PLASMA_SPEED,
  RAIL_RANGE,
  RIFLE_RANGE,
  RIFLE_SPEED,
  RING_COST,
} from '../constants/guns';
import { FLAK_LOAD, FLAK_SPEED } from '../flak/constants';
import { ROCKET_RANGE, ROCKET_SPEED } from '../rocket/constants';
import type { Kit } from '../kit';
import { anchor } from '../ninja/grapple';
import { reaping } from '../ninja/hook';
import {
  ARROW_FALL,
  ARROW_HP,
  ARROW_SPEED,
  FLIGHT,
  HOOK_AWAY,
  HOOK_COOL,
  REAP,
  SHURIKEN,
  TOW_OUT,
} from '../ninja/constants';
import { KEY } from '../types';
import type { PlayerState } from '../types';
import type { World } from '../world';
import { BLADE, FIRE, FLAK, FLAK_BLAST, FLAK_NEAR, HUNT_Y, LOW, RANGE, SPECIAL } from './constants';

/** Metres within which the ninja and the Hunter fight hand to hand, and the marine with a katana. */
const MELEE = 5;
const KNIFE = 2.5;
/**
 * Metres past MELEE at which one who does goes back to what he shoots. None for the marine: he does
 * not run at his enemy, and would stand out of the katana's reach.
 */
const OUT = 2;
/** Ticks it keeps a weapon before it may take another for the same distance: at least, and the spread. */
export const KEEP = 120;
/**
 * Metres past which the bow is fully drawn (15 since only a full draw kills, 2026-12-24; 22 before),
 * and at most for the hook (HOOK_RANGE less a step back).
 */
const FULL_DRAW = 15;
const HOOKS = 11;

/** What a weapon's trigger knows: the bot, its enemy's distance, where the look is, if it is on him. */
export interface Aimed {
  p: PlayerState;
  foe: PlayerState;
  d: number;
  yaw: number;
  pitch: number;
  ready: boolean;
  /** Whether the shot is meant to hit, not a warning nor one of those it misses. */
  sure: boolean;
  /** The bot's tick, for what it does now and then. */
  t: number;
  /** The enemies within the reach of the rail gun's discharge. */
  round: number;
  world: World;
}

export interface Arm {
  /** The keys that take it in hand. */
  keys: number;
  /** The distances it is for, metres. */
  near: number;
  far: number;
  /** Its flight's speed, m/s, for the lead; 0 for what strikes at once. */
  speed: number;
  /** Its speed at `foe`, `d` metres off, when it depends on it (the bow's draw). */
  paceAt?: (d: number, foe: PlayerState) => number;
  /** How hard what it shoots falls, a share of the map's gravity: the look goes up by it all along. */
  falls?: number;
  /** Whether it has been found and has something to fire at `d` metres. */
  has: (p: PlayerState, d: number) => boolean;
  /** What its SPECIAL or its wind-up lobs leaves at this speed, m/s: the look goes up by its fall. */
  lobs?: number;
  /** Metres over his feet it aims at, for what bursts round him (the rocket's blast): else his chest or head. */
  feet?: number;
  /** Whether each pull is a shot, the pistol's taps: the bot lets one through each GUN_COOLDOWN (paced()). */
  taps?: boolean;
  /** The trigger's keys this tick. */
  pull: (a: Aimed) => number;
}

const hold = (a: Aimed): number => (a.ready ? FIRE : 0);

/** The pistol fires as its trigger is let go: a tap every other tick; a burst now and then. */
const tap = (a: Aimed): number => (!a.ready ? 0 : (a.t & 127) < 8 ? SPECIAL : a.t & 1 ? FIRE : 0);

/** The blades, the katana's or the wrist's: fight() swings them. */
export const BLADES: Arm = {
  keys: BLADE,
  near: 0,
  far: MELEE,
  speed: 0,
  has: p => !!p.blade,
  pull: () => 0,
};

/** Whether the hook thrown along the look would catch a wall, and pull the bot off its way. */
const walled = (a: Aimed): boolean => {
  const p = { ...a.p, yaw: a.yaw, pitch: a.pitch };
  anchor(p, a.world);
  return p.tow === TOW_OUT;
};

/**
 * Whether the bow is let go at half draw on `foe`: close by, no time for more, or when he is wounded
 * enough for that arrow to put him down. A full draw's else, the only one that kills him fresh.
 */
const early = (d: number, foe: PlayerState): boolean =>
  d <= FULL_DRAW || foe.hp + (foe.armor ?? 0) <= ARROW_HP[1];

const BOW: Arm = {
  keys: 0,
  near: 15,
  far: 35,
  speed: ARROW_SPEED[1],
  paceAt: (d, foe) => ARROW_SPEED[early(d, foe) ? 1 : 2],
  falls: ARROW_FALL,
  has: p => p.ammo > 0,
  // Drawn while it aims, let go once it is on him.
  pull: ({ p, foe, d, ready }) =>
    ready && (p.charge ?? 0) >= (early(d, foe) ? CHARGE_TAP : CHARGE_TICKS) ? 0 : FIRE,
};

const NINJA: readonly Arm[] = [
  BLADES,
  {
    // The kusarigama: the hook brings him in, the sickle reaps him there.
    keys: KEY.RAIL,
    near: 0,
    far: HOOKS,
    speed: FLIGHT[SHURIKEN][0],
    has: (p, d) => (p.rail ?? -1) >= 0 && (!!p.cap || d < REAP.reach),
    pull: a =>
      !a.ready ? 0 : a.d < REAP.reach ? FIRE : a.p.cap && a.d < HOOKS && !walled(a) ? SPECIAL : 0,
  },
  {
    // The shuriken: a volley now and then, else one after the other.
    keys: KEY.FISTS,
    near: MELEE,
    far: 20,
    speed: FLIGHT[SHURIKEN][0],
    has: p => (p.side ?? -1) > 0,
    pull: a => (!a.ready ? 0 : (a.t & 127) < 8 ? SPECIAL : FIRE),
  },
  {
    // The explosive bombs, where their blast does not reach him; a smoke bomb when he is low.
    keys: KEY.RIFLE,
    near: 10,
    far: 25,
    speed: NADE_SPEED,
    lobs: NADE_SPEED,
    has: p => (p.rifle ?? -1) > 0,
    pull: a =>
      !a.ready || a.d <= NADE_R ? 0 : a.p.hp <= LOW && a.p.nades && !a.p.lob ? SPECIAL : FIRE,
  },
  BOW,
];

const HUNTER: readonly Arm[] = [
  BLADES,
  {
    // The wrist laser, in the flak shotgun's fields: its salvos, down to the last round.
    keys: FLAK,
    near: 10,
    far: 30,
    speed: RIFLE_SPEED,
    has: p => (p.flak ?? -1) > 0,
    pull: hold,
  },
  {
    keys: KEY.FISTS,
    near: MELEE,
    far: 18,
    speed: PLASMA_SPEED,
    has: p => (p.side ?? -1) > 0,
    taps: true,
    pull: tap,
  },
  {
    // The disc: `rifle` 0 is one carried, `clip` the ticks before it is back in the hand.
    keys: KEY.RIFLE,
    near: 7,
    far: 24,
    speed: DISK_SPEED,
    has: (p, d) => (p.rifle ?? -1) >= 0 && d < DISK_RANGE,
    pull: hold,
  },
  {
    // The shoulder cannon: `cap` its battery, `rail` only the countdown to its next charge.
    keys: KEY.RAIL,
    near: 12,
    far: 35,
    speed: 0,
    has: p => (p.rail ?? -1) >= 0 && !!p.cap,
    pull: hold,
  },
  {
    keys: 0,
    near: 18,
    far: 35,
    speed: HARPOON_SPEED,
    has: p => p.ammo > 0,
    pull: hold,
  },
];

/** Whether the marine has a round left for a gun other than the flak shotgun. */
const other = (p: PlayerState): boolean => (p.rail ?? 0) > 0 || (p.rifle ?? 0) > 0 || p.ammo > 0;

/** The flak shotgun (the user, 2026-12-01): both barrels point-blank, else one of shards. */
export const SHOTGUN: Arm = {
  keys: FLAK,
  near: 0,
  far: FLAK_NEAR,
  speed: FLAK_SPEED,
  // Empty in a fight, or too far: another gun, rather than stand a reload in his fire.
  has: (p, d) => (p.flak ?? -1) > 0 && ((!!p.shells && d < FLAK_NEAR) || !other(p)),
  pull: ({ p, d, ready }) =>
    !ready || d >= FLAK_NEAR || !p.shells || p.cool
      ? 0
      : p.shells >= FLAK_LOAD && d <= FLAK_BLAST
        ? SPECIAL
        : FIRE,
};

const MARINE: readonly Arm[] = [
  { ...BLADES, far: KNIFE },
  {
    // The rail gun: its discharge when they are round him.
    keys: KEY.RAIL,
    near: KNIFE,
    far: RAIL_RANGE,
    speed: 0,
    // Too hot to fire, it leaves the fight to another gun that reaches as far, if any.
    has: p => (p.rail ?? 0) > 0 && (!p.hot || ((p.rifle ?? 0) <= 0 && p.ammo <= 0)),
    pull: a =>
      !a.ready || a.d >= RAIL_RANGE || !a.p.cap || a.p.hot
        ? 0
        : a.round > 1 && a.p.cap >= RING_COST
          ? SPECIAL
          : FIRE,
  },
  {
    // The laser rifle: a grenade now and then, where its blast does not reach the bot.
    keys: KEY.RIFLE,
    near: 15,
    far: RIFLE_RANGE,
    speed: RIFLE_SPEED,
    lobs: NADE_SPEED,
    has: p => (p.rifle ?? 0) > 0,
    pull: a =>
      a.ready && a.sure && a.p.nades && !a.p.lob && a.d > 10 && a.d < 25 && (a.t & 255) < 8
        ? SPECIAL
        : hold(a),
  },
  {
    keys: 0,
    near: KNIFE,
    far: RANGE,
    speed: PLASMA_SPEED,
    has: p => p.ammo > 0,
    taps: true,
    pull: tap,
  },
  SHOTGUN,
];

/**
 * The rocket launcher (rocket/: KEY.BLADE with KEY.RAIL in hand), for the Dictator in his bunker
 * (bot/boss/; no class's list holds it, its bots skip the rack): FIRE held loads its drum, `volley`
 * rockets, then let go they leave together.
 */
export const launcher = (volley: number): Arm => ({
  keys: BLADE | KEY.RAIL,
  near: 0,
  far: ROCKET_RANGE,
  speed: ROCKET_SPEED,
  // At his feet: a rocket that misses him bursts on the floor by him, its blast round him.
  feet: 0.2,
  has: p => (p.rockets ?? -1) > 0,
  pull: ({ p, ready }) => (ready && (p.tubes ?? 0) < volley ? FIRE : 0),
});

/** Bare hands: the xeno's claws, and the marine's fists when he has nothing else. */
const punch = (keys: number): Arm => ({
  keys,
  near: 0,
  far: 1.4,
  speed: 0,
  has: () => true,
  pull: a => (a.ready && a.d < 1.4 && a.t & 1 ? FIRE : 0),
});
const CLAWS = punch(0);
const FISTS = punch(KEY.FISTS);

/** The weapons of a class, the blades first; the marine's when there is no kit. */
export const armsOf = (kit: Kit | undefined): readonly Arm[] =>
  kit?.xeno ? [] : kit?.ninja ? NINJA : kit?.hunter ? HUNTER : MARINE;

/** What it holds out of a fight: the blades for who is born with them, the marine a gun. */
export const calm = (kit: Kit | undefined, p: PlayerState): Arm => {
  if (kit?.xeno) {
    return CLAWS;
  }
  if (kit?.katana) {
    return BLADES;
  }
  // The shotgun's barrels are loaded before they are empty.
  if ((p.flak ?? -1) > 0 && (p.shells ?? 0) < Math.min(FLAK_LOAD, p.flak!)) {
    return SHOTGUN;
  }
  const [blade, ...guns] = MARINE;
  return guns.find(a => a.has(p, a.near)) ?? (blade.has(p, 0) ? blade : FISTS);
};

/** How far it sees an enemy to fight: RANGE, or as far as one of its weapons reaches. */
export const sightOf = (kit: Kit | undefined, p: PlayerState): number =>
  Math.max(RANGE, ...armsOf(kit).map(a => (a.has(p, a.near) ? a.far : 0)));

/** Whether the ninja's chain is out, his hook wound up or thrown: another weapon in hand would drop it. */
export const chained = (p: PlayerState): boolean =>
  !!p.railed && !reaping(p) && (!!p.charge || (!p.cap && (p.rail ?? 0) > HOOK_COOL - HOOK_AWAY));

/** Whether a drawn bow is in hand: letting FIRE go looses its arrow. */
export const drawing = (p: PlayerState, arm: Arm | undefined): boolean => arm === BOW && !!p.charge;

/**
 * The weapons to fight an enemy with, `d` metres off and `up` above or below: hand to hand within
 * the blades' distance (OUT more when `close`, already so), else those whose distances are the
 * nearest to his. The blades or the bare hands when nothing else is found or loaded. `blades`: the
 * distance of the blades when it is not their own (troop.ts).
 */
export const fitting = (
  kit: Kit | undefined,
  p: PlayerState,
  d: number,
  up: number,
  close: boolean,
  blades?: number,
): Arm[] => {
  const held = armsOf(kit).filter(a => a.has(p, d));
  if (
    held[0]?.keys === BLADE &&
    d < (blades ?? held[0].far) + (close && kit?.katana ? OUT : 0) &&
    Math.abs(up) < HUNT_Y
  ) {
    return held.filter(a => !a.near);
  }
  const shot = held.filter(a => a.keys !== BLADE);
  const off = (a: Arm) => Math.max(a.near - d, d - a.far, 0);
  const least = Math.min(...shot.map(off));
  return shot.length ? shot.filter(a => off(a) === least) : [held[0] ?? calm(kit, p)];
};
