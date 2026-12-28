// The infiltration's weak spots in a room (weak/, room/weak.ts), a rule of docs/INFILTRATION.md each.
// test/fort.ts WEAK_WORLD has a cracked wall, a window and a grate in the fort's outer wall.
import { describe, expect, it } from 'vitest';
import { FORT_WORLD, WEAK, WEAK_WORLD, infiltrate, put } from '../../../test/fort';
import { input, snap, ticks } from '../../../test/room';
import { PLAYER_R } from '../constants/core';
import { SHOT_HEARD } from '../infiltration/data';
import { ALERT } from '../infiltration/types';
import type { Vec3 } from '../infiltration/types';
import { ROLE } from '../kit';
import { navOf, path } from '../nav';
import { KEY, MODE } from '../types';
import type { PlayerState } from '../types';
import { BLOWS, BLOW_HEARD } from '../weak/data';
import { setWeak, takeWeak } from '../weak';
import { build, hidden } from '../world';

type Match = ReturnType<typeof infiltrate>;

const [WALL, WINDOW, GRATE] = [0, 1, 2];
const KATANA = { blade: true, wield: true, ammo: -1 };
/** In front of each, outside, a step from it. */
const FRONT: Vec3[] = [
  [21, 1, 21.3],
  [-21, 1, 21.3],
  [41, 1, 21.3],
];

const weak = (): Match => {
  const m = infiltrate({}, WEAK_WORLD);
  // The garrison out of it: none sees him, and the officer keeps the match going.
  m.blue.slice(1).forEach(p => Object.assign(p.state, { down: 1, x: 48, z: -48, hp: 0 }));
  return m;
};
const spots = (m: Match) => m.room.world.weak!;
const opens = (m: Match) => spots(m).map(s => s.open);
const events = (m: Match) => m.conn.texts.filter(t => t.t === 'weak');
const step = (m: Match, keys: number, yaw = 0) => {
  m.room.receive(m.conn, input((m.man.ack + 1) & 0xffff, keys, yaw));
  m.room.tick();
};
/** The player before the weak spot `k` with `over`, one click of `keys`, then `n` steps held there. */
const hit = (m: Match, k: number, over: Partial<PlayerState> = {}, held = 0, n = 70, yaw = 0) => {
  put(m.man, FRONT[k], yaw);
  Object.assign(m.man.state, over);
  for (let i = 0; i < n; i++) {
    step(m, held | (i < 4 ? KEY.FIRE | (over.wield ? KEY.BLADE : 0) : 0), yaw);
    put(m.man, FRONT[k], yaw);
  }
};

describe('a weak spot, broken by hand', () => {
  it('takes its own count of blows, one a swing, and is told at each', () => {
    for (const k of [WALL, WINDOW, GRATE]) {
      const m = weak();
      const { kind } = WEAK[k];
      for (let n = 1; n <= BLOWS[kind]; n++) {
        expect([kind, n, spots(m)[k].open]).toEqual([kind, n, false]);
        hit(m, k, KATANA);
        expect([kind, spots(m)[k].blows]).toEqual([kind, n]);
      }
      expect(opens(m)).toEqual([0, 1, 2].map(j => j === k));
      expect(events(m).map(e => [e.k, e.kind, !!e.open])).toEqual(
        Array.from({ length: BLOWS[kind] }, (_, n) => [k, kind, n === BLOWS[kind] - 1]),
      );
      expect(events(m)[0].at[0]).toBe((WEAK[k].min[0] + WEAK[k].max[0]) / 2);
      ticks(m.room, 3);
      expect(snap(m.conn).sneak!.weak![k]).toEqual({ blows: BLOWS[kind], open: true });
    }
  });

  it('takes the blows of every class', () => {
    for (const role of [ROLE.MARINE, ROLE.NINJA, ROLE.XENO, ROLE.HUNTER]) {
      const m = weak();
      m.man.info.role = role;
      const over = role === ROLE.MARINE ? { fists: true, ammo: 0, mag: 0 } : KATANA;
      hit(m, WALL, role === ROLE.XENO ? {} : over, role === ROLE.MARINE ? KEY.FISTS : 0);
      expect([role, spots(m)[WALL].blows]).toEqual([role, 1]);
    }
  });

  it('is out of a swing’s reach, behind him, or behind a wall', () => {
    const m = weak();
    hit(m, WALL, KATANA, 0, 70, Math.PI);
    expect(spots(m)[WALL].blows).toBe(0);
    FRONT.push([21, 1, 26], [18, 1, 21.3]);
    hit(m, 3, KATANA);
    hit(m, 4, KATANA, 0, 70, Math.PI / 2);
    FRONT.length = 3;
    expect(spots(m)[WALL].blows).toBe(0);
  });

  it('never opens to a guard’s blow nor to his shots', () => {
    const m = weak();
    const g = m.blue[4];
    for (const over of [KATANA, { ammo: 50, mag: 10, blade: false, wield: false }]) {
      Object.assign(g.state, { down: 0, hp: 10, ...over });
      g.info.team = 1;
      put(g, [-21, 1, 18.7], Math.PI);
      m.room.shoot(g, m.room.ticks & 0xffff);
      m.room.cut(g, undefined);
      ticks(m.room, 5);
    }
    expect(spots(m).map(s => s.blows)).toEqual([0, 0, 0]);
    expect(opens(m)).toEqual([false, false, false]);
  });
});

