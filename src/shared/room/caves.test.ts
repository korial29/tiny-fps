// The caves in the room (Rules.escape, docs/CAVES.md): what he starts with, finds and keeps, the parts, the
// ambushes, their caps and what a death does to them, the latch, the scenes and the way out.
import { describe, expect, it } from 'vitest';
import { CAVES, LAIRS, act, ambush, caves, die, landed, lie, walk } from '../../../test/caves';
import { ARENA, input, join, peer, roster, ticks } from '../../../test/room';
import {
  AT_ONCE,
  BROOD_UP,
  CAVES_FIELD,
  CAVES_RANK,
  FOUND,
  HEAL,
  SCENE_TICKS,
  SKIP_AFTER,
} from '../caves/data';
import { gatesOf } from '../caves/state';
import { PART } from '../caves/types';
import type { SceneDef } from '../caves/types';
import { TICK_HZ } from '../constants/core';
import { ROLE, kitOf } from '../kit';
import { encodeSnapshot } from '../protocol/encode';
import { decodeSnapshot } from '../protocol/decode';
import { classOf } from '../rank';
import { Room } from '../room';
import { XENO_ROT } from '../survival';
import { LATCH_HP, ZOMBIE_NAME } from '../survival/crawler/data';
import { isCrawler, isZombie } from '../survival/crawler/kits';
import { latch } from '../survival/crawler/latch';
import { KEY } from '../types';
import type { PlayerState } from '../types';
import type { Player } from './shared';

const CLASSES = [ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER];

/** The fields of the weapons he has, the ninja's and the Hunter's in the marine's (rank/index.ts ARMS). */
const arms = (p: PlayerState): string[] => {
  const held: [string, number | undefined | false][] = [
    ['ammo', p.ammo],
    ['side', p.side],
    ['rifle', p.rifle],
    ['nades', p.nades || -1],
    ['flak', p.flak],
    ['rail', p.rail],
    ['rockets', p.rockets],
    ['blade', p.blade && 1],
  ];
  return held.filter(([, n]) => (n || -1) > 0).map(([name]) => name);
};
const brood = (room: Room): Player[] => room.players().filter(p => p.bot);
const up = (room: Room): Player[] => brood(room).filter(p => !p.state.down);
/** Everyone up of the brood falls, by nobody's hand. */
const slay = (room: Room, who = up(room)): void => who.forEach(p => room.harm(p, Infinity));
/** Nothing touches him while he stands there. */
const spare = (man: Player): void => void (man.state.hp = 8);

describe('caves: what he has', () => {
  it.each(CLASSES)('class %i starts bare, at rank 1 whatever his profile', role => {
    const { room, man } = caves({}, role);
    act(room, man);
    expect(arms(man.state)).toEqual([]);
    expect(man.state.wield).toBeFalsy();
    expect(man.info.rank).toBe(CAVES_RANK);
    expect(man.state.hp).toBe(kitOf(role, room.world.def, CAVES_RANK).hp);
    expect([man.state.x, man.state.z]).toEqual([0, 40]);
    expect(room.world.caves).toMatchObject({ part: PART.PIT, found: 0 });
  });

  it.each(CLASSES)('class %i strikes one of the brood dead with his bare hands', role => {
    const { room, man } = caves({ ambushes: [ambush({ kind: 'crawler', count: 1 })] }, role);
    walk(room, man, 30);
    const [foe] = up(room);
    for (let k = 0; k < 400 && !foe.state.down; k++) {
      // Held in front of him, stunned.
      Object.assign(foe.state, { x: 0, y: 1, z: man.state.z - 1, stun: 9, vx: 0, vz: 0 });
      Object.assign(foe, { leap: { prey: -1, ticks: 9 } });
      spare(man);
      act(room, man, k % 40 < 2 ? KEY.FIRE : 0);
    }
    expect(foe.state.down).toBeGreaterThan(0);
    expect(arms(man.state)).toEqual([]);
  });

  it.each([
    [ROLE.MARINE, ['ammo'], ['ammo', 'rifle', 'nades']],
    [ROLE.NINJA, ['blade'], ['side', 'blade']],
    [ROLE.HUNTER, ['side', 'blade'], ['ammo', 'side', 'blade']],
  ])('class %i finds its first weapon, then its second, and comes back with them', (...c) => {
    const [role, first, second] = c;
    const { room, man } = caves({}, role);
    die(room, man);
    expect([arms(man.state), man.state.z]).toEqual([[], 40]);
    walk(room, man, 34);
    expect(arms(man.state)).toEqual(first);
    walk(room, man, 2);
    expect(arms(man.state)).toEqual(second);
    expect(room.world.caves!.found).toBe(FOUND.first | FOUND.second);
    const full = { ...man.state };
    Object.assign(man.state, { ammo: Math.min(1, full.ammo), side: Math.min(1, full.side ?? -1) });
    die(room, man);
    expect(arms(man.state)).toEqual(second);
    expect([man.state.ammo, man.state.side, man.state.rifle]).toEqual([
      full.ammo,
      full.side,
      full.rifle,
    ]);
    expect([man.state.x, man.state.z]).toEqual([0, 7]);
    expect([room.ctf.over, room.ctf.lost]).toEqual([false, false]);
  });

  it('takes a pack once a life, when he lacks it, and finds it again after a death', () => {
    const { room, man } = caves();
    const full = kitOf(ROLE.MARINE, room.world.def, CAVES_RANK);
    walk(room, man, 34);
    walk(room, man, 15);
    walk(room, man, 11);
    // He lacks nothing: they stay.
    expect(room.world.caves!.taken).toBe(0);
    const spend = () => Object.assign(man.state, { ammo: 3, hp: 2 });
    for (const life of [0, 1]) {
      spend();
      walk(room, man, 15);
      expect([life, man.state.ammo]).toEqual([life, full.ammo]);
      walk(room, man, 11);
      expect(man.state.hp).toBe(Math.min(full.hp, 2 + HEAL));
      expect(room.world.caves!.taken).toBe(0b110);
      spend();
      walk(room, man, 15);
      walk(room, man, 11);
      expect([man.state.ammo, man.state.hp]).toEqual([3, 2]);
      die(room, man);
      expect(room.world.caves!.taken).toBe(0);
    }
  });

  it('fills the rifle found too, past what rank 1 gives', () => {
    const { room, man } = caves();
    walk(room, man, 2);
    const { rifle } = man.state;
    man.state.rifle = 1;
    walk(room, man, 15);
    expect(man.state.rifle).toBe(rifle);
  });
});

