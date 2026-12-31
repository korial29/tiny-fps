// The guards' chief met again in the Dictator's palace (docs/BOSS.md "The waves"; the user, 2026-12-31): at the head of the last wave,
// behind his men, then alone, with the caves' three special attacks, until he dies there. PALACE passed explicitly.
import { describe, expect, it } from 'vitest';
import { join, peer, snap, ticks } from '../../../../test/room';
import type { Peer } from '../../../../test/room';
import { ACT, ATTACKERS, BARS, CAPTAIN, LAIRS, PHASE, WAVES } from '../../boss/data';
import { flat, toward } from '../../bot/geometry';
import { SPECIAL } from '../../caves/chief/data';
import { ringAt } from '../../caves/chief/state';
import { CHIEF } from '../../caves/data';
import { SNAP_EVERY, TICK_HZ } from '../../constants/core';
import { GLORY_HP } from '../../constants/health';
import { ROLE } from '../../kit';
import { PALACE_KEY } from '../../palace/data';
import { PALACE } from '../../palace/level';
import { FRAG } from '../../protocol/text';
import { Room } from '../../room';
import type { Rules } from '../../types';
import { aloof } from '../boss';
import { hangsBack } from '../caves/ward';
import type { Player } from '../shared';
import { mayTake } from './execute';

const LAST = WAVES.at(-1)!;

/** The last wave, just in; `people` in the room. */
const last = ({
  role = ROLE.MARINE as number,
  people = 1,
  ...rules
}: Partial<Rules> & { role?: number; people?: number } = {}) => {
  const room = new Room({ mode: 'boss', map: PALACE_KEY, maxPlayers: 12, ...rules }, PALACE);
  const c = peer();
  room.connect(c);
  room.receive(c, JSON.stringify({ t: 'join', name: 'h', role }));
  const more = Array.from({ length: people - 1 }, (_, k) => join(room, `p${k}`));
  room.tick();
  const throne = room.ctf.boss!;
  const guards = () => room.players().filter(p => throne.guards.includes(p.info.id));
  while (throne.wave < WAVES.length) {
    guards().forEach(g => room.harm(g, Infinity));
    room.tick();
  }
  const men = () => guards().filter(p => !p.info.chief);
  const chief = () => guards().find(p => p.info.chief)!;
  const [man] = room.humans();
  /** His men down: he is alone. */
  const alone = () => {
    men().forEach(g => room.harm(g, Infinity));
    room.tick();
    return chief();
  };
  return { room, c, more, throne, guards, men, chief, man, alone };
};
/** `p` still at (x, z) on the hall's floor. */
const put = (p: Player, x: number, z: number, y = 0) =>
  Object.assign(p.state, { x, y, z, vx: 0, vy: 0, vz: 0, stun: 0, swing: 0 });
/** On to the next snapshot. */
const told = (room: Room, c: Peer) => {
  ticks(room, SNAP_EVERY);
  return snap(c).boss!;
};

