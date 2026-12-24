// What the Dictator does in the room (room/boss/): his hunt lost behind a column, his string's heavy
// blow told ahead, the charge into a column and beside it, his storm and its bolts, his volleys and
// his shove. PALACE passed explicitly; the reds are people who hold still.
import { describe, expect, it } from 'vitest';
import { barOf } from '../../boss';
import {
  BOLT_HIT,
  BROKEN_LAST,
  CHARGE_HIT,
  CHARGE_WIND,
  COOL,
  FLUNG,
  HEAVY,
  HEAVY_HIT,
  HEAVY_WIND,
  HIGH,
  HUNT,
  HUNT_REST,
  LEAD,
  LOOK,
  LOST,
  LOW,
  REST_MISS,
  SHOVE_WIND,
  VOLLEYS,
  WARN,
} from '../../boss/acts';
import { ACT, ATTACKERS, LAIRS, PHASE, WAVES } from '../../boss/data';
import { hunt } from '../../boss/hunt';
import { HP_MAX } from '../../constants/health';
import { BUNKER, PALACE_KEY } from '../../palace/data';
import { PALACE } from '../../palace/level';
import { toward } from '../../bot/geometry';
import { Room } from '../../room';
import type { Player } from '../shared';
import { input, join, ticks } from '../../../../test/room';
import { KEY } from '../../types';

const [ax, ay, az] = LAIRS[PALACE_KEY].arena;

/** The fight in `phase`, `people` still reds in it and no red bot. */
const setup = (phase: number, people = 1) => {
  const room = new Room({ mode: 'boss', map: PALACE_KEY, bots: 0 }, PALACE);
  for (let k = 0; k < people; k++) {
    join(room, `h${k}`);
  }
  room.tick();
  const throne = room.ctf.boss!;
  const byId = (id: number) => room.players().find(p => p.info.id === id)!;
  for (let k = 0; k < WAVES.length; k++) {
    throne.guards.map(byId).forEach(g => room.harm(g, 100));
    room.tick();
  }
  throne.phase = phase;
  throne.hp = barOf(phase);
  [throne.air, throne.leapt, throne.seated] = [false, undefined, false];
  throne.resume();
  const reds = room.players().filter(p => p.info.team === ATTACKERS);
  const boss = byId(throne.boss);
  const put = (p: Player, x: number, z: number, y = 0) =>
    Object.assign(p.state, { x, y, z, vx: 0, vy: 0, vz: 0, hp: HP_MAX, stun: 0, armor: 0 });
  // Far from him, out of his way, till the test puts them.
  reds.forEach((p, k) => put(p, 15 + k, 30));
  // Seated in his phase first: a body moved before that tick would be put back.
  room.tick();
  throne.resume();
  throne.foe = -1;
  throne.hunt = hunt();
  return { room, throne, reds, boss, put };
};

describe('the saber', () => {
  it('hunts one red, loses him behind a column, looks round, then takes another', () => {
    const { room, throne, reds, boss, put } = setup(PHASE.SABER, 2);
    put(reds[0], 0, 4);
    put(reds[1], -20, 30);
    room.tick();
    expect(throne.foe).toBe(reds[0].info.id);
    // No charge in the way of this test.
    throne.hunt.charged = throne.now;
    put(boss, 0, -10);
    // Behind the column at (9, -10).
    put(reds[0], 11.5, -10);
    ticks(room, LOST - 1);
    expect(throne.foe).toBe(reds[0].info.id);
    ticks(room, 2);
    expect(throne).toMatchObject({ foe: -1, act: ACT.REST });
    ticks(room, LOOK + 1);
    expect(throne.foe).toBe(reds[1].info.id);
  });

  it('changes his mark after HUNT, and lets a lone player breathe instead', () => {
    const two = setup(PHASE.SABER, 2);
    two.throne.hunt.charged = Infinity;
    two.put(two.reds[0], -3, 8);
    two.put(two.reds[1], 3, 8);
    two.room.tick();
    const first = two.throne.foe;
    two.throne.hunt.on = HUNT;
    ticks(two.room, 1);
    expect(two.reds.map(r => r.info.id)).toContain(two.throne.foe);
    expect(two.throne.foe).not.toBe(first);
    const one = setup(PHASE.SABER);
    one.throne.hunt.charged = Infinity;
    one.put(one.reds[0], 0, 8);
    one.room.tick();
    one.throne.hunt.on = HUNT;
    one.room.tick();
    expect(one.throne).toMatchObject({ foe: -1, act: ACT.REST, t: HUNT_REST });
  });

  it('tells his heavy blow, his aim fixed: it takes who stays, misses who steps aside', () => {
    for (const stays of [true, false]) {
      const { room, throne, reds, boss, put } = setup(PHASE.SABER);
      const [p] = reds;
      put(boss, 0, 0);
      put(p, 0, 2);
      throne.hunt.charged = Infinity;
      room.tick();
      throne.hunt.cuts = 2;
      boss.state.swing = 0;
      room.tick();
      expect(throne).toMatchObject({ act: ACT.WINDUP, t: HEAVY_WIND });
      const { aim } = throne;
      if (!stays) {
        put(p, 3, 1);
      }
      ticks(room, HEAVY_WIND + HEAVY - 1);
      expect(throne.aim).toBe(aim);
      expect(p.state.hp).toBe(stays ? HP_MAX - HEAVY_HIT : HP_MAX);
      room.tick();
      expect(throne.act).toBe(ACT.REST);
      expect(throne.t === REST_MISS).toBe(!stays);
    }
  });

  it('charges the way he told: into a column he falls on his knee, into a red he hits him', () => {
    // The column at (9, -10) stands in his way.
    const wall = setup(PHASE.SABER);
    const charge = ({ throne, boss, put }: typeof wall, x: number, z: number, tx: number) => {
      put(boss, x, z);
      throne.foe = wall.reds[0].info.id;
      throne.aim = toward(x, z, tx, z);
      throne.go(ACT.AIM, CHARGE_WIND);
    };
    charge(wall, 0, -10, 9);
    let knee = 0;
    for (let k = 0; k < 120 && !knee; k++) {
      wall.room.tick();
      knee = wall.throne.act === ACT.KNEEL ? k : 0;
    }
    expect(knee).toBeGreaterThan(CHARGE_WIND);
    expect(wall.boss.state.x).toBeLessThan(9);
    expect(wall.boss.state.x).toBeGreaterThan(5);
    const open = setup(PHASE.SABER);
    const [p] = open.reds;
    charge(open, 0, 0, 7);
    open.put(p, 7, 0);
    ticks(open.room, CHARGE_WIND + 45);
    expect(p.state.hp).toBe(HP_MAX - CHARGE_HIT);
    expect(open.throne.act).toBe(ACT.REST);
  });
});

