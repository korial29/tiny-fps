// What a guard does of his own in a special attack of their chief's (moves.ts): nothing, for all but him.
import type { Attack } from '../attack';

/** What he does of his own in one, over a row of keys.ts. */
export interface Own {
  /** How much he stands on his rest pose, not on the gait's. */
  w: number;
  /** How much he is turning round; the way he goes as he does. */
  whirl: number;
  way: number;
  /** How much his left fist is on his thigh. */
  prop: number;
}
export const createOwn = (): Own => ({ w: 0, whirl: 0, way: 0, prop: 0 });

/** Whether `a` is one of his specials, not a blow every guard has. */
export const isSpecial = (a: Attack | undefined): boolean =>
  !!a && a.kind !== 'thrust' && a.kind !== 'swing';
