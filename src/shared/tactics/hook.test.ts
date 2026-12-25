import { FULL } from '../../../test/tactics';
import { describe, expect, it } from 'vitest';
import type { Every } from '../types';
import type { TacticsText } from '../protocol/tactics';
import { join } from '../../../test/bot';
import type { Peer } from '../../../test/bot';
import { input } from '../../../test/room';
import { KEY } from '../types';
import { createMatch } from './match';
import { TICK_HZ } from '../constants/core';
import { FLIGHT_TIME, FORWARD_DELAY, TRAIN_TIME } from './data';
import { orderText } from './hook';
import { parseTacticsText } from '../protocol/tactics';
import type { SeatOrder } from './seats';

const every: Every = () => () => {};

/** A solo match on Highline held until he is ready, the hero's page `c` (red, seat 0). */
const setUp = () => {
  const m = createMatch({ ...FULL, seed: 3, side: 0 }, every);
  const c = join(m.room, 'hero');
  m.seat();
  m.start();
  m.tactics.setup(m.human()!.info.id);
  const send = (msg: TacticsText | Record<string, unknown> | string, from: Peer = c) =>
    m.room.receive(from, typeof msg === 'string' ? msg : JSON.stringify(msg));
  const squad = (team: number, n: number) =>
    m.tactics.squads().find(s => s.team === team && s.n === n)!;
  return { m, c, send, squad, room: m.room, t: m.tactics };
};

/** The match deployed by its page's ready, as the page sends it. */
const deployed = () => {
  const s = setUp();
  s.send({ t: 'ready' });
  return s;
};

describe('the room reads a commander’s messages (tactics/hook.ts)', () => {
  it('starts the match on the ready of the human seat', () => {
    const { send, room, t } = setUp();
    expect(room.held).toBe(true);
    // An older page's, a force with it: read as the word alone.
    send({ t: 'ready', force: [0] });
    expect(room.held).toBe(false);
    expect(t.forces()[0]).toEqual(FULL.player.force);
    // Once on, a second ready does not restart it.
    room.tick();
    const seconds = t.seconds();
    send({ t: 'ready' });
    expect(t.seconds()).toBe(seconds);
  });

  it('applies an order to the sender’s own squad', () => {
    const { send, squad, room } = deployed();
    room.tick();
    send({ t: 'order', squads: [0], kind: 'move', to: [1, 2, 3], arg: 0.5 });
    expect(squad(0, 0).command).toEqual({ kind: 'move', at: [1, 2, 3], facing: 0.5 });
    const was = squad(0, 1).aggressive;
    send({ t: 'order', squads: [1], kind: 'stance' });
    expect(squad(0, 1).aggressive).toBe(!was);
  });

  it('never reaches the other team’s squads, nor lets the AI’s team command', () => {
    const { send, squad, room } = deployed();
    room.tick();
    const blue = squad(1, 0).command;
    send({ t: 'order', squads: [0], kind: 'move', to: [9, 0, 9] });
    expect(squad(1, 0).command).toBe(blue);
    // A page on the blue side, whose seat the AI plays: refused, and not the room's either.
    const spy = join(room, 'spy');
    const me = room.players().find(p => p.conn === spy)!;
    me.info = { ...me.info, team: 1 };
    const red = squad(0, 0).command;
    send({ t: 'order', squads: [0], kind: 'move', to: [5, 0, 5] }, spy);
    send({ t: 'possess', on: true }, spy);
    expect(squad(1, 0).command).toBe(blue);
    expect(squad(0, 0).command).toBe(red);
    expect(room.tactics!.text(me.info.id, JSON.stringify({ t: 'possess', on: true }))).toBe(true);
  });

  it('ignores a malformed or unknown message', () => {
    const { send, squad, room, t } = deployed();
    room.tick();
    const before = squad(0, 0).command;
    send({ t: 'order', squads: [9], kind: 'move', to: [1, 2, 3] });
    send({ t: 'order', squads: [0], kind: 'move' });
    send({ t: 'order', squads: [0], kind: 'fly', to: [1, 2, 3] });
    send('{not json');
    send({ t: 'possess', on: 'yes' });
    expect(squad(0, 0).command).toBe(before);
    expect(t.seats()[0].possessed).toBe(false);
    expect(room.tactics!.text(0, JSON.stringify({ t: 'join', name: 'x' }))).toBe(false);
  });

  it('buys no squad’s fallen back (the user, 2026-12-24)', () => {
    const { send, room, t } = deployed();
    room.tick();
    t.bank()[0] = 10_000;
    const sq = t.squads().find(s => s.team === 0)!;
    t.alive(sq.ids[1])!.down = 1;
    room.tick();
    send({ t: 'order', squads: [sq.n], kind: 'buy' });
    send({ t: 'buy', kind: sq.type });
    expect(t.bought()[0]).toBe(0);
    expect(t.drops()).toEqual([]);
  });

  for (const [flank, i] of [
    ['A', 0],
    ['C', 2],
  ] as const) {
    it(`lands a new squad bought with Shift on flank ${flank} when its side holds only that one`, () => {
      const { send, room, t } = deployed();
      room.tick();
      t.bank()[0] = 10_000;
      const at = t.points()[i];
      send({ t: 'recruit', kind: 0, pad: true });
      for (let k = 0; k < TRAIN_TIME * TICK_HZ; k++) {
        Object.assign(at, { owner: 0, bar: 1 });
        room.tick();
      }
      const drop = t.drops().find(d => d.team === 0)!;
      expect(drop.at).toEqual(at.at);
      // Farther forward, later than at home, and its countdown says so.
      expect(drop.left).toBeCloseTo(FLIGHT_TIME + FORWARD_DELAY, 1);
    });
  }
});

