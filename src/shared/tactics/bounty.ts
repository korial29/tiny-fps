// The side behind's bounty (the user, 2026-12-25): points for each enemy fighter it puts down, so that
// it can come back. Pure, no DOM: the score pays it (score.ts), the page tells it (sidebar.ts).
import { BEHIND_BY, KILL_BOUNTY } from './data';

/** The points a kill brings `team`, from each side's seconds of majority: none unless it is behind. */
export const bountyOf = (held: readonly number[], team: number): number =>
  held[1 - team] - held[team] >= BEHIND_BY ? KILL_BOUNTY : 0;
