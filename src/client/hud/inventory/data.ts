// The character screen's armour inventory (the user, 2026-12-19): a Diablo-style paper doll round
// the 3D figure of a ranked room (conquest), one framed slot per piece of ARMOR_STEPS
// (shared/rank/data.ts) with a pixel-art icon of that class's own piece. The tuned numbers: the
// icons' grids and palettes, where each slot stands on the body, and the slots' look.
import type { ArmorPiece } from '../../../shared/rank/data';

/** The classes that wear armour, by their key in UNLOCKS (profile/class.ts classKey()); the xenomorph wears none. */
export type Wearer = 'marine' | 'ninja' | 'hunter';

/**
 * An icon's side, in its own pixels; drawn with a dark outline pixel all round. A grid is ICON wide
 * and at most ICON high (no blank rows kept): it is drawn centred upright.
 */
export const ICON = 16;

/** The dark line round each icon, as round the insignia (profile/data.ts INSIGNIA.OUTLINE). */
export const OUTLINE = '#0c0f13';

/** A locked piece: its icon's silhouette, filled flat, and the padlock's shackle, body and keyhole. */
export const LOCKED = {
  FILL: '#3d4a58',
  SHACKLE: '#c3ccd5',
  BODY: '#8d9aa7',
  HOLE: OUTLINE,
} as const;

/** The padlock over a locked icon's bottom right: 's' shackle, 'b' body, 'h' keyhole. */
export const PADLOCK = [
  '..sss..',
  '.s...s.',
  '.s...s.',
  'bbbbbbb',
  'bbbhbbb',
  'bbbhbbb',
  'bbbbbbb',
];

/** Where the padlock's top left stands in the icon's canvas (outline included). */
export const PADLOCK_AT = [10, 10] as const;

/** Each class's icon colours, by the grids' characters ('.' empty). */
export const PALETTES: Record<Wearer, Record<string, string>> = {
  marine: {
    R: '#d8464f',
    r: '#9e2631',
    d: '#5c1219',
    w: '#ff9e9e',
    g: '#9aa0a8',
    G: '#5d6168',
    k: '#25282d',
  },
  ninja: {
    s: '#c4ccd4',
    S: '#7d8690',
    k: '#33383f',
    K: '#16181c',
    c: '#e4ded0',
    C: '#a39d90',
    r: '#d0392b',
    y: '#e0b040',
    b: '#8a5530',
    B: '#4e2e18',
  },
  hunter: {
    s: '#ebe8de',
    S: '#b3afa3',
    D: '#6f6c63',
    k: '#24231f',
    o: '#ff7a2a',
    m: '#7a7448',
    M: '#4a4630',
  },
};

/**
 * Each class's pieces as it wears them (armor/rank/: the marine's combat helmet, the ninja's
 * hachigane, the Hunter's own mask, rib guard and shoulder plates, HUNTER_COVER), seen from the
 * front, ICON by ICON, one character a pixel.
 */
