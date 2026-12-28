// The escape (Rules.escape on top of Rules.infiltration, docs/ESCAPE.md; the user, 2026-12-28): the
// conquest's first level, one human alone out of the Dictator's jails. The light part: whether it is played.
import { isInfiltration } from '../infiltration';
import type { Rules } from '../types';

export const isEscape = (rules: Pick<Rules, 'mode' | 'infiltration' | 'escape'>): boolean =>
  !!rules.escape && isInfiltration(rules);
