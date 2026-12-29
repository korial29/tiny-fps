// The caves' brood on the walls and the ceiling, in the room (docs/CAVES.md "Walls and ceiling"): its lairs, its
// turns, the warning his page has before each drop, what a drop costs, and the body the hits meet up there.
import { describe, expect, it } from 'vitest';
import { LAIRS, act, ambush, caves, walk } from '../../../../test/caves';
import { snap } from '../../../../test/room';
import type { Peer } from '../../../../test/room';
import { strike } from '../../blade';
import { ALOFT, LAIN } from '../../caves/data';
import type { Lair } from '../../caves/types';
import { TICK_HZ } from '../../constants/core';
import { CEILING, CEILING_HEAD } from '../../constants/health';
import { headOn } from '../../headshot/line';
import { heightOf } from '../../physics';
import { crowd } from '../../physics/crowd';
import { HANG } from '../../physics/ceiling';
import { overhead } from '../../physics/state';
import { fly, cylinder } from '../../plasma';
import type { Flying } from '../../plasma';
import { beam } from '../../rail';
import type { Room } from '../../room';
import { girthOf, tallOf } from '../../survival/crawler/body';
import { burstOf } from '../../survival/limbs';
import { KEY, LIMB, MODE, NOBODY, SIDE } from '../../types';
import type { PlayerState } from '../../types';
import type { Player } from '../shared';
import { enter } from './body';

type Vec3 = [number, number, number];
const WALL: Lair = { at: [45.6, 4, 34], yaw: -Math.PI / 2, on: 'wall' };
const ROOF: Lair = { at: [40, 9, 34], yaw: 1, on: 'ceiling' };
const up = (room: Room): Player[] => room.players().filter(p => p.bot && !p.state.down);
const place = ({ x, y, z }: PlayerState): Vec3 => [x, y, z];
/** He is moved near the east wall, in the zone or out of it. */
const by = (room: Room, man: Player, z: number): void => {
  Object.assign(man.state, { x: 38, y: 1, z, vx: 0, vy: 0, vz: 0 });
  act(room, man);
};
const later = (room: Room, man: Player, n: number, keys = 0): void => {
  for (let k = 0; k < n; k++) {
    man.state.hp = 8;
    act(room, man, keys);
  }
};

describe('caves: the lairs on the wall and the ceiling', () => {
  it('hold their xenomorphs still until he steps into the zone', () => {
    const { room, man } = caves({ ambushes: [ambush({ lairs: [ROOF, WALL], count: 2 })] });
    by(room, man, 40);
    later(room, man, 10);
    const [c, w] = up(room);
    expect(up(room)).toHaveLength(2);
    expect([c.state.mode, c.state.wall, w.state.mode, w.state.wall]).toEqual([
      MODE.CLING,
      SIDE.CEILING,
      MODE.CLING,
      SIDE.EAST,
    ]);
    expect(c.state.y).toBeCloseTo(9 - CEILING.H, 5);
    const at = [place(c.state), place(w.state)];
    later(room, man, 5 * TICK_HZ);
    expect([place(c.state), place(w.state)]).toEqual(at);
    expect(room.ctf.caves!.runs[0].on).toBe(false);
    by(room, man, 31);
    // Within the leap of the one on the wall.
    man.state.x = 41;
    later(room, man, 3 * TICK_HZ);
    expect(room.ctf.caves!.runs[0]).toMatchObject({ on: true, sent: 2 });
    expect(place(c.state)).not.toEqual(at[0]);
    expect(place(w.state)).not.toEqual(at[1]);
  });

  it('are left once one of them is hurt, wherever he is', () => {
    const { room, man } = caves({ ambushes: [ambush({ lairs: [ROOF, WALL], count: 2 })] });
    by(room, man, 40);
    later(room, man, 3);
    room.harm(up(room)[0], 1, man);
    act(room, man);
    expect([room.ctf.caves!.runs[0].on, room.ctf.caves!.waiting.size]).toEqual([true, 0]);
  });

  it('hold LAIN.MOST at once, none for a part yet to come', () => {
    const lairs = Array.from({ length: 6 }, (_, k): Lair => ({ ...ROOF, at: [40, 9, 20 + k] }));
    const { room, man } = caves({
      ambushes: [ambush({ lairs, count: 6 }), ambush({ lairs, count: 6, part: 1 })],
    });
    by(room, man, 40);
    later(room, man, 20);
    expect(up(room)).toHaveLength(LAIN.MOST);
    expect(room.ctf.caves!.runs[1].early).toBe(0);
  });

  it('let a crawler and a zombie down on the floor, and never hold them before he comes', () => {
    for (const kind of ['crawler', 'zombie'] as const) {
      const { room, man } = caves({ ambushes: [ambush({ lairs: [ROOF, WALL], count: 2, kind })] });
      by(room, man, 40);
      later(room, man, 5);
      expect(up(room)).toHaveLength(0);
      by(room, man, 31);
      later(room, man, 1);
      expect(up(room)).toHaveLength(2);
      for (let k = 0; k < 5 * TICK_HZ; k++) {
        later(room, man, 1);
        expect(up(room).some(p => p.state.mode === MODE.CLING)).toBe(false);
      }
    }
  });

  it('are held afresh once he is back from a death', () => {
    const { room, man } = caves({ ambushes: [ambush({ lairs: [ROOF, WALL], count: 2 })] });
    by(room, man, 40);
    later(room, man, 3);
    room.harm(man, Infinity);
    for (let k = 0; man.state.down && k < 1200; k++) {
      act(room, man);
    }
    by(room, man, 40);
    later(room, man, 3);
    expect([up(room).length, room.ctf.caves!.waiting.size]).toEqual([2, 2]);
  });
});

