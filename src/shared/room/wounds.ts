// The limits a mode puts on what a hit takes (Room.wounds): the tactics' alone, whose fighters no
// weapon kills in one hit (the user, 2026-12-24; tactics/data.ts WOUNDS). Without them, every other
// mode's, each weapon's own number.
import { HARPOON, HARPOON_HP } from '../constants/guns';
import { ARROW, arrowKind, hpOf } from '../ninja/constants';
import { FRAG } from '../protocol/text';
import type { Player } from './shared';

export interface Wounds {
  /** What an arrow takes, by its draw, and a harpoon. */
  arrow: readonly number[];
  harpoon: number;
  /** What one hit from an enemy takes at most, the head's and a double damage counted. */
  most: number;
}

/** What a hit of the arrow, the ninja's thrown weapon or the harpoon `power` takes. */
export const pierceHp = (power: number, wounds?: Wounds): number =>
  power === HARPOON
    ? (wounds?.harpoon ?? HARPOON_HP)
    : wounds && arrowKind(power)
      ? wounds.arrow[power - ARROW]
      : hpOf(power);

/**
 * The most a hit of `by` made `how` (FRAG) takes from `foe`: no limit on what is no enemy's weapon
 * (a fall, his own blast, being run over, his vehicle blown up, a glory kill).
 */
export const mostOf = (
  wounds: Wounds | undefined,
  foe: Player,
  by: Player | undefined,
  how: number,
): number =>
  wounds && by && by.info.team !== foe.info.team && how !== FRAG.VEHICLE && how !== FRAG.GLORY
    ? wounds.most
    : Infinity;
