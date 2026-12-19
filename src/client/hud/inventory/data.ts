// The character screen's armour inventory (the user, 2026-12-19): a Diablo-style paper doll round
// the 3D figure of a ranked room (conquest), one framed slot per piece of ARMOR_STEPS
// (shared/rank/data.ts) with a pixel-art icon of that class's own piece. The tuned numbers: the
// icons' grids and palettes, where each slot stands on the body, and the slots' look.
import type { ArmorPiece } from '../../../shared/rank/data';

/** The classes that wear armour, by their key in UNLOCKS (profile/class.ts classKey()); the xenomorph wears none. */
export type Wearer = 'marine' | 'ninja' | 'hunter';

/**
 * An icon's side, in its own pixels (the user, 2026-12-19: 24 for an RPG inventory's detail); drawn
 * with a dark outline pixel all round. A grid is ICON wide and at most ICON high (no blank rows
 * kept): it is drawn centred upright, and shown at a whole multiple of its size.
 */
export const ICON = 24;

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

/** Where the padlock's top left stands in the icon's canvas (outline included): its bottom right corner. */
export const PADLOCK_AT = [ICON - 6, ICON - 6] as const;

/**
 * A material: its base colour, and whether it is metal (a wider lit rim and a highlight on its top
 * left corners) or soft (cloth, leather: one lit edge).
 */
export type Material = [base: string, metal: boolean];

/**
 * A material's four tones from its base, lit from the top left on every icon: the shadow its base
 * mixed this far toward the outline, the light and the highlight toward white.
 */
export const TONES = { SHADOW: 0.5, LIGHT: 0.3, HIGH: 0.7 } as const;

/** A specular glint ('*' in a grid). */
export const GLINT = '#ffffff';

/**
 * Each class's materials by their letter in the grids. The marine's plates are red as the team's
 * colour shows them in the picture.
 */
export const MATERIALS: Record<Wearer, Record<string, Material>> = {
  marine: { r: ['#a82a36', true], g: ['#5f646b', true], k: ['#1d2024', false] },
  ninja: {
    s: ['#6f7882', true],
    c: ['#b4ae9f', false],
    m: ['#4a525c', true],
    l: ['#6a3f20', false],
    r: ['#a8281e', false],
    y: ['#b88a20', true],
    k: ['#1a1d22', false],
  },
  hunter: {
    s: ['#97938a', true],
    m: ['#46422c', false],
    k: ['#22211d', false],
    o: ['#e0501a', false],
  },
};

/**
 * Each class's pieces as it wears them (armor/rank/), ICON wide and at most ICON high, one
 * character a pixel: a material's letter (MATERIALS), shaded by draw.ts; its capital, the material's
 * shadow (a seam, a groove, a scale); '*', a specular glint; '.', empty.
 */
