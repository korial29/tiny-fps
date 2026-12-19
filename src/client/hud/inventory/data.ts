// The character screen's armour inventory (the user, 2026-12-19): a Diablo-style paper doll round
// the 3D figure of a ranked room (conquest), one framed slot per piece of ARMOR_STEPS
// (shared/rank/data.ts) with a pixel-art icon of that class's own piece. The tuned numbers: the
// icons' grids and palettes, where each slot stands on the body, and the slots' look.
import type { ArmorPiece } from '../../../shared/rank/data';

/** The classes that wear armour, by their key in UNLOCKS (profile/class.ts classKey()); the xenomorph wears none. */
export type Wearer = 'marine' | 'ninja' | 'hunter';

/**
 * An icon's side, in its own pixels (the user, 2026-12-19: 32, for the detail of an RPG inventory); drawn
 * with a dark outline pixel all round. A grid is ICON wide and at most ICON high (no blank rows
 * kept): it is drawn centred upright, and shown at a whole multiple of its size.
 */
export const ICON = 32;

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
  marine: {
    r: ['#a82a36', true],
    g: ['#5f646b', true],
    k: ['#1d2024', false],
    p: ['#4a4334', false],
    b: ['#2b2d30', false],
    e: ['#8e949c', true],
  },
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
    b: ['#5a3a22', false],
  },
};

/**
 * Each class's pieces as it wears them (armor/rank/), ICON wide and at most ICON high, one
 * character a pixel: a material's letter (MATERIALS), shaded by draw.ts; its capital, the material's
 * shadow (a seam, a groove, a lame's underside); '*', a specular glint; '.', empty.
 */
