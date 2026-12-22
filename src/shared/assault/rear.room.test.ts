// The defenders' random seats of the rear (assault/rear.ts, room/assault.ts; the user, 2026-12-22):
// never the last one twice, never on a living body while a seat is free, the same on a replay, and
// the client waiting for the host's.
import { describe, expect, it } from 'vitest';
import { createPredictor } from '../../client/play/predict';
import { TICK_HZ } from '../constants/core';
import { decodeSnapshot } from '../protocol/decode';
import { Room } from '../room';
import type { Player } from '../room/shared';
import { EV } from '../types';
import { build } from '../world';
import type { WorldDef } from '../world';
import { BEACHHEAD, LANDING } from '../../../test/assault';
import { input, join } from '../../../test/room';
import { DEFEND_DOWN, REAR_CLEAR } from './data';
import { drawSeat } from './rear';
import type { Seat } from './types';

/** Ten seats, two rows of five 4 m apart. */
const REAR = [80, 84].flatMap(x => [-8, -4, 0, 4, 8].map((z): Seat => [x, 1, z, Math.PI / 2]));
const CAMP: WorldDef = { ...BEACHHEAD, assault: { ...LANDING, rear: REAR } };

const seatOf = (p: Player) =>
  REAR.findIndex(([x, , z]) => Math.hypot(p.state.x - x, p.state.z - z) < 0.01);

/**
 * Twelve players: six defenders put down together `n` times, each up again by his own inputs. The
 * seats each has had, by id, the round's start first; `round2`, after the sides are swapped too.
 */
const play = (seed: number, n: number, round2 = false) => {
  const room = new Room({ mode: 'assault', bots: 0, maxPlayers: 16, seed }, CAMP);
  const conns = Array.from({ length: 12 }, (_, k) => join(room, `p${k}`));
  room.tick();
  const a = room.ctf.assault!;
  const seats = new Map<number, number[]>();
  const clear: boolean[] = [];
  const holders = () => room.players().filter(p => p.info.team !== a.attack);
  const note = (p: Player) => {
    const k = seatOf(p);
    seats.set(p.info.id, [...(seats.get(p.info.id) ?? []), k]);
    const [x, , z] = REAR[k] ?? [0, 0, 0];
    clear.push(
      room
        .players()
        .every(
          q => q === p || !!q.state.down || Math.hypot(q.state.x - x, q.state.z - z) >= REAR_CLEAR,
        ),
    );
  };
  holders().forEach(note);
  let seq = 0;
  const fight = () => {
    for (let k = 0; k < n; k++) {
      holders().forEach(p => room.harm(p, 100));
      const waiting = new Set(holders());
      for (let t = 0; t < 1000 && waiting.size; t++) {
        const s = seq++ & 0xffff;
        for (const c of conns) {
          room.receive(c, input(s));
          for (const p of waiting) {
            if (!p.state.down) {
              note(p);
              waiting.delete(p);
            }
          }
        }
        room.tick();
      }
      expect(waiting.size).toBe(0);
    }
  };
  fight();
  if (round2) {
    a.t = 1e9;
    room.tick();
    expect(a.round).toBe(2);
    holders().forEach(note);
    fight();
  }
  return { seats: [...seats], clear };
};

describe('the defenders’ seats', () => {
  it('are free ones, never the same twice in a row, at the round’s start and at each return', () => {
    const { seats, clear } = play(7, 8, true);
    expect(seats).toHaveLength(12);
    for (const [, s] of seats) {
      expect(s.length).toBe(9);
      expect(s).not.toContain(-1);
      s.slice(1).forEach((k, j) => expect(k).not.toBe(s[j]));
    }
    expect(clear).not.toContain(false);
    // Spread over the camp.
    expect(new Set(seats.flatMap(([, s]) => s)).size).toBe(REAR.length);
  });

  it('are the same on a replay, and others under another seed', () => {
    const { seats } = play(7, 3);
    expect(play(7, 3).seats).toEqual(seats);
    expect(play(8, 3).seats).not.toEqual(seats);
  });

  it('are shared only when none is left, and the last one never while there is another', () => {
    const at = ([x, y, z]: Seat) => ({ x, y, z });
    const draw = (bodies: Seat[], last: number, id = 3) =>
      drawSeat(REAR, bodies.map(at), 1, 0, 1, id, { n: 5, last });
    for (let id = 0; id < 16; id++) {
      // One seat free besides the last: that one.
      expect(draw(REAR.slice(2), 0, id)).toBe(1);
      // None: the one with the fewest on it.
      expect(draw([...REAR, ...REAR.slice(3)], 0, id)).toBeOneOf([1, 2]);
    }
    expect(drawSeat(REAR.slice(0, 1), [], 1, 0, 1, 3, { n: 1, last: 0 })).toBe(0);
  });
});

describe('the client’s own defender', () => {
  it('lies until the host has drawn his seat, then stands on it, the respawn told once', () => {
    const room = new Room({ mode: 'assault', bots: 0 }, CAMP);
    join(room, 'red');
    const c = join(room, 'blue');
    const blue = room['peers'].get(c)!;
    room.tick();
    const pred = createPredictor(build(CAMP));
    pred.you(blue.info.id, 1);
    room.harm(blue, 100);
    let told = 0;
    // The snapshots 6 steps late, the inputs at once.
    const late: ArrayBuffer[] = [];
    let seen = c.bins.length;
    let stood: number | undefined;
    for (let k = 0; k < (DEFEND_DOWN + 2) * TICK_HZ; k++) {
      const i = pred.step({ keys: 0, yaw: 0, pitch: 0 }, k * 16);
      room.receive(c, input(i.seq));
      room.tick();
      late.push(...c.bins.slice(seen));
      seen = c.bins.length;
      if (k > 6 && late.length > 3) {
        pred.snapshot(decodeSnapshot(late.shift()!)!, k * 16);
      }
      const { ev } = pred.events();
      told += +!!(ev & EV.RESPAWN);
      const me = pred.me(1);
      if (k > 60 && me && !me.down) {
        stood ??= k;
        expect([me.x, me.y, me.z]).toEqual([blue.state.x, blue.state.y, blue.state.z]);
      }
    }
    expect(stood).toBeDefined();
    expect(told).toBe(1);
  });
});
