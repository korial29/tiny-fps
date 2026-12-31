// The Dictator's shell in the room (room/boss/shell.ts): his balls of energy hit who stands still and
// spare who follows the gaps, find a red on a gallery and behind a column, and are gone once he
// gathers; the shell shoves off who touches it. PALACE passed explicitly; the reds are people whose
// places the tests set.
import { describe, expect, it } from 'vitest';
import { barOf } from '../../boss';
import { DIE_OUT, FLOAT, GATHER, GLIDE, RISE, RISE_SHOCK, SHOVE_WIND } from '../../boss/acts';
import { ACT, ATTACKERS, LAIRS, PHASE, WAVES } from '../../boss/data';
import { stopped } from '../../boss/flights';
import { BURST, orbsOf, touches } from '../../boss/orbs';
import type { Orb } from '../../boss/orbs';
import { GRAVITY, JUMP_SPEED, TICK_HZ } from '../../constants/core';
import { HP_MAX } from '../../constants/health';
import { WARD_R } from '../../boss/ward';
import { PALACE_KEY } from '../../palace/data';
import { PALACE } from '../../palace/level';
import { Room } from '../../room';
import type { Player } from '../shared';
import { join, ticks } from '../../../../test/room';

const { arena } = LAIRS[PALACE_KEY];
const [ax, ay, az] = arena;

/** The fight at the start of his first attack, one still red in it and no red bot. */
const setup = (seed = 0) => {
  const room = new Room({ mode: 'boss', map: PALACE_KEY, bots: 0 }, PALACE);
  join(room, 'h');
  room.tick();
  const throne = room.ctf.boss!;
  const byId = (id: number) => room.players().find(p => p.info.id === id)!;
  for (let k = 0; k < WAVES.length; k++) {
    throne.guards.map(byId).forEach(g => room.harm(g, Infinity));
    room.tick();
  }
  throne.phase = PHASE.SHELL;
  throne.hp = barOf(PHASE.SHELL);
  [throne.leapt, throne.seated] = [undefined, false];
  throne.shell.attack.attacks = seed;
  throne.resume();
  const red = room.players().find(p => p.info.team === ATTACKERS)!;
  const put = (p: Player, x: number, z: number, y = 0) =>
    Object.assign(p.state, { x, y, z, vx: 0, vy: 0, vz: 0, hp: HP_MAX, stun: 0, armor: 0 });
  return { room, throne, red, boss: byId(throne.boss), put };
};
type Fight = ReturnType<typeof setup>;

/** The hits red takes over one attack and the start of his rest, held where `place` says each tick. */
const hits = (
  f: Fight,
  place: (k: number) => readonly [x: number, z: number, y?: number],
): number => {
  let n = 0;
  for (let k = 0; k < 20 * TICK_HZ; k++) {
    f.put(f.red, ...place(k));
    f.room.tick();
    n += f.red.state.hp < HP_MAX ? 1 : 0;
    if (f.throne.act === ACT.GATHER && f.throne.t < GATHER - DIE_OUT) {
      return n;
    }
  }
  throw new Error('no end to his attack');
};

/** A runner on the circle 8 m round him: BINS places, a STEP of ticks between two moves of REACH places at most (4.2 m/s). */
const [R, BINS, STEP, REACH, SEE] = [8, 240, 6, 2, 96];

/** Follows the gaps by what is told already, as a player reads them, and jumps the waves. */
const follower = (f: Fight) => {
  const { shell } = f.throne;
  let [bin, next, up] = [0, 0, 0];
  const spot = (b: number): [number, number] => {
    const a = (b * 2 * Math.PI) / BINS;
    return [ax - Math.sin(a) * R, az - Math.cos(a) * R];
  };
  const plan = (): number => {
    /** The places reached safely, with the first move of each. */
    let front = new Map([[bin, bin]]);
    for (let t = 0; t < SEE; t += STEP) {
      const balls: Orb[][] = Array.from({ length: STEP }, (_, i) =>
        shell.flights.flatMap(l =>
          l.burst.kind === BURST.WAVE
            ? []
            : orbsOf(l.burst, l.burst.t + t + i + 1, arena).filter(
                (o, n) =>
                  o.s >= 1 &&
                  !stopped(l, n, l.burst.t + t + i + 1) &&
                  Math.abs(Math.hypot(o.x - ax, o.z - az) - R) < 1.2,
              ),
        ),
      );
      const then = new Map<number, number>();
      // The least move first: it stands while it can.
      for (const m of [0, 1, -1, REACH, -REACH]) {
        for (const [from, first] of front) {
          const to = (from + m + BINS) % BINS;
          const safe = balls.every((orbs, i) => {
            const [x, z] = spot(from + (m * (i + 1)) / STEP);
            return !orbs.some(o => touches(o.x, o.y, o.z, x, ay, z, 1.8));
          });
          if (safe && !then.has(to)) {
            then.set(to, t ? first : to);
          }
        }
      }
      if (!then.size) {
        break;
      }
      front = then;
    }
    return [...front.values()][0];
  };
  let [from, move] = [0, 0];
  return (k: number): readonly [number, number, number] => {
    if (k % STEP === 0) {
      [from, bin] = [next, next];
      next = plan();
      move = ((next - from + BINS / 2 + BINS) % BINS) - BINS / 2;
    }
    const [x, z] = spot(from + (move * ((k % STEP) + 1)) / STEP);
    const comes = shell.flights.some(
      ({ burst: b }) =>
        b.kind === BURST.WAVE &&
        orbsOf(b, b.t + 18, arena).some(o => o.s >= 1 && touches(o.x, o.y, o.z, x, ay, z, 1)),
    );
    up = up ? up + 1 : comes ? 1 : 0;
    const y = (JUMP_SPEED * up) / TICK_HZ - (GRAVITY * (up / TICK_HZ) ** 2) / 2;
    up = y < 0 ? 0 : up;
    return [x, z, ay + Math.max(0, y)];
  };
};

