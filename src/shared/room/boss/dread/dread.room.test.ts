// The Dreadnought's fight in the room (docs/DREADNOUGHT.md, room/boss/dread/), in its yard:
// each act told, whom it meets and what stops it, its armour on each damage path, its body at the walls, its
// phases. The reds are people whose places the tests set, down the lane to its west; no red bot.
import { describe, expect, it } from 'vitest';
import { input, join, ticks } from '../../../../../test/room';
import { relieve } from '../../../../../test/relieve';
import { barOf } from '../../../boss';
import { KNEEL, RISE, SPARE } from '../../../boss/acts';
import { ACT, ATTACKERS, BARS, PHASE } from '../../../boss/data';
import {
  BEAM,
  DREAD_BOX,
  DREAD_BRUNT,
  DREAD_LAIRS,
  GUN,
  HEAT_MAX,
  MISSILES,
  PLATE,
  RAM,
  SLAM,
  STOMP,
  VENT,
  VENT_CORE,
  WAKE,
} from '../../../boss/dread/data';
import { stands } from '../../../boss/dread/ground';
import { ringMeets } from '../../../boss/dread/ring';
import { TICK_HZ } from '../../../constants/core';
import { HP_MAX } from '../../../constants/health';
import { mapOf } from '../../../maps';
import { floorAt, shove } from '../../../physics';
import { FRAG } from '../../../protocol/text';
import { Room } from '../../../room';
import { MODE } from '../../../types';
import { CONTAINERS } from '../../../yard/data';
import type { Player } from '../../shared';

const LAIR = DREAD_LAIRS.highline;
const [ax, ay, az] = LAIR.arena;
/** Its look down the lane, west. */
const WEST = Math.PI / 2;

/** Its fight with `n` people in red and no bot, awake, looking west, each red far down the lane. */
const setup = (n = 1, phase: number = PHASE.FORTRESS) => {
  const def = mapOf('highline', 'boss', undefined, 'dreadnought');
  const room = new Room({ mode: 'boss', boss: 'dreadnought', bots: 0 }, def);
  const conns = Array.from({ length: n }, (_, k) => join(room, `h${k}`));
  room.tick();
  const throne = room.ctf.boss!;
  const boss = room.players().find(p => p.info.id === throne.boss)!;
  const reds = room.players().filter(p => p.info.team === ATTACKERS);
  /** `p` stands `d` metres before it, `side` to its left, whole. */
  const put = (p: Player, d: number, side = 0) => {
    const [x, z] = [boss.state.x - d, boss.state.z + side];
    const y = floorAt(room.world, x, z, boss.state.y + 0.5);
    Object.assign(p.state, { x, y, z, vx: 0, vy: 0, vz: 0, hp: HP_MAX, stun: 0, armor: 0 });
  };
  let seq = 0;
  /** `t` ticks with everyone's page sending its still inputs. */
  const live = (t: number, keys = 0): void => {
    for (let k = 0; k < t; k++) {
      conns.forEach(c => room.receive(c, input(seq, keys)));
      seq++;
      room.tick();
    }
  };
  reds.forEach((p, k) => put(p, 15, k * 2 - 1));
  // It wakes at a person's first input (awaits()).
  live(1);
  relieve(room);
  ticks(room, WAKE + 1);
  if (phase !== throne.phase) {
    [throne.phase, throne.hp] = [phase, barOf(phase)];
  }
  throne.aim = WEST;
  /** Runs until `act` starts, `each` before every tick; the ticks it took. */
  const until = (act: number, each: () => void = () => {}, most = 20 * TICK_HZ): number => {
    for (let k = 0; k < most; k++) {
      if (throne.act === act) {
        return k;
      }
      each();
      room.tick();
    }
    throw new Error(`no act ${act}, still ${throne.act}`);
  };
  return { room, throne, boss, reds, put, until, live };
};
type Fight = ReturnType<typeof setup>;

/** Its look at the red, held: what the acts' tests start from. */
const at = (f: Fight, act: number, last: number, heat = 0) => {
  Object.assign(f.throne.dread, { last, heat, pause: 0 });
  f.throne.strikes = [];
  f.throne.go(ACT.FIGHT);
  f.throne.aim = WEST;
  f.boss.state.yaw = WEST;
  f.throne.foe = f.reds[0].info.id;
  return f.until(act);
};

