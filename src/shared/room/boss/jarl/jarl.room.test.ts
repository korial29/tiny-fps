// The Jarl's fight in the room (docs/JARL.md, room/boss/jarl/), on his arena: each act told, whom it
// meets, what it leaves him in, and his phases by the common stun and execution. The reds are people
// whose places the tests set; no red bot.
import { describe, expect, it } from 'vitest';
import { input, join, ticks } from '../../../../../test/room';
import { relieve } from '../../../../../test/relieve';
import { barOf } from '../../../boss';
import { BROKEN, BROKEN_LAST, KNEEL, SPARE, WAIT_MOST } from '../../../boss/acts';
import { ACT, ATTACKERS, BARS, PHASE } from '../../../boss/data';
import {
  BRUNT,
  FEED,
  FEED_MAX,
  FLURRY,
  FLURRY_REST,
  GRAB,
  HOWL,
  JARL_LAIRS,
  LEAP,
  LEAP_R,
  REST_LEAP,
  ROAR,
  SWEEP,
  THROW,
  THROWN,
} from '../../../boss/jarl/data';
import { BOSSES } from '../../../boss/kinds';
import { INTRO } from '../../../boss/wave';
import { inside } from '../../../boss/jarl/ground';
import { TICK_HZ } from '../../../constants/core';
import { HP_MAX } from '../../../constants/health';
import { mapOf } from '../../../maps';
import { floorAt } from '../../../physics';
import { Room } from '../../../room';
import type { Player } from '../../shared';

const LAIR = JARL_LAIRS.landfall;
const [ax, ay, az] = LAIR.arena;

/** His fight with `n` people in red and no bot, his roar over, each red far off. */
const setup = (n = 1, phase: number = PHASE.HUNT) => {
  const def = mapOf('landfall', 'boss', undefined, 'jarl');
  const room = new Room({ mode: 'boss', boss: 'jarl', bots: 0 }, def);
  const conns = Array.from({ length: n }, (_, k) => join(room, `h${k}`));
  room.tick();
  const throne = room.ctf.boss!;
  relieve(room);
  const boss = room.players().find(p => p.info.id === throne.boss)!;
  const reds = room.players().filter(p => p.info.team === ATTACKERS);
  /** `p` stands `d` metres before him, `side` aside, whole. */
  const put = (p: Player, d: number, side = 0) => {
    const [x, z] = [boss.state.x + side, boss.state.z + d];
    const y = floorAt(room.world, x, z, boss.state.y + 0.5);
    Object.assign(p.state, { x, y, z, vx: 0, vy: 0, vz: 0, hp: HP_MAX, stun: 0, armor: 0 });
  };
  let seq = 0;
  /** `t` ticks with everyone's page sending its still inputs. */
  const live = (t: number): void => {
    for (let k = 0; k < t; k++) {
      conns.forEach(c => room.receive(c, input(seq)));
      seq++;
      room.tick();
    }
  };
  reds.forEach((p, k) => put(p, 24, k * 2 - 2));
  ticks(room, ROAR);
  if (phase !== throne.phase) {
    [throne.phase, throne.hp] = [phase, barOf(phase)];
  }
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
  /** Only the act told by `act` may start: every other is just done. */
  const only = (act: number) =>
    [ACT.GRAB_WIND, ACT.LEAP_WIND, ACT.THROW_WIND, ACT.HOWL_WIND]
      .filter(a => a !== act)
      .forEach(a => throne.jarl.did.set(a, throne.now));
  return { room, throne, boss, reds, put, until, only, live };
};

