// What a rank gives a class (data.ts): its weapons, loaded as a rack gave them, its health and its
// armour at a spawn. spawn() (physics/state.ts) arms every spawn with grant(), with the kit of the
// player's class at his rank (kitOf(), kit.ts), so the host and the predictor arm alike.
import { CROSSBOW_MAG } from '../crossbow/constants';
import { AMMO_MAX, GUN_MAG, NADE_MAX } from '../constants/guns';
import { ARMOR_MAX, SUPER_ARMOR } from '../constants/health';
import { FLAK_LOAD } from '../flak/constants';
import { KITS } from '../kit';
import type { Kit } from '../kit';
import { SHURIKEN_HAND, SHURIKEN_MAX, SMOKES } from '../ninja/constants';
import type { PlayerState } from '../types';
import { SQUAD_UNLOCKS, UNLOCKS, XP_RANKS } from './data';
import { armorOf, hpBonus, rankOf } from './ladder';
import { PERK_HP } from '../perks/data';
import { hasPerk } from '../perks';

export { armorOf, piecesOf } from './ladder';

export type ClassKey = keyof typeof UNLOCKS;

/** The weapon ids of a class, as UNLOCKS names them. */
export type WeaponOf<C extends ClassKey> = keyof (typeof UNLOCKS)[C];

/** The class of a kit, as UNLOCKS keys them: the astronaut's is the marine's. */
export const classOf = (kit: Pick<Kit, 'xeno' | 'hunter' | 'ninja' | 'gear'>): ClassKey =>
  kit.xeno || !kit.gear ? 'xeno' : kit.hunter ? 'hunter' : kit.ninja ? 'ninja' : 'marine';

type Give = (p: PlayerState, kit: Kit) => void;
type Arms = { [C in ClassKey]: { [W in WeaponOf<C>]: Give } };

/**
 * How each weapon is given, in the fields the racks filled (see Kit): full, as a rack gave it. The
 * Hunter's and the ninja's weapons sit in the marine's fields (ninja/constants.ts, Kit).
 */
const ARMS: Arms = {
  marine: {
    pistol: (p, k) => ([p.ammo, p.mag] = [k.ammo, k.mag]),
    // The rifle comes with its grenades.
    rifle: (p, k) => ([p.rifle, p.clip, p.nades] = [k.rifle, k.clip, NADE_MAX]),
    katana: p => (p.blade = true),
    flak: (p, k) => ([p.flak, p.shells] = [k.flak ?? -1, k.flak ? FLAK_LOAD : 0]),
    rail: (p, k) => ([p.rail, p.cap] = [k.rail, k.cap]),
    rocket: (p, k) => (p.rockets = k.rocket || -1),
  },
  ninja: {
    katana: p => (p.blade = true),
    shuriken: p => ([p.side, p.sideMag] = [SHURIKEN_MAX, SHURIKEN_HAND]),
    yumi: (p, k) => ([p.ammo, p.mag] = [k.ammo, k.mag]),
    // The bombs come with smoke bombs in the grenades' place.
    bombs: (p, k) => ([p.rifle, p.clip, p.nades] = [k.rifle, k.clip, SMOKES]),
    // The kusarigama ready: its wait (`rail`) at 0.
    kusarigama: (p, k) => ([p.rail, p.cap] = [0, k.cap]),
    crossbow: (p, k) => ([p.rockets, p.flak] = k.rocket ? [CROSSBOW_MAG, k.rocket] : [-1, -1]),
  },
  hunter: {
    blades: p => (p.blade = true),
    // His pistol is the marine's gun: as many shots, as big a battery.
    pistol: p => ([p.side, p.sideMag] = [AMMO_MAX, GUN_MAG]),
    harpoon: (p, k) => ([p.ammo, p.mag] = [k.ammo, k.mag]),
    // One disc, in his hand: it reads 0 while carried.
    disc: p => ([p.rifle, p.clip] = [0, 0]),
    laser: (p, k) => ([p.flak, p.shells] = [k.flak ?? -1, k.laserRockets ?? 0]),
    // The cannon with a full battery, its countdown stopped.
    cannon: (p, k) => ([p.rail, p.cap] = [0, k.cap]),
  },
  xeno: {},
};

type Stock = [field: keyof PlayerState, full: number][];

/**
 * What an ammo pack fills of each weapon (the user, 2026-12-16): what it carries, to the most the
 * spawn gives; the battery, the cell or the barrels refill from it as they swap. The Hunter's disc,
 * his cannon and the ninja's kusarigama, which come back or charge on their own, take nothing.
 */
