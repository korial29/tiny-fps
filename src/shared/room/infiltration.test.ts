import { describe, expect, it } from 'vitest';
import { FORT, infiltrate, put } from '../../../test/fort';
import { input, join, roster, ticks } from '../../../test/room';
import { ATTACKERS, DEFENDERS } from '../assassination/data';
import { TICK_HZ } from '../constants/core';
import { DOWN_TICKS } from '../constants/guns';
import { ROLE } from '../kit';
import {
  CALM_TICKS,
  GARRISON,
  HALT_TICKS,
  LOOK_TICKS,
  INFILTRATION_TIME,
  LIVES,
  WALK,
} from '../infiltration/data';
import { ALERT } from '../infiltration/types';
import type { Vec3 } from '../infiltration/types';
import { KEY } from '../types';
import type { Room } from '../room';
import type { Player } from './shared';

type Match = ReturnType<typeof infiltrate>;

const sneakOf = (room: Room) => room.ctf.sneak!;
const watch = (m: Match, p: Player) => sneakOf(m.room).guards.get(p.info.id)!;
/** The player lies out of the way of every guard: his start. */
const away = (m: Match) => put(m.man, [0, 1, 45]);
/** Only `keep` of the garrison and the officer left, the others dead and their bodies found by nobody. */
const alone = (m: Match, keep: Player[]) => {
  for (const p of m.blue.slice(1)) {
    if (!keep.includes(p)) {
      Object.assign(p.state, { down: 1, x: 48, z: 48, hp: 0 });
    }
  }
};
/** `p` posted at `at` for good, watching along `yaw`. */
const stand = (m: Match, p: Player, at: Vec3, yaw = 0) => {
  put(p, at, yaw);
  sneakOf(m.room).draw.rounds[watch(m, p).n] = { points: [at], yaw };
};
/** One step of the player with `keys`, then the room's tick. */
const play = (m: Match, seq: number, keys: number, yaw = 0) => {
  m.room.receive(m.conn, input(seq, keys, yaw));
  m.room.tick();
};

describe('an infiltration', () => {
  it('sets the player alone against the officer, two bodyguards and eight guards', () => {
    const m = infiltrate({ bots: 4, ranked: true });
    expect(m.man.info).toMatchObject({ team: ATTACKERS });
    expect(m.blue).toHaveLength(GARRISON);
    expect(m.blue.every(p => p.bot && p.info.team === DEFENDERS)).toBe(true);
    ticks(m.room, 2);
    expect(roster(m.conn)).toMatchObject({ mode: 'assassination', officer: m.blue[0].info.id });
    expect(m.room.rules).toMatchObject({ scoreLimit: 1, timeLimit: INFILTRATION_TIME });
    const { x, z } = m.man.state;
    expect([x, z]).toEqual([FORT.start[0], FORT.start[2]]);
    // Each at his own place.
    const places = m.blue.map(p => `${Math.round(p.state.x)},${Math.round(p.state.z)}`);
    expect(new Set(places).size).toBe(GARRISON);
  });

  it('lets no second player in, gives no escort at any rank, and empties with the player', () => {
    const m = infiltrate({ ranked: true });
    m.man.info.rank = 10;
    m.room.fill();
    expect(m.room.players()).toHaveLength(1 + GARRISON);
    const other = join(m.room, 'b');
    expect(other.texts.some(t => t.t === 'full')).toBe(true);
    expect(m.room.players()).toHaveLength(1 + GARRISON);
    m.room.disconnect(m.conn);
    expect(m.room.players()).toHaveLength(0);
  });

  it('is won by one down of the officer', () => {
    const m = infiltrate();
    ticks(m.room, 2);
    m.room.harm(m.blue[0], Infinity, m.man);
    ticks(m.room, 2);
    expect(m.conn.texts.find(t => t.t === 'end')).toMatchObject({ win: ATTACKERS });
  });

  it('brings the player back outside twice, and is lost at his third death', () => {
    const m = infiltrate();
    for (let k = 1; k <= LIVES; k++) {
      put(m.man, [20, 1, 40]);
      m.room.harm(m.man, Infinity);
      expect(sneakOf(m.room).lives).toBe(LIVES - k);
      for (let n = 0; n < DOWN_TICKS + 2; n++) {
        play(m, k * 1000 + n, 0);
      }
      if (k < LIVES) {
        expect(m.room.ctf.over).toBe(false);
        expect([m.man.state.down, m.man.state.x, m.man.state.z]).toEqual([0, 0, 45]);
      }
    }
    expect(m.conn.texts.find(t => t.t === 'end')).toMatchObject({ win: DEFENDERS });
  });

  it('is lost on the clock, and starts again whole', () => {
    const m = infiltrate({ timeLimit: 1 });
    m.room.harm(m.blue[5], Infinity);
    ticks(m.room, TICK_HZ + 1);
    expect(m.conn.texts.find(t => t.t === 'end')).toMatchObject({ win: DEFENDERS });
    while (m.room.ctf.over) {
      m.room.tick();
    }
    expect(m.blue.every(p => !p.state.down)).toBe(true);
    expect(sneakOf(m.room)).toMatchObject({ lives: LIVES, alarm: false });
    expect(sneakOf(m.room).guards.size).toBe(GARRISON);
  });

  it('leaves a dead guard where he fell', () => {
    const m = infiltrate();
    const g = m.blue[5];
    m.room.harm(g, Infinity);
    ticks(m.room, DOWN_TICKS * 3);
    expect(g.state.down).toBe(1);
  });
});

