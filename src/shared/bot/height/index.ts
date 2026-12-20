// The high-ground bonus (height/data.ts): what an ordered bot's height over its enemy lends its
// aim and its reach. Pure, no DOM, no Node API.
import type { Order } from '../order';
import { HIGH_GROUND, HIGH_RANGE, HIGH_SPREAD } from './data';

/** No bonus: factors of 1, which leave every product exactly as it was. */
const NONE = { spread: 1, range: 1 } as const;
const HIGH = { spread: HIGH_SPREAD, range: HIGH_RANGE } as const;

/** Whether a fighter whose feet stand at `y` holds the high ground over an enemy's at `foeY`. */
export const above = (y: number, foeY: number): boolean => y - foeY >= HIGH_GROUND;

/**
 * The factors on a bot's aim wander and its range against an enemy at `foeY`, its feet at `y`:
 * HIGH_SPREAD and HIGH_RANGE when its order lends the bonus (`high`) and it stands HIGH_GROUND or
 * more over him, else 1 and 1.
 */
export const edgeOf = (
  o: Order | undefined,
  y: number,
  foeY: number,
): { spread: number; range: number } => (o?.high && above(y, foeY) ? HIGH : NONE);
