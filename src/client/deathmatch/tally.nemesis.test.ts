import { describe, expect, it } from 'vitest';
import type { ServerText } from '../../shared/protocol/text';
import { createTally } from './tally';

const roster = (players: object[]) => ({ t: 'roster', you: 1, players, frags: [] }) as never;
const frag = (by: number, who: number, first?: true) =>
  ({ t: 'frag', by, who, how: 0, n: 1, ...(first ? { first } : {}) }) as ServerText;
const field = [
  { id: 1, team: 0, name: 'me' },
  { id: 2, team: 0, name: 'Mate (bot)', bot: true, role: 0, rank: 2 },
  { id: 3, team: 1, name: 'Rex (bot)', bot: true, role: 1, rank: 5 },
  { id: 4, team: 1, name: 'Ann (bot)', bot: true, role: 2, rank: 3, nemesis: true },
];

describe('tally.nemesis', () => {
  it('names the foe bot that downed the player most, mates and self-kills left out', () => {
    const t = createTally();
    t.take(roster(field));
    [frag(3, 1, true), frag(2, 1), frag(1, 1), frag(4, 1), frag(3, 1)].forEach(m => t.take(m));
    expect(t.nemesis()).toEqual({ foe: { name: 'Rex (bot)', role: 1, rank: 5 }, slain: false });
  });

  it('is slain when the player downs the flagged bot, and a new match starts afresh', () => {
    const t = createTally();
    t.take(roster(field));
    t.take(frag(1, 4, true));
    expect(t.nemesis()).toEqual({ slain: true });
    t.take(frag(3, 1, true));
    expect(t.nemesis().slain).toBe(false);
  });
});