it('tells his charge by AIM, a mark off his blade’s reach in sight', () => {
  const { room, throne, reds, boss, put } = setup(PHASE.SABER);
  put(boss, 0, 0);
  put(reds[0], 0, 10);
  ticks(room, 2);
  expect(throne.act).toBe(ACT.AIM);
  ticks(room, CHARGE_WIND);
  expect(throne.act).toBe(ACT.CHARGE);
});

describe('the storm', () => {
  it('rises smoothly over the arena, casts bolts told WARN ahead, sinks within reach', () => {
    const { room, throne, reds, boss, put } = setup(PHASE.STORM);
    const [p] = reds;
    put(p, 0, 6);
    const seen = new Set<number>();
    let [top, low, told] = [0, Infinity, 0];
    let was = { ...boss.state };
    room.tick();
    was = { ...boss.state };
    for (let k = 0; k < 900; k++) {
      p.state.hp = HP_MAX;
      room.tick();
      const q = boss.state;
      expect(Math.hypot(q.x - was.x, q.y - was.y, q.z - was.z)).toBeLessThan(0.2);
      was = { ...q };
      seen.add(throne.act);
      top = Math.max(top, q.y);
      if (throne.act === ACT.SINK) {
        low = Math.min(low, q.y);
      }
      told = Math.max(told, ...throne.strikes.map(s => s.t));
      expect(q.down).toBe(0);
    }
    expect([...seen].sort((a, b) => a - b)).toEqual([ACT.HOVER, ACT.CAST, ACT.SINK]);
    expect(top).toBeGreaterThan(ay + HIGH - 0.5);
    expect(low).toBeLessThan(ay + LOW + 0.2);
    expect(told).toBe(WARN);
    expect(Math.hypot(boss.state.x - ax, boss.state.z - az)).toBeLessThan(6);
  });

  it('hits who stands on a mark as its bolt falls, not who left it', () => {
    const { room, throne, reds, put } = setup(PHASE.STORM, 2);
    put(reds[0], 0, 8);
    put(reds[1], 4, 8);
    throne.strikes = [{ x: 0, y: 0, z: 8, t: 3 }];
    ticks(room, 2);
    expect(reds[0].state.hp).toBe(HP_MAX);
    room.tick();
    expect(reds[0].state.hp).toBe(HP_MAX - BOLT_HIT);
    expect(reds[0].state.stun).toBeGreaterThan(0);
    expect(reds[1].state.hp).toBe(HP_MAX);
    expect(throne.strikes).toEqual([]);
  });

  it('leads its bolt to where a straight run ends, told WARN ahead', () => {
    const { room, throne, reds, put } = setup(PHASE.STORM);
    const [p] = reds;
    put(p, 0, 8);
    const id = p.info.id;
    throne.go(ACT.CAST, 200);
    throne.spell.t = 0;
    throne.spell.bolts = [{ at: 0, x: 0, z: 0, id, lead: LEAD }];
    p.state.vx = 6;
    room.tick();
    expect(throne.strikes).toHaveLength(1);
    expect(throne.strikes[0].t).toBe(WARN);
    // His run slows a little in the tick, no key held.
    expect(throne.strikes[0].x).toBeGreaterThan(4);
    expect(throne.strikes[0].x).toBeLessThan(6.5);
  });

  it('drops to the floor on his knee, his cast cut', () => {
    const { room, throne, boss } = setup(PHASE.STORM);
    ticks(room, 180);
    expect(boss.state.y).toBeGreaterThan(3);
    throne.kneel();
    ticks(room, 90);
    expect(throne.act).toBe(ACT.KNEEL);
    expect(boss.state.y).toBeCloseTo(ay);
    expect(boss.state.ground).toBe(true);
    expect(throne.spell.bolts).toEqual([]);
  });
});