describe('the Dreadnought: the common frame', () => {
  it('wakes untouchable at its place once its guards are beaten, wide and tall, then takes a mark', () => {
    const def = mapOf('highline', 'boss', undefined, 'dreadnought');
    const room = new Room({ mode: 'boss', boss: 'dreadnought', bots: 0 }, def);
    room.receive(join(room, 'h'), input(0));
    room.tick();
    const throne = room.ctf.boss!;
    const boss = room.players().find(p => p.info.id === throne.boss)!;
    const red = room.players().find(p => p.info.team === ATTACKERS)!;
    expect(boss.info.name).toBe('The Dreadnought');
    expect([boss.state.x, boss.state.y, boss.state.z]).toEqual([ax, ay, az]);
    expect(boss.state.dread).toBe(true);
    expect([room.rules.timeLimit, room.mapName]).toEqual([480, 'highline']);
    room.harm(boss, 20, red);
    relieve(room);
    room.harm(boss, 20, red);
    expect([throne.act, throne.hp]).toEqual([ACT.WAKE, BARS[PHASE.FORTRESS]]);
    ticks(room, WAKE + 2);
    expect([throne.act, throne.foe]).toEqual([ACT.FIGHT, red.info.id]);
  });

  it('stands with its whole hull at its place, and all round it', () => {
    const { room } = setup();
    for (const [dx, dz] of [
      [0, 0],
      [4, 0],
      [-4, 0],
      [0, 4],
      [0, -4],
    ]) {
      expect(stands(room.world, LAIR, ax + dx, az + dz, ay)).toBe(true);
    }
    // Off the roof.
    expect(stands(room.world, LAIR, 5, az, ay)).toBe(false);
    // Clear of every wall.
    expect(shove({ x: ax, y: ay, z: az }, room.world, DREAD_BOX[1], DREAD_BOX[0])).toEqual([0, 0]);
  });

  it('falls stunned at an empty bar, rises into CORE, and dies on the last', () => {
    const { room, throne, boss, reds } = setup();
    room.harm(boss, 4000, reds[0]);
    expect(throne.act).toBe(ACT.BROKEN);
    expect(throne.execute()).toBe(false);
    expect([throne.phase, throne.act]).toEqual([PHASE.CORE, ACT.RISE]);
    ticks(room, RISE + 1);
    expect(throne.act).toBe(ACT.FIGHT);
    room.harm(boss, 4000, reds[0]);
    expect(throne.execute()).toBe(true);
    ticks(room, 2);
    expect(throne.winner()).toBe(ATTACKERS);
  });
});

describe('the Dreadnought: its armour', () => {
  /** What `hit` takes with the red `d` metres before it (behind when negative) or at its side. */
  const lost = (hit: (f: Fight) => void, d: number, side = 0, phase: number = PHASE.FORTRESS) => {
    const f = setup(1, phase);
    f.put(f.reds[0], d, side);
    f.boss.state.yaw = WEST;
    const was = f.throne.hp;
    hit(f);
    return [was - f.throne.hp, f.throne.dread.hit?.plate, f.throne.dread.hit?.n];
  };
  const shot = ({ room, boss, reds: [q] }: Fight) =>
    room.shot(boss, 4, q, boss.state.x - q.state.x, boss.state.z - q.state.z, FRAG.GUN);
  const fist = ({ room, boss, reds: [q] }: Fight) => room.harm(boss, 4, q, FRAG.FIST);

  it('takes a quarter in front, a half on the side, all of it behind, by a shot as by a fist', () => {
    for (const hit of [shot, fist]) {
      expect(lost(hit, 6)).toEqual([1, PLATE.FRONT, 1]);
      expect(lost(hit, 0, 6)).toEqual([2, PLATE.SIDE, 1]);
      expect(lost(hit, -6)).toEqual([4, PLATE.BARE, 1]);
      expect(lost(hit, 6, 0, PHASE.CORE)).toEqual([4, PLATE.BARE, 1]);
      expect(lost(hit, 0, -6, PHASE.CORE)).toEqual([2, PLATE.SIDE, 1]);
    }
  });

  it('counts a blast from its burst, not from who sent it', () => {
    // He stands before it, the rocket bursts at its back.
    const back = ({ room, boss, reds: [q] }: Fight) => room.shot(boss, 4, q, -1, 0, FRAG.ROCKET);
    expect(lost(back, 6)).toEqual([4, PLATE.BARE, 1]);
  });

  it('takes a shot that kills any man as 8 points, through its plates', () => {
    const arrow = ({ room, boss, reds: [q] }: Fight) =>
      room.shot(boss, Infinity, q, boss.state.x - q.state.x, 0, FRAG.GUN);
    expect(lost(arrow, 6)[0]).toBe(DREAD_BRUNT / 4);
    expect(lost(arrow, -6)[0]).toBe(DREAD_BRUNT);
  });

  it('takes everything from everywhere while it vents, and half as much again on its knee', () => {
    const vent = (f: Fight) => {
      f.throne.go(ACT.VENT, VENT);
      shot(f);
    };
    const knee = (f: Fight) => {
      f.throne.kneel();
      shot(f);
    };
    expect(lost(vent, 6)).toEqual([4, PLATE.BARE, 1]);
    expect(lost(knee, 6)).toEqual([6, PLATE.BARE, 1]);
  });
});

