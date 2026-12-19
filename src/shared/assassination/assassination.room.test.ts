// Assassination through the room (assassination/): its default limits, the officer in the roster,
// chosen and chosen again, his health, his downs ending the round, the clock giving it to the
// defenders, and ordinary kills scoring nothing. ROOFTOPS, passed explicitly.
import { describe, expect, it } from 'vitest';
import { SNAP_EVERY, TICK_HZ } from '../constants/core';
import { kitOf } from '../kit';
import { ROOFTOPS } from '../map';
import { Room } from '../room';
import type { Rules } from '../types';
import { input, join, roster, snap, ticks } from '../../../test/room';
import type { Peer } from '../../../test/room';
import { ASSASSINATION_TIME, ATTACKERS, DEFENDERS, OFFICER_DOWNS, OFFICER_HP } from './data';
import { officerOf } from './match';

const setup = (rules: Partial<Rules> = {}) => {
  const room = new Room({ mode: 'assassination', ...rules }, ROOFTOPS);
  const player = (c: Peer) => room['peers'].get(c)!;
  const byId = (id: number) => room.players().find(p => p.info.id === id)!;
  /** Puts the player down with a blow from `by`, then stands him up again, as a respawn does. */
  const fell = (id: number, by?: number) => {
    const p = byId(id);
    room.harm(p, 100, by === undefined ? undefined : byId(by));
    room.tick();
    Object.assign(p.state, { down: 0, hp: room.kit(p).hp });
  };
  const end = (c: Peer) => c.texts.find(m => m.t === 'end');
  return { room, player, byId, fell, end };
};

describe('assassination: the officer', () => {
  it('is the defenders’ first bot, else their first player, and nobody without a defender', () => {
    const bot = true;
    expect(
      officerOf([
        { id: 1, team: DEFENDERS, bot: false, since: 0 },
        { id: 4, team: DEFENDERS, bot, since: 3 },
        { id: 3, team: DEFENDERS, bot, since: 2 },
        { id: 2, team: ATTACKERS, bot, since: 1 },
      ]),
    ).toBe(3);
    expect(
      officerOf([
        { id: 5, team: DEFENDERS, bot: false, since: 4 },
        { id: 1, team: DEFENDERS, bot: false, since: 1 },
      ]),
    ).toBe(1);
    expect(officerOf([{ id: 2, team: ATTACKERS, bot, since: 0 }])).toBe(-1);
  });

  it('plays to 2 downs in 4 minutes, and says its mode, limit and officer in the roster', () => {
    const { room } = setup();
    const red = join(room, 'r');
    const blue = join(room, 'b');
    expect(room.rules).toMatchObject({
      scoreLimit: OFFICER_DOWNS,
      timeLimit: ASSASSINATION_TIME,
    });
    room.tick();
    const r = roster(red);
    expect(r).toMatchObject({ mode: 'assassination', scoreLimit: OFFICER_DOWNS });
    expect(r.officer).toBe(roster(blue).you);
    expect(r.players.find(p => p.id === r.officer)?.team).toBe(DEFENDERS);
    expect(
      roster(join(new Room({ mode: 'assassination', scoreLimit: 3 }, ROOFTOPS))).scoreLimit,
    ).toBe(3);
  });

  it('picks the defenders’ first bot over their human', () => {
    const { room, byId } = setup({ bots: 4 });
    const c = join(room, 'h');
    room.tick();
    const officer = byId(roster(c).officer!);
    expect(officer.bot).toBeDefined();
    expect(officer.info.team).toBe(DEFENDERS);
  });

  it('keeps the officer until he leaves, then chooses another', () => {
    const { room } = setup();
    join(room, 'r');
    const [b1, b2] = [join(room, 'b1'), join(room, 'r2'), join(room, 'b2')].filter(
      (_, k) => k !== 1,
    );
    room.tick();
    const first = roster(b1).officer;
    expect(first).toBe(roster(b1).you);
    ticks(room, TICK_HZ);
    expect(roster(b2).officer).toBe(first);
    room.disconnect(b1);
    room.tick();
    expect(roster(b2).officer).toBe(roster(b2).you);
  });

  it('has half as much health again as his class', () => {
    const { room, player } = setup();
    join(room, 'r');
    const blue = join(room, 'b');
    room.tick();
    const hp = kitOf(player(blue).info.role, room.world.def).hp;
    expect(room.kit(player(blue)).hp).toBe(Math.round(hp * OFFICER_HP));
    expect(player(blue).state.hp).toBe(Math.round(hp * OFFICER_HP));
  });
});

describe('assassination: the round', () => {
  it('counts the officer’s downs as red’s score and ends the round at 2, red winning', () => {
    const { room, player, fell, end } = setup();
    const red = join(room, 'r');
    const blue = join(room, 'b');
    room.tick();
    const officer = roster(red).officer!;
    fell(officer, player(red).info.id);
    ticks(room, SNAP_EVERY);
    expect(snap(red)).toMatchObject({ score: [1, 0], over: false });
    fell(officer);
    expect(end(blue)).toMatchObject({ t: 'end', score: [OFFICER_DOWNS, 0], win: ATTACKERS });
  });

  it('counts a fall of the officer under the kill floor as a down, and no one else’s', () => {
    const { room, player } = setup();
    const red = join(room, 'r');
    const blue = join(room, 'b');
    room.tick();
    expect(roster(red).officer).toBe(player(blue).info.id);
    let seq = 0;
    const fall = (c: Peer) => {
      Object.assign(player(c).state, { y: -500, vy: 0, ground: false });
      room.receive(c, input(seq++));
      room.tick();
    };
    fall(red);
    ticks(room, SNAP_EVERY);
    expect(snap(red).score).toEqual([0, 0]);
    fall(blue);
    ticks(room, SNAP_EVERY);
    expect(snap(red).score).toEqual([1, 0]);
  });

  it('gives the round to the defenders when the clock runs out, whatever the downs', () => {
    const { room, fell, end } = setup({ timeLimit: 3 });
    const red = join(room, 'r');
    join(room, 'b');
    room.tick();
    fell(roster(red).officer!);
    ticks(room, 3 * TICK_HZ);
    expect(end(red)).toMatchObject({ t: 'end', score: [1, 0], win: DEFENDERS });
  });

  it('scores nothing for an ordinary kill, nor for a blow on the officer lying down', () => {
    const { room, player, byId, end } = setup();
    const red = join(room, 'r');
    const blue = join(room, 'b');
    const mate = join(room, 'b2');
    room.tick();
    expect(roster(red).officer).toBe(player(blue).info.id);
    room.harm(player(mate), 100, player(red));
    room.harm(player(red), 100, player(blue));
    const officer = byId(roster(red).officer!);
    room.harm(officer, 100, player(red));
    room.harm(officer, 100, player(red));
    ticks(room, SNAP_EVERY);
    expect(snap(red).score).toEqual([1, 0]);
    expect(end(red)).toBeUndefined();
  });

  it('chooses the officer afresh at the next round, with no down', () => {
    const { room, fell, end } = setup();
    const red = join(room, 'r');
    join(room, 'b');
    room.tick();
    const officer = roster(red).officer!;
    fell(officer);
    fell(officer);
    expect(end(red)).toBeDefined();
    red.texts.length = 0;
    // The end screen, then the next round.
    for (let k = 0; k < 60 * TICK_HZ && !red.texts.some(m => m.t === 'roster'); k++) {
      room.tick();
    }
    expect(roster(red).officer).toBe(officer);
    ticks(room, SNAP_EVERY);
    expect(snap(red)).toMatchObject({ score: [0, 0], over: false });
  });
});
