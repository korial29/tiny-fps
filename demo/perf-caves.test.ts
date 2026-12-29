// The perf page's caves (perf-caves.ts): the match is conquest's, its six parts share the play, and it lasts.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { FOUND } from '../src/shared/caves/data';
import { LEVEL, SWUM } from '../src/shared/caves/drowned.data';
import { boarded } from '../src/shared/caves/state';
import { PART } from '../src/shared/caves/types';
import type { Part } from '../src/shared/caves/types';
import { TICK_HZ } from '../src/shared/constants/core';
import { MODE } from '../src/shared/types';
import { mapOf } from '../src/shared/maps';
import { navOf, path } from '../src/shared/nav';
import { Room } from '../src/shared/room';
import { readyCaves } from '../src/shared/room/caves/ready';
import { courseOf, escapeOf, guide } from './perf-caves';

// The mentor's face is drawn on a canvas.
vi.mock('./conquest/advisor/portrait', () => ({ radioFace: () => Promise.resolve(undefined) }));

const LENGTH = 180;

beforeAll(readyCaves);

const start = () => {
  const { rules } = escapeOf('caves', 'survival', null)!;
  const room = new Room(rules, mapOf('caves', 'survival'));
  const me = { send: () => undefined };
  room.connect(me);
  room.receive(me, JSON.stringify({ t: 'join', name: 'perf' }));
  const course = guide(room);
  const man = room.humans()[0];
  /** Ticks to `t` seconds of the play. */
  let t0 = 0;
  const to = (t: number) => {
    while (room.ticks < t0 + t * TICK_HZ) {
      room.tick();
    }
  };
  return { room, man, course, to, begin: () => (t0 = room.ticks) };
};

describe('perf caves', () => {
  it('is the conquest’s first level alone, for the class asked', () => {
    expect(escapeOf('highline', 'survival', null)).toBeUndefined();
    expect(escapeOf('caves', 'ctf', null)).toBeUndefined();
    const { rules, client } = escapeOf('caves', 'survival', 'hunter')!;
    expect(rules).toMatchObject({ map: 'caves', escape: true, ranked: true });
    expect(client).toMatchObject({ role: 'hunter', goal: 'escape' });
    expect(client.call!.words).toBeTruthy();
    expect(escapeOf('caves', 'survival', 'xeno')!.client.role).toBe('marine');
  });

  it('shares the length between the six parts, the drowned tunnel, the clearing, the landing and the ship at its end', () => {
    expect(courseOf(LENGTH).map(s => [s.t, s.at ?? s.part])).toEqual([
      [0, 0],
      [30, 1],
      [60, 2],
      [74, 'dive'],
      [82, 'chamber'],
      [90, 3],
      [120, 4],
      [150, 5],
      [153, 'clearing'],
      [167, 'landing'],
      [175, 'aboard'],
    ]);
    // Never before the last part, nor out of order, in a play too short for them.
    const short = courseOf(6).map(s => s.t);
    expect(short).toEqual([...short].sort((a, b) => a - b));
  });

  it('begins each part at its checkpoint with his finds, and the match never ends before the play', () => {
    const { room, man, course, to, begin } = start();
    to(1);
    begin();
    course.start(LENGTH);
    const { parts, scenes } = room.world.def.caves!;
    const { on } = scenes.find(s => s.kind === 'threat')!;
    for (const { t, part, at } of courseOf(LENGTH)) {
      if (part === PART.NEST) {
        // Down when the next part begins: he is up for it.
        room.harm(man, Infinity);
        expect(man.state.down).toBeGreaterThan(0);
      }
      to(t + 0.1);
      const caves = room.world.caves!;
      expect([t, caves.part, !!man.state.down]).toEqual([t, part, false]);
      if (at === 'dive' || at === 'chamber') {
        // Swimming under the water, on the tunnel's own way.
        const [sx, , sz] = SWUM[at === 'dive' ? 3 : 7];
        expect(Math.hypot(man.state.x - sx, man.state.z - sz)).toBeLessThan(0.5);
        expect([man.state.mode, man.state.y < LEVEL - 3]).toEqual([MODE.SWIM, true]);
        expect(caves.called).toBe(false);
        continue;
      }
      const [x, , z] = at === 'aboard' ? parts[part].goal : parts[part].back;
      const mid = (i: number) => (on.min[i] + on.max[i]) / 2;
      const [px, pz] = at && at !== 'aboard' ? [mid(0), mid(2)] : [x, z];
      expect(Math.hypot(man.state.x - px, man.state.z - pz)).toBeLessThan(0.5);
      expect(caves.found).toBe((part > 0 ? FOUND.first : 0) | (part > 1 ? FOUND.second : 0));
      expect(caves.called).toBe(!!at);
      expect(boarded(caves)).toBe(at === 'aboard');
      if (!at && part === PART.ASCENT) {
        // Up the ramp before its time: back where he was, and nothing won.
        const [gx, gy, gz] = parts[part].goal;
        Object.assign(man.state, { x: gx, y: gy, z: gz });
        room.tick();
        expect([man.state.x, man.state.z]).toEqual([x, z].map(Math.fround));
      }
    }
    // The ship leaves whole, whatever the monkey presses.
    room.ctf.caves!.skip = true;
    to(LENGTH - 0.1);
    expect([boarded(room.world.caves), room.ctf.over]).toEqual([true, false]);
    room.stop();
  });

  it('gives the monkey a way to each part’s goal', () => {
    const { room, course } = start();
    const nav = navOf(room.world, true);
    room.world.def.caves!.parts.forEach(({ back: [x, y, z] }, part) => {
      room.ctf.caves!.begin(part as Part);
      const goal = course.goal()!;
      const end = path(nav, room.world, [x, y, z], goal).at(-1)!.to;
      expect([part, Math.hypot(end[0] - goal[0], end[2] - goal[2]) < 3]).toEqual([part, true]);
    });
    room.stop();
  });

  it('clears the brood and the ambushes under way at each part', () => {
    const { room, man, course, to, begin } = start();
    begin();
    course.start(LENGTH);
    to(31);
    const a = room.world.def.caves!.ambushes.find(b => b.part === PART.TUNNELS)!;
    const mid = (i: number) => (a.on.min[i] + a.on.max[i]) / 2;
    Object.assign(man.state, { x: mid(0), y: a.on.min[1] + 0.1, z: mid(2) });
    to(34);
    const before = room.players().filter(p => p.bot);
    expect(before.length).toBeGreaterThan(0);
    to(60.1);
    const after = new Set(room.players());
    expect(before.some(p => after.has(p))).toBe(false);
    room.stop();
  });
});