describe('a weak spot, heard', () => {
  /** Whether a guard `d` metres from the middle of `k` turns to the blow. */
  const heard = (k: number, d: number, crouched: boolean): boolean => {
    const m = weak();
    const g = m.blue[4];
    const { min, max } = WEAK[k];
    const at = [(min[0] + max[0]) / 2, 0, 20];
    const w = m.room.ctf.sneak!.guards.get(g.info.id)!;
    put(m.man, FRONT[k]);
    Object.assign(m.man.state, KATANA);
    for (let i = 0; i < 40; i++) {
      Object.assign(g.state, { down: 0, hp: 10 });
      // Along the wall, looking away.
      put(g, [at[0] + (at[0] > 0 ? -d : d), 1, 19.1], 0);
      step(m, (crouched ? KEY.CROUCH : 0) | KEY.BLADE | (i < 4 ? KEY.FIRE : 0));
      put(m.man, FRONT[k]);
    }
    expect(spots(m)[k].blows).toBe(1);
    expect(m.man.state.mode === MODE.CROUCH).toBe(crouched);
    expect(events(m)[0].low).toBe(crouched || undefined);
    expect(m.room.ctf.sneak!.alarm).toBe(false);
    return w.place !== undefined;
  };

  it('is by its kind, and a window by how low he keeps, never an alarm', () => {
    for (const k of [WALL, WINDOW, GRATE]) {
      for (const crouched of [true, false]) {
        const reach = BLOW_HEARD[WEAK[k].kind][crouched ? 0 : 1];
        const say = [WEAK[k].kind, crouched];
        expect([...say, heard(k, reach - 1.5, crouched)]).toEqual([...say, true]);
        expect([...say, heard(k, reach + 1.5, crouched)]).toEqual([...say, false]);
      }
    }
  });
});

describe('a weak spot, shot or blown', () => {
  const fire = (k: number, over: Partial<PlayerState>, role: number = ROLE.MARINE) => {
    const m = weak();
    m.man.info.role = role;
    put(m.man, [FRONT[k][0], 1, 26]);
    m.man.state.pitch = k === GRATE ? -0.18 : 0;
    Object.assign(m.man.state, over);
    return m;
  };

  it('breaks at once under a shot, as loud as a gun', () => {
    for (const k of [WALL, WINDOW, GRATE]) {
      const m = fire(k, { ammo: 50, mag: 10 });
      const g = m.blue[4];
      m.room.shoot(m.man, m.room.ticks & 0xffff);
      for (let i = 0; i < 20; i++) {
        Object.assign(g.state, { down: 0, hp: 10 });
        put(g, [FRONT[k][0], 1, 21 - SHOT_HEARD], 0);
        m.room.tick();
      }
      expect(opens(m)).toEqual([0, 1, 2].map(j => j === k));
      expect(events(m)).toMatchObject([{ t: 'weak', k, open: true }]);
      expect(m.room.ctf.sneak!.wire().alert).toBe(ALERT.SEARCHING);
    }
  });

  it('breaks under the rail’s bolt, a bouncing shard and a blast beside it, not across the yard', () => {
    const rail = fire(WALL, { rail: 120, railed: true, ammo: -1 });
    for (let i = 0; i < 240 && !spots(rail)[WALL].open; i++) {
      step(rail, KEY.RAIL | (i % 60 < 50 ? KEY.FIRE : 0));
    }
    expect(opens(rail)).toEqual([true, false, false]);

    const flak = fire(WINDOW, { flak: 3, shells: 2, flaked: true, ammo: -1 });
    for (let i = 0; i < 90; i++) {
      step(flak, KEY.RAIL | KEY.RIFLE | (i === 60 ? KEY.FIRE : 0));
    }
    expect(opens(flak)).toEqual([false, true, false]);

    for (const [x, open] of [
      [24, true],
      [27, false],
    ] as const) {
      const m = fire(WALL, { rockets: 3, tubes: 1, rocketed: true, ammo: -1 });
      m.man.state.x = x;
      for (let i = 0; i < 200; i++) {
        put(m.man, [x, 1, 26]);
        step(m, KEY.BLADE | KEY.RAIL | (i > 60 && i < 64 ? KEY.FIRE : 0));
      }
      expect([x, spots(m)[WALL].open]).toEqual([x, open]);
    }
  });
});