describe('orderText(): a seat order as its page sends it', () => {
  it('parses back on the room for every kind', () => {
    const orders: SeatOrder[] = [
      { kind: 'move', at: [1, 2, 3] },
      { kind: 'move', at: [1, 2, 3], facing: -1 },
      { kind: 'attack', foe: 7 },
      { kind: 'hold' },
      { kind: 'stop' },
      { kind: 'cover' },
      { kind: 'formation' },
      { kind: 'stance' },
    ];
    for (const o of orders) {
      const m = orderText(2, o);
      expect(parseTacticsText(JSON.stringify(m)), o.kind).toEqual(m);
    }
  });
});

describe('possession drives the hero (Player.driven)', () => {
  it('drops the page’s inputs while his bot plays him, and takes them once possessed', () => {
    const { send, m, c, room, t } = deployed();
    const me = m.human()!;
    expect(me.driven).toBe(false);
    for (let k = 0; k < 30; k++) {
      room.tick();
    }
    // His squad's bot plays him: his ack stays his page's (none yet).
    const ack = me.ack;
    room.receive(c, input(0, KEY.FORWARD, 1));
    expect(me.ack).toBe(ack);
    expect(room.tactics!.drive(me.info.id)).toBeDefined();

    send({ t: 'possess', on: true });
    expect(me.driven).toBe(true);
    expect(t.seats()[0].possessed).toBe(true);
    expect(room.tactics!.drive(me.info.id)).toBeUndefined();
    room.tick();
    room.receive(c, input(1, KEY.FORWARD, 1));
    expect(me.ack).toBe(1);

    send({ t: 'possess', on: false });
    expect(me.driven).toBe(false);
    room.tick();
    room.receive(c, input(2, KEY.FORWARD, 1));
    expect(me.ack).toBe(1);
  });

  it('refuses another player’s possession of the hero', () => {
    const { m, room, t } = deployed();
    const other = room.players().find(p => p.bot && p.info.team === 0)!;
    room.tactics!.text(other.info.id, JSON.stringify({ t: 'possess', on: true }));
    expect(t.seats()[0].possessed).toBe(false);
    expect(m.human()!.driven).toBe(false);
  });
});
