import { LIMB } from '../../../shared/types';
import { NINJA_TRUNK } from './ninja';
import { COVER, PART, type Region } from './types';
import { CUFF, BICEPS, castLow, cuff } from './arm';
import {
  BRIEFS,
  GUSSET,
  BELT,
  BANDS,
  BAND_SHADES,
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
  BELLY,
  BLADE,
  CHEST,
  COLLAR_GAP,
  GAP,
  belly,
  chestHigh,
  chestLow,
  chestTop,
  pecs,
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
  // The ninja's belt (BELT), in bands (BANDS).
  ...[0, 1, 2].map((k): Region => ({
    part: PART.TRUNK,
    cx: 0,
    y: [BELT.y + BELT.back, BELT.y + BELT.rise + BELT.h],
    a: [-181, 181],
    low: a => beltLow(a) + BELT.h * BANDS[k],
    high: a => beltLow(a) + BELT.h * BANDS[k + 1],
    belt: true,
    crest: BAND_SHADES[k],
    bare: true,
    alone: true,
  })),
  ...NINJA_TRUNK,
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
