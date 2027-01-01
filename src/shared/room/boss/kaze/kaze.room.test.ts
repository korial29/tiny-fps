// Kazehime's fight in the room (docs/KAZEHIME.md, room/boss/kaze/), in her arena: her shrines and their priests,
// each act told, whom it meets and how it is dodged, her eye and her updrafts, her phases, her end. The reds are
// people whose places the tests set; no red bot.
import { describe, expect, it } from 'vitest';
import { input, join, ticks } from '../../../../../test/room';
import { relieve } from '../../../../../test/relieve';
import { ALTAR_AT, COVERS, DECK, FLOOR } from '../../../altar/data';
import { barOf } from '../../../boss';
import { BROKEN, BROKEN_LAST, RISE } from '../../../boss/acts';
import { ACT, ATTACKERS, PHASE } from '../../../boss/data';
import {
  CRESCENTS,
  DIVE,
  DRAFT,
  EYE,
  FALLEN,
  FEATHERS,
  GALE,
  GUST,
  HANDS,
  HEIGHT,
  KAZE_BRUNT,
  ROUNDS,
  SHRINE,
  SPENT,
  SUMMON,
  WHEEL,
} from '../../../boss/kaze/data';
import { gale, reachOf } from '../../../boss/kaze/gales';
import { BOSSES } from '../../../boss/kinds';
import { ORDER } from '../../../boss/wave';
import { TICK_HZ } from '../../../constants/core';
import { HP_MAX } from '../../../constants/health';
import { mapOf } from '../../../maps';
import { canStand } from '../../../physics/collision';
import { Room } from '../../../room';
import type { Player } from '../../shared';

const [AX, AZ] = ALTAR_AT;
/** A cover past her on both axes, south of the altar: the wind that blows south meets its north face. */
const PIER = COVERS.find(([x, z]) => x > AX && z > AZ)!;

const setup = (n = 1, phase: number = PHASE.SUMMONING) => {
  const room = new Room(
    { mode: 'boss', boss: 'kazehime', bots: 0 },
    mapOf('seraphfall', 'boss', undefined, 'kazehime'),
  );
  const conns = Array.from({ length: n }, (_, k) => join(room, `h${k}`));
  room.tick();
  const throne = room.ctf.boss!;
  const k = () => throne.kaze;
  const boss = room.players().find(p => p.info.id === throne.boss)!;
  const byId = (id: number) => room.players().find(p => p.info.id === id)!;
  const reds = room.players().filter(p => p.info.team === ATTACKERS);
  /** `p` stands at (x, z), whole. */
  const put = (p: Player, x: number, z: number) =>
    Object.assign(p.state, { x, y: DECK, z, vx: 0, vy: 0, vz: 0, hp: HP_MAX, stun: 0, armor: 0 });
  reds.forEach((p, i) => put(p, AX + i * 3, AZ + 15));
  conns.forEach(c => room.receive(c, input(0, 0)));
  relieve(room);
  ticks(room, SUMMON + 2);
  let seq = 1;
  /** `t` ticks with everyone's page sending its still inputs: a person's body steps on them alone. */
  const live = (t: number): void => {
    for (let i = 0; i < t; i++) {
      conns.forEach(c => room.receive(c, input(seq, 0)));
      seq++;
      room.tick();
    }
  };
  /** Her priests out of the way: they would come at the reds. */
  const calm = () => k().shrines.forEach(s => s.priest >= 0 && room.harm(byId(s.priest), 100));
  calm();
  if (phase === PHASE.EYE) {
    [throne.phase, throne.hp] = [phase, barOf(phase)];
    k().shrines = [];
    k().eye = { x: AX, z: AZ, r: EYE.r };
    [k().settled, k().still] = [true, 100_000];
    ticks(room, 60);
  }
  throne.go(ACT.FIGHT);
  k().pause = 100_000;
  /** Runs until `act` starts, `each` before every tick; the ticks it took. */
  const until = (act: number, each: () => void = () => {}, most = 20 * TICK_HZ): number => {
    for (let t = 0; t < most; t++) {
      if (throne.act === act) {
        return t;
      }
      each();
      room.tick();
    }
    throw new Error(`no act ${act}, still ${throne.act}`);
  };
  /** Breaks the shrines of this round. */
  const smash = () => {
    calm();
    room.tick();
    k().shrines.forEach(s => room.harm(byId(s.id), 1000, reds[0]));
    room.tick();
  };
  return { room, throne, boss, reds, put, until, live, byId, calm, smash, k };
};

