// The weapon a frag was made with, finer than its FRAG (the user, 2026-12-16: an icon of the
// weapon in the kill feed for every frag). FRAG says how the body falls (the ragdoll's blow, the
// gun-kill marker); ARM names the weapon for the feed. The host sets it where the hit is dealt, so a
// projectile still in flight is credited to what fired it. Presentation only: no DOM, no Node API.
import type { Kit } from '../kit';
import { FRAG } from './text';

/** Frag message `arm`: the weapon that made the frag. */
export const ARM = {
  /** The marine's plasma pistol, plain or charged. */
  PISTOL: 0,
  /** The laser rifle's rounds. */
  RIFLE: 1,
  /** The laser rifle's grenade launcher. */
  GRENADE: 2,
  /** The rail gun: its lightning bolt, its ring and the drain after it. */
  RAIL: 3,
  /** The katana: a cut, a thrown arc, a saber lock won, a ball parried back. */
  KATANA: 4,
  FISTS: 5,
  FLAK: 6,
  ROCKET: 7,
  /** The Hunter's plasma pistol. */
  HUNTER_PISTOL: 8,
  /** The Hunter's wrist blades. */
  BLADES: 9,
  HARPOON: 10,
  /** The Hunter's shoulder cannon. */
  CANNON: 11,
  /** The Hunter's returning disc. */
  DISC: 12,
  /** The Hunter's wrist laser, its rounds and its rockets. */
  WRIST: 13,
  SHURIKEN: 14,
  /** The ninja's yumi bow. */
  BOW: 15,
  /** The kusarigama: its chain and its sickle. */
  KUSARIGAMA: 16,
  /** The ninja's explosive bomb. */
  BOMB: 17,
  /** The xeno's claws, tail and pounce (a zombie's claws too). */
  CLAWS: 18,
  /** A xeno's acid blood, its pool and its splash. */
  ACID: 19,
  /** A glory kill: the xeno's bite, an execution. */
  GLORY: 20,
  /** A vehicle: run over, or aboard it when it blew up. */
  ROVER: 21,
  /** A vehicle's laser bolts. */
  TURRET: 22,
  /** A ship's missile. */
  MISSILE: 23,
  /** The halberd of the Dictator's guards. */
  HALBERD: 24,
  /** The ninja's repeating crossbow. */
  CROSSBOW: 25,
  /** The marine's laser sabre: what the katana's names for him. */
  SABRE: 26,
} as const;

/** How many ARM values there are (0 to ARMS - 1). */
export const ARMS = 27;

/** The blade of a player of `kit`: the Hunter's wrist blades, the marine's sabre, else the katana. */
export const bladeOf = (kit?: Pick<Kit, 'hunter' | 'sabre'>): number =>
  kit?.hunter ? ARM.BLADES : kit?.sabre ? ARM.SABRE : ARM.KATANA;

/**
 * The weapon a frag of `how` (FRAG) by a player of `kit` was most likely made with, when the hit
 * did not name it: each FRAG's weapon for that class (a Hunter's blade is his wrist blades, his
 * gun his pistol, his rocket his wrist laser's; a ninja's grenade his bomb).
 */
export const armOf = (
  how: number,
  kit?: Pick<Kit, 'hunter' | 'ninja' | 'halberd' | 'sabre'>,
): number => {
  const hunter = !!kit?.hunter;
  switch (how) {
    case FRAG.BLADE:
      return kit?.halberd ? ARM.HALBERD : bladeOf(kit);
    case FRAG.FIST:
      return ARM.FISTS;
    case FRAG.RAIL:
      return ARM.RAIL;
    case FRAG.NADE:
      return kit?.ninja ? ARM.BOMB : ARM.GRENADE;
    case FRAG.VEHICLE:
      return ARM.ROVER;
    case FRAG.CLAW:
      return ARM.CLAWS;
    case FRAG.GLORY:
      return ARM.GLORY;
    case FRAG.FLAK:
      return ARM.FLAK;
    case FRAG.ROCKET:
      return hunter ? ARM.WRIST : ARM.ROCKET;
    default:
      return hunter ? ARM.HUNTER_PISTOL : ARM.PISTOL;
  }
};
