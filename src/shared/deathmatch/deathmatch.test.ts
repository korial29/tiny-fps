import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { join, roster, ticks } from '../../../test/bot';
import { createPredictor } from '../../client/play/predict';
import { END_SCREEN, MAX_PLAYERS, TICK_HZ } from '../constants/core';
import { DOWN_TICKS } from '../constants/guns';
import { KITS, ROLE } from '../kit';
import { ROOFTOPS } from '../map';
import { MAPS } from '../maps';
import { eyeHeight } from '../physics';
import { canStand } from '../physics/collision';
import { decodeSnapshot } from '../protocol/decode';
import { encodeInput } from '../protocol/input';
import type { ServerText } from '../protocol/text';
import { Room } from '../room';
import type { Player } from '../room/shared';
import { EV, FLAG, KEY } from '../types';
import type { Conn, Input, PlayerState, Rules } from '../types';
import { hidden } from '../world';
import { DEATHMATCH_TIME, FFA, FRAG_LIMIT, PLAYER_COLORS } from '.';
import { havensOf } from './havens';

const arena = (rules: Partial<Rules> = {}) => new Room({ mode: 'deathmatch', ...rules });
const ends = (c: { texts: ServerText[] }) => c.texts.filter(m => m.t === 'end');
const gap = (a: PlayerState, b: PlayerState) => Math.hypot(a.x - b.x, a.z - b.z);
const input = (seq: number, keys = 0): Input => ({ keys, yaw: 0, pitch: 0, seq, view: 0 });
/** `by` puts `foe` down, who is up again at once for the next. */
const kill = (room: Room, by: Player, foe: Player) => {
  room.harm(foe, Infinity, by);
  foe.state.down = 0;
  foe.state.hp = 1;
};

describe('deathmatch: the room', () => {
  it('makes each of 16 players a team and a colour of his own', () => {
    const room = arena();
    const all = Array.from({ length: MAX_PLAYERS }, (_, k) => join(room, `p${k}`));
    const { players, mode, frags } = roster(all[0]);
    expect(new Set(players.map(p => p.team)).size).toBe(MAX_PLAYERS);
    expect(Math.min(...players.map(p => p.team))).toBe(FFA);
    expect(new Set(players.map(p => p.color))).toEqual(new Set(PLAYER_COLORS));
    expect(mode).toBe('deathmatch');
    expect(frags).toHaveLength(MAX_PLAYERS);
    // A team left is the next one's.
    room.disconnect(all[3]);
    const late = join(room, 'late');
    const now = roster(late).players;
    expect(now.find(p => p.id === roster(late).you)?.team).toBe(players[3].team);
  });

  it('leaves the flags at home whoever stands on them', () => {
    const room = arena();
    join(room, 'a');
    const [p] = room.players();
    for (const t of room.world.def.teams) {
      [p.state.x, p.state.y, p.state.z] = t.base;
      ticks(room, 5);
      expect(room.ctf.flags.map(f => f.state)).toEqual([FLAG.HOME, FLAG.HOME]);
    }
  });

  it('keeps the station off', () => {
    const room = arena({ map: 'tranquility' });
    join(room, 'a');
    const [p] = room.players();
    [p.state.x, p.state.y, p.state.z] = room.world.def.station!.post[0];
    expect(room.press(p)).toBe(false);
    expect(room.errands(room.players()).size).toBe(0);
  });

  it('ends at the frag limit with the winner, then starts again from 0 frags', () => {
    const room = arena();
    const a = join(room, 'a');
    join(room, 'b');
    const [p, q] = room.players();
    for (let k = 1; k < FRAG_LIMIT; k++) {
      kill(room, p, q);
    }
    room.tick();
    expect(ends(a)).toHaveLength(0);
    kill(room, p, q);
    room.tick();
    expect(ends(a)).toMatchObject([{ t: 'end', score: [0, 0], top: [p.info.id] }]);
    expect(room.ctf.winner()).toBe(p.info.team);
    ticks(room, END_SCREEN * TICK_HZ);
    expect(room.ctf.over).toBe(false);
    expect(roster(a).frags).toEqual([
      [p.info.id, 0],
      [q.info.id, 0],
    ]);
  });

  it('ends at the time limit, level at the top for a draw', () => {
    const room = arena({ timeLimit: 1 });
    const a = join(room, 'a');
    join(room, 'b');
    join(room, 'c');
    const [p, q] = room.players();
    kill(room, p, q);
    kill(room, q, p);
    ticks(room, TICK_HZ);
    expect(ends(a)).toMatchObject([{ top: [p.info.id, q.info.id] }]);
    expect(room.ctf.winner()).toBe(-1);
  });

  it('is a draw with everybody at 0', () => {
    const room = arena({ timeLimit: 1 });
    const a = join(room, 'a');
    join(room, 'b');
    ticks(room, TICK_HZ);
    expect(ends(a)).toMatchObject([{ top: [0, 1] }]);
  });

  it('takes the rules given over its own defaults', () => {
    const limits = ({ rules: { scoreLimit, timeLimit } }: Room) => [scoreLimit, timeLimit];
    expect(limits(arena())).toEqual([FRAG_LIMIT, DEATHMATCH_TIME]);
    expect(limits(arena({ scoreLimit: 5, timeLimit: 60 }))).toEqual([5, 60]);
  });
});

