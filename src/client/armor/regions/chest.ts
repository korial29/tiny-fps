import { smooth, twin } from './types';
import {
  ARMHOLE_DROP,
  BELLY_H,
  BELLY_W,
  BELLY_Y,
  CHEST_TOP,
  CUP_OVER,
  CUP_UNDER,
  CUP_W,
  CUP_X,
  NECK_TURN,
  NECK_V,
  PEC_FADE,
  PEC_RISE,
  PEC_W,
  PEC_X,
} from '../data/regions';

/**
 * The chest plate's pecs (the user, 2026-11-10: fuller toward the bottom, then the round part too
 * low, flattened): a lobe each side of the sternum, high on the chest, rising from the line under
 * the pecs and fading to the collar, the plate flat below; `PEC` metres at most.
 */
export const PEC = 0.011;
export const pecs = (x: number, y: number) =>
  PEC *
  Math.exp(-(((Math.abs(x) - PEC_X) / PEC_W) ** 2)) *
  smooth(PEC_RISE[0], PEC_RISE[1], y) *
  (1 - smooth(PEC_FADE[0], PEC_FADE[1], y));

/**
 * The woman's chest plate (the user, 2026-11-11: a more feminine armour, with the chest; until then
 * one moulded piece with the sternum filled): a cup each side over the bust skin.ts shapes, `CUP`
 * metres out at most, fullest low with a firm line under it, the sternum left hollow between them.
 */
export const CUP = 0.014;
/** The cups' fullest height, 3 mm under the bust's (BUST_Y, skin.ts). */
export const CUP_Y = 1.367;
export const bust = (x: number, y: number) =>
  CUP *
  twin(x, CUP_X, CUP_W) *
  Math.exp(-(((y - CUP_Y) / (y < CUP_Y ? CUP_UNDER : CUP_OVER)) ** 2));

/** The chest plate's top at angle a round the trunk (degrees, 0 the front): the neck's V. */
export const chestTop = (a: number) =>
  CHEST_TOP - NECK_V * Math.cos((a * Math.PI * NECK_TURN) / 180) ** 2;

/**
 * The chest plate's armholes (the user, 2026-11-12: a triangle came through the plate under the
 * armpit; 2026-11-13: small triangles on its sides): the shoulder's skin stands out of the trunk's
 * at the split (1.41 m, skin.ts), and a plate's edge across the two was cut in steps. Its top falls
 * from the neckline's to `low` between the two angles `a`, in one round curve with no corner at
 * either end (the user, 2026-11-17: it fell in two steps, a block and a ledge with walls under the
 * bell), steep enough to be under the split before the shoulder's skin starts (52 degrees). The
 * shoulder's bell (pads.ts) is over what is left bare. The breach that ran across the plate by the
 * armpits (2026-11-13) was the rim of the arm's hole in the trunk's skin: see TURN in cooking().
 */
export const ARMPIT = { a: [36, 66], low: 1.34, round: [50, 64], r: 0.03 };
export const chestHigh = (a: number) => {
  const [top, q, [r0, r1]] = [chestTop(a), Math.abs(a), ARMPIT.round];
  // Its corner with the plate's side (64 degrees) rounded off (the user, 2026-11-17): a quarter
  // circle down to it, met upright.
  const t = Math.min(Math.max((q - r0) / (r1 - r0), 0), 1);
  return (
    top -
    (top - ARMPIT.low) * smooth(ARMPIT.a[0], ARMPIT.a[1], q) ** ARMHOLE_DROP -
    ARMPIT.r * (1 - Math.sqrt(1 - t * t))
  );
};

/** The marine's shoulder blade plates: ovals `at` degrees either side of the spine, `a` degrees and `h` metres half wide and high, their middle at `y`. */
export const BLADE = { at: 32, a: 19, y: 1.458, h: 0.036 };

/** The gap round the collar piece and over the back plate: there is little room up there. */
export const COLLAR_GAP = 0.012;

/** The gap the user asked between the chest plate and the belly's plate. */
export const GAP = 0.02;

/**
 * The belly's plate (the user, 2026-11-13: worked, rounder; 2026-11-14: its shape to fit the chest
 * plate's as puzzle pieces fit): its bottom at the middle, how far it goes round each side
 * (degrees: out to under the chest plate's corners), how much its bottom rises to its corners,
 * rounding them off, and how far it domes at its middle.
 */
