// The bots in king of the hill through the room (bot/zone/): they go to the zone, hold it and end
// the match by score. Highline, passed explicitly (the Rooftops course's mesh has no way to its middle); a person joins so the bots come, and lies down.
import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../../constants/core';
import { HIGHLINE } from '../../map';
import { Room } from '../../room';
import type { PlayerState } from '../../types';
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
});