describe('the chief at the head of the last wave', () => {
  it('comes with the third alone, beside its five men, and the wave is over when all six are down', () => {
    const { room, throne, men, chief, alone } = last();
    expect(men()).toHaveLength(LAST);
    expect(chief().info).toMatchObject({ chief: true, team: 1 });
    expect(chief().state.halberd).toBe(true);
    const he = alone();
    expect(throne.phase).toBe(PHASE.THRONE);
    expect(throne.left).toBe(1);
    expect(room.harm(he, Infinity, undefined)).toBe(true);
    room.tick();
    expect(throne).toMatchObject({ phase: PHASE.SABER, act: ACT.RISE });
  });

  it('has all six in the conquest’s room with its bots, none of them sent out', () => {
    const { room, guards } = last({ bots: 8 });
    expect(guards()).toHaveLength(LAST + 1);
    expect(room.players().filter(p => p.info.team === ATTACKERS)).toHaveLength(4);
    expect(room.players()).toHaveLength(11);
  });

  it('takes the places of red’s bots in a room too small, and no person’s', () => {
    const { room, guards } = last({ bots: 8, maxPlayers: 9 });
    expect(guards()).toHaveLength(LAST + 1);
    expect(room.players().filter(p => p.info.team === ATTACKERS)).toHaveLength(2);
  });

  it('comes in the place of a fallen man where the people alone fill the room, the wave never over without him', () => {
    const { room, throne, guards, men } = last({ people: 6 });
    expect(guards()).toHaveLength(LAST);
    expect(men()).toHaveLength(LAST);
    expect(throne.owed).toBe(1);
    room.harm(men()[0], Infinity);
    ticks(room, 2);
    expect(guards()).toHaveLength(LAST);
    expect(guards().filter(p => p.info.chief)).toHaveLength(1);
    expect(throne).toMatchObject({ owed: 0, phase: PHASE.THRONE });
    expect(room.humans()).toHaveLength(6);
  });

  it('comes back with the wave as the phase starts again, whole, his fight forgotten', () => {
    const { room, throne, alone, guards } = last();
    room.harm(alone(), 4, room.humans()[0]);
    throne.reset();
    room.tick();
    expect(throne).toMatchObject({ wave: 1 });
    expect(throne.captain.duel).toBeUndefined();
    expect(guards().some(p => p.info.chief)).toBe(false);
    while (throne.wave < WAVES.length) {
      guards().forEach(g => room.harm(g, Infinity));
      room.tick();
    }
    const [he] = guards().filter(p => p.info.chief);
    expect(he.state.hp).toBe(CAPTAIN.hp.marine);
  });
});

describe('while his men are up', () => {
  it('hangs back on the stair under the throne, nothing hurting him, no bot’s target nor anyone’s prey', () => {
    const { room, chief, man } = last({ bots: 8 });
    const he = chief();
    ticks(room, 12 * TICK_HZ);
    if (!hangsBack(room, he)) {
      throw new Error('his men are down already');
    }
    const [x, , z] = LAIRS[PALACE_KEY].captain!;
    expect(flat(he.state.x, he.state.z, x, z)).toBeLessThan(3);
    expect(room.harm(he, 4, man)).toBe(false);
    expect(he.state.hp).toBe(CAPTAIN.hp.marine);
    expect(aloof(room, he.info.id)).toBe(true);
    expect(mayTake(room, man, he.info.id)).toBe(false);
    for (const p of room.players().filter(q => q.bot && q.info.team === ATTACKERS)) {
      expect(p.bot!.view().foe).not.toBe(he.info.id);
    }
    expect(told(room, room.humans()[0].conn as Peer).chief).toBeUndefined();
  });
});