export const ICONS: Record<Wearer, Record<ArmorPiece, string[]>> = {
  marine: {
    /** The combat helmet in 3/4 (helmet.ts, guard.ts): the glossy red dome, the grey band and its squared brim over the brow, the deep ear guard with its round grilled cup, the cheek frame down to the chin cup; the face open. */
    helmet: [
      '..........rrrrr.........',
      '........rrrrrrrrr.......',
      '.......rr**rrrrrrr......',
      '......rr*rrrrrrrrrr.....',
      '.....rr*rrrrrrrrrrrr....',
      '.....r*rrrrrrrrrrrrrr...',
      '....rrrrrrrrrrrrrrrrr...',
      '....rrrrrrrrrrrrrrrrrr..',
      '....rrrrrrrrrrrrrrrrrr..',
      '...rrrrrrrrrrrrrrrrrrr..',
      '...RRRRRRRRRRRRRRRRRRR..',
      '.gg*gggggggggggggggggg..',
      'ggggggggggggggggggggggg.',
      '.GGGGGGggggggggggggggGg.',
      '..kkkkkGgggggggggggggGg.',
      '.......gggggkkkkkggggGg.',
      '.......ggggkkKkKkkgggGg.',
      '.......ggggkKkKkKkgggGg.',
      '.......gggggkkkkkggggG..',
      '.......ggggggggggggggG..',
      '......ggg..gggggggGGG...',
      '.....gg......GGGG.......',
      '..gggg..................',
      '..gggG..................',
    ],
    /** The chest plate: the red pectorals either side of the centre seam, the collar, the dark band, three rows of ab plates on the black suit. */
    chest: [
      '.....kk..........kk.....',
      '....kkkk........kkkk....',
      '...rrrrrr......rrrrrr...',
      '..rr*rrrrrkkkkrrrrrrrr..',
      '.rr*rrrrrrrkkrrrrrrrrrr.',
      '.r*rrrrrrrrRRrrrrrrrrrr.',
      '.rrrrrrrrrrRRrrrrrrrrrr.',
      '.rrrrrrrrrrRRrrrrrrrrrr.',
      '.rrrrrrrrrrRRrrrrrrrrrr.',
      '..RRRRRRRRRRRRRRRRRRRR..',
      '..kkkkkkkkkkkkkkkkkkkk..',
      '..krrrrrrrrkkrrrrrrrrk..',
      '..krrrrrrrrkkrrrrrrrrk..',
      '..kkkkkkkkkkkkkkkkkkkk..',
      '...krrrrrrrkkrrrrrrrk...',
      '...krrrrrrrkkrrrrrrrk...',
      '...kkkkkkkkkkkkkkkkkk...',
      '....krrrrrrkkrrrrrrk....',
      '....krrrrrrkkrrrrrrk....',
      '....kkkkkkkkkkkkkkkk....',
    ],
    /** A shoulder bell in 3/4: the red cap, its grey riveted trim, three lames stepping out and down, the strap to the chest. */
    shoulders: [
      '......kk................',
      '.....kgk.rrrrr..........',
      '.....kk.rr**rrrrr.......',
      '......rr*rrrrrrrrrr.....',
      '.....rr*rrrrrrrrrrrrr...',
      '....rrrrrrrrrrrrrrrrrr..',
      '....rrrrrrrrrrrrrrrrrrr.',
      '...rrrrrrrrrrrrrrrrrrrr.',
      '...rrrrrrrrrrrrrrrrrrrrr',
      '...g*ggggggg*ggggggg*ggg',
      '....GGGGGGGGGGGGGGGGGGGG',
      '.....rrrrrrrrrrrrrrrrrrr',
      '......rrrrrrrrrrrrrrrrrr',
      '......RRRRRRRRRRRRRRRRRR',
      '.......rrrrrrrrrrrrrrrrr',
      '........rrrrrrrrrrrrrrr.',
      '........RRRRRRRRRRRRRRR.',
      '.........rrrrrrrrrrrrr..',
      '..........rrrrrrrrrrr...',
      '...........RRRRRRRRR....',
    ],
  },
  ninja: {
    /** The hachigane (hachigane.ts): the riveted steel brow plate with its engraved mark on the cloth band, the ties trailing behind. */
    helmet: [
      '.....ssssssssssssss.....',
      '....ss**ssssssssssss....',
      'cccssSsssssssssssSsscc..',
      'ccccsssssssSSSsssssscccc',
      'ccccssssssSsssSsssssCccc',
      'CCCCssssssSsssSsssssCCCC',
      'ccccsssssssSSSsssssscccc',
      'ccccssssssssSssssssscccc',
      'cccCsSssssssssssssSsccc.',
      '....ssssssssssssssss.ccc',
      '.....SSSSSSSSSSSSSS..cc.',
      '....................cc..',
      '...................ccc..',
      '..................cc.cc.',
      '.................cc...c.',
      '.................c....cc',
    ],
    /** The mail vest: the black V collar, the steel scales, the gold mon, the leather belt with its knot, the mail skirt. */
    chest: [
      '.....mmMk......kmmm.....',
      '...mmmMmkk....kkmmMmm...',
      '..mmmMmmmkk..kkmmMmmmM..',
      '.mmmMmmmMmkkkkmmMmmmMmm.',
      '.mmMmmmMmmmkkmmMmyyMmmm.',
      '.mMmmmMmmmMkkmMmyyYmmmM.',
      '.MmmmMmmmMmmmMmmmyymmMm.',
      '.mmmMmmmMmmmMmmmMmmmMmm.',
      '..mMmmmMmmmMmmmMmmmMmm..',
      '..MmmmMmmmMmmmMmmmMmmm..',
      '..mmmMmmmMmmmMmmmMmmmM..',
      '..llllllllllllllllllll..',
      '..lllllllllLLllllllll...',
      '..LLLLLLLLllllLLLLLLLL..',
      '..mmmMmmmMlLLlmmmMmmmM..',
      '..mmMmmmMmmllmmmMmmmMm..',
      '..mMmmmMmmmllmmMmmmMmm..',
      '..MmmmMmmmM..mMmmmMmmm..',
      '..mmmMmmmMm..MmmmMmmmM..',
      '..MMMMMMMMM..MMMMMMMMM..',
    ],
    /** A sode: the leather top, rows of steel lames, the red lacing knotted at their tips. */
    shoulders: [
      '...llllllllllll.........',
      '...lllllllllllllll......',
      '...LLLLLLLLLLLLLLLLL....',
      '..sssrssssrssssrssssr...',
      '..sssrssssrssssrssssss..',
      '..SSSRSSSSRSSSSRSSSSSSr.',
      '..sssrssssrssssrsssssss.',
      '..sssrssssrssssrssssssss',
      '..SSSSRSSSSRSSSSRSSSSSSr',
      '..ssssrssssrssssrssssss.',
      '..ssssrssssrssssrsssssss',
      '..SSSSRSSSSRSSSSRSSSSSSr',
      '...sssrssssrssssrssssss.',
      '...ssssrssssrssssrssssss',
      '...SSSSRSSSSRSSSSRSSSSSr',
      '....sssrssssrssssrsssss.',
      '.....ssrssssrssssrsssss.',
      '......SRSSSSRSSSSRSSSSr.',
    ],
  },
  hunter: {
    /** The mask (HUNTER_COVER: cranial shell, temples, rangefinder): the silver dome and its crest, the angled brows over the dark lenses, the mandible grille, the orange rangefinder at the temple. */
    helmet: [
      '.........ssssss.........',
      '.......ssSs**sSss.......',
      '.....sssssS*ssSsssss....',
      '....ssssssSssssSssssss..',
      '...sooossssS**sSsssssss.',
      '...soosssssSssssSsssss..',
      '..ssssssssssSssSssssssss',
      '..sssssssssssssssssssss.',
      '..SSSSsssssssssssssSSSS.',
      '..skkkkkSsssssssSkkkkks.',
      '..sskkkkkkSssssSkkkkkss.',
      '..sssskkkkkssssskkkksss.',
      '..ksssssssssssssssssssk.',
      '..kssSkSkSkSkkSkSkSkSsk.',
      '...ksSkSkSkSkkSkSkSkSk..',
      '...kssskSkSkSSkSkSkssk..',
      '....ksssssssssssssssk...',
      '.....ssssssssssssssss...',
      '......sSssssssssssSs....',
      '........SSSSSSSSSS......',
    ],
    /** The rib guard: the sternum and the ribs curving down over the olive mesh, the straps over the shoulders. */
    chest: [
      '.....mmm........mmm.....',
      '....mmmmm......mmmmm....',
      '...mmmmmmmmssmmmmmmmm...',
      '..mmssssssmssmssssssmm..',
      'sssssss*ssssssssssssssss',
      'ssssmmmmmmssssmmmmmmssss',
      '.mmmssssssssssssssssmmm.',
      'ssssssssssssssssssssssss',
      'ssssmmmmmmssssmmmmmmssss',
      '.mmmmssssssssssssssmmmm.',
      '.ssssssssssssssssssssss.',
      '.ssssmmmmmssssmmmmmssss.',
      '..mmmmssssmssmssssmmmm..',
      '...sssssssmssmsssssss...',
      '...sssmmmmmmmmmmmmsss...',
      '....MMMMMMMMMMMMMMMM....',
    ],
    /** A shoulder plate in 3/4: the white shell with its raised ridge and claw scratches, two lames, the mesh under it. */
    shoulders: [
      '.........sssss..........',
      '......sssssssss.........',
      '....ss**sssssssss.......',
      '...s**ss*sssssssss......',
      '..s*ssssS*sssssssss.....',
      '..sssssssS*sssssksss....',
      '.sssssssssS*sssksskss...',
      '.ssskssssssS*sksskssss..',
      '.ssssssssssssS*ksssssss.',
      '.SSSSSSSSSSSSSS*SSSSSSs.',
      '..s*sssssssssssSssssssS.',
      '...ssssssssssssssssssS..',
      '...SSSSSSSSSSSSSSSSSSS..',
      '....s*ssssssssssssssS...',
      '.....ssssssssssssssS....',
      '......SSSSSSSSSSSSS.....',
      '.......mmmmmmmmmmm......',
      '........MMMMMMMMM.......',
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
  /**
   * The icon's size in a slot: a share of the picture's height, rounded down to a whole multiple
   * of the icon's canvas (crisp pixels), from once to MAX times; the slot's frame and padding
   * round it, px.
   */
  SIZE: { SHARE: 14, MAX: 3, PAD: 6 },
  /** The slots' distance from the picture's sides, px. */
  INSET: 10,
  /** A picture this high or less (px) shows a locked slot's rank beside it, not under it. */
  SHORT: 280,
} as const;
