import { FULL_FORCE, FULL_FORCES } from '../../../test/tactics';
import { describe, expect, it, vi } from 'vitest';
import type { Sight } from '../bot';
import { TICK_HZ } from '../constants/core';
import { Room } from '../room';
import { join } from '../../../test/bot';
import { WIN_HOLD } from './data';
import { heroSight } from './hero';
import { createTactics } from './tactics';

/** The match's clock, seconds: short, so that the AI-only match ends within the test's time. */
const CLOCK = 90;
const FIELDED = 2 * 11;

/** A tactics room on `map`, the tactics run after each of its ticks. */
const roomOn = (map: string, timeLimit = CLOCK) => {
  const room = new Room({
    map,
    mode: 'ctf',
    bots: FIELDED,
    maxPlayers: FIELDED,
    botSkill: 4,
    scoreLimit: WIN_HOLD,
    timeLimit,
  });
  const t = createTactics(room, map, 3, FULL_FORCES);
  const tick = room.tick.bind(room);
  room.tick = () => {
    tick();
    t.after();
  };
  return { room, t };
};

describe('two AI seats', () => {
  it.each(['highline', 'seraphfall'])(
    'play a match on %s to a result, no human input',
    map => {
      const { room, t } = roomOn(map);
      // A room of bots alone: the room fills none without a human (room/bots.ts wanted()).
      room.wanted = () => FIELDED;
      room.fill();
      t.setupSeats([{ kind: 'ai' }, { kind: 'ai' }]);
      expect(t.seats().map(s => s.kind)).toEqual(['ai', 'ai']);
      expect(t.squads().filter(s => s.team === 0)).toHaveLength(FULL_FORCE.length);
      expect(t.squads().filter(s => s.team === 1)).toHaveLength(FULL_FORCE.length);
      let k = 0;
      let taken = false;
      const sent = new Set<number>();
      for (; k < (CLOCK + 5) * TICK_HZ && !t.result(); k++) {
        room.tick();
        for (const s of t.squads()) {
          if (s.command.kind === 'move') {
            sent.add(s.team);
          }
        }
        taken ||= t.points().some(p => p.owner >= 0);
      }
      const r = t.result();
      expect(r).toBeDefined();
      expect(k).toBeLessThanOrEqual((CLOCK + 1) * TICK_HZ);
      // Both commanders sent their squads out: each side took a point, or fought for one.
      // Seen over the match: at its end a side may have no squad up, its next one not landed.
      expect(sent).toEqual(new Set([0, 1]));
      // Not by held(), a majority's seconds: a point each all match gives none.
      expect(taken).toBe(true);
      // Each side's view of the same end: a win for one is a loss for the other.
      const [red, blue] = [t.end(0)!, t.end(1)!];
      expect(red.winner).toBe(blue.winner);
      if (r!.winner >= 0) {
        expect(red.won).toBe(r!.winner === 0);
        expect(blue.won).toBe(r!.winner === 1);
      }
    },
    60_000,
  );
});

describe('a seat’s orders', () => {
  /** Two commanders on Highline, a human seat each, their heroes on either side. */
  const twoHumans = () => {
    const { room, t } = roomOn('highline', 1800);
    join(room, 'red');
    join(room, 'blue');
    const [a, b] = room.players().filter(p => !p.bot);
    b.info = { ...b.info, team: 1 - a.info.team };
    const hero = (team: number) => (a.info.team === team ? a : b).info.id;
    t.setupSeats([
      { kind: 'human', hero: hero(0) },
      { kind: 'human', hero: hero(1) },
    ]);
    return { room, t, hero };
  };

  it('moves only its own side’s squads, and refuses an AI seat', () => {
    const { t } = twoHumans();
    const red = t.squads().find(s => s.team === 0 && s.n === 1)!;
    const blue = t.squads().find(s => s.team === 1 && s.n === 1)!;
    expect(t.order(0, 1, { kind: 'move', at: [10, 20, 30] })).toBe(true);
    expect(red.command).toEqual({ kind: 'move', at: [10, 20, 30] });
    // Seat 0 has no squad of blue's to order: n picks among its own.
    expect(t.order(0, 9, { kind: 'stop' })).toBe(false);
    expect(t.order(1, 1, { kind: 'stop' })).toBe(true);
    expect(blue.command).toMatchObject({ kind: 'hold', why: 'stop' });
    // An attack on a fighter of its own side is refused.
    expect(t.order(0, 1, { kind: 'attack', foe: red.ids[1] })).toBe(false);

    const { room, t: solo } = roomOn('highline', 1800);
    join(room, 'hero');
    solo.setup(room.players().find(p => !p.bot)!.info.id);
    const ai = 1 - solo.team();
    expect(solo.seats()[ai].kind).toBe('ai');
    expect(solo.order(ai, 0, { kind: 'stop' })).toBe(false);
    expect(solo.order(solo.team(), 0, { kind: 'stop' })).toBe(true);
  });

  it('refuses an attack on an enemy in its fog', () => {
    const { t } = twoHumans();
    const foe = t.squads().find(s => s.team === 1)!.ids[0];
    expect(t.sees(0, foe)).toBe(false);
    expect(t.order(0, 0, { kind: 'attack', foe })).toBe(false);
  });

  it('gives each seat its own hero, his possession and his bot', () => {
    const { room, t, hero } = twoHumans();
    for (const seat of [0, 1]) {
      expect(t.hero(seat)).toBe(hero(seat));
      expect(t.seatOfHero(hero(seat))).toBe(t.seats()[seat]);
      // Each hero leads his side's first squad.
      expect(t.squads().find(s => s.team === seat && s.n === 0)!.ids[0]).toBe(hero(seat));
    }
    t.possess(true, 1);
    expect(t.seats().map(s => s.possessed)).toEqual([false, true]);
    // Seat 0's hero is played by his squad's bot, seat 1's by hand: his squad follows him.
    expect(t.heroIntent(0)).toBeDefined();
    expect(t.heroIntent(1)).toBeUndefined();
    // The hero played by hand gets no order (squads.ts ordersOf()); the other keeps his squad's.
    expect(room.orders.has(hero(1))).toBe(false);
    expect(room.orders.has(hero(0))).toBe(true);
    t.possess(false, 1);
    expect(room.orders.has(hero(1))).toBe(true);
  });

  it('tells the bots which hero a hand plays: his own bot’s is a bot to them (2026-12-24)', () => {
    const { room, t, hero } = twoHumans();
    const bot = room.players().find(p => p.bot)!;
    const think = vi.spyOn(bot.bot!, 'think');
    /** Whether the room's bot, then seat 0's hero's own, sees seat 1's hero as played by hand. */
    const seen = () => {
      room.tick();
      const him = (s: Sight) => !!s.others.find(o => o.id === hero(1))!.byHand;
      const me = room.players().find(p => p.info.id === hero(0))!;
      return [him(think.mock.lastCall![0]), him(heroSight(room, me, room.players()))];
    };
    room.held = false;
    expect(seen()).toEqual([false, false]);
    t.possess(true, 1);
    expect(seen()).toEqual([true, true]);
    t.possess(false, 1);
    expect(seen()).toEqual([false, false]);
  });
});