interface Fight {
  drops: { id: number; k: number; warned: number }[];
  share: number;
}
/** `secs` of nine xenomorphs against him, who walks along the wall and back. */
const fight = (room: Room, conn: Peer, man: Player, secs: number): Fight => {
  const was = new Map<number, boolean>();
  const warned = new Map<number, number>();
  const out: Fight = { drops: [], share: 0 };
  let [aloft, all] = [0, 0];
  for (let k = 0; k < secs * TICK_HZ; k++) {
    man.state.hp = 8;
    // Not off to the next part, nor under the acid of one that died.
    if (man.state.z < 24) {
      by(room, man, 34);
    }
    man.state.yaw = Math.floor(k / 120) % 2 ? Math.PI : 0;
    act(room, man, Math.floor(k / 60) % 4 ? KEY.FORWARD : 0);
    const { diver, dive } = snap(conn).caves!;
    for (const { info, state, bot } of up(room)) {
      const { id } = info;
      const now = overhead(state);
      all++;
      aloft += +bot!.aloft;
      if (was.get(id) && !now) {
        out.drops.push({ id, k, warned: warned.get(id) ?? 0 });
      }
      was.set(id, now);
      warned.set(id, diver === id && dive > 0 ? (warned.get(id) ?? 0) + 1 : 0);
    }
  }
  out.share = aloft / all;
  return out;
};

describe('caves: a fight', () => {
  const { room, conn, man } = caves({ ambushes: [ambush({ count: 2 })] });
  by(room, man, 31);
  act(room, man);
  // Nine of them, whatever the ambushes let go after him at once (AT_ONCE).
  for (let k = up(room).length; k < 9; k++) {
    enter(room, 'xeno', LAIRS[k % LAIRS.length], 0);
  }
  room.roster();
  const blows: { hp: number; air: boolean }[] = [];
  const harm = room.harm.bind(room);
  room.harm = (foe, hp, who, ...rest) => {
    if (foe === man && who) {
      blows.push({ hp: room.bite(who, hp), air: !who.state.ground });
    }
    return harm(foe, hp, who, ...rest);
  };
  const { drops, share } = fight(room, conn, man, 60);

  it('takes about a third of the brood over the walls and the ceiling', () => {
    expect(share).toBeGreaterThan(0.2);
    expect(share).toBeLessThan(0.45);
    expect(drops.length).toBeGreaterThan(4);
  });

  it('warns his page, off the wire, for half a second before each drop', () => {
    // The host's count is ALOFT.WARN; a frame every other tick tells it at once or a tick late.
    expect(Math.min(...drops.map(d => d.warned))).toBeGreaterThanOrEqual(ALOFT.WARN - 1);
    expect(Math.max(...drops.map(d => d.warned))).toBeLessThanOrEqual(ALOFT.WARN);
  });

  it('never drops two on him within ALOFT.GAP', () => {
    const gaps = drops.slice(1).map((d, i) => d.k - drops[i].k);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(ALOFT.GAP);
  });

  it('costs no more health a blow from above than from the floor', () => {
    const [above, floor] = [blows.filter(b => b.air), blows.filter(b => !b.air)];
    expect(above.length).toBeGreaterThan(0);
    expect(floor.length).toBeGreaterThan(0);
    const most = (list: typeof blows): number => Math.max(...list.map(b => b.hp));
    expect(most(above)).toBeLessThanOrEqual(most(floor));
  });

  it('tells no page of a drop when there is none', () => {
    const calm = caves();
    later(calm.room, calm.man, 6);
    expect(snap(calm.conn).caves).toMatchObject({ diver: NOBODY, dive: 0 });
  });
});

