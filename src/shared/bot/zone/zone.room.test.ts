// The bots in king of the hill through the room (bot/zone/): they go to the zone, hold it and end
// the match by score. Highline, passed explicitly (the Rooftops course's mesh has no way to its middle); a person joins so the bots come, and lies down.
import { describe, expect, it } from 'vitest';
import { END_SCREEN, TICK_HZ } from '../../constants/core';
import { HIGHLINE } from '../../map';
import { Room } from '../../room';
import type { PlayerInfo, PlayerState } from '../../types';
import { HOLD, ZONE_SCORE } from '../../zone/data';
import { join } from '../../../../test/room';

describe('Room: bots in king of the hill', () => {
  it('hold the zone a good share of the time and end the match by score', () => {
    const room = new Room({ mode: 'zone', bots: 9 }, HIGHLINE);
    const c = join(room, 'me');
    const peers = [...room['peers'].values()] as { bot?: unknown; state: PlayerState }[];
    const me = peers.find(p => !p.bot)!;
    const held = [0, 0, 0, 0];
    let ended: [number, number] | undefined;
    for (let k = 0; k < 4 * 60 * TICK_HZ && !ended; k++) {
      me.state.down = 999;
      room.tick();
      held[room.ctf.zone!.holder]++;
      const end = c.texts.find(m => m.t === 'end');
      if (end?.t === 'end') {
        ended = end.score;
      }
    }
    const share = (held[HOLD.RED] + held[HOLD.BLUE]) / held.reduce((a, b) => a + b);
    expect(share).toBeGreaterThan(0.4);
    expect(ended).toBeDefined();
    expect(Math.max(...ended!)).toBe(ZONE_SCORE);
  }, 120_000);

  // Survival's calmAll() turned every bot of team 1 (XENOS in survival, blue here) into a
  // xenomorph at each match end, in every mode: red held the zone 173 s a match to blue's 109.
  for (const mode of ['ctf', 'zone'] as const) {
    it(`${mode}: keeps each bot's class and colour across a match end`, () => {
      const room = new Room({ mode, bots: 9 }, HIGHLINE);
      join(room, 'me');
      const infos = () =>
        ([...room['peers'].values()] as { info: PlayerInfo }[]).map(({ info }) => ({
          id: info.id,
          role: info.role,
          color: info.color,
        }));
      const before = infos();
      expect(new Set(before.filter(p => p.role !== undefined).map(p => p.role)).size).toBe(4);
      room.ctf.score = [room.rules.scoreLimit, 0];
      if (room.ctf.zone) {
        room.ctf.zone.held = [room.rules.scoreLimit * TICK_HZ, 0];
      }
      room.tick();
      expect(room.ctf.over).toBe(true);
      for (let k = 0; k <= END_SCREEN * TICK_HZ && room.ctf.over; k++) {
        room.tick();
      }
      expect(room.ctf.over).toBe(false);
      expect(infos()).toEqual(before);
    });
  }
});
