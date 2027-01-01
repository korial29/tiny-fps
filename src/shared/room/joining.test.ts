import { describe, expect, it } from 'vitest';
import {
  END_SCREEN,
  MAX_NAME,
  MAX_PLAYERS,
  SNAP_EVERY,
  TEAM_COLOR,
  TICK_HZ,
} from '../constants/core';
import { HIGHLINE } from '../map';
import { MODES } from '../mode';
import { MOON } from '../moon';
import { navBuilt } from '../nav';
import { Room } from '../room';
import { BODY, KEY } from '../types';
import type { World } from '../world';
import { ARENA, input, join, names, peer, roster, snap, ticks } from '../../../test/room';
import type { Peer } from '../../../test/room';

describe('Room: joining', () => {
  it('lets a joined player change character at once, tells everyone, and ignores what changes nothing', () => {
    const room = new Room();
    const [a, b] = [peer(), peer()];
    [a, b].forEach((c, i) => {
      room.connect(c);
      room.receive(c, JSON.stringify({ t: 'join', name: `p${i}` }));
    });
    const told = () => b.texts.length;
    const before = told();
    room.receive(a, JSON.stringify({ t: 'body', body: BODY.FEMALE }));
    expect(roster(b).players.map(p => p.body)).toEqual([BODY.FEMALE, undefined]);
    expect(told()).toBe(before + 1);
    // The same again, or a body the game does not know while he is the man: no roster.
    room.receive(a, JSON.stringify({ t: 'body', body: BODY.FEMALE }));
    room.receive(b, JSON.stringify({ t: 'body', body: 7 }));
    expect(told()).toBe(before + 1);
    // Back to the man: the entry is what it was before there was a choice.
    room.receive(a, JSON.stringify({ t: 'body', body: BODY.MALE }));
    expect(roster(b).players[0]).not.toHaveProperty('body');
    expect(told()).toBe(before + 2);
    // Before joining it is nothing.
    const c = peer();
    room.connect(c);
    room.receive(c, JSON.stringify({ t: 'body', body: BODY.FEMALE }));
    expect(c.texts).toEqual([]);
  });

  it('carries the character a peer picked in the roster, and the man without one', () => {
    const room = new Room();
    const pick = (body?: unknown) => {
      const c = peer();
      room.connect(c);
      room.receive(
        c,
        JSON.stringify({ t: 'join', name: 'p', ...(body === undefined ? {} : { body }) }),
      );
      return c;
    };
    const [a, b] = [pick(), pick(BODY.FEMALE)];
    // A body the game does not know is the man's too.
    pick(7);
    pick('1');
    pick(BODY.MALE);
    const list = roster(a).players;
    expect(list.map(p => p.body)).toEqual([
      undefined,
      BODY.FEMALE,
      undefined,
      undefined,
      undefined,
    ]);
    // The man's entry is what it was before there was a choice, and his rank (rank/).
    expect(Object.keys(list[0]).sort()).toEqual(['color', 'id', 'name', 'rank', 'team']);
    expect(roster(b).players).toEqual(list);
    // The look only: both stand in the same state but for where they spawned.
    ticks(room, SNAP_EVERY);
    const [sa, sb] = snap(a).players;
    expect(Object.keys(sb).sort()).toEqual(Object.keys(sa).sort());
    expect([sb.hp, sb.mode, sb.y]).toEqual([sa.hp, sa.mode, sa.y]);
  });

  it('sends every joined peer the roster with its own id, on every join and leave', () => {
    const room = new Room({}, ARENA);
    const a = join(room, 'Ann');
    expect(roster(a)).toMatchObject({ you: 0 });
    expect(names(a)).toEqual(['Ann']);

    const b = join(room, 'Bob');
    expect(roster(a).you).toBe(0);
    expect(roster(b).you).toBe(1);
    expect(names(a)).toEqual(['Ann', 'Bob']);
    expect(roster(a).players).toEqual(roster(b).players);

    room.disconnect(a);
    expect(names(b)).toEqual(['Bob']);
    expect(roster(b).you).toBe(1);
    expect(room.size).toBe(1);
  });

  it('sends nothing before the join, and ignores a second join and bad text', () => {
    const room = new Room({}, ARENA);
    const c = peer();
    room.connect(c);
    room.receive(c, 'nope');
    room.receive(c, '{"t":"other"}');
    expect(c.texts).toEqual([]);
    room.receive(c, JSON.stringify({ t: 'join', name: 'a' }));
    room.receive(c, JSON.stringify({ t: 'join', name: 'b' }));
    expect(names(c)).toEqual(['a']);
    expect(room.size).toBe(1);
  });

  it('keeps names unique and clean, within MAX_NAME', () => {
    const room = new Room({}, ARENA);
    const a = join(room, 'Bob');
    join(room, 'Bob');
    join(room, '  Bob ');
    join(room, 'x'.repeat(40));
    join(room, 'x'.repeat(40));
    join(room, '');
    join(room, 42);
    join(room, 'a\u0000\n b\t c');
    expect(names(a)).toEqual([
      'Bob',
      'Bob 2',
      'Bob 3',
      'x'.repeat(MAX_NAME),
      'x'.repeat(MAX_NAME - 2) + ' 2',
      'Player 5',
      'Player 6',
      'a b c',
    ]);
  });

  it('gives each player the smallest free id and the colour of its team', () => {
    const room = new Room({}, ARENA);
    const a = join(room, 'a');
    for (let n = 1; n < MAX_PLAYERS; n++) {
      join(room, `p${n}`);
    }
    const { players } = roster(a);
    expect(players.map(p => p.id)).toEqual([...players.keys()]);
    for (const p of players) {
      expect(p.color).toBe(TEAM_COLOR[p.team]);
      expect(p.color).toMatch(/^#[0-9a-f]{6}$/);
    }
    expect(TEAM_COLOR[0]).not.toBe(TEAM_COLOR[1]);

    // The room is full: told so, and the roster does not change.
    const late = join(room, 'late');
    expect(late.texts).toEqual([{ t: 'full' }]);
    expect(roster(a).players).toHaveLength(MAX_PLAYERS);
    expect(room.size).toBe(MAX_PLAYERS);

    // A freed id goes to the next one.
    room.disconnect(a);
    const b = join(room, 'b');
    expect(roster(b).you).toBe(0);
    expect(roster(b).players[0]).toMatchObject({ id: 0, name: 'b' });
  });

  it('honours rules.maxPlayers', () => {
    const room = new Room({ maxPlayers: 2 }, ARENA);
    join(room, 'a');
    join(room, 'b');
    expect(join(room, 'c').texts).toEqual([{ t: 'full' }]);
  });

  it('spawns at the first spawn of the team with nobody within 2 m, else round-robin', () => {
    const [red, blue] = ARENA.teams.map(t => t.spawns);
    const room = new Room({ maxPlayers: 40 }, ARENA);
    const a = join(room);
    ticks(room, SNAP_EVERY);
    const at = (c: Peer, id: number) => snap(c).players.find(p => p.id === id)!;
    expect([at(a, 0).x, at(a, 0).z, at(a, 0).yaw]).toEqual([red[0][0], red[0][2], red[0][3]]);
    // On the floor of the start room (1 m), not at 0: the host would drop him through it.
    expect(at(a, 0)).toMatchObject({ y: 1, vy: 0, ground: true });
    // The second joiner is blue and starts at the first blue spawn.
    const b = join(room);
    ticks(room, SNAP_EVERY);
    expect([at(b, 1).x, at(b, 1).z, at(b, 1).yaw]).toEqual([blue[0][0], blue[0][2], blue[0][3]]);

    // Walk away from red spawn 0 and back in: the next red joiner takes spawn 0 again.
    for (let k = 0; k < 60; k++) {
      room.receive(a, input(k, KEY.RIGHT));
      room.tick();
    }
    const c = join(room);
    ticks(room, SNAP_EVERY);
    expect(at(c, 2)).toMatchObject({ x: red[0][0], z: red[0][2] });

    // A team's next joiners take its spawns in turn: nobody within 2 m of anyone on his side.
    for (let n = 3; n < 2 * red.length; n++) {
      join(room);
    }
    ticks(room, SNAP_EVERY);
    const ps = snap(a).players;
    for (const p of ps) {
      for (const q of ps) {
        if (p !== q) {
          expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThanOrEqual(2);
        }
      }
    }
    // Every spawn point of a team is taken or within 2 m of a player: the next joiners still get one.
    for (let n = 0; n < 4; n++) {
      join(room);
    }
    ticks(room, SNAP_EVERY);
    expect(snap(a).players).toHaveLength(2 * red.length + 4);
  });
});

describe('Room: the map', () => {
  it('plays HIGHLINE unless it is given another map', () => {
    const room = new Room();
    const a = join(room);
    ticks(room, SNAP_EVERY);
    // On red's tower, at its first spawn.
    expect(snap(a).players[0]).toMatchObject({
      x: HIGHLINE.teams[0].spawns[0][0],
      y: HIGHLINE.teams[0].spawns[0][1],
      z: HIGHLINE.teams[0].spawns[0][2],
      ground: true,
    });
    const other = new Room({}, ARENA);
    const b = join(other);
    ticks(other, SNAP_EVERY);
    expect(snap(b).players[0]).toMatchObject({ x: ARENA.teams[0].spawns[0][0], y: 1 });
  });

  it('builds the map of the rules, and tells its key in the roster', () => {
    expect(roster(join(new Room())).map).toBe('highline');
    const moon = new Room({ map: 'tranquility' });
    const a = join(moon);
    expect(roster(a).map).toBe('tranquility');
    ticks(moon, SNAP_EVERY);
    expect(snap(a).players[0]).toMatchObject({
      x: MOON.teams[0].spawns[0][0],
      z: MOON.teams[0].spawns[0][2],
    });
  });

  it('plays HIGHLINE on an unknown key', () => {
    expect(roster(join(new Room({ map: 'nowhere' }))).map).toBe('highline');
  });
});

describe('Room: the host picks the map', () => {
  const pick = (room: Room, c: Peer, map: unknown) =>
    room.receive(c, JSON.stringify({ t: 'map', map }));

  it('takes the pick of the host only, a known map, and tells everyone', () => {
    const room = new Room();
    const [a, b] = [join(room, 'Ann'), join(room, 'Bob')];
    expect(roster(b)).toMatchObject({ host: 0, map: 'highline' });
    expect(roster(b).next).toBeUndefined();
    const sent = b.texts.length;
    pick(room, b, 'tranquility');
    pick(room, a, 'nowhere');
    pick(room, a, '__proto__');
    pick(room, a, 7);
    expect(b.texts).toHaveLength(sent);
    pick(room, a, 'tranquility');
    expect(roster(b)).toMatchObject({ host: 0, map: 'highline', next: 'tranquility' });
    // Picking the map played takes the pick back.
    pick(room, a, 'highline');
    expect(roster(b).next).toBeUndefined();
  });

  it('takes the insurgent city in deathmatch, survival and capture the flag alone', () => {
    for (const mode of MODES) {
      const room = new Room({ mode });
      const a = join(room, 'Ann');
      pick(room, a, 'revolt');
      expect(roster(a).next).toBe(
        ['deathmatch', 'survival', 'ctf'].includes(mode) ? 'revolt' : undefined,
      );
    }
  });

  it('ignores every pick under rules.lockMap: the room keeps rules.map', () => {
    const room = new Room({ map: 'tranquility', lockMap: true });
    const [a, b] = [join(room, 'Ann'), join(room, 'Bob')];
    const sent = b.texts.length;
    pick(room, a, 'highline');
    expect(b.texts).toHaveLength(sent);
    expect(roster(b)).toMatchObject({ host: 0, map: 'tranquility' });
    expect(roster(b).next).toBeUndefined();
  });

  it('hands the host over to the oldest player left, whose pick then counts', () => {
    const room = new Room();
    const [a, b, c] = [join(room, 'Ann'), join(room, 'Bob'), join(room, 'Cid')];
    room.disconnect(b);
    // A new player takes the free id 1, but Cid has been there longer.
    const d = join(room, 'Dan');
    room.disconnect(a);
    expect(roster(d).host).toBe(2);
    pick(room, d, 'tranquility');
    expect(roster(c).next).toBeUndefined();
    pick(room, c, 'tranquility');
    expect(roster(d).next).toBe('tranquility');
  });

  it('plays the pick from the next match on, never in the middle of one', () => {
    const room = new Room({ timeLimit: 2 });
    const a = join(room, 'Ann');
    pick(room, a, 'tranquility');
    ticks(room, 2 * TICK_HZ);
    expect(snap(a)).toMatchObject({ over: true });
    expect(roster(a)).toMatchObject({ map: 'highline', next: 'tranquility' });
    // Still on red's tower of Highline for the whole end screen.
    ticks(room, END_SCREEN * TICK_HZ - SNAP_EVERY);
    expect(snap(a).players[0]).toMatchObject({ z: HIGHLINE.teams[0].spawns[0][2] });
    ticks(room, 2 * SNAP_EVERY);
    expect(roster(a)).toMatchObject({ map: 'tranquility', host: 0 });
    expect(roster(a).next).toBeUndefined();
    expect(snap(a)).toMatchObject({ over: false, score: [0, 0], clock: 2 });
    expect(snap(a).players[0]).toMatchObject({
      x: MOON.teams[0].spawns[0][0],
      z: MOON.teams[0].spawns[0][2],
    });
  });

  it("builds the picked map and its bots' mesh while the end screen runs, not as the match starts", () => {
    const room = new Room({ timeLimit: 2, bots: 2 });
    const a = join(room, 'Ann');
    pick(room, a, 'tranquility');
    ticks(room, 2 * TICK_HZ);
    expect(snap(a)).toMatchObject({ over: true });
    const inner = room as unknown as { world: World; ready?: [string, World] };
    const [map, world] = inner.ready!;
    expect(map).toBe('tranquility');
    expect(navBuilt(world)).toBe(true);
    ticks(room, END_SCREEN * TICK_HZ + SNAP_EVERY);
    expect(roster(a).map).toBe('tranquility');
    expect(inner.world).toBe(world);
  });

  it('plays the pick at the next join once the room is empty', () => {
    const room = new Room();
    const a = join(room, 'Ann');
    pick(room, a, 'tranquility');
    room.disconnect(a);
    const b = join(room, 'Bob');
    expect(roster(b)).toMatchObject({ map: 'tranquility', host: 0 });
    ticks(room, SNAP_EVERY);
    expect(snap(b).players[0]).toMatchObject({ x: MOON.teams[0].spawns[0][0] });
  });
});
