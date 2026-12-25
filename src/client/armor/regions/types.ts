import type { Corner } from '../types';
import { bell } from '../../shape/bell';
import { ease, span } from '../../shape/ease';

/** Why a plate applies to a triangle: the trunk, an arm or a leg (both sides). */
export const PART = { TRUNK: 0, ARM: 1, LEG: 2 } as const;

/**
 * The marine's plates by the piece of armour they come with in a ranked room (the user,
 * 2026-12-17: the armour comes with the rank, rank/data.ts ARMOR_STEPS), bits: the trunk's and the
 * legs' with the chest plate, the arms' with the shoulder pads, the head's with the helmet (the
 * Hunter's mask, rank/data.ts HUNTER_COVER). ALL is the whole suit, as every other room has it.
 */
export const COVER = { CHEST: 1, ARMS: 2, LEGS: 4, HEAD: 8, ALL: 15 } as const;

/**
 * A plate's region on the body at rest (metres, -z the front, +x the right): the part it is on,
 * the heights it spans, and the angles round
 * the part it spans (degrees from the front, + outward on a limb, toward +x on the trunk), round
 * the part's middle line at `cx` across (mirrored on the left).
 */
export interface Region {
  part: number;
  cx: number;
  y: [number, number];
  a: [number, number];
  /** How much further out the plate swells at the rest point (x, y): the chest plate's pecs. */
  swell?: (x: number, y: number, z: number) => number;
  /** Where its angles are measured from, degrees (0 the front): 180 for a plate on the back. */
  face?: number;
  /** Its bottom and top at each angle (degrees from the front, + outward) or rest point, when not level: a leg's opening. */
  low?: (a: number, c: Corner) => number;
  high?: (a: number, c: Corner) => number;
  /** Only on the woman's skin. */
  fem?: boolean;
  /** Only on the man's. */
  man?: boolean;
  /** A round plate: its outline an ellipse in (angle, height), [half the angle, middle height, half height]. */
  round?: [number, number, number];
  /** Cast: the forearm's straight plate rather than the skin's shape (casting()). */
  cast?: boolean;
  /** Moulded: a smooth shell round the trunk rather than the skin's facets (moulding()). */
  mould?: boolean;
  /**
   * The ninja's own armour (the user, 2026-11-13), worn by him alone; he wears no other plate. In his
   * shoulder pads' near black (PAD), not his team's colour (the user, 2026-11-28).
   */
  alone?: boolean;
  /** The piece it comes with (COVER): worn only when that bit is in the wearer's; none, always. */
  cover?: number;
  /** How far it stands off the skin, when not OFF. */
  off?: number;
  /** On the trunk, its angles are measured round the leg of that side, as a leg's plate's. */
  legs?: boolean;
  /** No plate: the suit's dark ribbed cloth, a hair off the skin, with no wall (the gusset). */
  thin?: boolean;
  /** The limits (indices: bottom, top, sides) along which the ninja's plate has a rolled steel rim (rim.ts). */
  rim?: number[];
  /** Rivets inside its rim, at its corners and along its top and bottom (rim.ts). */
  rivets?: boolean;
  /** A ridge down its middle at the spine (rim.ts): the ninja's back plate. */
  spine?: boolean;
  /** No plate: the ninja's belt off the skin (beltOff()), with no wall. */
  belt?: boolean;
  /** Of the belt, a band's colour as a share of the belt's: its rolled edges. */
  crest?: number;
  /** Worn with no armour too, on every map and from rank 1: the ninja's clothes (the belt is one). */
  bare?: boolean;
  /**
   * The ninja's piece in its own stuff, matte, not his plates' near black: its colour, its rolled
   * rim's (a share of the colour's), whether it takes his player's colour in deathmatch, and its
   * layer when it is not matte (a steel's).
   */
  stuff?: { rgb: number[]; crest?: number; paint?: boolean; sheen?: number };
}

/** 0 below a, 1 above b, eased between (the kit's ease() over span()). */
export const smooth = (a: number, b: number, x: number) => ease(span(x, a, b));

/** A bell either side of the middle line, `c` out, `w` wide: no crease down the middle, as |x| would make. */
export const twin = (x: number, c: number, w: number) => bell(x - c, w) + bell(x + c, w);
