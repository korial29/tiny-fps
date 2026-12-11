import { afterEach, describe, expect, it, vi } from 'vitest';
import { Room } from '../room';
import { TICK_HZ } from '../constants/core';
import type { Conn } from '../types';

const dt = 1000 / TICK_HZ;

describe('Room.stats', () => {
  afterEach(() => vi.restoreAllMocks());

  it('counts slow ticks, catch-ups, drops and the snapshot size', () => {
    let clock = 1000;
    vi.spyOn(performance, 'now').mockImplementation(() => clock);
    let fire = () => {};
    const room = new Room();
    const sent: ArrayBuffer[] = [];
    const conn: Conn = { send: d => sent.push(d as ArrayBuffer) };
    room.connect(conn);
    room.receive(conn, JSON.stringify({ t: 'join', name: 'Ann' }));
    room.start(cb => {
      fire = cb;
      return () => {};
    });
    // A tick that costs 30 ms of the fake clock.
    const real = room.tick.bind(room);
    let cost = 1;
    room.tick = () => {
      real();
      clock += cost;
    };

    // On time: one tick each.
    for (let i = 0; i < 20; i++) {
      clock += dt - cost + 0.01;
      fire();
    }
    let s = room.stats();
    expect(s.ticks).toBeGreaterThanOrEqual(19);
    expect(s.tickP50).toBe(1);
    expect(s.catchUps).toBe(0);
    expect(s.dropped).toBe(0);
    expect(s.humans).toBe(1);
    expect(s.snapBytes).toBeGreaterThan(0);

    // A stall of 100 ms replays 6 ticks in one callback: a catch-up.
    cost = 30;
    clock += 100;
    fire();
    s = room.stats();
    expect(s.catchUps).toBe(1);
    expect(s.tickMax).toBe(30);
    expect(s.lateMax).toBeGreaterThan(80);
    expect(s.tickP99).toBeGreaterThanOrEqual(1);

    // A stall past MAX_CATCH_UP ticks cuts the backlog.
    cost = 0;
    clock += 2000;
    fire();
    expect(room.stats().dropped).toBeGreaterThan(90);
  });
});