describe('caves: the room', () => {
  it('is his alone, without a clock, and waits for his first move', () => {
    const { room, man } = caves(
      { ambushes: [ambush({ on: CAVES.parts[1].enter! })] },
      0,
      {},
      false,
    );
    const { clock } = room.ctf.wire();
    room.receive(man.conn, input(1, KEY.FISTS));
    ticks(room, 5);
    expect(room.ctf.caves!.awake).toBe(false);
    act(room, man, KEY.FORWARD);
    expect(room.ctf.caves!.awake).toBe(true);
    ticks(room, 400 * TICK_HZ);
    expect([room.ctf.over, room.ctf.wire().clock]).toEqual([false, clock]);
    expect(room.players()).toHaveLength(1);
    const other = join(room, 'b');
    expect(other.texts.at(-1)).toEqual({ t: 'full' });
  });

  it('moves on to the furthest part he comes to, never back', () => {
    const { room, man } = caves();
    walk(room, man, 5);
    expect(room.world.caves!.part).toBe(PART.CRYSTALS);
    walk(room, man, 25);
    expect(room.world.caves!.part).toBe(PART.CRYSTALS);
  });

  it('starts at the dev URL’s part with what is found by then, and what comes before over', () => {
    const l = [ambush({ part: 2 }), ambush({ part: 4 })];
    const at = (escapeStep: number) => caves({ ambushes: l }, 0, { escapeStep }).room.world.caves;
    expect(at(0)).toMatchObject({ part: 0, found: 0, done: 0 });
    expect(at(1)).toMatchObject({ part: 1, found: FOUND.first });
    expect(at(3)).toMatchObject({ part: 3, found: FOUND.first | FOUND.second, done: 1 });
    expect(at(5)).toMatchObject({ part: 5, found: FOUND.first | FOUND.second, done: 3 });
  });

  it('is won at the exit in the ASCENT alone, whatever is left alive', () => {
    const hold = ambush({ part: 4, on: CAVES.parts[4].enter!, hold: true, count: 2 });
    const { room, conn, man } = caves({ ambushes: [hold] });
    walk(room, man, -5);
    walk(room, man, -47);
    expect([room.world.caves!.part, room.ctf.over]).toEqual([PART.NEST, false]);
    slay(room);
    walk(room, man, -47);
    expect(room.world.caves!.part).toBe(PART.NEST);
    landed(room);
    walk(room, man, -47);
    expect([room.world.caves!.part, room.ctf.over, room.ctf.survived]).toEqual([5, true, true]);
    const end = conn.texts.find(m => m.t === 'end')!;
    expect(end).toMatchObject({ t: 'end', lost: false });
    expect(end).not.toHaveProperty('wave');
  });

  it('is not won lying dead on the exit', () => {
    const { room, man } = caves({}, 0, { escapeStep: 5 });
    walk(room, man, -30);
    landed(room);
    Object.assign(man.state, { z: -47 });
    room.harm(man, Infinity);
    act(room, man);
    expect(room.ctf.over).toBe(false);
  });

  it('starts a new match from the first part, with nobody of the last one', () => {
    const { room, man } = caves({ ambushes: [ambush()], exit: CAVES.parts[5].enter });
    walk(room, man, 34);
    walk(room, man, 30);
    expect(up(room)).toHaveLength(AT_ONCE.marine.xeno);
    walk(room, man, -30);
    landed(room);
    walk(room, man, -30);
    expect(room.ctf.over).toBe(true);
    for (let k = 0; room.ctf.over && k < 60 * TICK_HZ; k++) {
      act(room, man);
    }
    act(room, man);
    expect(room.world.caves).toMatchObject({ part: 0, found: 0, done: 0 });
    expect([arms(man.state), man.state.z, brood(room).length]).toEqual([[], 40, 0]);
  });
});