describe('a weak spot in the way', () => {
  const wall: [Vec3, Vec3] = [
    [21, 2.5, 25],
    [21, 2.5, 15],
  ];
  const pane: [Vec3, Vec3] = [
    [-21, 2.5, 25],
    [-21, 2.5, 15],
  ];

  it('stops sight closed, but for a window, which stops shots alone', () => {
    const w = build(WEAK_WORLD);
    expect([hidden(w, ...wall, true), hidden(w, ...wall)]).toEqual([true, true]);
    expect([hidden(w, ...pane, true), hidden(w, ...pane)]).toEqual([false, true]);
    setWeak(w, WALL, 3, true);
    setWeak(w, WINDOW, 1, true);
    expect([hidden(w, ...wall), hidden(w, ...pane)]).toEqual([false, false]);
  });

  it('stops a body closed and lets it through open', () => {
    const m = weak();
    const run = () => {
      put(m.man, FRONT[WALL]);
      for (let k = 0; k < 60; k++) {
        step(m, KEY.FORWARD);
      }
      return m.man.state.z;
    };
    expect(run()).toBeCloseTo(20.5 + PLAYER_R, 2);
    setWeak(m.room.world, WALL, 3, true);
    expect(run()).toBeLessThan(18);
  });

  it('is seen through by a guard: a window, never a wall', () => {
    for (const k of [WALL, WINDOW]) {
      const m = weak();
      const g = m.blue[4];
      for (let i = 0; i < 40; i++) {
        Object.assign(g.state, { down: 0, hp: 10 });
        put(g, [FRONT[k][0], 1, 14], Math.PI);
        put(m.man, [FRONT[k][0], 1, 24]);
        m.room.tick();
      }
      expect([k, m.room.ctf.sneak!.guards.get(g.info.id)!.doubt > 0]).toEqual([k, k === WINDOW]);
    }
  });

  it('leaves the world as built once closed again, and shares nothing with another', () => {
    const [w, other] = [build(WEAK_WORLD), build(WEAK_WORLD)];
    [0, 1, 2].forEach(k => setWeak(w, k, 3, true));
    expect([...w.grid]).not.toEqual([...other.grid]);
    expect(other.weak!.some(s => s.open)).toBe(false);
    takeWeak(w);
    expect([...w.grid]).toEqual([...other.grid]);
    expect(w.weak).toEqual(other.weak);
    expect(build(FORT_WORLD).def).toBe(FORT_WORLD);
  });
});

describe('a weak spot on the guards’ way', () => {
  const OUT: Vec3[] = FRONT.map(([x, y]) => [x, y, 25]);
  const IN: Vec3[] = FRONT.map(([x, y]) => [x, y, 15]);
  const long = (w: ReturnType<typeof build>, k: number) => {
    const way = path(navOf(w), w, IN[k], OUT[k]);
    const at = way!.map(s => s.to);
    return [IN[k], ...at]
      .slice(1)
      .reduce(
        (sum, p, i) => sum + Math.hypot(p[0] - [IN[k], ...at][i][0], p[2] - [IN[k], ...at][i][2]),
        0,
      );
  };

  it('is gone round by the gate while closed, and gone through once open, on the same map', () => {
    for (const k of [WALL, WINDOW, GRATE]) {
      const w = build(WEAK_WORLD);
      const nav = navOf(w);
      expect(w.weak!.some(s => s.open)).toBe(false);
      expect([k, long(w, k) > 30]).toEqual([k, true]);
      setWeak(w, k, 3, true);
      expect(navOf(w)).toBe(nav);
      expect([k, long(w, k) < 15]).toEqual([k, true]);
      setWeak(w, k, 0, false);
      expect([k, long(w, k) > 30]).toEqual([k, true]);
    }
  });
});

describe('a weak spot through the match', () => {
  it('stays open when a life is lost, and is closed in the next match', () => {
    const m = weak();
    setWeak(m.room.world, WALL, 3, true);
    m.room.harm(m.man, Infinity);
    for (let k = 0; k < 400; k++) {
      step(m, 0);
    }
    expect(m.man.state.down).toBe(0);
    expect(m.room.ctf.sneak!.lives).toBe(2);
    expect(opens(m)).toEqual([true, false, false]);
    m.room.harm(m.blue[0], Infinity, m.man);
    ticks(m.room, 2);
    expect(m.room.ctf.over).toBeTruthy();
    for (let k = 0; k < 3000 && m.room.ctf.over; k++) {
      m.room.tick();
    }
    expect(m.room.ctf.over).toBeFalsy();
    expect(spots(m).map(s => [s.blows, s.open])).toEqual(WEAK.map(() => [0, false]));
  });
});
