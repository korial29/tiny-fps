import { describe, expect, it } from 'vitest';
import { put } from '../../../test/fort';
import { REVOLT, revolt } from '../../../test/revolt';
import { input, join, roster, snap, ticks } from '../../../test/room';
import { ATTACKERS, DEFENDERS, OFFICER_HP } from '../assassination/data';
import { TICK_HZ } from '../constants/core';
import { DOWN_TICKS } from '../constants/guns';
import { ROLE } from '../kit';
import { KEY } from '../types';
import { GROUND_R, LIVES, REBELS, REBEL_BACK, RELAYS, UPRISING_TIME } from '../uprising/data';
import { batter } from '../weak';
import { hidden } from '../world';

type Match = ReturnType<typeof revolt>;
const BACK = REBEL_BACK * TICK_HZ;

/** Relay `k` broken by the rules' own blows. */
const topple = (m: Match, k: number) => {
  while (!m.room.world.weak![k].open) {
    batter(m.room.world, k);
  }
};
/** One step of the player with `keys`, then the room's tick. */
const play = (m: Match, seq: number, keys: number, yaw = 0) => {
  m.room.receive(m.conn, input(seq, keys, yaw));
  m.room.tick();
};
/** Everyone of blue but `keep` out of the match for good, far from everything. */
const clear = (m: Match, keep: readonly unknown[] = []) =>
  m.blue
    .filter(p => !keep.includes(p))
    .forEach(p => {
      Object.assign(p.state, { down: 1, hp: 0, x: 48, z: -48 });
      p.felled = Infinity;
    });

describe('an uprising', () => {
  it('sets the player alone against three rebels a quarter and their leader, classes mixed', () => {
    const m = revolt({ bots: 4, ranked: true });
    expect(m.man.info.team).toBe(ATTACKERS);
    expect(m.blue).toHaveLength(REBELS);
    expect(m.blue.every(p => p.bot && p.info.team === DEFENDERS)).toBe(true);
    const { rebels } = m.room.ctf.revolt!;
    expect(m.blue.map(p => rebels.get(p.info.id)!.quarter)).toEqual([
      -1, 0, 0, 0, 1, 1, 1, 2, 2, 2,
    ]);
    for (const q of [0, 1, 2]) {
      const roles = m.blue.slice(1 + 3 * q, 4 + 3 * q).map(p => p.info.role);
      expect(new Set(roles).size).toBe(3);
      m.blue.slice(1 + 3 * q, 4 + 3 * q).forEach((p, n) => {
        const [x, , z] = REVOLT.relays[q].posts[n];
        expect([p.state.x, p.state.z]).toEqual([x, z]);
      });
    }
    ticks(m.room, 2);
    expect(roster(m.conn)).toMatchObject({ mode: 'assassination', officer: m.blue[0].info.id });
    expect(m.room.rules).toMatchObject({ scoreLimit: 1, timeLimit: UPRISING_TIME });
    expect([m.man.state.x, m.man.state.z]).toEqual([REVOLT.start[0], REVOLT.start[2]]);
    expect(m.blue[0].state.hp).toBe(Math.round(m.room.fierce(m.blue[0]).hp * OFFICER_HP));
    // Within the snapshot's five bits.
    expect(m.blue[0].state.hp).toBeLessThan(32);
  });

  it('lets no second player in, gives no escort, and empties with the player', () => {
    const m = revolt({ ranked: true });
    m.man.info.rank = 10;
    m.room.fill();
    expect(m.room.players()).toHaveLength(1 + REBELS);
    expect(join(m.room, 'b').texts.some(t => t.t === 'full')).toBe(true);
    m.room.disconnect(m.conn);
    expect(m.room.players()).toHaveLength(0);
  });

  it('is won by the leader’s death, which ends it at once', () => {
    const m = revolt();
    ticks(m.room, 2);
    m.room.harm(m.blue[0], Infinity, m.man);
    ticks(m.room, 2);
    expect(m.conn.texts.find(t => t.t === 'end')).toMatchObject({ win: ATTACKERS });
  });

  it('brings the player back in his garrison twice, the relays still down, and is lost at his third death', () => {
    const m = revolt();
    topple(m, 0);
    for (let k = 1; k <= LIVES; k++) {
      put(m.man, [20, 1, 40]);
      m.room.harm(m.man, Infinity);
      expect(m.room.ctf.revolt!.lives).toBe(LIVES - k);
      for (let n = 0; n < DOWN_TICKS + 2; n++) {
        play(m, k * 1000 + n, 0);
      }
      if (k < LIVES) {
        expect(m.room.ctf.over).toBe(false);
        expect([m.man.state.down, m.man.state.x, m.man.state.z]).toEqual([0, 0, 46]);
        expect(snap(m.conn).revolt).toMatchObject({
          lives: LIVES - k,
          weak: [{ open: true }, {}, {}, {}],
        });
      }
    }
    expect(m.conn.texts.find(t => t.t === 'end')).toMatchObject({ win: DEFENDERS });
  });

  it('is lost on the clock, and starts again whole', () => {
    const m = revolt({ timeLimit: 1 });
    [0, 1, 2].forEach(k => topple(m, k));
    m.room.harm(m.blue[5], Infinity);
    ticks(m.room, TICK_HZ + 1);
    expect(m.conn.texts.find(t => t.t === 'end')).toMatchObject({ win: DEFENDERS });
    while (m.room.ctf.over) {
      m.room.tick();
    }
    expect(m.blue.every(p => !p.state.down)).toBe(true);
    expect(m.room.ctf.revolt!.lives).toBe(LIVES);
    expect(m.room.world.weak!.map(s => [s.blows, s.open])).toEqual(
      Array.from({ length: RELAYS + 1 }, () => [0, false]),
    );
  });
});