describe('caves: the ambushes', () => {
  it('springs each once, when he steps into its zone', () => {
    const { room, conn, man } = caves({ ambushes: [ambush({ kind: 'crawler' })] });
    walk(room, man, 38);
    expect(brood(room)).toHaveLength(0);
    walk(room, man, 30);
    expect(up(room)).toHaveLength(3);
    expect(roster(conn).players).toHaveLength(4);
    // From its lairs, in turn.
    const at = LAIRS.map(l => l.at[2]);
    expect(up(room).map(p => Math.round(p.state.z))).toEqual([at[0], at[1], at[0]]);
    slay(room);
    act(room, man);
    expect(room.world.caves!.done).toBe(1);
    walk(room, man, 38);
    walk(room, man, 30);
    ticks(room, 60);
    expect(up(room)).toHaveLength(0);
  });

  it('waits for its part, and sends them `every` seconds apart', () => {
    const l = [ambush({ part: 1 }), ambush({ every: 2, count: 2 })];
    const { room, man } = caves({ ambushes: l });
    walk(room, man, 30);
    expect(up(room)).toHaveLength(1);
    ticks(room, 2 * TICK_HZ - 1);
    expect(up(room)).toHaveLength(1);
    ticks(room, 2);
    expect(up(room)).toHaveLength(2);
    expect(room.ctf.caves!.runs[0].on).toBe(false);
  });

  it('brings crawlers and the squad’s zombies as they are', () => {
    const l = [ambush({ kind: 'crawler', count: 1 }), ambush({ kind: 'zombie', count: 2 })];
    const { room, man } = caves({ ambushes: l });
    walk(room, man, 30);
    const [c, ...z] = up(room);
    expect([isCrawler(c.info), room.kit(c).crawler]).toEqual([true, true]);
    for (const p of z) {
      expect([isZombie(p.info), room.kit(p).zombie, p.info.role]).toEqual([true, true, 0]);
      expect(p.info).toMatchObject({ name: ZOMBIE_NAME, team: 1 });
      expect(p.info.of).toBeUndefined();
      expect(p.state.rise).toBeGreaterThan(0);
    }
  });

  it('keeps BROOD_UP up at most and CAVES_FIELD in the room, the rest in as they fall', () => {
    const l = [ambush({ count: 12 }), ambush({ count: 8, kind: 'crawler' })];
    const { room, man } = caves({ ambushes: l });
    walk(room, man, 30);
    let killed = 0;
    let most = 0;
    for (let k = 0; k < 90 * TICK_HZ && !room.world.caves!.done; k++) {
      spare(man);
      Object.assign(man.state, { x: 0, z: 36, lock: 0 });
      act(room, man);
      most = Math.max(most, up(room).length);
      expect(up(room).length).toBeLessThanOrEqual(BROOD_UP);
      expect(room.players().length).toBeLessThanOrEqual(CAVES_FIELD);
      if (k % 40 === 39 && up(room).length) {
        slay(room, [up(room)[0]]);
        killed++;
      }
    }
    while (room.world.caves!.done !== 3 && killed < 30) {
      killed += up(room).length;
      slay(room);
      spare(man);
      for (let k = 0; k < (XENO_ROT + 1) * TICK_HZ; k++) {
        act(room, man);
      }
    }
    expect(most).toBe(BROOD_UP);
    expect([killed, room.world.caves!.done]).toEqual([20, 3]);
  });

  it.each([ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER])(
    'sends class %i its AT_ONCE of a kind, the next as one falls',
    role => {
      const { room, man } = caves({ ambushes: [ambush({ count: 6 })] }, role);
      const most = AT_ONCE[classOf(room.kit(man))].xeno;
      walk(room, man, 30);
      ticks(room, 30);
      expect(up(room)).toHaveLength(most);
      slay(room, [up(room)[0]]);
      act(room, man);
      expect([up(room).length, room.ctf.caves!.runs[0].sent]).toEqual([most, most + 1]);
    },
  );

  it('starts the unfinished one afresh after a death, and leaves the finished one so', () => {
    const l = [
      ambush({ count: 2 }),
      ambush({ on: CAVES.parts[1].enter!, part: 1, kind: 'crawler' }),
    ];
    const { room, man } = caves({ ambushes: l });
    walk(room, man, 30);
    slay(room);
    walk(room, man, 25);
    expect(room.world.caves).toMatchObject({ part: 1, done: 1 });
    expect(up(room)).toHaveLength(3);
    slay(room, up(room).slice(1));
    room.harm(man, Infinity);
    lie(room, man);
    act(room, man);
    // Back before its zone at z = 27: in it, the whole of it comes again, all new.
    expect(room.ctf.caves!.runs[1].sent).toBe(3);
    expect(up(room)).toHaveLength(3);
    expect(room.world.caves!.done).toBe(1);
    walk(room, man, 30);
    expect(room.ctf.caves!.runs[0].sent).toBe(2);
    expect(up(room)).toHaveLength(3);
  });

  it('is over for good once he left it behind and died', () => {
    const { room, man } = caves({ ambushes: [ambush()] });
    walk(room, man, 30);
    walk(room, man, 25);
    die(room, man);
    act(room, man);
    expect(brood(room)).toHaveLength(0);
    expect(room.world.caves!.done).toBe(1);
  });

  it('shuts the way on with `hold` until they are all dead, its gate too', () => {
    const gate = { min: [-50, 1, 20] as const, max: [50, 6, 21] as const };
    const hold = ambush({ hold: true, gate: { min: [...gate.min], max: [...gate.max] } });
    const { room, man } = caves({ ambushes: [hold] });
    expect(gatesOf(room.world.caves)).toHaveLength(1);
    walk(room, man, 5);
    expect(room.world.caves!.part).toBe(PART.PIT);
    walk(room, man, 30);
    walk(room, man, 22.5);
    for (let k = 0; k < 90; k++) {
      spare(man);
      act(room, man, KEY.FORWARD);
    }
    expect(man.state.z).toBeGreaterThan(21);
    slay(room, up(room).slice(1));
    act(room, man);
    expect(room.world.caves).toMatchObject({ part: PART.PIT, done: 0, held: true });
    slay(room);
    act(room, man);
    expect([gatesOf(room.world.caves).length, room.world.caves!.held]).toEqual([0, false]);
    for (let k = 0; k < 90; k++) {
      act(room, man, KEY.FORWARD);
    }
    expect(man.state.z).toBeLessThan(20);
    expect(room.world.caves!.part).toBe(PART.RIVER);
  });

  it('counts one fallen off the map as dead', () => {
    const { room, man } = caves({ ambushes: [ambush({ count: 1 })] });
    walk(room, man, 30);
    up(room)[0].state.y = -30;
    act(room, man);
    act(room, man);
    expect([up(room).length, room.world.caves!.done]).toEqual([0, 1]);
  });
});

