// The bots at Landfall's bunker (the user, 2026-11-29): as on Tranquility, but not all the time.
import { describe, expect, it } from 'vitest';
import { encodeInput } from '../protocol/input';
import { Room } from '../room';
import { PHASE } from '../station';
import type { Conn, PlayerState } from '../types';

/** A room on the beach with one person (red, standing still) and one bot (blue), the clock run on. */
const match = () => {
  const room = new Room({ map: 'landfall', bots: 2 });
  const c: Conn = { send: () => {} };
  room.connect(c);
  room.receive(c, JSON.stringify({ t: 'join', name: 'me' }));
  const r = room as unknown as {
    peers: Map<
      Conn,
      { info: { id: number; team: number }; state: PlayerState; bot?: unknown } | null
    >;
    station: { phase: number; team: number };
    ticks: number;
    ctf: { clock: number; score: [number, number] };
  };
  r.ctf.clock -= 150 * 60;
  let seq = 0;
  const bot = () => [...r.peers.values()].find(p => p?.bot)!;
  const tick = () => {
    room.receive(c, encodeInput({ seq: seq++ & 0xffff, keys: 0, yaw: 0, pitch: 0, view: r.ticks }));
    room.tick();
  };
  return { r, bot, tick };
};

describe('a bot at the bunker', () => {
  it('walks its path into the forest, down the stair, and arms the flash for its team', () => {
    const { r, bot, tick } = match();
    expect(bot().info.team).toBe(1);
    let armed = -1;
    for (let k = 0; k < 150 * 60 && armed < 0; k++) {
      tick();
      if (r.station.phase === PHASE.ARMED) {
        armed = k;
      }
    }
    expect(armed).toBeGreaterThan(0);
    expect(r.station.team).toBe(1);
  });

  it('does not go to arm it while its team is ahead', () => {
    const { r, tick } = match();
    r.ctf.score = [0, 1];
    for (let k = 0; k < 120 * 60; k++) {
      tick();
    }
    expect(r.station.phase).toBe(PHASE.READY);
  });
});