export const ICONS: Record<Wearer, Record<ArmorPiece, string[]>> = {
  marine: {
    /** The combat helmet in 3/4 (helmet.ts, guard.ts): the glossy red dome with chipped paint and a scratch, the grey band with its vent slits and the squared brim over the brow, the riveted ear guard with its round grilled cup, the padded liner in the face opening, the cheek frame down to the chin cup. */
    helmet: [
      '.............rrrrrrr............',
      '...........*rrrrrrrrrr..........',
      '.........r*rrrrrrrrrRrrr........',
      '........r*rrrrrrrrrrrRrrr.......',
      '.......rreerrrrrrrrrrrRRrr......',
      '.......rrrrrrrrrrrrrrrrrRr......',
      '......rrrrrrrrrrrrrrrrrrrrr.....',
      '.....rrrrrrrrrrrrrrrrrerrrrr....',
      '.....rrrrrrrrrrrrrrrrrrrrrrr....',
      '.....rrrrrrrrrrrrrrrrrrrrrrr....',
      '....rrrrrrrrrerrrrrrrrrrrerrr...',
      '....rrrrrrrrrrrrrrrrrrrrrrrrr...',
      '....rrrrrrrrrrrrrrrrrrrrrrrrr...',
      '....RRRRRRRRRRRRRRRRRRRRRRRRRR..',
      '..gggggggggggggggggggggggggggg..',
      '.ggggg*gggggggggggkKkKkKkKkkgg..',
      '.ggggggGggggggggggggggggggg*gg..',
      '.GGGGGGGGGGGggggggggggggggggGg..',
      '...........Ggggggggggggggggggg..',
      '...ppppppppp.GGGGGGGeeGGGGGGGG..',
      '...ppppppppp.gggggeeeeeeggggg...',
      '....ppp......gggggeKkKkeggggg...',
      '....ppp......ggggeekKkKeegggg...',
      '.............ggggeeKkKkeegggg...',
      '.............gggggekKkKeggggg...',
      '.............gggggeeeeeeggggg...',
      '...........gggggggggeegggggg....',
      '...ggggggggg...gggggggggggg.....',
      '...ggggggg......gggggggggg......',
      '...GGGGGG.......................',
    ],
    /** The chest plate (armor/rank/): the red cuirass with its centre seam and pectoral edges, the grey collar ring round the neck, the black webbing straps over the shoulders with their buckles, riveted, chipped; the ab plates on the black suit below. */
    chest: [
      '.....bbbb.....kkkk.....bbbb.....',
      '.....bbbb...kkkkkkkk...bbbb.....',
      '.....bbbb...kkkkkkkk...bbbb.....',
      '.....bbbb..gggggggggg..bbbb.....',
      '.....bbbbrrrggggggggrrrbbbb.....',
      '.....ggggrrrrggggggrrrrgggg.....',
      '.....gGGgrrrrGGGGGGGrrrgGGg.r...',
      '.....gggg*rrrrrRRrrrrrrgggg.r...',
      '.....bb*errrrrrRRrrrrrrbbbb.rr..',
      '..rrrb*bbrrrrrrRRrrRrrrebbbrrr..',
      '..rrrrrrrrrrrrrRRrrrRRrrrrrrrr..',
      '..rrr*grrrrrrrrRRrrrrrRrrr*grr..',
      '..rrRgGrrrrrrrrRRrrrrrrrrrgGR...',
      '...rrrRRrrrrrrrRRrrrrrrrrRRrr...',
      '...rrrrrRRRrrrrRRrrrrrRRRrrrr...',
      '...rrrrrrrrRRrrRRrrrRRrrrrrer...',
      '...rrrrrrrrrrrrRRrrrrrrrrrrr....',
      '....rrrrrrr*grrRRrrr*grrrrr.....',
      '.....rrrrrrgGrrRRrrrgGrrrr......',
      '................................',
      '.....kkkkkkkkkkkkkkkkkkkkkkk....',
      '......rrrrrrrrrrkrrrrrrrrrr.....',
      '......rrrrerrrrrkrrrrrrrrrr.....',
      '......kkkkkkkkkkkkkkkkkkkkk.....',
      '.......rrrrrrrrrkrrrrrrrrr......',
      '.......rrrrrrrrrkrrrrrrrrr......',
      '.......kkkkkkkkkkkkkkkkkkk......',
      '........rrrrrrrrkrrrrrrrr.......',
      '........rrrrrrrrkrrrrrrrr.......',
      '........kkkkkkkkkkkkkkkkk.......',
    ],
    /** A pauldron in 3/4 (armor/rank/): the domed cap with its grey trim, three lames fanning down the arm, each under the one above, riveted and chipped; the padded lining at their inner ends, the strap and buckle to the chest. */
    shoulders: [
      'bb.......gggrrrrrg..............',
      '.bggg...ggrrrrrrrgg.............',
      '..gkg..grrrrrrrrrgg.............',
      '..gggbbrrrrrrrrrrrg.............',
      '.....rbbrrrrrrrrrrg.............',
      '....rrrrr**rrrrrrrgrrR..........',
      '...rrrrrr*errrrrrrgr*grr*gR.....',
      '...rrrrrrrrrrrrrrgergGrrgGR..*g.',
      '..rrrrrrrrRRrrrrrggrrRrrrRRrrgG.',
      '..rrrrrrrrrrRRrrrgrrRRrrrRrrrrR.',
      '.rrrrrrrrrrrrrrrggrrRrrrrRrrrrR.',
      '.rrrrrrrrrrrrrrrgrrRRrrrRRrrrRR.',
      '.rrrrrrerrrrrrrgrrrRrrrrRrrrrR..',
      'rrrrrrrrrrrrrrggrrRRrrrRRrrrRR..',
      'rrrrrrrrrrrrggg*gRRrrrrRrrrrR...',
      'rrrrrrrrrrrggrrgGRrrrrRRrrrRR...',
      'rrrrrrrrgggrrrrRRrrrrRRrrrre....',
      'gggggggggrrrrRRrrrr*gRrrrrRR....',
      '..pPprrr*grRRRrrrrrgGrrrrRR.....',
      '.pPpprrrgGRRrrrrrrRRrr*gRR......',
      '.PppPRRRRrrrrrreRRRrrrgGR.......',
      '...PppPrrrrrrrrRRrrrrrRR........',
      '...ppPprr*grRRRrrrrrrRR.........',
      '...pPppPRgGRRrrrrrrrRR..........',
      '...PppPpRPrrrrrrrrRR............',
      '.....PppPpprrrrrRR..............',
      '.....ppPpp*grRRR................',
      '.....pPppPgGRR..................',
      '.....PppPp......................',
    ],
  },
  ninja: {
    /** The hachigane (hachigane.ts): the cloth band round the head, its far side a dark arc, folds on its near side; the curved steel brow plate, riveted, a dent, the mon hammered in; the knot and two tails behind. */
    helmet: [
      '..........CCCCCCCCCC............',
      '......CCCCCCCCCCCCCCCCCC........',
      '...CCCCCCC..........CCCCCCC.....',
      '.CCCCC..................CCCCC...',
      '.CC........................cccc.',
      '.c........................cCcccc',
      '.ccc....ss..........ssss..ccCccc',
      '.cCccccssssssssssssssssscccccCcc',
      '.cCcccCs*ss*ssssssssss*sccccccCc',
      '.ccCccCssS*ssSSSSSsSsssScccccccC',
      '.ccCcccsssssSSssssSsSsssccccCccc',
      '.CcccccssssSSssSssSSsSssccccCccC',
      '..CCcccssssSssSSSssSssssccccCccC',
      '....CCCs*ssSSssSssSSss*sCCcCcccC',
      '.......ssSssSssssSSssssS..cCcccC',
      '.......SsssssSSSSSsssss..ccC.ccC',
      '........SSssssssssssSSS..ccC.ccC',
      '..........SSSSSSSSSS.....ccC..cC',
      '.........................cCc..cC',
      '.........................cCc..cC',
      '........................ccC...cC',
      '........................ccC...cC',
      '........................ccC...cC',
      '........................cCc...cC',
      '.......................ccC....c.',
      '.......................ccC......',
    ],
    /** The mail vest (armor/rank/): the steel scales in staggered rows, the black V collar stitched, the gold mon, the red lacing down the sides, the leather belt with its stitching, knot and tails. */
    chest: [
      '.........kkkk......kkkk.........',
      '........mmkKk......kkKMm........',
      '.....mMmmmkKkk....kkkKMmmmM.....',
      '....MmmmMmmkKk....kkKmmmMmmm....',
      '....MmmmMmmkKk....kkKmmmMmmm....',
      '...mmmMmmmMmkKk...kKmyymmmMmm...',
      '...rmmMmmmMmkKk..kkKyyyymmMmmr..',
      '..mmMmmmMmmmkKk..kkyy*YyymmmMm..',
      '..mmMmmmMmmmMkKk.kKyyYYyymmmMm..',
      '..MrmmMmmmMmmkKk.kKmyyyymmMmmr..',
      '..MmmmMmmmMmmmkKkKMmmyymmmMmmm..',
      '..mmMmmmMmmmMmkKkKmmMmmmMmmmMm..',
      '..mrMmmmMmmmMmmkkmmmMmmmMmmmMr..',
      '..MmmmMmmmMmmmMkkmMmmmMmmmMmmm..',
      '...mmmMmmmMmmmMmmmMmmmMmmmMmm...',
      '...rMmmmMmmmMmmmMmmmMmmmMmmmMr..',
      '...mMmmmMmmmMmmmMmmmMmmmMmmmM...',
      '...mmmMmmmMmmmMmmmMmmmMmmmMmm...',
      '...rmmMmmmMmmmMmmmMmmmMmmmMmmr..',
      '...mMmmmMmmmMmmmMmmmMmmmMmmmM...',
      '...mlllllllllllllllllllllllll...',
      '...mlLllLllLllllllllLllLllLll...',
      '...mllllllllllllLllllllllllll...',
      '....LLLLLLLLLLllllLLLLLLLLLLL...',
      '....MmmmMmmmMmmllllmMmmmMmmm....',
      '....mmMmmmMmmmMllllmmmMmmmMm....',
      '....mmMmmmMmmmllmmllmmMmmmMm....',
      '....MmmmMmmmMmllMmllMmmmMmm.....',
      '.....mmmMmmmMllmMmmllmmmMmm.....',
      '.....mMmmmMmmllmmmMllmMmmmM.....',
    ],
    /** The sode (armor/rank/): the stitched leather top, six steel lames each overlapping the next, the red cords laced down through them, the tassel at the corner. */
    shoulders: [
      '...llllllllllllllllllllll.......',
      '...llLlLlLlLlLlLlLlLlLlLl.......',
      '....llllllllllllllllllllll......',
      '................................',
      '...ssssrsssssrsssssrsssssr......',
      '...sssrrrsssrrrsssrrrsssrrr.....',
      '...ssssrsssssrsssssrsssssrs.....',
      '...SSSSRSSSSSRSSSSSRSSSSSRSS....',
      '...ssssrsssssrsssssrsssssr......',
      '...sssrrrsssrrrsssrrrsssrrr.....',
      '...ssssrssSssrsssssrsssssrs.....',
      '...SSSSRSSSSSRSSSSSRSSSSSRSS....',
      '....ssssrssssSrsssssrsssssr.....',
      '....sssrrrsssrrrsssrrrsssrrr....',
      '....ssssrsssssrsssssrsssssrs....',
      '....SSSSRSSSSSRSSSSSRSSSSSRSS...',
      '....ssssrsssssrsssssrsssssr.....',
      '....sssrrrsssrrrsssrrrsssrrr....',
      '....ssssrsssssrsssssrsssssrs....',
      '....SSSSRSSSSSRSSSSSRSSSSSRSS...',
      '.....ssssrsssssrsssssrsssssr....',
      '.....sssrrrsssrrrsssrrrsssrrr...',
      '.....ssssrsssssrsssssrsssssrs...',
      '.....SSSSRSSSSSRSSSSSRSSSSSRSS..',
      '.....ssssrsssssrsssssrsssssrrr..',
      '.....sssrrrsssrrrsssrrrsssrrrr..',
      '.....ssssrsssssrsssssrsssssrrr..',
      '.....SSSSRSSSSSRSSSSSRSSSSSRrr..',
      '............................rr..',
      '............................rR..',
    ],
  },
  hunter: {
    /** The bio-mask (armor/rank/): the chrome shell with its notched crest and engraved ridges, the angled black lenses, the grilled mandible, the cheek tubes, the rangefinder pod's three orange dots. */
    helmet: [
      '...........ssssssssss...........',
      '.........ssssSssssSssss.........',
      '.......sss*ssSsSssSsSssss.......',
      '......sss*sssSssssSssSssss......',
      '.....ssssssssSssssSsssSssss.....',
      '.kkkkksssssssSsSssSssssSsss.....',
      '.kokokSssssssSssssSssssssSss....',
      '.kkkkksSsssssSssssSsssssSsss....',
      '.kkokksSsssssSsSssSsssssSssss...',
      '.kkkkkssSssssSssssSssssSsssss...',
      '...sSssssSsssSssssSsssSssssSs...',
      '...ssSsssSsssSsSssSsssSsssSss...',
      '...sssSsssSssSssssSssSsssSsss...',
      '...ssssSsssssSssssSsssssSssss...',
      '....skssSssssSssssSssssSkkss....',
      '....skk*ksssssssssssskk*kkss....',
      '....skkkkkkksssssskkkkkkkkss....',
      '.....sskkkkkkkssskkkkkkksss.....',
      '.....sssssskkssssskksssssss.....',
      '.....kkssssssssssssssssssskk....',
      '.....kkssSSSSSSSSSSSSSSssskk....',
      '....kksssskskskskskskskssskk....',
      '....kkssssksksksksksksksss.kk...',
      '....kkssssksksksksksksksss.kk...',
      '....kksssskskskskskskskss..kk...',
      '....kk.sssksksksksksksks....kk..',
      '...kk...ssksksksksksksk.....kk..',
      '...kk....sSSSSSSSSSSSS......kk..',
      '..........sssssssssss...........',
    ],
    /** The rib guard (armor/rank/): the steel ribs bowed round a notched sternum, over the net mesh, the leather straps bolted at the top. */
    chest: [
      '......bbbb............bbbb......',
      '......bbbb............bbbb......',
      '......bbbb............bbbb......',
      '....mMbbbbmMmMmMmMmMmMbbbbmM....',
      '....Mmb*sbmmMmssssmmMmb*sbmm....',
      '...MmMbsSbmMmMssssmMmMbsSbmMm...',
      '...mmmbbbbMmmmsSssMmmmbbbbMmm...',
      '...MmMssss*ssssSsssss*ssssmMm...',
      '..mssssss*sssssSsssssssssssssm..',
      '.sssssSSSSSSSSsSssSSSSSSSSsssss.',
      '.ssSSSMmmmMmmmsSssMmmmMmmmSSSss.',
      '.SSMmMsssssssssSssssssssssmMmSS.',
      '..mssssssssssssSsssssssssssssm..',
      '.sssssSSSSSSSSsSssSSSSSSSSsssss.',
      '.ssSSSMmmmMmmmsSssMmmmMmmmSSSss.',
      '.SSMmMmssssssssSsssssssssMmMmSS.',
      '...msssssssssssSssssssssssssM...',
      '..sssssSSSSSSSsSssSSSSSSSsssss..',
      '..ssSSSmmmMmmmsSssMmmmMmmSSSss..',
      '..SSmMmMsssssssSssssssssmMmMSS..',
      '...mMssssssssssSsssssssssssmM...',
      '...MssssSSSSSSsSssSSSSSSssssm...',
      '....sSSSmmMmmmsSssMmmmMmSSSs....',
      '....SMmMmssssssSsssssssMmMmS....',
      '....MmmmssssssssssssssssMmmm....',
      '....mMmssSSSSSssssSSSSSssMmM....',
      '.......sS..............Ss.......',
      '.......S................S.......',
    ],
    /** The shoulder shell in 3/4 (armor/rank/): one big chrome shell with engraved ridges and claw scratches, two lames fanning down the arm, the mesh lining at their inner ends, the leather strap and its bolt. */
    shoulders: [
      'bb.....ssssssssssSsssss.......S.',
      '.b*s...sssssSssssSsssss.S.....S.',
      '..sSbbssssssSsssssSssssssSS.....',
      '.....bbsssssSSssssSssssssSSSssSS',
      '.....ssssssssSssssSssssssSSSssSS',
      '....ssss**sssSssssSssssssSSSsssS',
      '...sssss*sssSSssssSsssssssSSssSS',
      '..ssssssssssSsssssSsssss*sSsssSS',
      '..ssssssssssSssssSsssssssSSssssS',
      '.ssssssssssSssskskssssssSsSsssSS',
      'ssssssssssSssksskSksssssSSSssSsS',
      'ssssssssSSsssskSSkkssssSsSsssSSS',
      'ssSSSSSSSssssssksksksssSsSssssS.',
      'ssssssssssssssSkssksksSsSsssSsS.',
      'sssssssssssssSssksskssSSSsssSSS.',
      'sssssssssssSSssssksssSsSsssssS..',
      'ssssssssSSSsssssssssSsSSsssSSS..',
      'sSSSSSSSssssssssss*ssSSsssSSS...',
      'sssssssssssssssssssSSSsssSsS....',
      'sssssssssssssssssSsSSsssSsS.....',
      'sssssssssssssssSSSSssssSsSS.....',
      'sssssssssssssSSsSSssssSsSS......',
      'mmsssssss*sSssSSssssSssSS.......',
      'mMSSsSSSssSSSSsssssSsSS.........',
      'MmSSSSSSSSSsssssssSsSS..........',
      'mmMmsssssssssssSSsSS............',
      'mMmmMsssssssSSssSSS.............',
      'MmmMmssSSsSssSSSS...............',
      'mmSSmSsssSSSSS..................',
      'mMmmMSSSSS......................',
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