describe('then he fights alone', () => {
  it.each([
    ['marine', ROLE.MARINE],
    ['ninja', ROLE.NINJA],
    ['hunter', ROLE.HUNTER],
  ] as const)(
    'has less health than in the caves against the %s, on the wire for his bar',
    (cls, role) => {
      const { room, c, alone } = last({ role });
      const he = alone();
      expect(CAPTAIN.hp[cls]).toBeLessThan(CHIEF.hp[cls]);
      expect(he.state.hp).toBe(CAPTAIN.hp[cls]);
      expect(told(room, c).chief).toMatchObject({ hp: he.state.hp, of: CAPTAIN.hp[cls] });
      // The Dictator's own is whole beside it.
      expect(snap(c).boss!.hp).toBe(BARS[PHASE.SABER]);
      // A page that joins late has it too.
      const late = join(room, 'late');
      expect(told(room, late).chief).toMatchObject({ of: CAPTAIN.hp[cls] });
    },
  );

  it('is fought by red’s bots, and comes down to them', () => {
    const { room, alone, man } = last({ bots: 8 });
    const he = alone();
    put(man, 0, 30);
    let at = 0;
    for (let k = 0; k < 15 * TICK_HZ && !he.state.down; k++) {
      room.tick();
      man.state.hp = 10;
      at += +room.players().some(p => p.bot?.view().foe === he.info.id);
    }
    expect(at).toBeGreaterThan(5 * TICK_HZ);
    expect(he.state.hp).toBeLessThan(CAPTAIN.hp.marine);
    expect(he.state.y).toBeLessThan(1);
  });

  it('does each of his three special attacks on the hall’s floor, none at a man on the stair', () => {
    const { room, alone, man, throne } = last();
    const he = alone();
    const seen = new Set<number>();
    for (let k = 0; k < 90 * TICK_HZ && seen.size < 3; k++) {
      // Now near, now far.
      const far = Math.floor(k / 300) % 2;
      if (!throne.captain.duel?.act) {
        put(man, he.state.x > 0 ? he.state.x - (far ? 15 : 5) : he.state.x + (far ? 15 : 5), 0);
        he.state.z = Math.max(-6, Math.min(6, he.state.z));
      }
      [man.state.hp, he.state.hp] = [10, 100];
      room.tick();
      seen.add(throne.captain.duel?.act ?? 0);
      seen.delete(0);
    }
    expect([...seen].sort()).toEqual([SPECIAL.SLAM, SPECIAL.CRESCENT, SPECIAL.WHIRL]);
    // Up on the landing: his halberd alone.
    while (throne.captain.duel!.act) {
      man.state.hp = 10;
      room.tick();
    }
    const [x, y, z] = LAIRS[PALACE_KEY].captain!;
    for (let k = 0; k < 8 * TICK_HZ; k++) {
      put(man, x, z, y);
      man.state.hp = 10;
      room.tick();
      expect(throne.captain.duel!.act).toBe(0);
    }
  });

  it('meets each man his ring reaches, once each', () => {
    const { room, alone, throne } = last({ people: 2 });
    const he = alone();
    const [a, b] = room.humans();
    put(he, 0, -3);
    put(a, 4, -3);
    put(b, -4, -3);
    [a.state.hp, b.state.hp] = [10, 10];
    const { duel, plan } = throne.captain;
    // Nothing else of his in the way.
    Object.assign(plan, { next: Infinity, ended: Infinity });
    duel!.rings.push(ringAt(he.state));
    for (let k = 0; k < 60; k++) {
      put(he, 0, -20);
      he.state.stun = 9;
      room.tick();
    }
    expect([a.state.hp < 10, b.state.hp]).toEqual([true, a.state.hp]);
  });

  it('takes a share of a bot’s hits, a person’s whole, and no arrow at full draw kills him, now nor by the next', () => {
    const { room, alone, man } = last({ bots: 8 });
    const he = alone();
    const mate = room.players().find(p => p.bot && p.info.team === ATTACKERS)!;
    const { hp } = he.state;
    room.harm(he, 4, man);
    expect(he.state.hp).toBe(hp - 4);
    for (let k = 0; k < 5; k++) {
      room.harm(he, 4, mate);
    }
    expect(he.state.hp).toBe(hp - 4 - 20 * CAPTAIN.mate);
    room.shot(he, Infinity, man, 1, 0);
    room.shot(he, 1, mate, 1, 0);
    room.shot(he, 1, man, 1, 0);
    expect(he.state.hp).toBeGreaterThan(hp - 4 - 20 * CAPTAIN.mate - 2 * CHIEF.most - 2);
    expect(he.state.down).toBe(0);
  });

  it('may be taken by a glory kill at the usual threshold alone, dies of any last blow, and lies there', () => {
    const { room, alone, man, throne } = last();
    const he = alone();
    expect(mayTake(room, man, he.info.id)).toBe(false);
    he.state.hp = GLORY_HP;
    expect(mayTake(room, man, he.info.id)).toBe(true);
    he.state.hp = 1;
    expect(room.harm(he, 1, man, FRAG.GUN)).toBe(true);
    expect(he.state.down).toBeGreaterThan(0);
    room.tick();
    expect(throne.phase).toBe(PHASE.SABER);
    expect(throne.captain.duel).toBeUndefined();
  });

  it('is as he was toward whom he goes for: near him, the person before the bot', () => {
    const { room, alone, throne, man } = last({ bots: 8 });
    const he = alone();
    const [mate, ...rest] = room.players().filter(p => p.bot && p.info.team === ATTACKERS);
    rest.forEach((p, k) => put(p, 20, 20 + k));
    Object.assign(throne.captain.plan, { mark: -1 });
    put(he, 0, -3);
    put(mate, 5, -3);
    put(man, -7, -3);
    room.tick();
    expect(throne.captain.plan.mark).toBe(man.info.id);
    expect(toward(he.state.x, he.state.z, man.state.x, man.state.z)).toBeCloseTo(Math.PI / 2, 0);
  });
});