export const ICONS: Record<Wearer, Record<ArmorPiece, string[]>> = {
  marine: {
    /** The combat helmet: the red dome, the grey band and brim, the ear guards and their cups, the cheek frame to the chin cup. */
    helmet: [
      '......RRRR......',
      '....RRRRRRRR....',
      '...RwwRRRRRRR...',
      '..RwwRRRRRRRRR..',
      '..RwRRRRRRRRRR..',
      '.RRRRRRRRRRRRRR.',
      '.rRRRRRRRRRRRRr.',
      '.rrrrrrrrrrrrrr.',
      'gggggggggggggggg',
      'GGGGGGGGGGGGGGGG',
      'GGG..........GGG',
      'GkG..........GkG',
      'GkG..........GkG',
      '.GG..........GG.',
      '..GG........GG..',
      '...GGGggggGGG...',
    ],
    /** The chest plate: the red cuirass on its straps, the collar, the centre seam and the ab plates. */
    chest: [
      '..rRr......rRr..',
      '.rRRRr....rRRRr.',
      '.rRwRRrkkrRRRRr.',
      'rRRwRRRRRRRRRRRr',
      'rRwRRRRRRRRRRRRr',
      'rRwRRRRddRRRRRRr',
      'rRRRRRRddRRRRRRr',
      '.rRRRRRddRRRRRr.',
      '.dddddddddddddd.',
      '.rRRRRRddRRRRRr.',
      '.dddddddddddddd.',
      '..rRRRRddRRRRr..',
      '..dddddddddddd..',
      '...rRRRddRRRr...',
      '....rrrrrrrr....',
    ],
    /** The shoulder pads: a pair of red bells, two lames each. */
    shoulders: [
      '...RRRr..rRRR...',
      '.RRwRRr..rRRRRR.',
      'RRwRRRr..rRRRRRR',
      'RwRRRRr..rRRRRRR',
      'rrrrrrr..rrrrrrr',
      'dddddd....dddddd',
      'RRRRRr....rRRRRR',
      'rrrrrr....rrrrrr',
      'ddddd......ddddd',
      'RRRRr......rRRRR',
      'rrrr........rrrr',
    ],
  },
  ninja: {
    /** The hachigane: a steel brow plate, riveted and marked, on a cloth band whose ties trail. */
    helmet: [
      '...SSSSSSSSSS...',
      '..SssssssssssS..',
      'ccSsKssssssKsScc',
      'ccSssssKKssssScc',
      'CCSsssKssKsssSCC',
      'CCSssssKKssssSCC',
      '..SsKssssssKsSCc',
      '...SSSSSSSSSS.cC',
      '..............cC',
      '..............Cc',
      '.............cC.',
      '.............c..',
    ],
    /** The mail vest: dark steel scales, the gold mon, the leather belt and its buckle. */
    chest: [
      '..kKk......kKk..',
      '.kSsSk....kSsSk.',
      '.kSSsSkKKkSsSSk.',
      'kSsSSsSSSSsSSsSk',
      'kSSsSSsSSsSSsSSk',
      'kSsSSsSSSyysSsSk',
      'kSSsSSsSSyysSSSk',
      'kSsSSsSSSSsSSsSk',
      '.kSsSSsSSsSSsSk.',
      '.kSSsSSsSSsSSSk.',
      '.bbbbbbbbbbbbbb.',
      '.bBbbbbyybbbbBb.',
      '.kSsSSsSSsSSsSk.',
      '.kSSsSSkkSSsSSk.',
      '..kkkkk..kkkkk..',
    ],
    /** The shoulder guards: rows of steel lames laced in red. */
    shoulders: [
      '...kSSS..SSSk...',
      '..kSssS..SssSk..',
      '.kSsssS..SsssSk.',
      'kSsssSS..SSsssSk',
      'krSrSrS..SrSrSrk',
      'kSssssS..SssssSk',
      'kSSSSSS..SSSSSSk',
      'krSrSrS..SrSrSrk',
      'kSssssS..SssssSk',
      'kSSSSSk..kSSSSSk',
      '.krSrSk..kSrSrk.',
      '.kkkkk....kkkkk.',
    ],
  },
  hunter: {
    /** The mask: the silver dome and its crest, the slanted visor, the mandible grille, the rangefinder's orange eye. */
    helmet: [
      '....SSSSSSSS....',
      '..SSssssssssSS..',
      '.SssssDssDssssS.',
      '.SssssDssDssssS.',
      'SsosssDssDsssssS',
      'SsssssDssDsssssS',
      'SkkSssDssDssSkkS',
      'SSkkkSDssDSkkkSS',
      '.SSSkkksskkkSSS.',
      '.SDSSSSssSSSSDS.',
      '.SDkDkDkkDkDkDS.',
      '..SDkDkDDkDkDS..',
      '..SSDkDkkDkDSS..',
      '...SSSSSSSSSS...',
      '....DDDDDDDD....',
    ],
    /** The rib guard: the silver ribs and sternum over the olive mesh. */
    chest: [
      '...mm......mm...',
      '..mmmm.kk.mmmm..',
      '.mmmmmSssSmmmmm.',
      'mSSSSSSssSSSSSSm',
      'mDDDDDSssSDDDDDm',
      'mmSSSSSssSSSSSmm',
      'mmDDDDSssSDDDDmm',
      'mmmSSSSssSSSSmmm',
      'mmmDDDSssSDDDmmm',
      'Mmm.SSSssSSS.mmM',
      '.Mmm.DSssSD.mmM.',
      '.MMmmmDSSDmmmMM.',
      '..MMMMMMMMMMMM..',
    ],
    /** The shoulder plates: a pair of silver shells, two ridges each. */
    shoulders: [
      '...SSSD..DSSS...',
      '.SSsssD..DsssSS.',
      'SssssSD..DSssssS',
      'SsssssD..DsssssS',
      'DDDDDDD..DDDDDDD',
      'SssssD....DssssS',
      'SSSSSD....DSSSSS',
      'DDDDDD....DDDDDD',
      'SsssD......DsssS',
      'DDDD........DDDD',
    ],
  },
};

const RUNNER = {
  helmet: { y: 1.7, x: -0.09, right: false },
  chest: { y: 1.2, x: -0.14, right: false },
  shoulders: { y: 1.44, x: 0.22, right: true },
};

/**
 * Where each slot points on the body (the user, 2026-12-19: the slot by the part it covers, a thin
 * line to it): the part's height over the feet and its offset across the picture (metres, + to
 * the viewer's right), and the side of the picture the slot stands on. Helmet and chest plate on
 * the left, the shoulder pads on the right: slots stacked on one side would overlap in the short
 * picture of a narrow screen. The Hunter stands taller (his own framing, render/shots.ts
 * HUNTER_FRAME); the marine and the ninja share a runner's body.
 */
export const DOLL: Record<Wearer, Record<ArmorPiece, { y: number; x: number; right: boolean }>> = {
  marine: RUNNER,
  ninja: RUNNER,
  hunter: {
    helmet: { y: 1.86, x: -0.12, right: false },
    chest: { y: 1.38, x: -0.18, right: false },
    shoulders: { y: 1.64, x: 0.3, right: true },
  },
};

/** The slots' look, in the screen's own colours (hud/lobby.ts). */
export const SLOT = {
  BG: '#0b1117',
  /** A locked slot's frame. */
  EDGE: '#26323e',
  /** An owned slot's frame and its glow. */
  GOLD: '#e8d9a8',
  GLOW: '#ffd45a',
  /** Focus and hover. */
  ACCENT: '#f7782a',
  /** The line to the body: lit when owned. */
  LIT: '#5ad17a',
  /** The slot's side: a share of the picture's height, bounded in pixels. */
  SIZE: { SHARE: 18, MIN: 28, MAX: 64 },
  /** The slots' distance from the picture's sides, px. */
  INSET: 10,
  /** A picture this high or less (px) shows a locked slot's rank beside it, not under it. */
  SHORT: 280,
} as const;
