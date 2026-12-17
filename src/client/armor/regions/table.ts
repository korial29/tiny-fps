import { LIMB } from '../../../shared/types';
import { NOTCH, FLAT } from '../fit';
import { COVER, PART, smooth, type Region } from './types';
import { CUFF, BICEPS, castLow, cuff } from './arm';
import {
  BRIEFS,
  GUSSET,
  BELT,
  BANDS,
  beltLow,
  briefsTop,
  gusset,
  knee,
  legOpening,
  opening,
  plates,
  seat,
} from './legs';
import {
  BACK,
  BELLY,
  BLADE,
  CHEST,
  COLLAR_GAP,
  FLANK,
  GAP,
  SHIELD,
  VEST,
  belly,
  bladeTop,
  chestHigh,
  chestLow,
  chestTop,
  chevron,
  pecs,
  vestTop,
} from './chest';

/** How far the plates stand off the skin: their thickness. */
export const OFF = 0.012;

export const REGIONS: Region[] = [
  // The chest plate, from under the ribs to the collar, cut round the neck; its bottom dips to the
  // middle (the user, 2026-11-13, on a picture of a trooper's armour).
  {
    part: PART.TRUNK,
    cover: COVER.CHEST,
    cx: 0,
    y: [CHEST.y, 1.5],
    a: [-64, 64],
    high: chestHigh,
    low: chestLow,
    swell: pecs,
    mould: true,
  },
  // The belly's plate, one piece (2026-11-13), GAP under the chest's along its bottom, notched
  // round its tab; rounded (BELLY).
  {
    part: PART.TRUNK,
    cover: COVER.CHEST,
    cx: 0,
    y: [BELLY.y, CHEST.y + CHEST.drop + CHEST.rise],
    a: [-BELLY.a, BELLY.a],
    high: a => chestLow(a) - GAP,
    low: a => BELLY.y + BELLY.round * (Math.abs(a) / BELLY.a) ** 3,
    swell: belly,
  },
  // The front of each thigh down to GAP over the knee pad, the knees, the outer side of each forearm.
  { cover: COVER.LEGS, part: PART.LEG, cx: 0.1, y: [0.585, 0.94], a: [-62, 78], high: plates },
  // The ninja's shin guards (the user, 2026-11-13), from under the knee to the boot.
  { part: PART.LEG, cx: 0.1, y: [0.17, 0.44], a: [-62, 62], alone: true, cover: COVER.LEGS },
  // The knees: round (the user, 2026-11-10), domed; smaller on the leaner knee (2026-11-19).
  {
    part: PART.LEG,
    cover: COVER.LEGS,
    cx: 0.1,
    y: [0.46, 0.57],
    a: [-60, 60],
    round: [47, 0.512, 0.043],
    swell: knee,
  },
  // The forearms, down to the gloves (the user, 2026-11-10), all round the arm (2026-11-12).
  {
    part: PART.ARM,
    cover: COVER.ARMS,
    cx: 0.222,
    y: [CUFF.wrist, CUFF.y + CUFF.rise],
    a: [-181, 181],
    high: cuff,
    low: a => castLow(a),
    cast: true,
  },
  // The user, 2026-11-10: a small plate on the biceps, under the shoulder plate; one on the back of
  // each thigh; and the shorts cut as briefs: round the hips under the belt, on each thigh the leg's
  // opening rising from the crotch to the hip and lower behind, never between the thighs; a cup at
  // the crotch (crotch()).
  // The biceps' goes all round the arm too (the user, 2026-11-12).
  {
    part: PART.ARM,
    cover: COVER.ARMS,
    cx: 0.207,
    y: [BICEPS.y[0] - BICEPS.cut, BICEPS.y[1] + BICEPS.cut],
    a: [-181, 181],
    // Higher on the outside, under the shoulder's bell, than in the armpit; lower behind, toward
    // the elbow's point, than in its crook.
    high: a => BICEPS.y[1] + BICEPS.cut * Math.sin((a * Math.PI) / 180),
    low: a => BICEPS.y[0] + BICEPS.cut * Math.cos((a * Math.PI) / 180),
    off: BICEPS.off,
  },
  {
    cover: COVER.LEGS,
    part: PART.LEG,
    cx: 0.1,
    y: [0.6, 0.94],
    a: [-58, 58],
    face: 180,
    high: plates,
  },
  {
    part: PART.TRUNK,
    cover: COVER.LEGS,
    cx: 0,
    y: [0.925, BRIEFS.hip],
    a: [-181, 181],
    low: opening,
    high: briefsTop,
    swell: seat,
  },
  // The user, 2026-11-10: a piece over the collarbones up to the neck, following the chest plate's
  // V a little over it, out to the shoulder plates; and one on each shoulder blade, over the back's,
  // a groove down the spine between them.
  {
    part: PART.TRUNK,
    cover: COVER.CHEST,
    cx: 0,
    y: [1.47, 1.528],
    a: [-78, 78],
    low: a => chestTop(a) + COLLAR_GAP,
  },
  // Smaller and oval (the user, 2026-11-14: they spanned the back's top from the spine out).
  ...[-1, 1].map((k): Region => ({
    part: PART.TRUNK,
    cover: COVER.CHEST,
    cx: 0,
    y: [BLADE.y - BLADE.h, BLADE.y + BLADE.h],
    a: [-BLADE.a, BLADE.a],
    face: 180 + k * BLADE.at,
    round: [BLADE.a, BLADE.y, BLADE.h],
  })),
  // The shoulders have a bell each (pads.ts), hers slimmer.
  // The back (the user, 2026-11-10, for Highline, where no pack covers it): a plate between the
  // shoulder blades and one on the small of the back, GAP apart.
  { cover: COVER.CHEST, part: PART.TRUNK, cx: 0, y: [1.2, 1.4], a: [-58, 58], face: 180 },
  { cover: COVER.CHEST, part: PART.TRUNK, cx: 0, y: [1.035, 1.2 - GAP], a: [-52, 52], face: 180 },
  // The thigh plates go on up the hips' sides, under the briefs' strap (the user): the
  // same two plates on the trunk's skin, cut at the same angles round the leg, so the edges of each
  // run on across the border (one piece spanning both left a tab over the stripe between them).
  {
    cover: COVER.LEGS,
    part: PART.TRUNK,
    cx: 0.1,
    y: [0.92, 0.975],
    a: [-62, 78],
    high: plates,
    legs: true,
  },
  {
    part: PART.TRUNK,
    cover: COVER.LEGS,
    cx: 0.1,
    y: [0.92, 0.975],
    a: [-58, 58],
    face: 180,
    high: plates,
    legs: true,
  },
  {
    cover: COVER.LEGS,
    part: PART.LEG,
    cx: 0.1,
    y: [0.845, 0.935],
    a: [-181, 181],
    low: legOpening,
    swell: seat,
  },
  // The gusset under them (GUSSET): on the trunk, up under the briefs' strap over the hip, and
  // round the top of each thigh.
  {
    part: PART.TRUNK,
    cover: COVER.LEGS,
    cx: 0,
    y: [0.8, BRIEFS.hip],
    a: [-181, 181],
    high: (a, c) => opening(a, c) + GUSSET.tuck,
    thin: true,
  },
  {
    cover: COVER.LEGS,
    part: PART.LEG,
    cx: 0.1,
    y: [0.74, 0.94],
    a: [-181, 181],
    low: gusset,
    thin: true,
  },
  // The ninja's sash (BELT), in bands (BANDS).
  ...[0, 1, 2].map((k): Region => ({
    part: PART.TRUNK,
    cx: 0,
    y: [BELT.y + BELT.back, BELT.y + BELT.rise + BELT.h],
    a: [-181, 181],
    low: a => beltLow(a) + BELT.h * BANDS[k],
    high: a => beltLow(a) + BELT.h * BANDS[k + 1],
    belt: true,
    alone: true,
  })),
  // The ninja's vest (the user, 2026-11-13, on his picture of a ninja's armour): a chest piece up to
  // the neck in one block, its bottom a chevron; three lames down the belly nested under it, round
  // to the flanks; the same on his back (below); and a bracer on each forearm. His shoulder pads and
  // his collar are pieces of their own (pads.ts).
  ...[0, 1].map((fem): Region => ({
    part: PART.TRUNK,
    cx: 0,
    y: [VEST.y - VEST.dip, VEST.top[fem]],
    a: fem ? [-60, 60] : [-74, 74],
    // Cut open down the sternum from the middle of its top (the user, 2026-11-18: a hole there, a
    // nice shape): a blade's point, its sides hollow, the suit showing in it.
    high: a => vestTop(a, fem) - NOTCH.deep * Math.max(0, 1 - Math.abs(a) / NOTCH.a) ** NOTCH.curve,
    low: a => VEST.y - chevron(a),
    // Flatter than the marine's (the user, 2026-11-18: reduce the armour's pecs).
    swell: (x, y) => pecs(x, y) * FLAT,
    mould: true,
    alone: true,
    cover: COVER.CHEST,
    rim: [0, 1, 2, 3],
    rivets: true,
    fem: !!fem,
    man: !fem,
  })),
  ...[0, 1, 2].map((k): Region => {
    const top = VEST.y - VEST.gap - k * (VEST.lame + VEST.gap);
    return {
      part: PART.TRUNK,
      cx: 0,
      y: [top - VEST.lame - VEST.dip, top + VEST.lap],
      // Round to the flank (the user, 2026-11-17: the front and the back as one on the sides): they
      // stopped 46 degrees round, the back's too, with two plates of other heights between them.
      a: [-FLANK, FLANK],
      // Up under the piece over it (the user, 2026-12-06: proper overlapping steps), set in under it.
      high: a => top + VEST.lap - chevron(a),
      low: a => top - VEST.lame - chevron(a),
      off: OFF - (k + 1) * VEST.step,
      alone: true,
      cover: COVER.CHEST,
      rim: [0],
    };
  }),
  // His back as his front (the user, 2026-11-17: it was plates by halves each side of a spine of
  // blocks, not of a piece with the rest): a piece across the shoulder blades in one block, its top
  // BACK's, its bottom the chest piece's chevron, its point down the spine; and the belly's three
  // lames under it, across the small of the back.
  {
    part: PART.TRUNK,
    cx: 0,
    y: [VEST.y - VEST.dip, BACK.top + BACK.rise],
    a: [-46, 46],
    face: 180,
    // Lighter (the user, 2026-11-17: clear the shoulder blades): a shield over the spine, its top
    // falling from SHIELD[0] degrees off it to a low band at SHIELD[1], the blades left bare.
    high: a => {
      const b = 180 - Math.abs(a);
      return bladeTop(b) - (bladeTop(b) - VEST.y - 0.02) * smooth(SHIELD[0], SHIELD[1], b);
    },
    low: a => VEST.y - chevron(180 - Math.abs(a)),
    mould: true,
    alone: true,
    cover: COVER.CHEST,
    rim: [0, 1, 2, 3],
    rivets: true,
    spine: true,
  },
  ...[0, 1, 2].map((k): Region => {
    const top = VEST.y - VEST.gap - k * (VEST.lame + VEST.gap);
    return {
      part: PART.TRUNK,
      cx: 0,
      y: [top - VEST.lame - VEST.dip, top + VEST.lap],
      a: [-FLANK, FLANK],
      face: 180,
      high: a => top + VEST.lap - chevron(180 - Math.abs(a)),
      low: a => top - VEST.lame - chevron(180 - Math.abs(a)),
      off: OFF - (k + 1) * VEST.step,
      alone: true,
      cover: COVER.CHEST,
      rim: [0],
    };
  }),
  // No bracers cut from his forearms: his forearm guards are pieces of their own (ninja/kote.ts).
];

/** The astronaut's white, a shade under full: in the moon's sun the plates burnt out to flat white (the user, 2026-11-13). */
export const WHITE = [0.85, 0.86, 0.88];
/** The plates' edges seen side on: their thickness. */
export const WALL = [0.7, 0.71, 0.74];

export const partOf = (l: number) =>
  l == LIMB.NONE
    ? PART.TRUNK
    : l == LIMB.ARM_L || l == LIMB.ARM_R
      ? PART.ARM
      : l == LIMB.LEG_L || l == LIMB.LEG_R
        ? PART.LEG
        : -1;