export const BELLY = { y: 1.035, a: 60, round: 0.075, dome: 0.007 };
export const belly = (x: number, y: number) =>
  BELLY.dome * Math.max(0, 1 - (x / BELLY_W) ** 2 - ((y - BELLY_Y) / BELLY_H) ** 2);

/**
 * The chest plate's bottom (the user, 2026-11-13: dipped at the middle; 2026-11-14: the belly's
 * plate to lock into it): a tab hangs down the middle to `y`, flat out to the first angle of `tab`
 * and rounding up by `drop` to the second; beside it the bottom rises by `rise` more to the sides.
 * The belly's top follows it GAP under, so the tab sits in a notch of the belly's plate.
 */
export const CHEST = { y: 1.125, drop: 0.04, tab: [11, 22], rise: 0.03 };
export const chestLow = (a: number) => {
  const q = Math.abs(a);
  return (
    CHEST.y +
    CHEST.drop * smooth(CHEST.tab[0], CHEST.tab[1], q) +
    CHEST.rise * smooth(CHEST.tab[1], 60, q)
  );
};

/**
 * The ninja's vest: the bottom of its chest piece at the sides, how far its chevron dips at the
 * middle (and the lames' under it), how far its neckline dips at the middle, its top over the chest
 * on him and on her, the lames' height and the gap between two pieces; how far each lame reaches up
 * under the piece over it across that gap, and how much nearer the skin each lame down is set.
 */
export const VEST = {
  y: 1.278,
  dip: 0.035,
  neck: 0.015,
  top: [1.5, 1.462],
  lame: 0.06,
  gap: 0.012,
  lap: 0.016,
  step: 0.0022,
};
/** How far a piece of the vest dips at the angle a: a chevron, its point down the middle. */
export const chevron = (a: number) => VEST.dip * Math.max(0, 1 - Math.abs(a) / 40);
/**
 * The vest's armholes (the user, 2026-11-13: a crack in the chest piece by the armpit): over the
 * trunk's split (1.41 m) the skin is the shoulder's and goes with the arm, away from the piece under
 * it. Its top is down to `y`, under the split, at the angle `a` on him and on her; from the top over
 * the pec it falls there from the angle `fall` (hers sooner, round over each breast); its outer
 * corner rounds off by `corner` between the angles `round`. His holds its height out to the
 * shoulders, over all of the pecs, under the pads (the user, 2026-11-13: it fell from 22 to 42
 * degrees and left their top bare); the skin there is the chest's and the collarbone's, not yet
 * the arm's.
 */
export const ARMHOLE = {
  a: [60, 42],
  y: 1.398,
  fall: [42, 10],
  corner: 0.04,
  round: [
    [62, 72],
    [46, 60],
  ],
};
/**
 * The top of the vest's chest piece at the angle a (the user, 2026-11-13: smooth the stairs on the
 * pecs, then all in one block): one curve, a shallow neckline, over the chest and down into the
 * armhole, rounding the corner. It was open in a deep V, and came down by a cliff into the armhole,
 * then a shelf, then the side, in steps.
 */
export const vestTop = (a: number, fem: number) => {
  const [q, top] = [Math.abs(a), VEST.top[fem]];
  return (
    top -
    VEST.neck * (1 - smooth(0, 14, q)) -
    (top - ARMHOLE.y) * smooth(ARMHOLE.fall[fem], ARMHOLE.a[fem], q) -
    ARMHOLE.corner * smooth(ARMHOLE.round[fem][0], ARMHOLE.round[fem][1], q) ** 2
  );
};
/**
 * The ninja's back piece (the user, 2026-11-17: one piece as the front's, where plates by halves
 * stood each side of a spine of blocks, with a plate on each flank): its top is at `top` at the
 * spine and rises by `rise` beside it, before it falls (SHIELD).
 */
export const BACK = { top: 1.475, rise: 0.03 };
/** How far round the lames go, from the front and from the back (degrees): they meet at the flank, a seam between them. */
export const FLANK = 88.5;
/** The back piece's shield: the angles off the spine between which its top falls. */
export const SHIELD = [9, 34];
/** The back piece's top at `b` degrees off the spine, before the shield's fall. */
export const bladeTop = (b: number) => BACK.top + BACK.rise * smooth(0, 35, b);
