import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../constants/core';
import { ROLE } from '../kit';
import { ROOFTOPS } from '../map';
import { modeOf } from '../mode';
import type { ServerText } from '../protocol/text';
import { Room } from '../room';
import { FLAG } from '../types';
import type { Conn, Rules } from '../types';
import { HUMANS, NEUTRAL_COLOR, SURVIVAL_TIME, WAVE_BREAK, XENOS, XENO_COLOR, humanRole } from '.';

/** A peer that keeps the texts the room sends it. */
const peer = () => {
  const texts: ServerText[] = [];
  const conn: Conn & { texts: ServerText[] } = {
    texts,
    send: data => typeof data === 'string' && texts.push(JSON.parse(data)),
  };
  return conn;
};

const join = (room: Room, extra: Record<string, unknown> = {}) => {
  const c = peer();
  room.connect(c);
  room.receive(c, JSON.stringify({ t: 'join', name: 'me', ...extra }));
  return c;
};

const roster = (c: ReturnType<typeof peer>) => {
  const r = c.texts.filter(m => m.t === 'roster').pop();
  if (r?.t !== 'roster') {
    throw new Error('no roster');
  }
  return r;
};

const room = (rules: Partial<Rules>) => new Room(rules, ROOFTOPS);

describe('survival: the mode', () => {
  it('reads an unknown mode as capture the flag', () => {
    expect([modeOf('survival'), modeOf('ctf'), modeOf(undefined), modeOf('x')]).toEqual([
      'survival',
      'ctf',
      'ctf',
      'ctf',
    ]);
  });

  it('makes a human xenomorph pick a marine and leaves the other classes alone', () => {
    expect(humanRole(ROLE.XENO)).toBe(ROLE.MARINE);
    expect(humanRole(ROLE.NINJA)).toBe(ROLE.NINJA);
    expect(humanRole(undefined)).toBeUndefined();
  });
});

describe('survival: the room', () => {
  it('puts the humans on one white team and the xenomorph bots on the other in red, for 300 s', () => {
    const r = room({ mode: 'survival', bots: 0 });
    const a = join(r);
    // The xenomorphs come with the first wave (waves.test.ts).
    for (let k = 0; k < WAVE_BREAK * TICK_HZ; k++) {
      r.tick();
    }
    const { players, you, mode } = roster(a);
    expect(mode).toBe('survival');
    expect(r.rules.timeLimit).toBe(SURVIVAL_TIME);
    expect(r.ctf.wire().clock).toBe(SURVIVAL_TIME - WAVE_BREAK);
    const me = players.find(p => p.id === you)!;
    expect(me).toMatchObject({ team: HUMANS, color: NEUTRAL_COLOR });
    const bots = players.filter(p => p.bot);
    expect(bots).toHaveLength(2);
    expect(bots.every(p => p.team === XENOS && p.role === ROLE.XENO)).toBe(true);
    expect(bots.every(p => p.color === XENO_COLOR)).toBe(true);
  });

  // The menu's bots count both teams of capture the flag: half of them fight beside the humans
  // (the user, 2026-11-29: with bots picked, I was still alone).
  it.each([
    [0, 0],
    [4, 1],
    [8, 3],
  ])('with %i bots picked, puts %i allied bots beside one human', (bots, allies) => {
    const r = room({ mode: 'survival', bots });
    const a = join(r, { role: ROLE.XENO });
    const mine = roster(a).players.filter(p => p.bot && p.team === HUMANS);
    expect(mine).toHaveLength(allies);
    expect(mine.every(p => p.role !== ROLE.XENO && p.color === NEUTRAL_COLOR)).toBe(true);
  });

  it('makes way for a person who joins: the allied bots fill the humans side, no more', () => {
    const r = room({ mode: 'survival', bots: 8 });
    const a = join(r);
    expect(roster(a).players.filter(p => p.bot && p.team === HUMANS)).toHaveLength(3);
    join(r);
    const players = roster(a).players.filter(p => p.team === HUMANS);
    expect(players).toHaveLength(4);
    expect(players.filter(p => p.bot)).toHaveLength(2);
  });

  it('brings the allied bots in with the humans, never at a lair', () => {
    const r = room({ mode: 'survival', bots: 4 });
    join(r);
    const [me, ally] = r.players().filter(p => p.info.team === HUMANS);
    expect(ally.info.bot).toBe(true);
    expect(Math.hypot(ally.state.x - me.state.x, ally.state.z - me.state.z)).toBeLessThan(15);
  });

  it('keeps a time limit the rules give', () => {
    expect(room({ mode: 'survival', timeLimit: 60 }).rules.timeLimit).toBe(60);
  });

  it('turns a human xenomorph into a marine, on joining and on a later pick', () => {
    const r = room({ mode: 'survival' });
    const a = join(r, { role: ROLE.XENO });
    expect(roster(a).players[0].role).toBe(ROLE.MARINE);
    // The class is kept while the match is on (the user, 2026-12-16), and picked on the end screen.
    r.receive(a, JSON.stringify({ t: 'body', role: ROLE.NINJA }));
    expect(roster(a).players[0].role).toBe(ROLE.MARINE);
    r['ctf'].over = true;
    r.receive(a, JSON.stringify({ t: 'body', role: ROLE.NINJA }));
    expect(roster(a).players[0].role).toBe(ROLE.NINJA);
    r.receive(a, JSON.stringify({ t: 'body', role: ROLE.XENO }));
    expect(roster(a).players[0].role).toBe(ROLE.MARINE);
  });

  it('leaves the roster of capture the flag without a mode', () => {
    const a = join(room({}));
    expect(roster(a)).not.toHaveProperty('mode');
  });

  // A human stands on the other base's flag every tick: capture the flag hands it to him, survival never.
  it.each([
    ['ctf', true],
    ['survival', false],
  ] as const)('in %s, a human on the flag takes it: %s', (mode, taken) => {
    const r = room({ mode });
    join(r);
    const [me] = r.players();
    const [x, y, z] = ROOFTOPS.teams[1 - me.info.team].base;
    for (let k = 0; k < TICK_HZ; k++) {
      Object.assign(me.state, { x, y, z, vx: 0, vy: 0, vz: 0 });
      r.tick();
    }
    expect(r.ctf.flags.some(f => f.state !== FLAG.HOME)).toBe(taken);
  });
});