/** The health `q` loses to a throw of `kind` told now from her over the altar, he `x`, `z` metres off it, `each` before every tick. */
const thrown = (
  kind: number,
  yaw: number,
  [x, z]: readonly [number, number],
  each: (f: ReturnType<typeof setup>, r: number) => void = () => {},
): number => {
  const f = setup();
  f.put(f.reds[0], AX + x, AZ + z);
  f.k().gales = [gale(kind, AX, DECK + HEIGHT.altar + HANDS, AZ, yaw)];
  const [q] = [f.reds[0].state];
  for (let t = 0; t < 4 * TICK_HZ; t++) {
    each(f, reachOf(kind, t));
    f.room.tick();
  }
  return HP_MAX - q.hp;
};
/** South, toward red. */
const SOUTH = Math.PI;

describe('Kazehime: her shrines', () => {
  it('hangs out of a blade’s reach, untouchable behind three shrines with a priest each', () => {
    const f = setup();
    expect(f.boss.state.y).toBeGreaterThan(DECK + 3.5);
    expect(f.k().shrines).toHaveLength(SHRINE.n);
    f.room.harm(f.boss, 20, f.reds[0]);
    expect(f.throne.hp).toBe(barOf(PHASE.SUMMONING));
  });

  it('breaks no shrine whose priest is up, then breaks it, a harpoon counting 8', () => {
    const room = new Room(
      { mode: 'boss', boss: 'kazehime', bots: 0 },
      mapOf('seraphfall', 'boss', undefined, 'kazehime'),
    );
    const c = join(room, 'h');
    room.tick();
    room.receive(c, input(0, 0));
    relieve(room);
    ticks(room, 5);
    const { kaze } = room.ctf.boss!;
    const [s] = kaze.shrines;
    const byId = (id: number) => room.players().find(p => p.info.id === id)!;
    const red = room.players().find(p => p.info.team === ATTACKERS)!;
    const { id } = s;
    room.harm(byId(id), 10, red);
    expect(s.hp).toBe(SHRINE.hp);
    room.harm(byId(s.priest), 100, red);
    room.tick();
    expect(s.priest).toBe(-1);
    room.harm(byId(id), Infinity, red);
    expect(s.hp).toBe(SHRINE.hp - KAZE_BRUNT);
    const at = { ...byId(id).state };
    ticks(room, 30);
    expect([byId(id).state.x, byId(id).state.z]).toEqual([at.x, at.z]);
    room.harm(byId(id), 100, red);
    room.tick();
    expect(s.id).toBe(-1);
    expect(byId(id)).toBeUndefined();
  });

  it('falls to the floor at the last, open to every blade for 9 s, then raises them again, three times in all', () => {
    const f = setup();
    for (let round = 1; round <= ROUNDS; round++) {
      expect(f.k().round).toBe(round);
      f.smash();
      expect(f.throne.act).toBe(ACT.FALLEN);
      expect(f.throne.t).toBeGreaterThan(FALLEN - 3);
      ticks(f.room, 90);
      expect(f.boss.state.y).toBe(DECK);
      const { hp } = f.throne;
      f.room.harm(f.boss, 2, f.reds[0]);
      expect(f.throne.hp).toBeLessThan(hp);
      f.until(ACT.FIGHT);
      ticks(f.room, 5);
      f.k().pause = 100_000;
    }
    // No more shrines: low enough for a blade, and she can be hurt.
    expect(f.k().shrines).toEqual([]);
    ticks(f.room, 180);
    expect(f.boss.state.y).toBeLessThan(DECK + 0.6);
    expect(f.throne.untouchable()).toBe(false);
  });

  it('beaten on the floor, she is stunned once and rises into the eye, her shrines gone', () => {
    const f = setup();
    f.smash();
    ticks(f.room, 60);
    f.room.harm(f.boss, 1000, f.reds[0]);
    expect(f.throne.act).toBe(ACT.BROKEN);
    ticks(f.room, BROKEN);
    // She fell again in place of rising, the fight stuck for good, before this test.
    expect([f.throne.phase, f.throne.act]).toEqual([PHASE.EYE, ACT.RISE]);
    ticks(f.room, RISE + 2);
    expect(f.k().shrines).toEqual([]);
    expect(f.room.players()).toHaveLength(2);
  });
});

