import { afterEach, describe, expect, it, vi } from 'vitest';
import { peer, roster } from '../../../test/bot';
import type { Peer } from '../../../test/bot';
import type { Every } from '../types';
import { ALL, DEFAULT_FORCE } from './data';
import { createMatch } from './match';
import { SEATS_TAKEN, createSeating } from './seating';

const every: Every = () => () => {};

/** A server's match on Highline, held at its requisition, its ticks by hand. */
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
  const ready = (c: Peer) =>
    m.room.receive(c, JSON.stringify({ t: 'ready', force: [...DEFAULT_FORCE] }));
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
    expect(roster(a).tactics).toEqual({ seat: 0 });
    expect(roster(b).tactics).toEqual({ seat: 1 });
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
    const { join, ready, room } = setUp();
    const a = join('Ann');
    const b = join('Bob');
    ready(a);
    expect(room.held).toBe(true);
    ready(b);
    expect(room.held).toBe(false);
  });

  it('deploys the unready seats’ default force once the wait is over', () => {
    vi.useFakeTimers();
    const { join, ready, room, t } = setUp(60);
    const a = join('Ann');
    join('Bob');
    ready(a);
    vi.advanceTimersByTime(59_000);
    expect(room.held).toBe(true);
    vi.advanceTimersByTime(1_000);
    expect(room.held).toBe(false);
    expect(t.forces()[1]).toEqual(DEFAULT_FORCE);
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

  it('hands the seat of one who leaves the requisition to the AI, and starts on the other’s ready', () => {
    const { join, ready, room, t, seating } = setUp();
    const a = join('Ann');
    const b = join('Bob');
    ready(a);
    seating.leave(b);
    expect(t.seats()[1].kind).toBe('ai');
    expect(room.held).toBe(false);
  });
});
