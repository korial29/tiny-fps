import { FULL_FORCES } from '../../../test/tactics';
import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../constants/core';
import { MSG_TACTICS } from '../protocol/constants';
import { decodeSnapshot } from '../protocol/decode';
import { decodeTactics } from '../protocol/tactics';
import { Room } from '../room';
import { join } from '../../../test/bot';
import type { Peer } from '../../../test/room';
import { FRAME_EVERY, WIN_HOLD } from './data';
import { createTactics } from './tactics';
import { tacticsView } from './view';

const FIELDED = 2 * 11;

/** Two commanders on Highline, a human seat each and his page's peer, the view on the room. */
const twoHumans = () => {
  const room = new Room({
    map: 'highline',
    mode: 'ctf',
    bots: FIELDED,
    maxPlayers: FIELDED,
    botSkill: 4,
    scoreLimit: WIN_HOLD,
    timeLimit: 1800,
  });
  const t = createTactics(room, 'highline', 3, FULL_FORCES);
  const tick = room.tick.bind(room);
  room.tick = () => {
    tick();
    t.after();
  };
  const peers = [join(room, 'red'), join(room, 'blue')];
  const [a, b] = room.players().filter(p => !p.bot);
  b.info = { ...b.info, team: 1 - a.info.team };
  const of = (c: Peer) => room.players().find(p => p.conn === c)!;
  const hero = (team: number) => (a.info.team === team ? a : b).info.id;
  t.setupSeats([
    { kind: 'human', hero: hero(0) },
    { kind: 'human', hero: hero(1) },
  ]);
  room.view = tacticsView(room, t);
  return { room, t, peers, of };
};

describe('tacticsView: the fog on the wire', () => {
  it("never puts an enemy in a team's fog in its snapshots, and always the ones it sees", () => {
    const { room, t, peers, of } = twoHumans();
    peers.forEach(c => (c.bins.length = 0));
    let hidden = 0;
    let shown = 0;
    for (let k = 0; k < 10 * TICK_HZ; k++) {
      if (k === 4 * TICK_HZ) {
        // A blue fighter walks into the red side: the next look sees him.
        const [red, blue] = [0, 1].map(team =>
          room.players().find(p => p.bot && p.info.team === team && !p.state.down),
        );
        Object.assign(blue!.state, { x: red!.state.x + 3, y: red!.state.y, z: red!.state.z });
      }
      // The snapshot goes in the room's tick, before the tactics look again: as they saw then.
      const seen = [0, 1].map(
        team =>
          new Set(
            room
              .players()
              .filter(p => t.sees(team, p.state.id))
              .map(p => p.state.id),
          ),
      );
      room.tick();
      for (const c of peers) {
        const team = of(c).info.team;
        const b = c.bins.find(x => new Uint8Array(x)[0] !== MSG_TACTICS);
        c.bins.length = 0;
        if (!b) {
          continue;
        }
        const sent = new Set(decodeSnapshot(b)!.players.map(q => q.id));
        for (const p of room.players()) {
          if (p.info.team === team || p.state.down) {
            expect(sent.has(p.state.id)).toBe(true);
          } else if (seen[team].has(p.state.id)) {
            expect(sent.has(p.state.id)).toBe(true);
            shown++;
          } else {
            expect(sent.has(p.state.id)).toBe(false);
            hidden++;
          }
        }
      }
    }
    // Both cases came up: enemies in the fog, and one in sight.
    expect(hidden).toBeGreaterThan(0);
    expect(shown).toBeGreaterThan(0);
  });

  it('sends each team its own frame every FRAME_EVERY seconds: its bank, squads and seen', () => {
    const { room, t, peers, of } = twoHumans();
    expect(t.order(0, 1, { kind: 'move', at: [10, 20, 30] })).toBe(true);
    expect(t.order(1, 2, { kind: 'stop' })).toBe(true);
    peers.forEach(c => (c.bins.length = 0));
    const seconds = 3;
    for (let k = 0; k < seconds * TICK_HZ; k++) {
      room.tick();
    }
    for (const c of peers) {
      const team = of(c).info.team;
      const frames = c.bins.filter(b => new Uint8Array(b)[0] === MSG_TACTICS);
      expect(frames.length).toBe(seconds / FRAME_EVERY);
      const f = decodeTactics(frames.at(-1)!)!;
      const mine = t.squads().filter(s => s.team === team);
      expect(f.squads).toHaveLength(mine.length);
      expect(f.points).toHaveLength(t.points().length);
      expect(f.bank).toBe(Math.round(t.bank()[team]));
      // Each squad's kind and fighters, and both sides' counts (lot 7: a remote page's boards).
      expect(f.squads.map(q => [q.type, q.ids])).toEqual(
        mine.sort((a, b) => a.n - b.n).map(s => [s.type, [...s.ids].sort((x, y) => x - y)]),
      );
      expect(f.up).toEqual(t.sides());
      f.held.forEach((h, k) => expect(Math.abs(h - t.held()[k])).toBeLessThanOrEqual(0.05));
      expect(f.of[team]).toBe(mine.reduce((n, s) => n + s.ids.length, 0));
      if (team === 0) {
        expect(f.squads[1]).toMatchObject({ order: 'move', at: [10, 20, 30] });
      } else {
        expect(f.squads[2].order).toBe('stop');
      }
      const foes = room.players().filter(p => p.info.team !== team);
      expect(f.seen).toEqual(
        foes
          .filter(p => t.sees(team, p.state.id))
          .map(p => p.state.id)
          .sort((x, y) => x - y),
      );
    }
  });
});