describe('the Jarl: the common frame', () => {
  it('roars untouchable once his guards are beaten, tall, on his arena, then hunts a red', () => {
    const def = mapOf('landfall', 'boss', undefined, 'jarl');
    const room = new Room({ mode: 'boss', boss: 'jarl', bots: 0 }, def);
    room.receive(join(room, 'h'), input(0));
    room.tick();
    const throne = room.ctf.boss!;
    const boss = room.players().find(p => p.info.id === throne.boss)!;
    expect(boss.info.name).toBe('The Jarl');
    expect([boss.state.x, boss.state.z]).toEqual([ax, az]);
    expect(boss.state.y).toBeCloseTo(ay, 5);
    expect(boss.state.giant).toBe(true);
    expect(room.rules.timeLimit).toBe(480);
    expect(room.mapName).toBe('landfall');
    room.harm(
      boss,
      20,
      room.players().find(p => p.info.team === ATTACKERS)!,
    );
    expect([throne.act, throne.hp]).toEqual([ACT.INTRO, BARS[PHASE.HUNT]]);
    relieve(room);
    room.harm(
      boss,
      20,
      room.players().find(p => p.info.team === ATTACKERS)!,
    );
    expect([throne.act, throne.hp]).toEqual([ACT.ROAR, BARS[PHASE.HUNT]]);
    ticks(room, ROAR + 2);
    expect(throne.act).toBe(ACT.FIGHT);
    expect(throne.foe).toBe(room.players().find(p => p.info.team === ATTACKERS)!.info.id);
  });

  it('waits for a first person in play, his cinematic whole and the clock still, 15 s at most', () => {
    const def = mapOf('landfall', 'boss', undefined, 'jarl');
    const start = () => {
      const room = new Room({ mode: 'boss', boss: 'jarl', bots: 11 }, def);
      const conns = [join(room, 'loads'), join(room, 'loads too')];
      room.tick();
      return { room, conns, throne: room.ctf.boss!, clock: room.ctf.wire().clock };
    };
    const { room, conns, throne, clock } = start();
    const at = () => room.players().map(({ state: { x, y, z } }) => [x, y, z]);
    const [t, was] = [throne.t, at()];
    expect(t).toBe(INTRO);
    ticks(room, 10 * TICK_HZ);
    expect([throne.act, throne.t, room.ctf.wire().clock]).toEqual([ACT.INTRO, t, clock]);
    expect(at()).toEqual(was);
    room.receive(conns[1], input(0));
    ticks(room, 1);
    expect(throne.t).toBe(t - 1);
    ticks(room, t);
    expect(throne.act).toBe(ACT.WATCH);
    // Everyone plays already: the next match opens at once.
    throne.reset();
    ticks(room, 3);
    expect(throne.t).toBeLessThan(INTRO);

    const shut = start();
    ticks(shut.room, WAIT_MOST);
    expect(shut.throne.t).toBe(t);
    ticks(shut.room, 1);
    expect(shut.throne.t).toBe(t - 1);
  });

  it('falls stunned at an empty bar, rises into RAGE, and dies on the last', () => {
    const { room, throne, boss, reds } = setup();
    room.harm(boss, 1000, reds[0]);
    expect([throne.act, throne.t]).toEqual([ACT.BROKEN, BROKEN]);
    ticks(room, BROKEN);
    expect([throne.phase, throne.act, throne.hp]).toEqual([PHASE.RAGE, ACT.RISE, BARS[PHASE.RAGE]]);
    expect(throne.execute()).toBe(false);
    ticks(room, 121);
    room.harm(boss, 1000, reds[0]);
    expect([throne.act, throne.t]).toEqual([ACT.BROKEN, BROKEN_LAST]);
    expect(throne.execute()).toBe(true);
    // His death is seen for 3 s, he on the floor all along and the clock still, then the match ends.
    room.harm(boss, Infinity, reds[0]);
    const { clock } = room.ctf.wire();
    for (let k = 0; k < BOSSES.jarl.farewell - 1; k++) {
      room.tick();
      expect([room.ctf.over, boss.state.down > 0]).toEqual([false, true]);
    }
    expect(room.ctf.wire().clock).toBe(clock);
    ticks(room, 1);
    expect([room.ctf.over, room.ctf.score]).toEqual([true, [1, 0]]);
    expect(throne.winner()).toBe(ATTACKERS);
  });

  it('takes a full-drawn arrow or a harpoon as 8 points, where he stands, and every shot after it', () => {
    const { room, throne, boss, reds } = setup();
    boss.state.x += 5;
    const { x } = boss.state;
    room.shot(boss, Infinity, reds[0], 0, 1);
    room.tick();
    expect(throne.hp).toBe(BARS[PHASE.HUNT] - BRUNT);
    expect(Math.abs(boss.state.x - x)).toBeLessThan(0.5);
    room.shot(boss, 2, reds[0], 0, 1);
    expect(throne.hp).toBe(BARS[PHASE.HUNT] - BRUNT - 2);
  });

  it('an execution leaves him 85 % of the next bar', () => {
    const { room, throne, boss, reds } = setup();
    room.harm(boss, 1000, reds[0]);
    throne.execute();
    expect([throne.phase, throne.hp]).toEqual([PHASE.RAGE, Math.round(BARS[PHASE.RAGE] * 0.85)]);
  });
});

