import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../constants';
import { ROLE } from '../kit';
import { ROOFTOPS } from '../map';
import type { ServerText } from '../protocol';
import { Room } from '../room';
import { FLAG } from '../types';
import type { Conn, Rules } from '../types';
import { HUMANS, NEUTRAL_COLOR, SURVIVAL_TIME, WAVE_BREAK, XENOS, humanRole, modeOf } from '.';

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
  it('reads anything but survival as capture the flag', () => {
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
  it('puts the humans on one white team and the bots on the other as xenomorphs, for 300 s', () => {
    const r = room({ mode: 'survival', bots: 4 });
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
    expect(me.team).toBe(HUMANS);
    const bots = players.filter(p => p.bot);
    expect(bots).toHaveLength(2);
    expect(bots.every(p => p.team === XENOS && p.role === ROLE.XENO)).toBe(true);
    expect(players.every(p => p.color === NEUTRAL_COLOR)).toBe(true);
  });

  it('keeps a time limit the rules give', () => {
    expect(room({ mode: 'survival', timeLimit: 60 }).rules.timeLimit).toBe(60);
  });

  it('turns a human xenomorph into a marine, on joining and on a later pick', () => {
    const r = room({ mode: 'survival' });
    const a = join(r, { role: ROLE.XENO });
    expect(roster(a).players[0].role).toBe(ROLE.MARINE);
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
