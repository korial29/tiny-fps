// What the infiltration writes on the screen (docs/INFILTRATION.md): the player's lives and the guards'
// state in the score bar, and the match's first line.
import { INFILTRATION_TIME, LINE_TIME } from '../../../shared/infiltration/data';
import type { SneakState } from '../../../shared/infiltration/types';
import type { Snapshot } from '../../../shared/types';

/** The guards' state, by ALERT. */
const STATE = ['CALM', 'SEARCHING', 'ALARM'];

/** The lives left, in an infiltration as in an uprising. */
export const livesOf = ({ lives }: { lives: number }): string => `LIVES ${lives}`;

/** The score bar's two sides: the lives left, how the guards stand. */
export const sneakSides = (s: SneakState): [lives: string, state: string] => [
  livesOf(s),
  STATE[s.alert],
];

/** The line of the match's first seconds, else undefined. */
export const sneakLine = (m: Pick<Snapshot, 'sneak' | 'clock' | 'over'>): string | undefined =>
  m.sneak && !m.over && m.clock > INFILTRATION_TIME - LINE_TIME
    ? 'Find a way in. Kill the officer.'
    : undefined;
