// The infiltration's searchlights in a room (infiltration/lamps.ts): their pools, who is seen in them,
// their sentries, and the lamps shot out. test/fort.ts LAMPS_WORLD has three.
import { describe, expect, it } from 'vitest';
import { FORT, LAMPS_WORLD, infiltrate, put } from '../../../test/fort';
import { snap } from '../../../test/room';
import { TICK_HZ } from '../constants/core';
import {
  CALM_TICKS,
  GUARDS,
  LAMP_FILL,
  LAMP_LAG,
  LAMP_PACE,
  LAMP_PAUSE,
  LAMP_START,
} from '../infiltration/data';
import { Lamp } from '../infiltration/lamps';
import { inBeam } from '../infiltration/pools';
import type { Vec3 } from '../infiltration/types';
import { encodeInput } from '../protocol/input';
import { eyeHeight } from '../physics';
import { ROLE } from '../kit';
import { KEY, MODE } from '../types';
import { STRIKE } from '../gun/strike';
import { clatter } from './infiltration';
import type { Player } from './shared';

type Match = ReturnType<typeof infiltrate>;

const lamps = () => infiltrate({}, LAMPS_WORLD);
const sneakOf = (m: Match) => m.room.ctf.sneak!;
const pool = (m: Match, k: number) => sneakOf(m).wire().lamps![k];
/** The sentry of the lamp `k`: they come in after the officer and his two bodyguards. */
const sentry = (m: Match, k: number) => m.blue[3 + k];
const watch = (m: Match, p: Player) => sneakOf(m).guards.get(p.info.id)!;
/** Only `keep` left of the garrison, the officer apart. */
const alone = (m: Match, keep: Player[]) => {
  for (const p of m.blue.slice(1)) {
    if (!keep.includes(p)) {
      Object.assign(p.state, { down: 1, x: 48, z: 48, hp: 0 });
    }
  }
};
/** `n` ticks with the player held at `at`. */
const hold = (m: Match, at: Vec3, n: number) => {
  for (let k = 0; k < n; k++) {
    put(m.man, at);
    m.room.tick();
  }
};
const START: Vec3 = [0, 1, 45];
const lit = (m: Match, k: number, p: Player) => {
  const { x, y, z } = p.state;
  const scene = { world: m.room.world, clouds: m.room.clouds };
  return sneakOf(m).lamps[k].lights(scene, [x, y, z], [x, y + 1.4, z]);
};

