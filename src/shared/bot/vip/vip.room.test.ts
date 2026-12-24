// The bots in escort through the room (bot/vip/): bots alone end matches both ways, red by
// bringing the VIP out at the extraction, blue by downing him three times or holding out to the
// clock. Highline, passed explicitly; a person joins so the bots come, and lies down.
import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../../constants/core';
import { MAPS } from '../../maps';
import { Room } from '../../room';
import { ESCORTS, ESCORT_TIME, STOPPERS, VIP_DOWNS } from '../../vip/data';
import { join } from '../../../../test/room';

/** The first match of 8 bots at `skill`: its winner, the VIP's progress in percents and his downs. */
const match = (skill: number): { win: number; done: number; downs: number } => {
  const room = new Room(
    { mode: 'escort', map: 'highline', bots: 11, botSkill: skill },
    MAPS.highline,
  );
  const c = join(room, 'me');
  const me = room.players().find(p => !p.bot)!;
  for (let k = 0; k < (ESCORT_TIME + 5) * TICK_HZ; k++) {
    me.state.down = 999;
    room.tick();
    const end = c.texts.find(m => m.t === 'end');
    if (end?.t === 'end') {
      return { win: end.win!, done: end.score[0], downs: end.score[1] };
    }
  }
  throw new Error('the match did not end');
};

describe('Room: bots in escort', () => {
  it('end matches both ways: the VIP out, or downed three times or the clock', () => {
    const seen = new Map<number, number>();
    // Skill by skill till both sides have won a match: skills 0 and 2 do it today.
    for (let skill = 0; skill < 8 && seen.size < 2; skill++) {
      const { win, done, downs } = match(skill);
      // Red wins with him out; blue with three downs, or at the clock short of the extraction.
      if (win === ESCORTS) {
        expect([done, downs < VIP_DOWNS]).toEqual([100, true]);
      } else {
        expect(done).toBeLessThan(100);
      }
      seen.set(win, skill);
    }
    expect([...seen.keys()].sort()).toEqual([ESCORTS, STOPPERS]);
  }, 300_000);
});