describe('the relays', () => {
  it('break under three melee blows, the last opening the gate, which no blow does', () => {
    const m = revolt();
    clear(m);
    let seq = 0;
    const strike = (at: [number, number, number], swings: number) => {
      put(m.man, at);
      Object.assign(m.man.state, { blade: true, wield: true, ammo: -1 });
      for (let n = 0; n < swings * 45; n++) {
        play(m, seq++, KEY.BLADE | (n % 45 < 4 ? KEY.FIRE : 0));
      }
    };
    const { weak } = m.room.world;
    // The gate, from the square.
    strike([0, 1, 11.5], 4);
    expect(weak!.map(s => s.blows)).toEqual([0, 0, 0, 0]);
    REVOLT.relays.forEach(({ box: { min, max } }, k) => {
      expect(weak![RELAYS].open).toBe(false);
      const at: [number, number, number] = [(min[0] + max[0]) / 2, 1, max[2] + 0.8];
      strike(at, 2);
      expect(weak![k]).toMatchObject({ blows: 2, open: false });
      strike(at, 1);
      expect(weak![k]).toMatchObject({ blows: 3, open: true });
    });
    expect(weak![RELAYS].open).toBe(true);
    const told = m.conn.texts.filter(t => t.t === 'weak');
    expect(told.map(t => [t.k, t.kind, !!t.open])).toEqual([
      ...[0, 1, 2].flatMap(k => [
        [k, 'relay', false],
        [k, 'relay', false],
        [k, 'relay', true],
      ]),
      [RELAYS, 'gate', true],
    ]);
  });
});

describe('a relay under a recruit, no blade in his hands yet', () => {
  it.each([ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER])('of class %i', role => {
    const m = revolt({ ranked: true });
    Object.assign(m.man.info, { role, rank: 1 });
    clear(m);
    const { min, max } = REVOLT.relays[0].box;
    const spot = m.room.world.weak![0];
    const swing = (ticks: number, hand: number, seq: number) => {
      for (let n = 0; n < ticks && !spot.open; n++) {
        play(m, seq + n, hand | (n % 45 < 4 ? KEY.FIRE : 0));
      }
    };
    put(m.man, [(min[0] + max[0]) / 2, 1, max[2] + 0.8]);
    // Shots do nothing to it.
    swing(10 * TICK_HZ, 0, 0);
    expect(spot).toMatchObject({ blows: 0, open: false });
    swing(5 * TICK_HZ, role === ROLE.MARINE ? KEY.FISTS : KEY.BLADE, 1000);
    expect(spot.open).toBe(true);
  });
});