describe('the garrison', () => {
  it('walks its rounds, there and back, at a walk', () => {
    const m = infiltrate();
    const g = m.blue.slice(3).find(p => sneakOf(m.room).draw.rounds[watch(m, p).n].points[1])!;
    const [a, b] = sneakOf(m.room).draw.rounds[watch(m, g).n].points;
    const reached: number[] = [];
    let fast = 0;
    for (let k = 0; k < TICK_HZ * 40; k++) {
      m.room.tick();
      const { x, z, vx, vz } = g.state;
      fast = Math.max(fast, Math.hypot(vx, vz));
      const at = [a, b].findIndex(p => Math.hypot(p[0] - x, p[2] - z) < 1.3);
      if (at >= 0 && at !== reached.at(-1)) {
        reached.push(at);
      }
    }
    expect(reached).toEqual([0, 1, 0, 1]);
    expect(fast).toBeLessThan(WALK + 0.1);
  });

  it('raises the alarm on a player in its sight, fights him, and forgets him in 20 s', () => {
    const m = infiltrate();
    const g = m.blue[4];
    alone(m, [g]);
    stand(m, g, [-20, 1, 0], 0);
    put(m.man, [-20, 1, -12]);
    m.room.tick();
    expect(sneakOf(m.room).alarm).toBe(false);
    expect(watch(m, g).doubt).toBeGreaterThan(0);
    ticks(m.room, TICK_HZ * 1.5);
    expect(sneakOf(m.room).wire()).toMatchObject({ alert: ALERT.ALARM, doubt: 1 });
    expect(watch(m, g).alert).toBe(true);
    ticks(m.room, TICK_HZ);
    expect(g.bot!.view().foe).toBe(m.man.info.id);
    // The officer is on his way to his shelter.
    ticks(m.room, TICK_HZ * 12);
    const o = m.blue[0].state;
    expect(Math.hypot(o.x - FORT.shelter[0], o.z - FORT.shelter[2])).toBeLessThan(2);
    m.man.state.hp = 10;
    away(m);
    ticks(m.room, 1);
    expect(sneakOf(m.room).alarm).toBe(true);
    ticks(m.room, CALM_TICKS + 2);
    expect(sneakOf(m.room).wire()).toMatchObject({ alert: ALERT.CALM, doubt: 0, aware: 0 });
    // Back to the post, and the round.
    ticks(m.room, TICK_HZ * 25);
    const { post } = sneakOf(m.room).draw;
    expect(Math.hypot(o.x - post[0], o.z - post[2])).toBeLessThan(2);
    expect(g.bot!.view().why).toBe('round');
  });

  it('goes to look at what half fills its doubt, then back to its round', () => {
    const m = infiltrate();
    const g = m.blue[4];
    alone(m, [g]);
    stand(m, g, [-20, 1, 0], 0);
    sneakOf(m.room).noise([{ id: g.info.id, state: g.state }], [-30, 1, 5], 20);
    ticks(m.room, 5);
    expect(sneakOf(m.room).wire().alert).toBe(ALERT.SEARCHING);
    expect(g.bot!.view().why).toBe('look');
    ticks(m.room, TICK_HZ * 5);
    expect(Math.hypot(g.state.x + 30, g.state.z - 5)).toBeLessThan(2.5);
    ticks(m.room, TICK_HZ * 6);
    expect(sneakOf(m.room).wire().alert).toBe(ALERT.CALM);
    expect(g.bot!.view().why).toBe('round');
  });

  it('hears a shot far, a sprint near, and neither a crouched walk nor a blade', () => {
    const m = infiltrate({ botRoles: { foes: [ROLE.MARINE] } });
    const g = m.blue[4];
    alone(m, [g]);
    const heard = (d: number, state: object, keys: number, n = 30) => {
      stand(m, g, [-40, 1, 0], Math.PI / 2);
      Object.assign(watch(m, g), { doubt: 0, place: undefined, heard: -Infinity });
      put(m.man, [-40 + d, 1, 0], -Math.PI / 2);
      Object.assign(m.man.state, state);
      for (let k = 0; k < n; k++) {
        // The trigger is clicked: held, it would charge.
        play(m, (m.man.ack + 1) & 0xffff, k % 10 < 5 ? keys : keys & ~KEY.FIRE, -Math.PI / 2);
      }
      return watch(m, g).place !== undefined;
    };
    expect(heard(5, {}, KEY.FORWARD | KEY.SPRINT)).toBe(true);
    expect(heard(15, {}, KEY.FORWARD | KEY.SPRINT)).toBe(false);
    expect(heard(5, {}, KEY.FORWARD | KEY.CROUCH)).toBe(false);
    expect(heard(5, {}, KEY.FORWARD)).toBe(false);
    expect(heard(30, { ammo: 50, mag: 10 }, KEY.FIRE)).toBe(true);
    expect(heard(5, { blade: true, wield: true, ammo: -1 }, KEY.FIRE)).toBe(false);
    expect(sneakOf(m.room).alarm).toBe(false);
  });

  it('raises the alarm on a guard hit and left alive, and on a body it sees', () => {
    const hit = infiltrate();
    put(hit.man, [-40, 1, 40]);
    hit.room.harm(hit.blue[4], 1, hit.man);
    expect(sneakOf(hit.room).alarm).toBe(true);
    // Twelve metres the way the blow came, not where he is.
    const { place } = watch(hit, hit.blue[4]);
    const p = hit.blue[4].state;
    expect(Math.hypot(place![0] - p.x, place![2] - p.z)).toBeCloseTo(12, 3);

    const body = infiltrate();
    const [a, b] = [body.blue[4], body.blue[5]];
    alone(body, [a, b]);
    stand(body, a, [-20, 1, 0]);
    stand(body, b, [-20, 1, -8]);
    ticks(body.room, 2);
    body.room.harm(b, Infinity, body.man);
    expect(sneakOf(body.room).alarm).toBe(false);
    ticks(body.room, 10);
    expect(sneakOf(body.room).alarm).toBe(true);
  });
});