const STOCKS: { [C in ClassKey]: { [W in WeaponOf<C>]?: (k: Kit) => Stock } } = {
  marine: {
    pistol: k => [['ammo', k.ammo]],
    rifle: k => [
      ['rifle', k.rifle],
      ['nades', NADE_MAX],
    ],
    flak: k => [['flak', k.flak ?? -1]],
    rail: k => [['rail', k.rail]],
    rocket: k => [['rockets', k.rocket || -1]],
  },
  ninja: {
    shuriken: () => [['side', SHURIKEN_MAX]],
    yumi: k => [['ammo', k.ammo]],
    bombs: k => [
      ['rifle', k.rifle],
      ['nades', SMOKES],
    ],
    // The bolts carried; its magazine (`rockets`) refills from them as he swaps it.
    crossbow: k => [['flak', k.rocket || -1]],
  },
  hunter: {
    pistol: () => [['side', AMMO_MAX]],
    harpoon: k => [['ammo', k.ammo]],
    laser: k => [
      ['flak', k.flak ?? -1],
      ['shells', k.laserRockets ?? 0],
    ],
  },
  xeno: {},
};

/** The weapons of a class at `rank`, by id, in the order of UNLOCKS. `squad`: as a tactics squad has them. */
export const weaponsOf = (cls: ClassKey, rank: number, squad = false): string[] =>
  Object.entries((squad ? SQUAD_UNLOCKS : UNLOCKS)[cls]).flatMap(([w, at]) =>
    rank >= at ? [w] : [],
  );

/** Gives `p` the `weapons` of his class (ids of UNLOCKS), each full (ARMS). */
export const arm = (p: PlayerState, kit: Kit, weapons: readonly string[]): void => {
  const arms = ARMS[classOf(kit)] as Record<string, Give>;
  for (const w of weapons) {
    arms[w](p, kit);
  }
};

/**
 * Arms `p` as his kit's rank gives (Kit.rank): every weapon unlocked, full, and the rank's spawn
 * armour for a class that wears it. A kit without a rank (KITS, for tools and tests) gives nothing.
 * `only`: of those weapons, the ones given (a tactics squad's loadout, src/shared/tactics/data.ts SquadKind).
 * `squad`: a tactics squad's fighter, by SQUAD_UNLOCKS.
 */
export const grant = (p: PlayerState, kit: Kit, only?: readonly string[], squad = false): void => {
  const rank = kit.rank;
  if (rank === undefined || !kit.gear) {
    return;
  }
  // The weapons come in hand at once: a charge held at the death (respawn() keeps what spawn()
  // does not set) would let a granted rail gun or bow fire charged on the first release.
  p.charge = 0;
  arm(
    p,
    kit,
    weaponsOf(classOf(kit), rank, squad).filter(w => !only || only.includes(w)),
  );
  // Full at every spawn and respawn (the user, 2026-12-17), with highline's bonus point (kit.armor).
  p.armor = Math.min(
    SUPER_ARMOR,
    Math.min(ARMOR_MAX, armorOf(rank) + (kit.armor ?? 0)) + (kit.plate ?? 0),
  );
};

/**
 * An ammo pack on `p` (Room.heal()): every weapon his rank gives his class back to what the spawn
 * gives (STOCKS), of those he carries. Whether one was short; with `take` false it only says so. A kit without a rank
 * fills nothing.
 */
export const refill = (p: PlayerState, kit: Kit, take = true): boolean => {
  if (kit.rank === undefined || !kit.gear) {
    return false;
  }
  const cls = classOf(kit);
  const stocks = STOCKS[cls] as Record<string, ((k: Kit) => Stock) | undefined>;
  let short = false;
  for (const w of weaponsOf(cls, kit.rank)) {
    const stock = stocks[w]?.(kit) ?? [];
    // A weapon he does not carry (its first field under 0) stays where it is.
    if (!stock.length || ((p[stock[0][0]] as number | undefined) ?? -1) < 0) {
      continue;
    }
    for (const [field, full] of stock) {
      const has = (p[field] as number | undefined) ?? -1;
      if (has < full) {
        short = true;
        if (take) {
          (p as unknown as Record<string, number>)[field] = full;
        }
      }
    }
  }
  return short;
};

/** The health a class has at most at `rank` (ROLE, kit.ts), with landfall's region bonus among `perks` (perks/data.ts). */
export const hpMaxOf = (role: number, rank: number, perks?: readonly string[]): number =>
  KITS[role].hp + hpBonus(rank) + (hasPerk(perks, 'landfall') ? PERK_HP : 0);

/**
 * A profile's XP after a deed worth `delta` (XP, data.ts): a loss never takes it below the threshold
 * of the rank it had reached, so no rank is ever lost (the user, 2026-12-16).
 */
export const addXp = (xp: number, delta: number): number =>
  Math.max(XP_RANKS[rankOf(xp) - 1], xp + delta);