describe('Kazehime: her blades', () => {
  it('the flat crescent: 2 points on the ground, none for who jumps it', () => {
    expect(thrown(GALE.FLAT, SOUTH, [0, 12])).toBe(CRESCENTS.hit);
    const jump = thrown(GALE.FLAT, SOUTH, [0, 12], (f, r) => {
      const near = Math.abs(r - 12) < 1.5;
      Object.assign(f.reds[0].state, { y: DECK + (near ? 0.7 : 0), vy: 0 });
    });
    expect(jump).toBe(0);
  });

  it('the upright crescent: 2 points on its line, none a step aside nor behind a cover', () => {
    expect(thrown(GALE.EDGE, SOUTH, [0, 12])).toBe(CRESCENTS.hit);
    expect(thrown(GALE.EDGE, SOUTH, [0.8, 12])).toBe(0);
    const [x0, , x1, z1] = PIER;
    const [x, z] = [(x0 + x1) / 2 - AX, z1 + 1 - AZ];
    expect(thrown(GALE.EDGE, Math.atan2(-x, -z), [x, z])).toBe(0);
  });

  it('the feathers: 1 point on a feather, none between two', () => {
    expect(thrown(GALE.FAN, SOUTH, [0, 10])).toBe(FEATHERS.hit);
    const a = FEATHERS.apart / 2;
    expect(thrown(GALE.FAN, SOUTH, [10 * Math.sin(a), 10 * Math.cos(a)])).toBe(0);
  });

  it('the wheel: 2 points, too high to jump, none in a door', () => {
    expect(thrown(GALE.WHEEL, SOUTH, [0, 10])).toBe(0);
    expect(thrown(GALE.WHEEL, SOUTH + Math.PI / WHEEL.doors, [0, 10])).toBe(WHEEL.hit);
  });

  it('spare who stands right under her, over her altar', () => {
    for (const kind of Object.values(GALE)) {
      expect(thrown(kind, SOUTH + Math.PI / WHEEL.doors, [0, 0])).toBe(0);
    }
  });

  it('are each told 0.6 s at least, as is every other blow', () => {
    for (const { wind } of [CRESCENTS, FEATHERS, WHEEL, GUST, DIVE, DRAFT]) {
      expect(wind).toBeGreaterThanOrEqual(0.6 * TICK_HZ);
    }
  });
});

