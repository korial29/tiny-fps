// A match end calls calm() in every mode; survival's calmAll() must leave the team modes' bots alone.
import { describe, expect, it } from 'vitest';
import { END_SCREEN, TICK_HZ } from '../constants/core';
import { Room } from '../room';
import type { PlayerInfo } from '../types';
import { ARENA, join } from '../../../test/room';

describe('Room: match end in capture the flag', () => {
  it('keeps each bot class and team colour', () => {
    const room = new Room({ mode: 'ctf', bots: 9 }, ARENA);
    join(room, 'me');
    const infos = () =>
      ([...room['peers'].values()] as { info: PlayerInfo }[]).map(({ info }) => ({
        id: info.id,
        team: info.team,
        role: info.role,
        color: info.color,
      }));
    const before = infos();
    room.ctf.score = [room.rules.scoreLimit, 0];
    room.tick();
    expect(room.ctf.over).toBe(true);
    for (let k = 0; k <= END_SCREEN * TICK_HZ && room.ctf.over; k++) {
      room.tick();
    }
    expect(room.ctf.over).toBe(false);
    expect(infos()).toEqual(before);
  });
});
