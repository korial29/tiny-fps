// The infiltration's garrison as the guards' rules read it (infiltration/match.ts): who is on his feet.
import { DEFENDERS } from '../assassination/data';
import type { Body } from '../infiltration/match';
import type { Player } from './shared';

export const bodyOf = (p: Player): Body => ({ id: p.info.id, state: p.state });
/** The garrison on its feet. */
export const upOf = (players: readonly Player[]): Body[] =>
  players.filter(p => p.info.team === DEFENDERS && !p.state.down).map(bodyOf);