describe('Kazehime: her wind', () => {
  it('a gust carries a man less than he runs, none behind a cover, and does not stun', () => {
    const f = setup(2);
    const [, , x1, z1] = PIER;
    f.put(f.reds[0], AX, AZ + 8);
    f.put(f.reds[1], x1 - 1, z1 + 0.6);
    f.k().gust = { yaw: SOUTH, t: GUST.ticks + GUST.wind };
    f.live(GUST.wind - 1);
    expect(f.reds[0].state.z).toBeCloseTo(AZ + 8, 3);
    f.live(GUST.ticks + 2);
    const went = f.reds[0].state.z - (AZ + 8);
    expect(went).toBeGreaterThan(5);
    expect(went).toBeLessThan((6 * GUST.ticks) / TICK_HZ);
    expect(f.reds[1].state.z).toBeCloseTo(z1 + 0.6, 3);
    expect(f.reds[0].state.stun).toBe(0);
  });

  it('never pushes a man through a box or out of the arena, from anywhere', () => {
    const f = setup(4);
    for (let k = 0; k < 40; k++) {
      const yaw = k * 0.7;
      f.reds.forEach((p, i) =>
        f.put(p, FLOOR[0] + 1 + ((k * 7 + i * 11) % 40), FLOOR[1] + 1 + ((k * 13 + i * 5) % 39)),
      );
      f.reds.forEach(p => canStand(p.state, f.room.world) || f.put(p, AX, AZ));
      f.k().gust = { yaw, t: GUST.ticks };
      f.live(GUST.ticks);
      for (const { state: q } of f.reds) {
        expect(q.x).toBeGreaterThan(FLOOR[0] + 0.39);
        expect(q.x).toBeLessThan(FLOOR[2] - 0.39);
        expect(q.z).toBeGreaterThan(FLOOR[1] + 0.39);
        expect(q.z).toBeLessThan(FLOOR[3] - 0.39);
        for (const [x0, z0, x1, z1] of COVERS) {
          expect(q.x > x0 && q.x < x1 && q.z > z0 && q.z < z1).toBe(false);
        }
      }
    }
  });
});

describe('Kazehime: the eye', () => {
  it('hurts who is outside, 1 point a second, and nobody inside', () => {
    const f = setup(2, PHASE.EYE);
    f.put(f.reds[0], AX, AZ + EYE.r + 3);
    f.put(f.reds[1], AX + 4, AZ + 4);
    f.k().out.clear();
    ticks(f.room, 3 * TICK_HZ + 1);
    expect([f.reds[0].state.hp, f.reds[1].state.hp]).toEqual([HP_MAX - 3, HP_MAX]);
  });

  it('stays in the arena wherever it glides, with two updrafts at each rest', () => {
    const f = setup(1, PHASE.EYE);
    const places = new Set<string>();
    f.k().still = 1;
    for (let t = 0; t < 90 * TICK_HZ; t++) {
      f.k().pause = 1000;
      f.reds[0].state.hp = HP_MAX;
      f.room.tick();
      const { x, z, r } = f.k().eye!;
      const room = Math.min(x - FLOOR[0], z - FLOOR[1], FLOOR[2] - x, FLOOR[3] - z);
      expect(room - r).toBeGreaterThanOrEqual(-0.01);
      if (f.k().still === EYE.still) {
        expect(f.k().drafts.filter(d => d.t < 5)).toHaveLength(DRAFT.n);
        places.add(`${x.toFixed(1)},${z.toFixed(1)}`);
      }
    }
    expect(places.size).toBeGreaterThan(3);
  });

  it('lifts a man up to her, and a hit from the air counts twice', () => {
    const f = setup(1, PHASE.EYE);
    const [red] = f.reds;
    f.put(red, AX + DRAFT.off, AZ);
    f.k().drafts = [{ x: AX + DRAFT.off, z: AZ, t: 0 }];
    f.room.harm(f.boss, 2, red);
    const plain = barOf(PHASE.EYE) - f.throne.hp;
    f.live(DRAFT.wind + 90);
    expect(red.state.y).toBeGreaterThan(DECK + 4);
    const { hp } = f.throne;
    f.room.harm(f.boss, 2, red);
    expect(hp - f.throne.hp).toBe(2 * plain);
  });

  it('dives along a lane told 0.9 s: 3 points on it, none beside; met nobody, she is spent, low', () => {
    for (const side of [0, 3]) {
      const f = setup(1, PHASE.EYE);
      const [red] = f.reds;
      f.put(red, AX, AZ + 7);
      [f.k().done, f.k().pause] = [1, 1];
      f.until(ACT.DIVE_WIND);
      const { lane } = f.k();
      f.put(red, AX + side, AZ + 7);
      expect(f.until(ACT.DIVE)).toBe(DIVE.wind);
      expect(f.k().lane).toEqual(lane);
      f.until(side ? ACT.SPENT : ACT.FIGHT);
      expect(red.state.hp).toBe(side ? HP_MAX : HP_MAX - DIVE.hit);
      if (side) {
        expect(f.throne.t).toBeGreaterThan(SPENT - 2);
        expect(f.boss.state.y).toBeLessThan(DECK + 0.6);
      }
    }
  });
});