describe('his attack', () => {
  it('hits who stands still, each time, and spares who follows the gaps', () => {
    for (let seed = 0; seed < 12; seed++) {
      const still = setup(seed);
      expect(
        hits(still, () => [ax, az + 8]),
        `still, attack ${seed}`,
      ).toBeGreaterThan(0);
      const runs = setup(seed);
      expect(hits(runs, follower(runs)), `runs, attack ${seed}`).toBe(0);
    }
  });

  it('finds a red on a gallery, and one behind a column', () => {
    for (let seed = 0; seed < 4; seed++) {
      const gallery = setup(seed);
      expect(
        hits(gallery, () => [21, 4, 2.2]),
        `gallery, attack ${seed}`,
      ).toBeGreaterThan(0);
      const column = setup(seed);
      // The column at (9, 8), right behind it from him.
      expect(
        hits(column, () => [10.2, 9.5]),
        `column, attack ${seed}`,
      ).toBeGreaterThan(0);
    }
  });

  it('leaves no ball after the first second of GATHER, then starts again', () => {
    const { room, throne, red, put } = setup();
    let [balls, rested] = [0, 0];
    for (let k = 0; k < 40 * TICK_HZ; k++) {
      put(red, 15, 30);
      room.tick();
      balls = Math.max(balls, throne.shell.flights.length);
      if (throne.act === ACT.GATHER && throne.t <= GATHER - DIE_OUT) {
        expect(throne.wire().bursts).toEqual([]);
        rested += throne.t === 1 ? 1 : 0;
      }
    }
    expect(balls).toBeGreaterThan(2);
    expect(balls).toBeLessThanOrEqual(16);
    expect(rested).toBeGreaterThan(1);
    expect(throne.shell.attack.attacks).toBeGreaterThan(2);
  });
});

describe('his shell', () => {
  it('glides up from his knee to the arena’s middle, and stays there', () => {
    const { room, throne, boss, put, red } = setup();
    room.tick();
    put(boss, ax + 6, az + 5);
    throne.air = false;
    throne.go(ACT.RISE, RISE);
    put(red, 15, 30);
    let fastest = 0;
    for (let k = 0; k < RISE - 1; k++) {
      const { x, y, z } = boss.state;
      room.tick();
      fastest = Math.max(fastest, Math.hypot(boss.state.x - x, boss.state.y - y, boss.state.z - z));
      if (throne.t > GLIDE + RISE_SHOCK) {
        expect(boss.state.x).toBeCloseTo(ax + 6);
      }
    }
    expect(fastest).toBeLessThan(0.4);
    ticks(room, 300);
    expect([boss.state.x, boss.state.y, boss.state.z]).toEqual(
      [ax, ay + FLOAT, az].map(v => Math.fround(v)),
    );
  });

  it('shoves off who touches it, unhurt, told ahead', () => {
    const { room, throne, red, boss, put } = setup();
    ticks(room, 2);
    const by = () => put(red, boss.state.x + WARD_R, boss.state.z);
    by();
    room.tick();
    expect(throne.wire().bursts.map(b => b.kind)).toContain(BURST.PUSH);
    for (let k = 0; k < SHOVE_WIND; k++) {
      expect(red.state.stun).toBe(0);
      by();
      room.tick();
    }
    expect(red.state.stun).toBeGreaterThan(0);
    expect(red.state.vx).toBeGreaterThan(3);
  });

  it('keeps no guard and no key of his bot', () => {
    const { room, throne, boss } = setup();
    const shots = boss.state.shots;
    ticks(room, 600);
    expect(boss.state.shots).toBe(shots);
    expect(throne.left).toBe(0);
  });
});