describe('the Jarl: HUNT', () => {
  it('sweeps who stands before him, 3 points, and spares who is out of its reach', () => {
    for (const [d, hp] of [
      [2.5, HP_MAX - SWEEP.hit],
      [4.6, HP_MAX],
    ]) {
      const { room, throne, reds, put, until, only } = setup();
      only(-1);
      const near = () => put(reds[0], 2.5);
      until(ACT.SWEEP_WIND, near);
      expect(throne.t).toBe(SWEEP.wind);
      until(ACT.SWEEP, near);
      ticks(room, 1);
      put(reds[0], d);
      ticks(room, SWEEP.at + 2);
      expect(reds[0].state.hp).toBe(hp);
      until(ACT.REST);
    }
  });

  it('chains a second sweep the other way under half his bar alone', () => {
    const count = (share: number): number => {
      const { throne, reds, put, until, only } = setup();
      throne.hp = Math.floor(BARS[PHASE.HUNT] * share);
      let n = 0;
      let was = 0;
      only(-1);
      until(ACT.REST, () => {
        put(reds[0], 2.5);
        only(-1);
        n += throne.act === ACT.SWEEP && was !== ACT.SWEEP ? 1 : 0;
        was = throne.act;
      });
      return n;
    };
    expect(count(1)).toBe(1);
    expect(count(0.4)).toBe(2);
  });

  it('throws his axe out and back, once a way, and is hurt more meanwhile', () => {
    const { room, throne, boss, reds, put, until, only } = setup();
    // The way to the gate is free for the axe's whole range.
    only(ACT.THROW_WIND);
    const still = () => put(reds[0], 12);
    until(ACT.THROW_WIND, still);
    until(ACT.BARE, still);
    const at = { ...reds[0].state };
    const hp = throne.hp;
    room.harm(boss, 8, reds[0]);
    expect(throne.hp).toBe(hp - 10);
    let far = 0;
    let hits = 0;
    until(ACT.REST, () => {
      hits += reds[0].state.hp < HP_MAX ? 1 : 0;
      Object.assign(reds[0].state, at);
      const axe = throne.wire().jarl!.axe;
      far = axe ? Math.max(far, axe.z - az) : far;
    });
    expect(far).toBeGreaterThan(THROW.range - 1);
    expect(far).toBeLessThan(THROW.range + 0.5);
    expect(hits).toBe(2);
    expect(throne.wire().jarl!.axe).toBeUndefined();
  });

  it('leaps on the mark told from the start: it hurts who stays, and rests longer when it met nobody', () => {
    for (const stays of [true, false]) {
      const { room, throne, boss, reds, put, until, only } = setup();
      only(ACT.LEAP_WIND);
      const still = () => put(reds[0], 11);
      until(ACT.LEAP_WIND, still);
      const { x, z, t } = throne.wire().jarl!.mark!;
      expect(t).toBe(LEAP.wind + LEAP.air);
      expect(Math.hypot(x - reds[0].state.x, z - reds[0].state.z)).toBeLessThan(0.2);
      const [mx, mz] = [reds[0].state.x, reds[0].state.z];
      let top = 0;
      until(ACT.REST, () => {
        top = Math.max(top, boss.state.y - ay);
        Object.assign(reds[0].state, { x: mx + (stays ? 0 : LEAP_R + 0.5), z: mz });
      });
      expect(top).toBeGreaterThan(1.5);
      expect(Math.hypot(boss.state.x - x, boss.state.z - z)).toBeLessThan(0.6);
      expect(reds[0].state.hp).toBe(stays ? HP_MAX - 3 : HP_MAX);
      expect(reds[0].state.stun > 0).toBe(stays);
      expect(throne.t).toBe(stays ? GRAB.alone : REST_LEAP);
      ticks(room, 5);
      expect(boss.state.ground).toBe(true);
    }
  });

  it('holds the red he grabs, never to death, then throws him 8 m', () => {
    const { throne, reds, put, until, only, live } = setup(2);
    only(ACT.GRAB_WIND);
    until(ACT.HOLD, () => {
      const foe = reds.find(r => r.info.id === throne.foe);
      reds.forEach((r, k) => put(r, r === foe ? 1.8 : 15, r === foe ? 0 : k * 3));
    });
    const held = throne.wire().jarl!.held!;
    const foe = reds.find(r => r.info.id === held.id)!;
    foe.state.hp = 3;
    live(2);
    expect([foe.state.x, foe.state.y, foe.state.z]).toEqual(
      [held.x, held.y, held.z].map(Math.fround),
    );
    until(ACT.REST, () => live(0));
    expect(foe.state.hp).toBe(1);
    expect(foe.state.down).toBe(0);
    live(90);
    const far = Math.hypot(foe.state.x - held.x, foe.state.z - held.z);
    expect(far).toBeCloseTo(THROWN, 0);
    // Not him again next, while another stands.
    expect(throne.jarl.grabbed).toBe(foe.info.id);
  });

  it('lets go, on his knee, after 20 points from the others; not from the one he holds', () => {
    const { room, throne, boss, reds, put, until, only } = setup(2);
    only(ACT.GRAB_WIND);
    until(ACT.HOLD, () => {
      const foe = reds.find(r => r.info.id === throne.foe);
      reds.forEach((r, k) => put(r, r === foe ? 1.8 : 15, r === foe ? 0 : k * 3));
    });
    const id = throne.wire().jarl!.held!.id;
    const [foe, mate] = [reds.find(r => r.info.id === id)!, reds.find(r => r.info.id !== id)!];
    throne.steady = 1e4;
    room.harm(boss, GRAB.free, foe);
    room.harm(boss, GRAB.free - 1, mate);
    expect(throne.act).toBe(ACT.HOLD);
    room.harm(boss, 1, mate);
    expect([throne.act, throne.t]).toEqual([ACT.KNEEL, KNEEL]);
    expect(throne.wire().jarl!.held).toBeUndefined();
  });

  it('a lone player is let go after 1.2 s, on his feet', () => {
    const { throne, reds, put, until, only } = setup(1);
    only(ACT.GRAB_WIND);
    until(ACT.HOLD, () => put(reds[0], 1.8));
    expect(until(ACT.REST)).toBe(GRAB.alone);
    expect(reds[0].state.stun).toBe(0);
    expect(throne.wire().jarl!.held).toBeUndefined();
  });

  it('never leaves his arena, dry and on its floor, whoever he hunts', () => {
    const { room, throne, boss, reds } = setup();
    // The red stands out in the sea.
    for (let k = 0; k < 15 * TICK_HZ; k++) {
      Object.assign(reds[0].state, { x: 20, y: 0, z: 40, hp: HP_MAX });
      throne.hunt.unseen = 0;
      room.tick();
      const { x, y, z } = boss.state;
      expect(inside(LAIR, x, z)).toBe(true);
      expect(y).toBeGreaterThan(-0.41);
    }
  });
});