describe('the silent kill in the room', () => {
  const strike = (role: number, target: number, face: number) => {
    const m = infiltrate();
    m.man.info.role = role;
    const g = m.blue[target];
    alone(m, target ? [g] : []);
    if (target > 2) {
      stand(m, g, [-20, 1, 0]);
    }
    put(g, [-20, 1, 0]);
    put(m.man, [-20, 1, 1.5 * face], face > 0 ? 0 : Math.PI);
    play(m, 1, KEY.USE, face > 0 ? 0 : Math.PI);
    const held = !!g.state.lock;
    for (let k = 2; k < 200; k++) {
      play(m, k, 0, face > 0 ? 0 : Math.PI);
    }
    return { m, g, held };
  };

  it('takes a guard and a bodyguard from behind, for every class, without an alarm', () => {
    for (const role of [ROLE.MARINE, ROLE.NINJA, ROLE.XENO, ROLE.HUNTER]) {
      for (const target of [4, 1]) {
        const { m, g, held } = strike(role, target, 1);
        expect([role, target, held, g.state.down > 0]).toEqual([role, target, true, true]);
        expect(sneakOf(m.room).alarm).toBe(false);
      }
    }
  });

  it('takes neither a guard from the front nor the officer at full health', () => {
    expect(strike(ROLE.MARINE, 4, -1).held).toBe(false);
    expect(strike(ROLE.MARINE, 0, 1).held).toBe(false);
    expect(strike(ROLE.XENO, 0, 1).held).toBe(false);
  });
});

