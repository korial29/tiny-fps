// The rank interface's tuned numbers (the user, 2026-12-16): the insignia's colours and size, the XP
// bar's look and the floaters' timing. The rules themselves (thresholds, XP per deed) live in
// shared/rank/data.ts.
import { beaten } from '../../shared/boss/names';

/** Where the profile (its XP) is kept, so every visit and the conquest start with it. */
export const PROFILE_KEY = 'tiny-fps-profile';

/** The insignia's colours: gold chevrons and stars, silver bars, the laurel's green. */
export const INSIGNIA = {
  GOLD: '#f2c230',
  GOLD_DARK: '#a87a10',
  SILVER: '#d4dbe3',
  SILVER_DARK: '#7d8996',
  LAUREL: '#4f9a4a',
  LAUREL_DARK: '#2d5f2c',
  /** The plain rank 1 mark. */
  BRONZE: '#d2a06a',
  BRONZE_DARK: '#8a6238',
  /** The dark line round each mark. */
  OUTLINE: '#0c0f13',
} as const;

/** The insignia's pixel grid, drawn once per rank and shown at a whole multiple of it. */
export const INSIGNIA_W = 15;
export const INSIGNIA_H = 15;
/** The mini design's grid, for beside a name. */
export const MINI_W = 7;
export const MINI_H = 11;

/** The XP bar, across the bottom of the match (a thin Diablo-style strip). */
export const BAR = {
  /** Its height in CSS pixels. */
  HEIGHT: 4,
  FILL: 'linear-gradient(#ffd45a,#e8890c)',
  /** The empty part and the frame. */
  BACK: '#0b0f14cc',
  FRAME: '#3a2c12',
  /** The flash when a rank is gained, ms. */
  FLASH_MS: 900,
} as const;

/** The "+10" floaters rising over the bar. */
export const FLOAT = {
  /** How long one lives, ms, and how far it climbs, CSS pixels. */
  MS: 1400,
  RISE: 46,
  /** At most this many at once: older ones go first. */
  MAX: 6,
  /** A floater keeps this far (CSS pixels) from the screen's middle, where the face and the health pips sit. */
  CLEAR: 90,
  GAIN: '#ffe08a',
  LOSS: '#ff7a6a',
} as const;

/** The centred "rank up" banner: how long it stays, ms. */
export const BANNER_MS = 3200;

/** The rank interface's text, in the language of the in-game HUD. */
export const WORDS = {
  PROMOTED: 'PROMOTED',
  ARSENAL: 'Arsenal',
  HEALTH: 'Health',
  // The panel shows in conquest alone, where the escort comes (escort/index.ts escortsOn()).
  ESCORT: 'Escort soldier',
  /**
   * The armour pieces of ARMOR_STEPS (rank/data.ts), one armour point each: the paper doll's
   * slots name them (hud/inventory/slots.ts).
   */
  ARMOR: {
    helmet: 'Helmet',
    chest: 'Chest plate',
    shoulders: 'Shoulder pads',
  },
  ARMOR_POINT: '+1 armour',
  CLAWS: 'Claws and tail only: nothing to unlock',
  /** The XP breakdown's lines on the end screen, by deed (run.ts). */
  DEEDS: {
    frag: 'Frags',
    nemesis: 'Nemesis slain',
    capture: 'Captures',
    return: 'Returns',
    wave: 'Waves held',
    match: 'Match played',
    win: 'Victory',
    dictator: beaten('dictator'),
    // Named by the boss beaten (events.ts).
    chief: 'Boss beaten',
    streak: 'Winning streak',
    loss: 'Defeat',
    // A star's line names its rule by mode (STAR_NAMES, stars.ts): these are the fall-back.
    star1: '★ Mission accomplished',
    star2: '★ Quick',
    star3: '★ Flawless',
  },
} as const;

/** How far apart the floaters of one burst start, ms (a match's end adds three at once). */
export const FLOAT_GAP = 180;

/**
 * The weapons' names in the preview, by class and unlock id (UNLOCKS, shared/rank/data.ts): the
 * ids are the rank module's, the words the game's own.
 */
export const WEAPON_NAMES: Record<string, Record<string, string>> = {
  marine: {
    pistol: 'Pistol',
    rifle: 'Laser rifle + grenades',
    sabre: 'Laser sabre',
    flak: 'Flak shotgun',
    rail: 'Rail gun',
    rocket: 'Rocket launcher',
  },
  ninja: {
    katana: 'Katana',
    shuriken: 'Shuriken',
    yumi: 'Yumi bow',
    bombs: 'Bombs + smoke',
    kusarigama: 'Kusarigama',
    crossbow: 'Repeating crossbow',
  },
  hunter: {
    blades: 'Wrist blades',
    pistol: 'Pistol',
    harpoon: 'Harpoon rifle',
    disc: 'Disc',
    laser: 'Wrist laser',
    // No weapon of its own: LASER_ROCKETS_RANK's row (panel.ts).
    rockets: 'Laser rockets',
    cannon: 'Shoulder cannon',
  },
};

/** The preview's rank panel: its look. */
export const PANEL = {
  LIT: '#e9eef3',
  /** A weapon not yet unlocked. */
  LOCKED: '#5f6c79',
  /** Its name under its greyed icon, and the rank that gives it, in the tile's corner. */
  LOCKED_NAME: '#8b98a5',
  RANK: '#e8d9a8',
  /** The icons' room in a weapon's tile, CSS pixels: the tallest is 64. */
  ICON_H: 66,
} as const;