describe('the Dreadnought: FORTRESS', () => {
  it('spins its gun up, then sweeps: 1 point at a time, 0.6 s apart, on who stands in its line', () => {
    const f = setup();
    at(f, ACT.SPIN, ACT.MISSILES);
    const { throne, reds, put } = f;
    put(reds[0], 12);
    const stay = () => Object.assign(reds[0].state, { x: ax - 12, z: az, stun: 0 });
    const told = f.until(ACT.SPRAY, stay);
    expect(told).toBeGreaterThanOrEqual(GUN.wind - 1);
    expect(reds[0].state.hp).toBe(HP_MAX);
    const start = throne.dread.arc;
    expect(Math.abs(start)).toBeLessThanOrEqual(GUN.turn * 3 + 1e-6);
    const hits: number[] = [];
    let hp: number = HP_MAX;
    for (let k = 0; throne.act === ACT.SPRAY; k++) {
      stay();
      f.room.tick();
      if (reds[0].state.hp < hp) {
        expect(hp - reds[0].state.hp).toBe(GUN.hit);
        [hp] = [reds[0].state.hp, hits.push(k)];
      }
    }
    expect(hits.length).toBeGreaterThan(0);
    hits.slice(1).forEach((k, i) => expect(k - hits[i]).toBeGreaterThanOrEqual(SPARE));
    expect(throne.dread.arc).toBeCloseTo(0, 5);
  });

  it('is stopped by a cover', () => {
    const f = setup();
    at(f, ACT.SPIN, ACT.MISSILES);
    // Behind the steel box 14 to 17 m of x, 114 to 117 of z, 1.5 m high: crouched.
    const hide = () =>
      Object.assign(f.reds[0].state, { x: 13.3, z: 114.7, y: ay, stun: 0, mode: MODE.CROUCH });
    Object.assign(f.throne.dread, { line: WEST - 0.6, arc: 1.2, turn: 1.2 / GUN.ticks });
    f.until(ACT.SPRAY, hide);
    f.until(ACT.FIGHT, hide);
    expect(f.reds[0].state.hp).toBe(HP_MAX);
  });

  it('marks its missiles 1.2 s ahead: two for its mark, one for each other, and half the floor clear', () => {
    const f = setup(3);
    at(f, ACT.MISSILES, ACT.SPIN);
    const { strikes } = f.throne;
    expect(strikes).toHaveLength(MISSILES.n);
    expect(Math.min(...strikes.map(s => s.t))).toBe(MISSILES.wind);
    for (const { state: q } of f.reds) {
      expect(strikes.some(s => Math.hypot(s.x - q.x, s.z - q.z) < 0.5)).toBe(true);
    }
    const [x0, z0, x1, z1] = LAIR.bounds!;
    const area = strikes.length * Math.PI * MISSILES.r ** 2;
    expect(area).toBeLessThan(((x1 - x0) * (z1 - z0)) / 2);
    const { hp } = f.reds[1].state;
    ticks(f.room, MISSILES.wind - 1);
    expect(f.reds[1].state.hp).toBe(hp);
    ticks(f.room, MISSILES.gap * MISSILES.n + 1);
    expect(f.reds[1].state.hp).toBe(hp - MISSILES.hit);
  });

  it('stamps on who stays at its feet, and leaves who only passes', () => {
    const f = setup();
    f.throne.dread.pause = 10_000;
    const stay = () => Object.assign(f.reds[0].state, { x: ax + 2.5, z: az, y: ay });
    stay();
    const waited = f.until(ACT.STOMP_WIND, stay);
    expect(waited).toBeGreaterThanOrEqual(STOMP.dwell - 1);
    expect(f.until(ACT.STOMP, stay)).toBeGreaterThanOrEqual(STOMP.wind - 1);
    expect(f.reds[0].state.hp).toBe(HP_MAX - STOMP.hit);
    expect(f.reds[0].state.stun).toBeGreaterThan(0);
    // The stumble is the boss's: his banner must not say the player tackled anyone (beats.ts).
    expect(f.reds[0].by).toBe(f.boss.info.id);
    const { x } = f.reds[0].state;
    f.live(20);
    expect(f.reds[0].state.x).toBeGreaterThan(x + 1);
  });

  it('overheats after three attacks, vents still, then is cold again', () => {
    const f = setup();
    const kept = () => f.put(f.reds[0], 12);
    f.until(ACT.VENT, kept, 40 * TICK_HZ);
    expect(f.throne.dread.heat).toBe(HEAT_MAX);
    const { x, z, yaw } = f.boss.state;
    expect(f.until(ACT.FIGHT, kept)).toBe(VENT);
    expect(f.throne.dread.heat).toBe(0);
    expect(Math.hypot(f.boss.state.x - x, f.boss.state.z - z)).toBeLessThan(0.4);
    expect(f.boss.state.yaw).toBeCloseTo(yaw, 1);
  });
});