describe('caves: the latch', () => {
  it('takes him at LATCH_HP or less, and his body rises a zombie that stays when he is back', () => {
    const { room, man } = caves({ ambushes: [ambush({ kind: 'crawler', count: 1 })] });
    walk(room, man, 30);
    const [c] = up(room);
    man.state.hp = LATCH_HP;
    for (let k = 0; k < 20 * TICK_HZ && !man.state.lock; k++) {
      man.state.hp = LATCH_HP;
      Object.assign(man.state, { x: 38, z: 36 });
      act(room, man);
    }
    expect(man.state.foe).toBe(c.info.id);
    for (let k = 0; k < 6 * TICK_HZ && !man.state.down; k++) {
      act(room, man);
    }
    expect(man.state.down).toBeGreaterThan(0);
    lie(room, man);
    act(room, man);
    expect(up(room).map(p => [p.info.id, isZombie(p.info), p.info.of])).toEqual([
      [c.info.id, true, man.info.id],
    ]);
    // It is nobody's ambush any more.
    expect(room.ctf.caves!.runs[0].on).toBe(false);
  });

  it('is part of its ambush while he lives through it', () => {
    const { room, man } = caves({ ambushes: [ambush({ kind: 'crawler', count: 1 })] });
    walk(room, man, 30);
    latch(room, up(room)[0], man);
    act(room, man);
    expect(room.world.caves!.done).toBe(0);
  });
});

