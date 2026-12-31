// The rank progression (the user, 2026-12-16): a permanent profile climbs ten ranks with the XP of
// its matches, one rank common to every class. A rank unlocks the weapons of each class and more
// health; the weapons are no longer on the maps' racks, a player spawns with all he has unlocked.
// Numbers only: rank/index.ts and kit.ts read them. No DOM, no Node API.

/** The ranks, from 1: an id and the name the French menus show. */
export const RANKS = [
  { id: 'Recruit', fr: 'Recrue' },
  { id: 'Private', fr: 'Soldat' },
  { id: 'Corporal', fr: 'Caporal' },
  { id: 'Sergeant', fr: 'Sergent' },
  { id: 'Warrant officer', fr: 'Adjudant' },
  { id: 'Lieutenant', fr: 'Lieutenant' },
  { id: 'Captain', fr: 'Capitaine' },
  { id: 'Major', fr: 'Commandant' },
  { id: 'Colonel', fr: 'Colonel' },
  { id: 'General', fr: 'Général' },
] as const;

/** The highest rank. */
export const RANK_MAX = RANKS.length;

/** The XP a profile needs to reach each rank, cumulative, rank 1 first (the user, 2026-12-16). */
export const XP_RANKS = [0, 150, 400, 750, 1200, 1800, 2500, 3400, 4500, 6000] as const;

/** The XP each deed earns (the user, 2026-12-16), counted by the client's profile. */
export const XP = {
  FRAG: 10,
  /** The conquest's nemesis put down (2026-12-18, the user's delegation), on top of the frag. */
  NEMESIS: 50,
  RETURN: 20,
  CAPTURE: 50,
  /** A survival wave held to its end. */
  WAVE: 20,
  /** A match played to its end. */
  MATCH: 25,
  /** On top of MATCH for the winning side. */
  WIN: 50,
  /**
   * On top of MATCH for the losing side: a defeat takes a little back (the user, 2026-12-16), never
   * below the rank already reached (addXp()).
   */
  LOSS: -20,
  /**
   * Each of a conquest match's three stars (profile/stars.ts), a line of the end screen. 50 XP, as
   * a capture or a win is worth: a full three stars doubles a win's XP (the main session on the
   * user's delegation, 2026-12-18).
   */
  STAR: 50,
  /**
   * The Dictator beaten in his palace, the conquest's last fight (the main session on the user's
   * delegation, 2026-12-20: generous, a capital and more), on top of the match and the win.
   */
  DICTATOR: 300,
} as const;

/** The ninja's weapons but for his crossbow: his tactics squads' (SQUAD_UNLOCKS) too. */
const NINJA_ARMS = { katana: 1, shuriken: 2, yumi: 3, bombs: 5, kusarigama: 6 } as const;

/**
 * The rank at which each weapon of a class is given (the user, 2026-12-16). The astronaut is the
 * marine's class on the moon; the xeno has his claws alone and nothing to unlock. The keys
 * name the weapon; rank/index.ts says which PlayerState fields carry it.
 * The marine's blade, which took a rack of its own before, comes at rank 3 (the user,
 * 2026-12-16): a katana then, his laser sabre since 2026-12-31 (the user: the katana is the ninja's alone). The Hunter's pistol comes at rank 1 since 2026-12-23 (the user: the Krigare start the
 * conquest with it; 2 before). His wrist laser comes at rank 2 since 2026-12-30 (the user: it takes the
 * harpoon's place, in the caves and at the promotion after them; 6 before) and his harpoon at rank 6
 * (2 before). The ninja's crossbow comes at rank 7, as the others' heaviest (2026-12-31).
 */
export const UNLOCKS = {
  marine: { pistol: 1, rifle: 2, sabre: 3, flak: 5, rail: 6, rocket: 7 },
  ninja: { ...NINJA_ARMS, crossbow: 7 },
  hunter: { blades: 1, pistol: 1, laser: 2, disc: 5, harpoon: 6, cannon: 7 },
  xeno: {},
} as const;

/**
 * The rank the rockets of the Hunter's wrist laser come at in a ranked room, his cannon's (the user,
 * 2026-12-30: locked until then, in the caves too). His kit says it (Kit.laserRockets, kit.ts); a
 * room without ranks and the tactics have them with the laser.
 */
export const LASER_ROCKETS_RANK = 7;

/**
 * The ranks a tactics squad's weapons come by (src/shared/tactics/, conquest/offensive/): UNLOCKS but
 * for the Hunter's, which keep theirs from before the swap of 2026-12-30, and the ninja's crossbow
 * (2026-12-31), which no squad has, so that the squads, tuned on their duels, carry what they carried.
 */
export const SQUAD_UNLOCKS = {
  ...UNLOCKS,
  ninja: NINJA_ARMS,
  hunter: { ...UNLOCKS.hunter, harpoon: 2, laser: 6 },
} as const;

/** The health added at a rank, on top of the class's (HP_MAX, XENO_HP): +2 at 4, +2 more at 8 (the user, 2026-12-16). */
export const HP_STEPS: readonly (readonly [rank: number, hp: number])[] = [
  [4, 2],
  [8, 2],
];

/** The armour pieces a rank adds, each worth one point of armour. */
export type ArmorPiece = 'helmet' | 'chest' | 'shoulders';

/**
 * The armour comes from the rank, no longer from the maps' vests (the user, 2026-12-17): a class
 * that wears armour (Kit.gear) spawns with every piece of its rank, each a point (ARMOR_MAX 3):
 * the helmet at rank 2, the chest plate at 5, the shoulder pads at 9. The renderer draws the
 * pieces of piecesOf().
 */
export const ARMOR_STEPS: readonly (readonly [rank: number, piece: ArmorPiece])[] = [
  [2, 'helmet'],
  [5, 'chest'],
  [9, 'shoulders'],
];

/**
 * A bot's rank from its skill (Rules.botSkill, 0 to SKILL_TOP): 1 at 0, RANK_MAX at the top
 * (the user, 2026-12-16).
 */
export const SKILL_TOP = 7;

/**
 * A basic rank-1 marine bot follows the player from this rank, survival and conquest only (the
 * user, 2026-12-16): escort/ and room/escort.ts bring him.
 */
export const ESCORT_RANK = 8;