describe('the searchlights', () => {
  it('take their sentries from the eight guards, and none without them', () => {
    const roles = (m: Match) => [...sneakOf(m).guards.values()].map(g => g.role);
    const count = (m: Match, r: string) => roles(m).filter(q => q === r).length;
    const [m, bare] = [lamps(), infiltrate()];
    expect([count(m, 'sentry'), count(m, 'guard')]).toEqual([3, GUARDS - 3]);
    expect(sneakOf(m).draw.rounds).toHaveLength(GUARDS - 3);
    expect([count(bare, 'sentry'), count(bare, 'guard')]).toEqual([0, GUARDS]);
    expect(sneakOf(bare).draw.rounds).toHaveLength(GUARDS);
    expect(sneakOf(bare).wire().lamps).toBeUndefined();
  });

  it('go back and forth along their sweep, resting at each end', () => {
    const m = lamps();
    const xs: number[] = [];
    for (let k = 0; k < 2 * ((12 / LAMP_PACE) * TICK_HZ + LAMP_PAUSE) + 10; k++) {
      hold(m, START, 1);
      xs.push(pool(m, 0).x);
    }
    expect([Math.min(...xs), Math.max(...xs)]).toEqual([15, 27]);
    const still = (x: number) => xs.filter(v => v === x).length;
    expect(still(27)).toBeGreaterThanOrEqual(LAMP_PAUSE);
    expect(still(27)).toBeLessThan(LAMP_PAUSE + 5);
    const steps = xs.slice(1).map((x, k) => Math.abs(x - xs[k]));
    expect(Math.max(...steps)).toBeLessThan(LAMP_PACE / TICK_HZ + 0.011);
    // Back where it began, and off again.
    expect(xs.at(-1)).toBeLessThan(16);
  });

  it('have a standing or crouched player doubted in 0.8 s from any distance', () => {
    for (const down of [false, true]) {
      const m = lamps();
      alone(m, [sentry(m, 2)]);
      hold(m, START, LAMP_LAG + 2);
      const g = watch(m, sentry(m, 2));
      let n = 0;
      while (!g.alert && n < 200) {
        m.man.state.mode = down ? MODE.CROUCH : MODE.GROUND;
        hold(m, [-25, 1, 5], 1);
        n++;
      }
      expect(Math.abs(n - LAMP_FILL * TICK_HZ)).toBeLessThanOrEqual(2);
      expect(sneakOf(m).alarm).toBe(true);
    }
  });

  it('see nobody behind a wall, just outside the pool or once he is above it', () => {
    const m = lamps();
    alone(m, [sentry(m, 1), sentry(m, 2)]);
    const doubts = (k: number, at: Vec3) => {
      hold(m, START, 5 * TICK_HZ);
      hold(m, at, 20);
      return [lit(m, k, m.man), watch(m, sentry(m, k)).doubt > 0];
    };
    // In the pool on the lamp's side of the wall, then in the wall's shadow.
    expect(doubts(1, [25, 1, 18.5])).toEqual([true, true]);
    expect(doubts(1, [25, 1, 21.5])).toEqual([false, false]);
    expect(doubts(2, [-25 + 2.95, 1, 5])).toEqual([true, true]);
    expect(doubts(2, [-25 + 3.05, 1, 5])).toEqual([false, false]);
    // A roof 3 m over the pool: lit only within the beam that crosses it.
    const { at, sweep, r } = LAMPS_WORLD.fort!.searchlights![2];
    expect(inBeam(at, sweep[0], r, [-25, 4, 5])).toBe(false);
    expect(inBeam(at, sweep[0], r, [-25, 5, -7.5])).toBe(true);
    expect(inBeam(at, sweep[0], r, [-25, 10, -20])).toBe(false);
  });

  it('show him to a guard who looks his way far beyond his night sight', () => {
    const seen = (at: Vec3) => {
      const m = lamps();
      const g = m.blue[7];
      alone(m, [g, sentry(m, 2)]);
      hold(m, START, LAMP_LAG + 2);
      sneakOf(m).draw.rounds[watch(m, g).n] = { points: [[-25, 1, -40]], yaw: Math.PI };
      put(g, [-25, 1, -40], Math.PI);
      // Time for his look to come round.
      hold(m, START, 2 * TICK_HZ);
      hold(m, at, 5);
      return watch(m, g).sees;
    };
    expect(seen([-25, 1, 5])).toBe(true);
    expect(seen([-25, 1, 9])).toBe(false);
  });

  it('stay where they are, lit, once their sentry is dead', () => {
    const m = lamps();
    hold(m, START, 60);
    m.room.harm(sentry(m, 0), Infinity);
    hold(m, START, 1);
    const at = pool(m, 0);
    expect(at.x).toBeGreaterThan(16);
    hold(m, START, 300);
    expect(pool(m, 0)).toEqual(at);
    expect(at.lit).toBe(true);
  });

  it('hunt round the last place seen in an alarm, off his start, and go back with the calm', () => {
    const m = lamps();
    alone(m, [sentry(m, 0), sentry(m, 2)]);
    hold(m, START, LAMP_LAG + 2);
    hold(m, [-25, 1, 5], LAMP_FILL * TICK_HZ + 3);
    expect(sneakOf(m).alarm).toBe(true);
    // He comes away to his start, in nobody's sight.
    const near: number[] = [];
    let start = Infinity;
    for (let k = 0; k < CALM_TICKS - 60; k++) {
      hold(m, START, 1);
      const { x, z } = pool(m, 0);
      near.push(Math.hypot(x + 25, z - 5));
      start = Math.min(start, Math.hypot(x - FORT.start[0], z - FORT.start[2]));
    }
    expect(Math.min(...near)).toBeLessThan(1);
    expect(Math.max(...near.slice(-600))).toBeLessThan(8);
    expect(new Set(near.slice(-600)).size).toBeGreaterThan(50);
    expect(start).toBeGreaterThanOrEqual(3 + LAMP_START - 0.02);
    hold(m, START, 60 + 25 * TICK_HZ);
    expect(sneakOf(m).alarm).toBe(false);
    expect(pool(m, 0).z).toBe(5);
    expect(pool(m, 0).x).toBeGreaterThanOrEqual(15);
    expect(pool(m, 2)).toMatchObject({ x: -25, z: 5 });
  });

  it('keep clear of the start when he was last seen there', () => {
    const m = lamps();
    const lamp = new Lamp(LAMPS_WORLD.fort!.searchlights![0], 0);
    let least = Infinity;
    for (let k = 0; k < 1200; k++) {
      lamp.tick(true, START, FORT.start);
      const { x, z } = lamp.wire();
      least = Math.min(least, Math.hypot(x, z - 45));
    }
    expect(least).toBeGreaterThanOrEqual(3 + LAMP_START - 0.02);
    expect(least).toBeLessThan(3 + LAMP_START + 0.1);
    expect(lamp.lights({ world: m.room.world }, START, [0, 2.4, 45])).toBe(false);
  });

  it('keep their sentries at their posts, whatever they hear or see, and firing in an alarm', () => {
    // The conquest's ranked rooms: a gun from rank 1.
    const m = infiltrate({ ranked: true }, LAMPS_WORLD);
    const g = sentry(m, 1);
    alone(m, [g]);
    const off = () => Math.hypot(g.state.x - 40, g.state.z + 46);
    const s = sneakOf(m);
    s.noise([{ id: g.info.id, state: g.state }], [38, 1, -30], 40);
    let most = 0;
    for (let k = 0; k < 200; k++) {
      hold(m, START, 1);
      most = Math.max(most, off());
    }
    expect(watch(m, g).alert).toBe(false);
    const shots = g.state.shots;
    for (let k = 0; k < 600; k++) {
      m.man.state.hp = 3;
      hold(m, [38, 1, -30], 1);
      most = Math.max(most, off());
    }
    expect(watch(m, g).alert).toBe(true);
    expect(g.state.shots).not.toBe(shots);
    expect(most).toBeLessThan(1);
  });

  it('are out for good once shot, and only then', () => {
    const m = lamps();
    alone(m, [sentry(m, 0), sentry(m, 2)]);
    const from: Vec3 = [-25, 1, -5];
    let seq = 0;
    const shoot = (pitch: number) => {
      put(m.man, from, 0);
      Object.assign(m.man.state, { hp: 3, ammo: 9, mag: 9 });
      m.room.receive(m.conn, encodeInput({ seq: ++seq, keys: KEY.FIRE, yaw: 0, pitch }));
      m.room.tick();
      for (let k = 0; k < 40; k++) {
        put(m.man, from, 0);
        m.man.state.hp = 3;
        m.room.receive(m.conn, encodeInput({ seq: ++seq, keys: 0, yaw: 0, pitch }));
        m.room.tick();
      }
    };
    const eye = m.man.state;
    const up = Math.atan2(9 - (from[1] + eyeHeight(eye)), 15);
    const before = eye.shots;
    shoot(up + 0.2);
    expect(eye.shots).not.toBe(before);
    expect(pool(m, 2).lit).toBe(true);
    shoot(up);
    expect(pool(m, 2).lit).toBe(false);
    expect(pool(m, 0).lit).toBe(true);
    hold(m, START, CALM_TICKS + 60);
    expect(pool(m, 2).lit).toBe(false);
    hold(m, [-25, 1, 5], 5);
    expect(lit(m, 2, m.man)).toBe(false);
  });

  it('are put out by a bolt down the look, not through a wall, and lit again by a new match', () => {
    const m = lamps();
    const rail = (at: Vec3) => {
      put(m.man, at);
      const [x, y, z] = [25 - at[0], 9 - at[1] - eyeHeight(m.man.state), -at[2]];
      m.man.state.yaw = Math.atan2(-x, -z);
      m.man.state.pitch = Math.atan2(y, Math.hypot(x, z));
      clatter(m.room, m.man, STRIKE.RAIL, false);
      return pool(m, 1).lit;
    };
    // Close behind the south wall, then before it.
    expect(rail([25, 1, 21.5])).toBe(true);
    expect(rail([25, 1, 15])).toBe(false);
    sneakOf(m).reset();
    expect(pool(m, 1).lit).toBe(true);
  });

  it('have sentries of every class who shoot down at the yard at rank 1, a ninja by his bow', () => {
    for (const role of [ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER]) {
      const m = infiltrate(
        { ranked: true, botRoles: { foes: [role] }, botRankSpread: [0] },
        LAMPS_WORLD,
      );
      const g = sentry(m, 1);
      const check = () => {
        m.room.tick();
        m.room.tick();
        expect(g.info.rank).toBe(1);
        const seen = snap(m.conn).players.find(p => p.id === g.info.id)!;
        expect([seen.ammo, seen.mag]).toEqual([g.state.ammo, g.state.mag]);
        // The others keep what their rank gives.
        const bows = m.blue.filter(p => p.state.ammo > 0).length;
        expect(bows).toBe(role === ROLE.NINJA ? 3 : role === ROLE.MARINE ? m.blue.length : 0);
      };
      check();
      // Armed again in the next match.
      m.room.harm(m.blue[0], Infinity, m.man);
      m.room.tick();
      expect(m.room.ctf.over).toBe(true);
      while (m.room.ctf.over) {
        m.room.tick();
      }
      check();
      alone(m, [g]);
      sneakOf(m).noise([{ id: g.info.id, state: g.state }], [38, 1, -20], 40);
      hold(m, START, 90);
      let hit = false;
      for (let k = 0; k < 900 && !hit; k++) {
        m.man.state.hp = 3;
        hold(m, [38, 1, -20], 1);
        hit = m.man.state.hp < 3;
      }
      expect(hit, `class ${role}`).toBe(true);
      expect(Math.hypot(g.state.x - 40, g.state.z + 46)).toBeLessThan(1);
    }
  });
});