describe('caves: one under the ceiling, hit', () => {
  const start = () => {
    const c = caves({ ambushes: [ambush({ lairs: [ROOF], count: 1 })] });
    by(c.room, c.man, 40);
    later(c.room, c.man, 3);
    return { ...c, foe: up(c.room)[0] };
  };

  it('is the same body on the host and on his page', () => {
    const { conn, foe } = start();
    const seen = snap(conn).players.find(p => p.id === foe.info.id)!;
    expect(place(seen)).toEqual(place(foe.state));
    expect([seen.mode, seen.wall]).toEqual([foe.state.mode, foe.state.wall]);
    for (const f of [foe.state, seen]) {
      expect([heightOf(f), tallOf(f), girthOf(f)]).toEqual([CEILING.H, CEILING.H, CEILING.R]);
    }
    const soft = [foe.state, seen].map(f => crowd([f], { ...f, id: 99, mode: MODE.GROUND }));
    expect(soft[0]).toEqual(soft[1]);
  });

  it('is met by the shots at it against the rock, not under it, and not by a cut from the floor', () => {
    const { room, man, foe } = start();
    const { x, y, z, yaw } = foe.state;
    const o: Vec3 = [x - 6, 2.6, z];
    const at = (h: number): [Vec3, Vec3] => {
      const d = [x - o[0], y + h - o[1], 0];
      const n = Math.hypot(...d);
      return [o, [d[0] / n, d[1] / n, 0]];
    };
    expect(cylinder(...at(0.3), foe.state, girthOf(foe.state), tallOf(foe.state))).toBeLessThan(9);
    // Where a body standing 1.8 m tall under the rock would be: nothing.
    expect(cylinder(...at(-0.8), foe.state, girthOf(foe.state), tallOf(foe.state))).toBe(Infinity);
    const ball = { x: o[0], y: o[1], z: o[2], left: 30, burst: false, power: 0 };
    const [, d] = at(0.3);
    const b = { ...ball, dx: d[0], dy: d[1], dz: d[2] } as Flying;
    expect(fly(room.world, b, 20, [foe.state])).toBe(foe.state);
    const under = { ...man.state, x: x - 3, z, yaw: -Math.PI / 2, pitch: 1.14 };
    expect(beam(room.world, under, [foe.state]).hit).toBe(foe.state);
    // Its head ahead of its middle, where it looks.
    const [hx, hz] = [
      x - Math.sin(yaw) * CEILING_HEAD.AHEAD,
      z - Math.cos(yaw) * CEILING_HEAD.AHEAD,
    ];
    expect(headOn(foe.state, [hx, 1, hz], [0, 1, 0], 1)).toBe(true);
    expect(headOn(foe.state, [2 * x - hx, 1, 2 * z - hz], [0, 1, 0], 1)).toBe(false);
    expect(burstOf(foe.state, hx, y, hz)).toBe(LIMB.HEAD);
    expect(strike(room.world, { ...man.state, x, z }, [foe.state])).toEqual([]);
  });

  it('falls dead to the floor', () => {
    const { room, man, foe } = start();
    room.harm(foe, Infinity, man);
    later(room, man, 90);
    expect(foe.state.down).toBeGreaterThan(0);
    expect(foe.state.y).toBe(1);
    expect(foe.state.mode).toBe(MODE.GROUND);
  });

  it('comes down unhurt', () => {
    const { room, man, foe } = start();
    by(room, man, 31);
    const { hp } = foe.state;
    let down = 0;
    for (let k = 0; k < 20 * TICK_HZ && !down; k++) {
      later(room, man, 1);
      down = +foe.state.ground;
    }
    expect([down, foe.state.hp]).toEqual([1, hp]);
  });
});

describe('their health', () => {
  // The user, 2026-12-29: a xenomorph 4 (survival's has 6), a spider down at the first hit.
  it.each([
    ['crawler', 2],
    ['xeno', 4],
  ] as const)('of a %s is %i', (kind, hp) => {
    const { room, man } = caves({ ambushes: [ambush({ count: 1, kind })] });
    walk(room, man, 30);
    const [foe] = up(room);
    expect([room.kit(foe).hp, foe.state.hp]).toEqual([hp, hp]);
  });
});

describe('a hit', () => {
  const fired = (kind: 'crawler' | 'xeno', power: number) => {
    const { room, man } = caves({ ambushes: [ambush({ count: 1, kind })] });
    walk(room, man, 30);
    const [foe] = up(room);
    const { x, y, z } = foe.state;
    const by = man.info;
    const ball = { x: x - 1, y: y + 0.3, z, dx: 1, dy: 0, dz: 0, left: 5, bounces: 0 };
    room.fly({ ...ball, id: 1, by: by.id, team: by.team, power } as Flying, 2);
    return foe.state;
  };
  it.each([0, 1])('of the power %i puts a spider down at once, no xenomorph', power => {
    expect(fired('crawler', power).down).toBeGreaterThan(0);
    expect(fired('xeno', power).down).toBe(0);
  });
  it('of a blow of one, or a share of one, puts a spider down', () => {
    const { room, man } = caves({ ambushes: [ambush({ count: 1, kind: 'crawler' })] });
    walk(room, man, 30);
    const [foe] = up(room);
    expect(room.shot(foe, 0.25, man, 1, 0)).toBe(true);
  });
});

describe('the ceiling', () => {
  it('is for the caves’ xenomorphs alone', () => {
    const { room, man } = caves({ ambushes: [ambush({ count: 1 })] });
    walk(room, man, 30);
    expect(room.kit(up(room)[0]).ceiling).toBe(HANG);
    expect(room.kit(man).ceiling).toBeUndefined();
    const crawler = caves({ ambushes: [ambush({ count: 1, kind: 'crawler' })] });
    walk(crawler.room, crawler.man, 30);
    expect(crawler.room.kit(up(crawler.room)[0]).ceiling).toBeUndefined();
  });
});