describe('the Dreadnought: CORE', () => {
  it('charges where he stood: 4 points and a stumble aside, nothing for who stepped out', () => {
    for (const side of [0, 3]) {
      const f = setup(1, PHASE.CORE);
      f.put(f.reds[0], 10);
      const told = at(f, ACT.RAM_WIND, ACT.SLAM_WIND) >= 0 && f.until(ACT.RAM);
      expect(told).toBeGreaterThanOrEqual(RAM.wind - 1);
      f.put(f.reds[0], 10, side);
      const { x } = f.boss.state;
      ticks(f.room, 60);
      expect(x - f.boss.state.x).toBeGreaterThan(8);
      expect(f.reds[0].state.hp).toBe(side ? HP_MAX : HP_MAX - RAM.hit);
      expect(!!f.reds[0].state.stun).toBe(!side);
      expect(f.reds[0].by === f.boss.info.id).toBe(!side);
    }
  });

  it('is stunned on its knee by the cover it runs into, and does not go through it', () => {
    const f = setup(1, PHASE.CORE);
    const [[, z0, x1, z1]] = CONTAINERS;
    // The container on its west side.
    Object.assign(f.boss.state, { x: x1 + 7, z: (z0 + z1) / 2 });
    f.put(f.reds[0], 14);
    [f.throne.aim, f.throne.dread.line] = [WEST, WEST];
    f.throne.go(ACT.RAM_WIND, RAM.wind);
    f.until(ACT.RAM);
    f.until(ACT.KNEEL);
    expect(f.throne.t).toBeGreaterThan(KNEEL - 3);
    expect(f.boss.state.x).toBeGreaterThan(x1 + DREAD_BOX[0] - 0.01);
    expect(f.boss.state.x).toBeLessThan(x1 + DREAD_BOX[0] + RAM.feel + 0.25);
  });

  it('sends a ring from its fist: 2 points on the ground, once, none for who is over it', () => {
    for (const jumps of [false, true]) {
      const f = setup(1, PHASE.CORE);
      at(f, ACT.SLAM_WIND, ACT.RAM_WIND);
      f.put(f.reds[0], 7);
      expect(f.until(ACT.SLAM)).toBeGreaterThanOrEqual(SLAM.wind - 1);
      const [q, { rings }] = [f.reds[0].state, f.throne.dread];
      expect(rings).toHaveLength(1);
      for (let k = 0; k < 80; k++) {
        const near = f.throne.dread.rings.some(r => ringMeets(r, r.t + 1, { ...q, y: r.y }));
        Object.assign(q, {
          x: f.throne.dread.rings[0]?.x - 7 || q.x,
          y: ay + (jumps && near ? 0.6 : 0),
        });
        f.room.tick();
      }
      expect(q.hp).toBe(jumps ? HP_MAX : HP_MAX - SLAM.hit);
    }
  });

  it('sends two rings under half its bar', () => {
    const f = setup(1, PHASE.CORE);
    f.throne.hp = 100;
    at(f, ACT.SLAM_WIND, ACT.RAM_WIND);
    f.until(ACT.SLAM);
    ticks(f.room, SLAM.gap + 1);
    expect(f.throne.dread.rings).toHaveLength(2);
  });

  it('turns its laser once round it: 3 points standing, none crouched; then it vents', () => {
    for (const low of [false, true]) {
      const f = setup(1, PHASE.CORE);
      at(f, ACT.BEAM_WIND, ACT.SLAM_WIND, HEAT_MAX - 1);
      f.put(f.reds[0], 8);
      const pin = () =>
        Object.assign(f.reds[0].state, {
          x: ax - 8,
          z: az,
          y: ay,
          mode: low ? MODE.CROUCH : MODE.GROUND,
        });
      expect(f.until(ACT.BEAM, pin)).toBeGreaterThanOrEqual(BEAM.wind - 1);
      expect(Math.abs(f.throne.dread.arc)).toBeCloseTo(2 * Math.PI, 6);
      const took = f.until(ACT.VENT, pin);
      expect(took).toBe(BEAM.ticks);
      expect(f.reds[0].state.hp).toBe(low ? HP_MAX : HP_MAX - BEAM.hit);
      expect(f.until(ACT.FIGHT, pin)).toBe(VENT_CORE);
    }
  });

  it('turns two beams, slower, under half its bar', () => {
    const f = setup(1, PHASE.CORE);
    f.throne.hp = 100;
    at(f, ACT.BEAM_WIND, ACT.SLAM_WIND, HEAT_MAX - 1);
    f.until(ACT.BEAM);
    expect(f.throne.dread.twin).toBe(true);
    expect(f.throne.t).toBe(BEAM.slow);
  });
});