describe('caves: the scenes', () => {
  const at = (z: number) => ({ min: [-50, 0, z], max: [50, 5, z + 2] }) as SceneDef['on'];
  const latched: SceneDef = { kind: 'latched', part: 0, on: at(35), path: [[0, 1, 0]] };
  const ceiling: SceneDef = {
    kind: 'ceiling',
    part: 0,
    on: at(29.6),
    path: [[0, 9, 0]],
    camera: { at: [0, 5, 0], to: [0, 9, 0] },
  };

  it('plays one he lives through, once a match and never again after a death', () => {
    const { room, man } = caves({ scenes: [latched] });
    walk(room, man, 36);
    expect(room.world.caves).toMatchObject({ scene: 0, t: 0 });
    const { x, z } = man.state;
    act(room, man, KEY.FORWARD);
    act(room, man, KEY.FORWARD);
    expect([man.state.x, man.state.z]).not.toEqual([x, z]);
    ticks(room, SCENE_TICKS.latched);
    expect(room.world.caves!.scene).toBe(-1);
    walk(room, man, 36);
    expect(room.world.caves!.scene).toBe(-1);
    die(room, man);
    walk(room, man, 36);
    expect(room.world.caves!.scene).toBe(-1);
  });

  it('holds the world still for a cinematic, then hands it back as it was', () => {
    const l = [ambush({ on: at(36) }), ambush({ on: ceiling.on, count: 1 })];
    const { room, man } = caves({ scenes: [ceiling], ambushes: l });
    walk(room, man, 37);
    man.state.vx = 0;
    walk(room, man, 30);
    expect(room.world.caves!.scene).toBe(0);
    const before = JSON.stringify(room.players().map(p => p.state));
    // What it shows comes after it.
    expect(room.ctf.caves!.runs[1].on).toBe(false);
    for (let k = 0; k < SCENE_TICKS.ceiling - 1; k++) {
      act(room, man);
    }
    expect(JSON.stringify(room.players().map(p => p.state))).toBe(before);
    expect(room.world.caves!.scene).toBe(0);
    act(room, man);
    act(room, man);
    expect(room.world.caves!.scene).toBe(-1);
    expect(room.ctf.caves!.runs[1].on).toBe(true);
  });

  it('is skipped by a new key, not by one held from the fight nor in its first moment', () => {
    const { room, man } = caves({ scenes: [ceiling] });
    walk(room, man, 30);
    const { z } = man.state;
    act(room, man, KEY.FORWARD);
    act(room, man, KEY.FORWARD | KEY.JUMP);
    for (let k = 0; k < SKIP_AFTER; k++) {
      act(room, man, KEY.FORWARD);
    }
    expect(room.world.caves!.scene).toBe(0);
    act(room, man, KEY.FORWARD | KEY.USE);
    expect(room.world.caves!.scene).toBe(-1);
    expect(man.state.z).toBe(z);
  });
});

describe('caves: the wire', () => {
  it('says how far he is in the frames of the caves alone', () => {
    const { room, conn, man } = caves({ ambushes: [ambush()] });
    walk(room, man, 34);
    walk(room, man, 30);
    ticks(room, 3);
    const got = decodeSnapshot(conn.bins.at(-1)!)!;
    expect(got.caves).toEqual(room.ctf.caves!.wire());
    expect(got.caves).toMatchObject({ found: FOUND.first, scene: -1 });
    const plain = { ...got };
    delete plain.caves;
    const [a, b] = [got, plain].map(s => new Uint8Array(encodeSnapshot(s)));
    // The caves' bytes, and the doors' count of none before them.
    expect(a.byteLength - b.byteLength).toBeGreaterThanOrEqual(13);
    expect(decodeSnapshot(b.buffer)).toEqual(plain);
  });

  it('leaves a survival without the caves as it was', () => {
    const room = new Room({ mode: 'survival', escape: true, bots: 0 }, ARENA);
    const c = peer();
    room.connect(c);
    room.receive(c, JSON.stringify({ t: 'join', name: 'a', rank: 9 }));
    ticks(room, 6 * TICK_HZ);
    expect(room.ctf.caves).toBeUndefined();
    expect(room.wave).toBe(1);
    expect(decodeSnapshot(c.bins.at(-1)!)!.caves).toBeUndefined();
  });
});
