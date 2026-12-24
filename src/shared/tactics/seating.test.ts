import { afterEach, describe, expect, it, vi } from 'vitest';
import { peer, roster } from '../../../test/bot';
import type { Peer } from '../../../test/bot';
import type { Every } from '../types';
import { ALL, READY_WAIT, WIN_HOLD } from './data';
import { createMatch } from './match';
import { SEATS_TAKEN, createSeating } from './seating';

const every: Every = () => () => {};

/** A server's match on Highline, held till both are ready, its ticks by hand. */
const setUp = (wait?: number) => {
  const m = createMatch({ seed: 3 }, every);
  const seating = createSeating(m, wait);
  m.start();
  const join = (name: string): Peer => {
    const c = peer();
    m.room.connect(c);
    seating.join(c, { t: 'join', name });
    return c;
  };
  const ready = (c: Peer) => m.room.receive(c, JSON.stringify({ t: 'ready' }));
  const me = (c: Peer) => m.room.players().find(p => p.conn === c)!;
  return { m, seating, join, ready, me, t: m.tactics, room: m.room };
};

afterEach(() => {
  vi.useRealTimers();
});

describe('a server’s commander seats (tactics/seating.ts)', () => {
  it('seats the first person on red, the second on blue, in a bot’s place', () => {
    const { join, me, t, room } = setUp();
    const a = join('Ann');
    expect(room.players()).toHaveLength(ALL);
    const b = join('Bob');
    expect(room.players()).toHaveLength(ALL);
    expect([me(a).info.team, me(b).info.team]).toEqual([0, 1]);
    expect(t.seats().map(s => [s.kind, s.hero])).toEqual([
      ['human', me(a).info.id],
      ['human', me(b).info.id],
    ]);
    expect(me(b).bot).toBeUndefined();
    expect(me(b).info.bot).toBeUndefined();
    // Held: the roster tells the wait (READY_WAIT) left.
    expect(roster(a).tactics).toEqual({ seat: 0, held: true, wait: READY_WAIT });
    expect(roster(b).tactics).toEqual({ seat: 1, held: true, wait: READY_WAIT });
  });

  it('refuses a third person with the reason', () => {
    const { join, room } = setUp();
    join('Ann');
    join('Bob');
    const c = join('Cid');
    expect(c.texts).toEqual([{ t: 'full', why: SEATS_TAKEN }]);
    expect(room.peers.get(c)).toBeNull();
  });

  it('starts once both seats are ready, not on one', () => {
    const { join, ready, room, t } = setUp();
    const a = join('Ann');
    const b = join('Bob');
    ready(a);
    expect(room.held).toBe(true);
    ready(b);
    expect(room.held).toBe(false);
    // No force with the word: each starts with its Scouts, the rest banked.
    expect(t.forces()).toEqual([[1], [1]]);
    expect(t.bank()).toEqual([240, 240]);
    // The roster tells each page the match is on (lot 7).
    expect(roster(a).tactics).toEqual({ seat: 0 });
    expect(roster(b).tactics).toEqual({ seat: 1 });
  });

  it('tells the second commander the wait the first one left him', () => {
    vi.useFakeTimers();
    const { join } = setUp(60);
    join('Ann');
    vi.advanceTimersByTime(25_000);
    const b = join('Bob');
    expect(roster(b).tactics).toEqual({ seat: 1, held: true, wait: 35 });
  });

  it('tells every page each match’s end, both sides’ account', () => {
    const { join, ready, room, m } = setUp();
    const a = join('Ann');
    const b = join('Bob');
    ready(a);
    ready(b);
    room.tick();
    room.ctf.score = [WIN_HOLD, 0];
    for (let k = 0; k < 3 && !m.tactics.result(); k++) {
      room.tick();
    }
    for (const c of [a, b]) {
      const end = c.texts.filter(x => x.t === 'tactics');
      expect(end).toHaveLength(1);
      expect(end[0]).toMatchObject({ t: 'tactics', end: { winner: 0 } });
      if (end[0].t === 'tactics') {
        expect(new Set(end[0].end.squads.map(q => q.team))).toEqual(new Set([0, 1]));
      }
    }
  });

  it('starts without the word of an unready seat once the wait is over', () => {
    vi.useFakeTimers();
    const { join, ready, room, t } = setUp(60);
    const a = join('Ann');
    join('Bob');
    ready(a);
    vi.advanceTimersByTime(59_000);
    expect(room.held).toBe(true);
    vi.advanceTimersByTime(1_000);
    expect(room.held).toBe(false);
    expect(t.forces()).toEqual([[1], [1]]);
  });

  it('gives a leaver’s seat to the AI mid-match, his body to a bot, and back to the next person', () => {
    const { join, ready, room, t, seating, me } = setUp();
    const a = join('Ann');
    const b = join('Bob');
    ready(a);
    ready(b);
    room.tick();
    const id = me(b).info.id;
    seating.leave(b);
    expect(t.seats()[1].kind).toBe('ai');
    expect(t.seats()[1].hero).toBeUndefined();
    const body = room.players().find(p => p.info.id === id)!;
    expect(body.bot).toBeDefined();
    expect(body.info.bot).toBe(true);
    expect(body.driven).toBeUndefined();
    expect(room.players()).toHaveLength(ALL);
    expect(room.held).toBe(false);
    room.tick();
    // The next person takes the seat back, in that same body.
    const c = join('Cid');
    expect(me(c).info.id).toBe(id);
    expect(t.seats()[1]).toMatchObject({ kind: 'human', hero: id, possessed: false });
    expect(me(c).driven).toBe(false);
    expect(roster(a).players.find(p => p.id === id)?.name).toBe('Cid');
  });

  it('hands the seat of one who leaves before the start to the AI, and starts on the other’s ready', () => {
    const { join, ready, room, t, seating } = setUp();
    const a = join('Ann');
    const b = join('Bob');
    ready(a);
    seating.leave(b);
    expect(t.seats()[1].kind).toBe('ai');
    expect(room.held).toBe(false);
  });
});