describe('the Jarl: RAGE', () => {
  const rage = (n = 1) => {
    const f = setup(n, PHASE.RAGE);
    f.throne.hp = 200;
    return f;
  };

  it('a flurry feeds him on who stays, 30 points at most, and winds him when all is dodged', () => {
    const f = rage();
    f.only(-1);
    f.until(ACT.FLURRY, () => f.put(f.reds[0], 2));
    let last = HP_MAX;
    let hurt = 0;
    f.until(ACT.REST, () => {
      hurt += last - f.reds[0].state.hp;
      f.put(f.reds[0], 1.6);
      last = f.reds[0].state.hp;
    });
    expect(hurt).toBeGreaterThanOrEqual(FLURRY.hit * 3);
    expect(f.throne.jarl.fed).toBe(Math.min(FEED_MAX, FEED * FLURRY.cuts));
    expect(f.throne.hp).toBe(200 + f.throne.jarl.fed);

    const g = rage();
    g.only(-1);
    g.until(ACT.FLURRY, () => g.put(g.reds[0], 3));
    g.until(ACT.REST, () => g.put(g.reds[0], 6));
    expect(g.throne.t).toBe(FLURRY_REST);
    expect(g.throne.posture).toBeGreaterThan(10);
    expect(g.throne.hp).toBe(200);
  });

  it('the howl slows who sees him near, unhurt, and nobody farther', () => {
    const { throne, reds, put, until, only, live } = rage(2);
    only(ACT.HOWL_WIND);
    const place = () => {
      const foe = reds.find(r => r.info.id === throne.foe) ?? reds[0];
      reds.forEach(r => put(r, r === foe ? 5 : 12));
    };
    until(ACT.HOWL, place);
    const foe = reds.find(r => r.info.id === throne.foe)!;
    const other = reds.find(r => r !== foe)!;
    expect([foe.state.slow, other.state.slow ?? 0]).toEqual([HOWL.slow, 0]);
    throne.go(ACT.REST, 1e4);
    live(HOWL.slow + 2);
    expect([foe.state.hp, foe.state.slow]).toEqual([HP_MAX, 0]);
  });

  /** The cuts' marks `move` metres round him (at 2 m) or straight back a tick, from the flurry's start: the health it cost. */
  const flee = (move: number, round: boolean): number => {
    const f = rage();
    f.only(-1);
    f.until(ACT.FLURRY, () => f.put(f.reds[0], 2));
    const q = f.reds[0].state;
    const { x, z } = f.boss.state;
    let k = 0;
    f.until(ACT.REST, () => {
      const [yaw, d] = round ? [(++k * move) / 2, 2] : [0, 2 + ++k * move];
      const [ox, oz] = round ? [f.boss.state.x, f.boss.state.z] : [x, z];
      Object.assign(q, { x: ox + Math.sin(yaw) * d, z: oz + Math.cos(yaw) * d, vx: 0, vz: 0 });
    });
    return HP_MAX - q.hp;
  };

  it('a flurry catches who walks round him, and none who runs straight back from its start', () => {
    expect(flee(4 / TICK_HZ, true)).toBeGreaterThanOrEqual(FLURRY.hit);
    expect(flee(6 / TICK_HZ, false)).toBe(0);
  });

  it('the howl opens his string: a cut is told on a red still slowed, who outlives it whole', () => {
    const { throne, reds, put, until, only, live } = rage();
    only(ACT.HOWL_WIND);
    until(ACT.HOWL, () => put(reds[0], 2));
    while (throne.act !== ACT.FLURRY) {
      live(1);
    }
    expect(reds[0].state.slow).toBeGreaterThan(FLURRY.every);
    while (reds[0].state.slow) {
      live(1);
    }
    expect(reds[0].state.hp).toBeGreaterThan(0);
  });

  it('no two blows of his land on one red within 0.6 s', () => {
    const { room, throne, reds, put } = rage();
    let at = -Infinity;
    for (let k = 0; k < 40 * TICK_HZ; k++) {
      const hp = reds[0].state.hp;
      room.tick();
      if (reds[0].state.hp < hp) {
        expect(throne.now - at).toBeGreaterThanOrEqual(SPARE);
        at = throne.now;
      }
      if (throne.act !== ACT.HOLD && throne.act !== ACT.LEAP) {
        put(reds[0], 2);
      }
    }
    expect(at).toBeGreaterThan(0);
  });
});
