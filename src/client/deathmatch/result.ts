// The deathmatch end screen: the winner or a draw, and the table of players by frags.
import type { Result } from '../../shared/protocol/text';
import { LINE } from '../voice/clips';

/** The title of the end screen: "<NAME> WINS" in his colour, or DRAW in white. `color` maps a team to its colour. */
export const verdict = (
  top: readonly number[] | undefined,
  players: readonly Result[],
  color: (team: number) => string,
): { title: string; color: string } => {
  const winner = top?.length === 1 ? players.find(p => p.id === top[0]) : undefined;
  return winner
    ? { title: `${winner.name.toUpperCase()} WINS`, color: color(winner.team) }
    : { title: 'DRAW', color: '#fff' };
};

/** The players by frags, the most first, the lowest id first among equals. */
export const table = (players: readonly Result[]): Result[] =>
  [...players].sort((x, y) => y.frags - x.frags || x.id - y.id);

/** The announcer's line for the own player `id`: the win if he alone is at the top, the draw if he shares it, else the loss. */
export const endLine = (top: readonly number[] | undefined, id: number): number =>
  !top?.includes(id) ? LINE.LOSS : top.length > 1 ? LINE.DRAW : LINE.WIN;
