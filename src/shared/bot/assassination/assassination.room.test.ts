// The bots in assassination through the room (bot/assassination/): bots alone end rounds both
// ways, the attackers by downing the officer twice, the defenders by holding out to the clock.
// Highline, passed explicitly; a person joins so the bots come, and lies down.
import { describe, expect, it } from 'vitest';
import { ASSASSINATION_TIME, ATTACKERS, DEFENDERS, OFFICER_DOWNS } from '../../assassination/data';
import { TICK_HZ } from '../../constants/core';
import { HIGHLINE } from '../../map';
import { Room } from '../../room';
import type { PlayerState } from '../../types';
import { join } from '../../../../test/room';

/** The first round of 8 bots at `skill`: its winner and the officer's downs. */
const round = (skill: number): { win: number; downs: number } => {
  const room = new Room({ mode: 'assassination', bots: 9, botSkill: skill }, HIGHLINE);
  const c = join(room, 'me');
  const peers = [...room['peers'].values()] as { bot?: unknown; state: PlayerState }[];
  const me = peers.find(p => !p.bot)!;
  for (let k = 0; k < (ASSASSINATION_TIME + 5) * TICK_HZ; k++) {
    me.state.down = 999;
    room.tick();
    const end = c.texts.find(m => m.t === 'end');
    if (end?.t === 'end') {
      return { win: end.win!, downs: end.score[0] };
    }
  }
  throw new Error('the round did not end');
};

describe('Room: bots in assassination', () => {
  it('end rounds both ways: two downs of the officer, or the clock', () => {
    const seen = new Map<number, number>();
    // Skill by skill till both sides have won a round: skills 0 and 1 do it today.
    for (let skill = 0; skill < 8 && seen.size < 2; skill++) {
      const { win, downs } = round(skill);
      // Red wins on its second down; blue at the clock, with one at most.
      expect(win === ATTACKERS ? downs === OFFICER_DOWNS : downs < OFFICER_DOWNS).toBe(true);
      seen.set(win, skill);
    }
    expect([...seen.keys()].sort()).toEqual([ATTACKERS, DEFENDERS]);
  }, 120_000);
});