describe('the bunker', () => {
  it('rests his launcher after VOLLEYS volleys, whatever the rockets of each', () => {
    const { room, throne, boss } = setup(PHASE.BUNKER);
    ticks(room, 2);
    for (let k = 0; k < VOLLEYS; k++) {
      expect(throne.act).toBe(ACT.FIGHT);
      boss.state.shots = (boss.state.shots + 1 + k) & 255;
      room.tick();
    }
    expect(throne).toMatchObject({ act: ACT.REST, t: COOL });
  });

  it('shoves a rusher out, unhurt, and calls one last wave at half his bar', () => {
    const { room, throne, reds, boss, put } = setup(PHASE.BUNKER);
    room.tick();
    const [p] = reds;
    put(p, boss.state.x + 2, boss.state.z);
    room.tick();
    expect(throne.act).toBe(ACT.WINDUP);
    // Stay by him through the wind-up.
    for (let k = 0; k < SHOVE_WIND; k++) {
      put(p, boss.state.x + 2, boss.state.z);
      room.tick();
    }
    expect(p.state.stun).toBeGreaterThan(0);
    expect(p.state.hp).toBe(HP_MAX);
    expect(p.state.vx).toBeGreaterThan(3);
    throne.hp = barOf(PHASE.BUNKER) / 2;
    ticks(room, 120);
    expect(throne.guards).toHaveLength(3);
    throne.guards
      .map(id => room.players().find(q => q.info.id === id)!)
      .forEach(g => room.harm(g, 100));
    ticks(room, 120);
    expect(throne.left).toBe(0);
  });
});

describe('the end of his last bar', () => {
  /** The bar emptied by a person's blow, `off` metres east of his seat. */
  const ended = (off = 0) => {
    const s = setup(PHASE.BUNKER);
    s.boss.state.x += off;
    s.room.harm(s.boss, 9999, s.reds[0]);
    return s;
  };
  const gap = (p: Player) => Math.hypot(p.state.x - ax, p.state.y - ay, p.state.z - az);

  it('throws him over the slab to the arena, smoothly, untouchable', () => {
    for (const off of [0, 0.7]) {
      const { room, throne, reds, boss } = ended(off);
      for (let k = 0; k < FLUNG; k++) {
        const { x, y, z } = boss.state;
        room.tick();
        const q = boss.state;
        expect(Math.hypot(q.x - x, q.y - y, q.z - z)).toBeLessThan(1);
        // Through the hatch, then over the roof till he is past the front.
        if (q.y < BUNKER.roof && q.z < BUNKER.front) {
          expect(Math.hypot(q.x, q.z - LAIRS[PALACE_KEY].bunker[2])).toBeLessThan(
            BUNKER.hatch[0] - 0.4,
          );
        }
        room.harm(boss, 50, reds[0]);
        expect(throne.act).toBe(ACT.BROKEN);
        expect(throne.takeable(false, true)).toBe(k === FLUNG - 1);
      }
      // The bodies move before his clock: down at the tick after.
      room.tick();
      expect(gap(boss)).toBeLessThan(0.01);
      expect(boss.state.ground).toBe(true);
      expect(throne).toMatchObject({ air: false, t: BROKEN_LAST - 1 });
    }
  });

  it('leaves him there, even put back at a spawn, then he dies 12 s on: red wins', () => {
    const { room, throne, boss } = ended();
    ticks(room, FLUNG + 100);
    expect(gap(boss)).toBeLessThan(0.05);
    room.harm(boss, Infinity);
    ticks(room, 2);
    expect(gap(boss)).toBeLessThan(0.05);
    ticks(room, BROKEN_LAST - 103);
    expect(boss.state.down).toBe(0);
    expect(throne.act).toBe(ACT.BROKEN);
    ticks(room, 2);
    expect(boss.state.down).toBeGreaterThan(0);
    expect(room.ctf.over).toBeTruthy();
    expect(throne.winner()).toBe(ATTACKERS);
  });

  it('is the person’s to end, walking up to him: red wins', () => {
    const { room, throne, reds, boss, put } = ended();
    put(reds[0], 0, 8);
    Object.assign(reds[0].state, { yaw: 0, pitch: 0 });
    ticks(room, FLUNG);
    let seq = 1000;
    for (let k = 0; k < 240 && !reds[0].state.exec; k++) {
      const near = reds[0].state.z - boss.state.z < 1.6;
      room.receive(reds[0].conn, input(seq++, near ? KEY.USE : KEY.FORWARD));
      room.tick();
    }
    expect(reds[0].state.exec).toBeTruthy();
    ticks(room, 140);
    expect(throne).toMatchObject({ executions: 1, fallen: true });
    expect(room.ctf.over).toBeTruthy();
    expect(throne.winner()).toBe(ATTACKERS);
  });
});