describe('Kazehime: the match', () => {
  it('waits for a person’s first input', () => {
    const room = new Room(
      { mode: 'boss', boss: 'kazehime', bots: 0 },
      mapOf('seraphfall', 'boss', undefined, 'kazehime'),
    );
    const c = join(room, 'h');
    ticks(room, 2 * SUMMON);
    expect(room.ctf.boss!.act).toBe(ACT.ORDER);
    room.receive(c, input(0, 0));
    ticks(room, ORDER + 2);
    expect(room.ctf.boss!.act).toBe(ACT.WATCH);
  });

  it('ends 3 s after her death, won by red, executed or left to her stun; then starts again', () => {
    for (const taken of [true, false]) {
      const f = setup(1, PHASE.EYE);
      f.room.harm(f.boss, 1000, f.reds[0]);
      expect(f.throne.act).toBe(ACT.BROKEN);
      if (taken) {
        expect(f.throne.execute()).toBe(true);
      } else {
        ticks(f.room, BROKEN_LAST);
      }
      expect(f.throne.slain()).toBe(true);
      ticks(f.room, BOSSES.kazehime.farewell - 2);
      expect(f.room.ctf.over).toBe(false);
      ticks(f.room, 3);
      expect([f.room.ctf.over, f.room.ctf.score]).toEqual([true, [1, 0]]);
    }
  });

  it('kills no whole man in one blow, and keeps her over her floor, against three bots', () => {
    const room = new Room(
      { mode: 'boss', boss: 'kazehime', bots: 11 },
      mapOf('seraphfall', 'boss', undefined, 'kazehime'),
    );
    join(room, 'watcher');
    relieve(room);
    const throne = room.ctf.boss!;
    const boss = room.players().find(p => p.info.id === throne.boss)!;
    const seen = new Set<number>();
    for (let k = 0; k < 75 * TICK_HZ; k++) {
      if (k === 35 * TICK_HZ && throne.phase === PHASE.SUMMONING) {
        throne.go(ACT.FALLEN, FALLEN);
        room.tick();
        room.harm(
          boss,
          1000,
          room.players().find(p => p.info.team === ATTACKERS),
        );
      }
      const was = new Map(room.players().map(p => [p.info.id, p.state.hp]));
      room.tick();
      seen.add(throne.act);
      const { x, y, z } = boss.state;
      expect(y).toBeGreaterThan(DECK - 0.01);
      expect(y).toBeLessThan(DECK + HEIGHT.eye + 0.5);
      // She ran on through the wall and the covers out of a dive, before.
      expect(Math.min(x - FLOOR[0], z - FLOOR[1], FLOOR[2] - x, FLOOR[3] - z)).toBeGreaterThan(0);
      if (throne.act === ACT.SPENT) {
        expect(COVERS.some(([a, b, c, d]) => x > a && x < c && z > b && z < d)).toBe(false);
      }
      for (const p of room.players()) {
        if (p.info.team === ATTACKERS && was.get(p.info.id)! >= HP_MAX) {
          expect(p.state.hp).toBeGreaterThan(0);
        }
      }
    }
    for (const act of [ACT.CRESCENTS, ACT.GUST, ACT.FEATHERS, ACT.WHEEL, ACT.DIVE]) {
      expect(seen).toContain(act);
    }
  }, 30_000);
});