describe('the rebels', () => {
  it('come back while their relay is up, after their time, hidden from the player, at a post', () => {
    const m = revolt();
    const g = m.blue[4];
    m.room.harm(g, Infinity);
    ticks(m.room, BACK - 2);
    expect(g.state.down).toBe(1);
    ticks(m.room, 3);
    expect([g.state.down, g.state.hp]).toEqual([0, m.room.kit(g).hp]);
    // Near one of his quarter's spawns.
    const near = Math.min(
      ...REVOLT.relays[1].spawns.map(s => Math.hypot(s[0] - g.state.x, s[2] - g.state.z)),
    );
    expect(near).toBeLessThan(0.5);
    ticks(m.room, 12 * TICK_HZ);
    const r = m.room.ctf.revolt!.rebels.get(g.info.id)!;
    const [x, , z] = REVOLT.relays[1].posts[r.post];
    expect(Math.hypot(g.state.x - x, g.state.z - z)).toBeLessThan(2);
  });

  it('wait while the player sees every one of their spawns', () => {
    const m = revolt();
    clear(m);
    const g = m.blue[4];
    Object.assign(g, { felled: m.room.ticks });
    put(m.man, [0, 1, -48]);
    const eye: [number, number, number] = [0, 2.6, -48];
    expect(
      REVOLT.relays[1].spawns.every(([x, y, z]) => !hidden(m.room.world, eye, [x, y + 1, z])),
    ).toBe(true);
    ticks(m.room, BACK + 60);
    expect(g.state.down).toBe(1);
    put(m.man, [0, 1, 46]);
    ticks(m.room, 2);
    expect(g.state.down).toBe(0);
  });

  it('stay dead once it is down, while those alive fight on', () => {
    const m = revolt();
    topple(m, 1);
    m.room.harm(m.blue[4], Infinity);
    m.room.harm(m.blue[1], Infinity);
    ticks(m.room, BACK + 60);
    expect(m.blue[4].state.down).toBe(1);
    expect(m.blue[5].state.down).toBe(0);
    expect(m.blue[1].state.down).toBe(0);
  });

  it('come to what they see or hear on their ground, and do not leave it', () => {
    const m = revolt();
    const g = m.blue.find(p => p.info.role === ROLE.NINJA)!;
    clear(m, [g]);
    const { rebels, ...u } = m.room.ctf.revolt!;
    expect(u.lives).toBe(LIVES);
    const r = rebels.get(g.info.id)!;
    // Before him, on his ground.
    put(m.man, [-38, 1, 14]);
    Object.assign(m.man.state, { hp: 1000 });
    m.room.tick();
    expect(r.sees).toBe(true);
    ticks(m.room, TICK_HZ);
    expect(Math.hypot(g.state.x + 38, g.state.z - 14)).toBeLessThan(8);
    // Gone across the city: he goes home.
    put(m.man, [0, 1, 46]);
    let far = 0;
    for (let n = 0; n < 15 * TICK_HZ; n++) {
      m.room.tick();
      far = Math.max(far, Math.hypot(g.state.x + 34, g.state.z));
    }
    expect(far).toBeLessThan(GROUND_R + 2);
    const [x, , z] = REVOLT.relays[0].posts[r.post];
    expect(Math.hypot(g.state.x - x, g.state.z - z)).toBeLessThan(2.5);
  });
});

describe('a marine of the rebels', () => {
  it('holds his post and shoots from it', () => {
    // Ranked, as the level is: his gun in hand.
    const m = revolt({ botSkill: 2, ranked: true });
    const g = m.blue[3];
    expect(g.info.role).toBe(ROLE.MARINE);
    clear(m, [g]);
    put(m.man, [-30, 1, 20]);
    Object.assign(m.man.state, { hp: 1000 });
    ticks(m.room, 10 * TICK_HZ);
    const [x, , z] = REVOLT.relays[0].posts[2];
    expect(Math.hypot(g.state.x - x, g.state.z - z)).toBeLessThan(1.5);
    expect(m.man.state.hp).toBeLessThan(1000);
  });
});

describe('the leader', () => {
  it('waits behind his gate, then comes out to the square with the third relay', () => {
    const m = revolt();
    const boss = m.blue[0];
    clear(m, [boss]);
    topple(m, 0);
    topple(m, 2);
    ticks(m.room, 3 * TICK_HZ);
    const from = (at: readonly number[]) => Math.hypot(boss.state.x - at[0], boss.state.z - at[2]);
    expect(from(REVOLT.leader)).toBeLessThan(1.5);
    topple(m, 1);
    // Out of his sight: he would fight.
    put(m.man, [45, 1, -45]);
    ticks(m.room, 6 * TICK_HZ);
    expect(from(REVOLT.square)).toBeLessThan(2);
  });
});
