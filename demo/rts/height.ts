// The high ground a squad holds (lot 4, 2026-12-20): its ordered fighters stand HIGH_GROUND metres
// or more over the enemy each fights for the bonus (src/shared/bot/height/), and the panel tags a
// squad most of whose fighters up hold it (hud.ts). Pure, no DOM (height.test.ts).
import { above } from '../../src/shared/bot/height';

/**
 * Whether most of a squad's fighters up (more than half) stand on the high ground over the enemy
 * each fights: `y` its feet, `foeY` his, undefined while it fights none.
 */
export const holdsHigh = (fighters: readonly { y: number; foeY?: number }[]): boolean =>
  fighters.length > 0 &&
  fighters.filter(f => f.foeY !== undefined && above(f.y, f.foeY)).length * 2 > fighters.length;