describe('the Dreadnought: its fight whole', () => {
  it('never goes through a wall nor off its floor, and kills no whole man in one blow, against four bots', () => {
    const def = mapOf('highline', 'boss', undefined, 'dreadnought');
    const room = new Room({ mode: 'boss', boss: 'dreadnought', bots: 11 }, def);
    join(room, 'watcher');
    relieve(room);
    const throne = room.ctf.boss!;
    const boss = room.players().find(p => p.info.id === throne.boss)!;
    const seen = new Set<number>();
    for (let k = 0; k < 75 * TICK_HZ; k++) {
      if (k === 35 * TICK_HZ && throne.phase === PHASE.FORTRESS) {
        [throne.phase, throne.hp] = [PHASE.CORE, barOf(PHASE.CORE)];
      }
      const was = room.players().map(p => p.state.hp);
      room.tick();
      seen.add(throne.act);
      const p = boss.state;
      expect(Math.abs(p.y - ay)).toBeLessThan(0.6);
      if (k % 5 === 0) {
        expect(Math.hypot(...shove({ ...p }, room.world, DREAD_BOX[1], DREAD_BOX[0]))).toBeLessThan(
          0.05,
        );
      }
      room.players().forEach((q, i) => {
        if (q.info.team === ATTACKERS && was[i] >= HP_MAX) {
          expect(q.state.hp).toBeGreaterThan(0);
        }
      });
    }
    for (const act of [ACT.SPRAY, ACT.MISSILES, ACT.VENT, ACT.SLAM]) {
      expect(seen).toContain(act);
    }
  }, 30_000);
});