describe('a guard reads nothing of a player nobody noticed', () => {
  /** What every guard pressed and where he looked, tick by tick, with the player placed by `where`. */
  const record = (where: (m: Match) => void, n = 400): string => {
    const m = infiltrate();
    const out: unknown[] = [];
    for (let k = 0; k < n; k++) {
      where(m);
      m.room.tick();
      out.push(
        m.blue.map(p => [p.bot!.view().keys, p.state.yaw, p.state.pitch, p.state.x, p.state.z]),
      );
    }
    expect(sneakOf(m.room).wire()).toMatchObject({ alert: ALERT.CALM, doubt: 0, aware: 0 });
    return JSON.stringify(out);
  };
  const base = record(away);

  it('at the back of one on his round', () => {
    // He alone, the officer far off with his back to him: no other eye reaches the player.
    const setup = (m: Match) => {
      const g = m.blue[4];
      if (!m.room.ticks) {
        alone(m, [g]);
        sneakOf(m.room).draw.post = [45, 1, -45, 0];
        put(m.blue[0], [45, 1, -45]);
        sneakOf(m.room).draw.rounds[watch(m, g).n] = {
          points: [
            [-20, 1, 10],
            [-20, 1, 0],
          ],
        };
        put(g, [-20, 1, 10]);
      }
      return g.state;
    };
    const free = record(m => {
      setup(m);
      away(m);
    }, 900);
    const yaws = new Set<number>();
    // 3 m behind him all along, whichever way he turns.
    const tailed = record(m => {
      const g = setup(m);
      yaws.add(Math.round(g.yaw));
      put(m.man, [g.x + 3 * Math.sin(g.yaw), 1, g.z + 3 * Math.cos(g.yaw)], g.yaw);
    }, 900);
    expect(yaws.size).toBeGreaterThan(2);
    expect(tailed).toBe(free);
  });

  it('nor behind a wall, right by the gate wall', () => {
    expect(record(m => put(m.man, [-20, 1, 21.5]))).toBe(base);
    expect(record(m => put(m.man, [30, 1, 21.5]))).toBe(base);
  });

  it('shows him to the bots of those who see him alone', () => {
    const m = infiltrate();
    const [a, b] = [m.blue[4], m.blue[5]];
    alone(m, [a, b]);
    stand(m, a, [-20, 1, 0], 0);
    stand(m, b, [-10, 1, -14], 0);
    // Ahead of a, behind b.
    put(m.man, [-20, 1, -8]);
    ticks(m.room, TICK_HZ * 0.9);
    expect(sneakOf(m.room).knows(a.info.id)).toBe(true);
    expect(watch(m, b).alert).toBe(true);
  });

  it('keeps the officer and his bodyguards turned to a player they are watching', () => {
    for (const k of [0, 1, 2]) {
      const m = infiltrate();
      const p = m.blue[k];
      alone(m, [p]);
      away(m);
      ticks(m.room, 2);
      const g = watch(m, p);
      const [x, z] = [p.state.x, p.state.z];
      // Behind his back, 26 m off: he has turned to a noise there a while ago.
      const at: Vec3 = [x, 1, z + 26];
      sneakOf(m.room).noise([{ id: p.info.id, state: p.state }], at, 40);
      ticks(m.room, HALT_TICKS + LOOK_TICKS - 3);
      expect(g.place).toBeDefined();
      let watched = 0;
      for (let n = 0; n < 300 && !g.alert; n++) {
        put(m.man, at);
        m.room.tick();
        // The first tick apart, in which he comes before his eyes.
        watched += +g.sees;
        expect(n < 2 || g.sees, `bot ${k}, tick ${n}`).toBe(true);
      }
      expect(watched).toBeGreaterThan(40);
      expect(g.alert).toBe(true);
    }
  });
});
