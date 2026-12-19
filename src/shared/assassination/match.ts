// The officer's side of an assassination round, on the host: who he is and how often he was downed.
import { ATTACKERS, DEFENDERS } from './data';

/** A player as the choice of the officer sees him: his team, whether a bot plays him, his join order. */
export interface Candidate {
  id: number;
  team: number;
  bot: boolean;
  /** The room's count of joins when he came in (Player.since): the lower, the earlier. */
  since: number;
}

/**
 * The officer among `players`: the defenders' first bot to have joined, else their first player;
 * -1 with no defender.
 */
export const officerOf = (players: readonly Candidate[]): number => {
  const first = (list: Candidate[]) =>
    list.reduce<Candidate | undefined>((a, p) => (!a || p.since < a.since ? p : a), undefined);
  const mine = players.filter(p => p.team === DEFENDERS);
  return (first(mine.filter(p => p.bot)) ?? first(mine))?.id ?? -1;
};

/** The officer of the round and the times he was downed. */
export class Hit {
  /** The officer's id, or -1 before he is chosen. */
  public officer = -1;
  /** Times he was downed this round: the attackers' score. */
  public downs = 0;

  /**
   * Keeps the officer while he plays, else chooses one among `players` (officerOf()). True when
   * the officer changed, and the roster must tell it.
   */
  public appoint(players: readonly Candidate[]): boolean {
    if (players.some(p => p.id === this.officer && p.team === DEFENDERS)) {
      return false;
    }
    const was = this.officer;
    this.officer = officerOf(players);
    return this.officer !== was;
  }

  /** Player `id` went down: one down more when he is the officer. */
  public down(id: number): void {
    if (id >= 0 && id === this.officer) {
      this.downs++;
    }
  }

  /** The winner of a round that is over: the attackers with `limit` downs, else the defenders. */
  public winner(limit: number): number {
    return this.downs >= limit ? ATTACKERS : DEFENDERS;
  }

  /** A new round: no officer until the next appoint(), no down. */
  public reset(): void {
    this.officer = -1;
    this.downs = 0;
  }
}
