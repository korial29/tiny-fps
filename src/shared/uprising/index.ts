// The uprising (Rules.uprising in mode 'assassination', docs/UPRISING.md; the user, 2027-01-01): one human
// alone by night against a city's rebels. Red is the human, blue the rebels and their leader, the mode's
// officer. The light part: whether it is played.
import { isAssassination } from '../assassination';
import type { Rules } from '../types';
import { RELAYS } from './data';
import type { RevoltState } from './types';

export const isUprising = (rules: Pick<Rules, 'mode' | 'uprising'>): boolean =>
  !!rules.uprising && isAssassination(rules);

/** Whether the leader's gate, after the relays in the snapshot's spots, is open: he is out. */
export const leaderOut = ({ weak }: Pick<RevoltState, 'weak'>): boolean => !!weak[RELAYS]?.open;
