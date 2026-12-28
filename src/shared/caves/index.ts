// The caves (Rules.escape on top of mode survival, docs/CAVES.md; the user, 2026-12-28): the conquest's
// first level, one human alone up to the daylight. The light part: whether it is played.
import { isSurvival } from '../survival';
import type { Rules } from '../types';

export const isCaves = (rules: Pick<Rules, 'mode' | 'escape'>): boolean =>
  !!rules.escape && isSurvival(rules);