describe('deathmatch: the spawns', () => {
  it.each(Object.keys(MAPS))('puts a player back out of sight of his enemies on %s', map => {
    const room = arena({ map });
    const conns = Array.from({ length: 4 }, (_, k) => join(room, `p${k}`));
    const me = room.players()[0];
    const places = new Set<string>();
    let seq = 0;
    // A fixed spread of draws in place of luck: five random picks can all land on one hidden spot.
    let draw = 0;
    const random = vi.spyOn(Math, 'random').mockImplementation(() => (draw++ * 0.2 + 0.05) % 1);
    // Restored even when an assertion below fails, so later tests draw real random numbers.
    onTestFinished(() => random.mockRestore());
    for (let n = 0; n < 5; n++) {
      room.harm(me, Infinity);
      for (let k = 0; k < DOWN_TICKS; k++) {
        room.tick();
        room.receive(conns[0], encodeInput(input(seq++)));
      }
      expect(me.state.down).toBe(0);
      expect(me.state.hp).toBeGreaterThan(0);
      places.add(`${me.state.x} ${me.state.z}`);
      for (const { state: o } of room.players().slice(1)) {
        const chest: [number, number, number] = [me.state.x, me.state.y + 1.2, me.state.z];
        expect(gap(o, me.state)).toBeGreaterThan(9);
        expect(hidden(room.world, [o.x, o.y + eyeHeight(o), o.z], chest)).toBe(true);
      }
    }
    // The draw picks the spot: more than one place, not a fixed one.
    expect(places.size).toBeGreaterThan(1);
  });

  it.each(Object.keys(MAPS))('comes in only where a standing body fits on %s', map => {
    // A haven under Seraphfall's collar lintels pushed the player out on his first step, in sight.
    const { world } = arena({ map });
    for (const [x, y, z] of havensOf(world)) {
      expect(canStand({ x, y, z }, world), `${x} ${y} ${z}`).toBe(true);
    }
  });

  it.each(Object.keys(MAPS))('never starts two players side by side on %s', map => {
    const room = arena({ map });
    Array.from({ length: 8 }, (_, k) => join(room, `p${k}`));
    const nearest = () => {
      const all = room.players().map(p => p.state);
      return Math.min(...all.flatMap((a, i) => all.slice(i + 1).map(b => gap(a, b))));
    };
    // As they join, then at a new match.
    expect(nearest()).toBeGreaterThan(15);
    room.restart(room.players());
    expect(nearest()).toBeGreaterThan(15);
  });

  it('gives the marine his loaded pistol, at the start and each time he comes back', () => {
    const room = arena();
    const c = join(room, 'me');
    const me = room.players()[0];
    const pistol = { ammo: KITS[ROLE.MARINE].ammo, mag: KITS[ROLE.MARINE].mag };
    expect(me.state).toMatchObject(pistol);
    room.harm(me, Infinity);
    expect(me.state.ammo).toBe(-1);
    for (let k = 0; k < DOWN_TICKS; k++) {
      room.tick();
      room.receive(c, encodeInput(input(k)));
    }
    expect(me.state).toMatchObject(pistol);
    // Another class does not inherit it.
    room.receive(c, JSON.stringify({ t: 'body', body: 0, role: ROLE.NINJA }));
    expect(me.state.ammo).toBe(-1);
  });

  it('leaves the marine unarmed in capture the flag', () => {
    const room = new Room();
    join(room, 'me');
    expect(room.players()[0].state.ammo).toBe(-1);
  });

  it('keeps the predictor and the room in exact agreement through a respawn', () => {
    const room = new Room({ mode: 'deathmatch' }, ROOFTOPS);
    let last: ArrayBuffer | undefined;
    const texts: ServerText[] = [];
    const conn: Conn = {
      send: d => (typeof d === 'string' ? texts.push(JSON.parse(d)) : (last = d)),
    };
    room.connect(conn);
    room.receive(conn, JSON.stringify({ t: 'join', name: 'me' }));
    join(room, 'foe');
    const [me] = room.players();
    const own = createPredictor(room.world);
    own.you(me.info.id, me.info.team, me.info.role);
    // Inputs arrive LAG ticks late: the client has that many unacked all along.
    const LAG = 6;
    const sent: Input[] = [];
    const predicted: (PlayerState | undefined)[] = [];
    const pick = ({ x, y, z, vx, vy, vz, down, hp }: PlayerState) => [
      ...[x, y, z, vx, vy, vz],
      ...[down, hp],
    ];
    let [respawns, back, compared] = [0, -1, 0];
    for (let k = 0; k < DOWN_TICKS + 120; k++) {
      sent.push(own.step({ keys: KEY.FORWARD, yaw: 0.5, pitch: 0 }));
      const now = own.me(1);
      predicted.push(now && { ...now });
      if (k === 30) {
        room.harm(me, Infinity);
      }
      room.tick();
      const late = k - LAG;
      if (late >= 0) {
        const lying = me.state.down > 0;
        room.receive(conn, encodeInput(sent[late]));
        if (lying && !me.state.down) {
          back = k;
        }
        // Off what the host alone decides: the hit, then the place he comes back to.
        const settled = (k < 30 || late > 34) && (back < 0 || late > back + 2);
        if (predicted[late] && settled) {
          expect(pick(predicted[late]!)).toEqual(pick(me.state));
          compared++;
        }
      }
      if (last) {
        own.snapshot(decodeSnapshot(last)!, k * (1000 / TICK_HZ));
        last = undefined;
      }
      respawns += own.events().ev & EV.RESPAWN ? 1 : 0;
    }
    expect(back).toBeGreaterThan(0);
    expect(respawns).toBe(1);
    expect(compared).toBeGreaterThan(DOWN_TICKS);
  });
});

describe('deathmatch: the bots', () => {
  it.each(Object.keys(MAPS))(
    'arm themselves and put each other down on %s',
    map => {
      const room = arena({ map, bots: 8, scoreLimit: 1000 });
      const c = join(room, 'me');
      let armed = 0;
      for (let k = 0; k < 5400; k++) {
        room.tick();
        armed = Math.max(armed, room.players().filter(p => p.bot && p.state.ammo > 0).length);
      }
      const frags = c.texts.filter(m => m.t === 'frag').length;
      expect(frags).toBeGreaterThan(2);
      expect(armed).toBeGreaterThan(0);
    },
    60_000,
  );
});
