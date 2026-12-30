// The chief of the Dictator's guards (docs/CAVES.md "The chief"; the user, 2026-12-30: "he should hang back and send his
// troops, then be the boss to beat last").
import { describe, expect, it } from 'vitest';
import { act, ambush, caves, die, walk } from '../../../../test/caves';
import { input, peer, roster } from '../../../../test/room';
import { CHIEF, GUARD } from '../../caves/data';
import { CAVES } from '../../caves/level';
import { GLADE } from '../../caves/outside.data';
import { PART } from '../../caves/types';
import type { Lair } from '../../caves/types';
import { CUTS, GUARD_PARRY } from '../../constants/blade';
import { NADE_HP } from '../../constants/guns';
import { ATTACK, since } from '../../halberd';
import { ATTACKS } from '../../halberd/data';
import { ROLE } from '../../kit';
import { launch } from '../../plasma';
import { Room } from '../../room';
import { isGuard } from '../../survival/crawler/kits';
import { CUT, KEY, NOBODY } from '../../types';
import type { PlayerState } from '../../types';
import { postFor } from './chief';
import { readyCaves } from './ready';
import type { Player } from '../shared';
import { hangsBack } from './ward';

const at = (x: number, z: number): Lair => ({ at: [x, 1, z], yaw: 0, on: 'floor' });
/** The three of the first lot north of him, their chief in the middle; `men` come with him, the rest later. */
const clearing = (role: number = ROLE.MARINE, lots = [3, 3]) => {
  const count = lots.reduce((a, b) => a + b, 0);
  const all = caves(
    {
      ambushes: [
        ambush({
          on: { min: [-50, 0, -50], max: [50, 5, 50] },
          kind: 'guard',
          count,
          chief: true,
          lots,
          lairs: [at(0, 0), at(8, 0), at(-8, 0)],
          later: [at(40, 0), at(40, 4), at(40, 8)],
          posts: [
            [0, 1, -20],
            [20, 1, 0],
            [-20, 1, 0],
          ],
        }),
      ],
    },
    role,
  );
  // In the first part still: a death there starts it afresh.
  walk(all.room, all.man, 31);
  return all;
};
const guards = (room: Room): Player[] =>
  room.players().filter(p => isGuard(p.info) && !p.state.down);
const chiefOf = (room: Room): Player => guards(room).find(p => p.info.chief)!;
const men = (room: Room): Player[] => guards(room).filter(p => !p.info.chief);
/** He alone is left. */
const alone = (role?: number) => {
  const all = clearing(role, [1]);
  return { ...all, chief: chiefOf(all.room) };
};
const place = (p: Player, x: number, z: number, yaw = 0) =>
  Object.assign(p.state, { x, y: 1, z, vx: 0, vy: 0, vz: 0, yaw });
const gap = (a: PlayerState, b: PlayerState) => Math.hypot(a.x - b.x, a.z - b.z);
const fends = (conn: ReturnType<typeof peer>, from = 0) =>
  conn.texts.slice(from).filter(m => m.t === 'fend');

describe('their chief is known to the room', () => {
  it('one alone, told in the roster, the same until he falls, and one again after a death', () => {
    const { room, man, conn } = clearing();
    const { id } = chiefOf(room).info;
    const told = () =>
      roster(conn)
        .players.filter(p => p.chief)
        .map(p => p.id);
    expect(told()).toEqual([id]);
    men(room).forEach(g => room.harm(g, Infinity));
    act(room, man);
    expect(men(room)).toHaveLength(3);
    // Whoever comes later is told of the same one.
    expect(told()).toEqual([id]);
    die(room, man);
    act(room, man);
    expect(guards(room).filter(p => p.info.chief)).toHaveLength(1);
    expect(told()).toHaveLength(1);
    expect(chiefOf(room).state.hp).toBe(CHIEF.hp);
  });
});

describe('his men first', () => {
  it('sends the next three once the first two are down, not before', () => {
    const { room, man } = clearing();
    const [a, b] = men(room);
    expect(men(room)).toHaveLength(2);
    room.harm(a, Infinity);
    act(room, man);
    act(room, man);
    expect(men(room)).toHaveLength(1);
    expect(hangsBack(room, chiefOf(room))).toBe(true);
    room.harm(b, Infinity);
    act(room, man);
    expect(men(room)).toHaveLength(3);
    expect(men(room).every(g => g.state.x > 30)).toBe(true);
    men(room).forEach(g => room.harm(g, Infinity));
    act(room, man);
    expect(men(room)).toHaveLength(0);
    expect(hangsBack(room, chiefOf(room))).toBe(false);
  });
});

describe('he hangs back while one of them stands', () => {
  const POSTS = [
    [0, 1, -20],
    [20, 1, 0],
    [-20, 1, 0],
  ] as [number, number, number][];

  it('at the furthest back of his posts, but not past the player, and leaves one he comes near', () => {
    expect(postFor(POSTS, { x: 0, z: 0 }, { x: 0, z: 18 }, -1)).toBe(0);
    expect(postFor(POSTS, { x: 0, z: -20 }, { x: 2, z: -14 }, 0)).toBe(2);
    expect(postFor(POSTS, { x: 0, z: 0 }, { x: 0, z: -9 }, -1)).not.toBe(0);
  });

  it('in the real clearing keeps off a player who goes after him, faces him, and gets stuck nowhere', () => {
    readyCaves();
    const room = new Room(
      { mode: 'survival', escape: true, ranked: true, maxPlayers: 15, escapeStep: PART.ASCENT },
      CAVES,
    );
    const conn = peer();
    room.connect(conn);
    room.receive(conn, JSON.stringify({ t: 'join', name: 'a', role: ROLE.MARINE }));
    const [man] = room.humans();
    const put = (x: number, z: number) => Object.assign(man.state, { x, y: 35, z, vx: 0, vz: 0 });
    const c = room.ctf.caves!;
    c.awake = true;
    c.played = 0xff;
    put(GLADE[0] - 18, GLADE[1]);
    let [seq, near, faced, still, most, n] = [1, 0, 0, 0, 0, 0];
    let [x, z] = [0, 0];
    let [was, balked] = [[0, 0], 0];
    for (let k = 0; k < 60 * 60; k++) {
      const chief = chiefOf(room);
      // His two men are out of it: held where they come in.
      if (chief) {
        men(room).forEach(g =>
          Object.assign(g.state, {
            x: GLADE[0] - 13.4,
            z: GLADE[1] - 22.6,
            vx: 0,
            vz: 0,
            swing: 0,
          }),
        );
      }
      man.state.hp = 8;
      const q = chief?.state;
      const yaw = q ? Math.atan2(man.state.x - q.x, man.state.z - q.z) : 0;
      seq = (seq + 1) & 0xffff;
      // He goes round what stops him.
      const { x: mx, z: mz } = man.state;
      balked = Math.hypot(mx - was[0], mz - was[1]) < 0.02 ? 60 : balked - 1;
      was = [mx, mz];
      room.receive(conn, input(seq, k < 180 ? 0 : balked > 0 ? KEY.RIGHT : KEY.FORWARD, yaw));
      room.tick();
      if (!q || k < 240) {
        continue;
      }
      n++;
      const d = gap(q, man.state);
      near += +(d < 4);
      const to = Math.atan2(q.x - man.state.x, q.z - man.state.z);
      faced += +(Math.abs(Math.atan2(Math.sin(to - q.yaw), Math.cos(to - q.yaw))) < 0.5);
      // At a standstill with the player on him, not striking nor thrown.
      still = d < 5 && !q.swing && !q.stun && Math.hypot(q.x - x, q.z - z) < 0.02 ? still + 1 : 0;
      most = Math.max(most, still);
      [x, z] = [q.x, q.z];
    }
    expect(n).toBeGreaterThan(3000);
    expect(near / n).toBeLessThan(0.15);
    expect(faced / n).toBeGreaterThan(0.8);
    expect(most).toBeLessThan(90);
  });

  it('strikes one who stands within his reach, once, then draws back', () => {
    const { room, man } = clearing();
    const chief = chiefOf(room);
    const swings: number[] = [];
    let [was, far] = [0, 0];
    for (let k = 0; k < 400; k++) {
      men(room).forEach((g, i) => place(g, 40 + 3 * i, -45));
      man.state.hp = 8;
      if (k < 90) {
        place(man, chief.state.x, chief.state.z + 2);
      }
      act(room, man);
      const { swing = 0 } = chief.state;
      if (swing > was) {
        swings.push(k);
      }
      was = swing;
      far = gap(chief.state, man.state);
    }
    expect(swings.length).toBeGreaterThan(0);
    expect(swings.length).toBeLessThan(4);
    expect(far).toBeGreaterThan(8);
  });
});

describe('his blade turns everything aside meanwhile', () => {
  it('a shot goes off to a side, never back at who fired it', () => {
    const { room, man } = clearing();
    const chief = chiefOf(room);
    for (let k = 0; k < 60; k++) {
      men(room).forEach((g, i) => place(g, 40 + 3 * i, -45));
      // From near and from far, his men away.
      place(chief, 0, 0, Math.PI);
      chief.state.swing = 0;
      place(man, 0, [1.2, 3, 14][k % 3]);
      man.state.hp = 8;
      room.shoot(man, room.ticks, { ...launch(man.state, man.info.team), id: k, power: 5 });
      for (let t = 0; t < 12; t++) {
        act(room, man);
      }
      expect(chief.state.hp).toBe(CHIEF.hp);
      expect(man.state.hp).toBe(8);
    }
    expect(chief.parries).toBeGreaterThan(30);
  });

  it('a blast, a cut and a blow of the fists end on it, and all are told', () => {
    const { room, man, conn } = clearing(ROLE.NINJA);
    const chief = chiefOf(room);
    const tries: (() => void)[] = [
      () => room.boom([chief.state.x, 2, chief.state.z + 1], man.info.id, man.info.team),
      () => {
        Object.assign(man.state, { blade: true, wield: true, cut: CUT.SLASH, heavy: true });
        man.state.swing = CUTS[CUT.SLASH].ticks - CUTS[CUT.SLASH].strike;
        room.cut(man, room.ticks);
      },
      () => {
        Object.assign(man.state, { wield: false, blade: false, cut: 0, heavy: false });
        room.punch(man, room.ticks);
      },
    ];
    for (const hit of tries) {
      place(chief, 0, 0, Math.PI);
      place(man, 0, 1.6);
      Object.assign(chief.state, { swing: 0 });
      act(room, man);
      place(man, 0, 1.6);
      room.ticks += CHIEF.tell;
      const from = conn.texts.length;
      const { hits } = man.state;
      hit();
      expect(fends(conn, from)).toEqual([{ t: 'fend', by: man.info.id, who: chief.info.id }]);
      expect(chief.state).toMatchObject({ hp: CHIEF.hp, stun: 0 });
      expect(man.state.hits).toBe(hits);
    }
  });
});

describe('then he is the boss', () => {
  it('comes at the player, faster than his men, from the back of the clearing', () => {
    const { room, man, chief } = alone();
    expect(hangsBack(room, chief)).toBe(false);
    expect(room.kit(chief).run).toBeCloseTo(room.kit(man).run * CHIEF.pace);
    expect(CHIEF.hp).toBeGreaterThan(3 * GUARD.hp);
    // On the wire (protocol/encode.ts).
    expect(CHIEF.hp).toBeLessThan(32);
    place(chief, 0, 0);
    for (let k = 0; k < 330 && gap(chief.state, man.state) > 4; k++) {
      act(room, man);
    }
    expect(gap(chief.state, man.state)).toBeLessThan(4);
  });

  it('chains his attacks, each warning whole, the more below half his health', () => {
    const chained = (hp: number) => {
      const { room, man, chief } = alone();
      place(chief, 0, 12);
      let [n, chains, was] = [0, 0, -1];
      for (let k = 0; k < 60 * 90; k++) {
        [man.state.hp, chief.state.hp] = [8, hp];
        // Off to one side as each blow falls: none strikes him down to a stumble.
        const t = since(chief.state);
        const { strike } = ATTACKS[chief.state.cut ?? 0];
        if (t === strike - 2) {
          place(
            man,
            chief.state.x + 3.4 * Math.sin(chief.state.yaw + 1.6),
            chief.state.z + 3.4 * Math.cos(chief.state.yaw + 1.6),
          );
        }
        act(room, man);
        const now = since(chief.state);
        if (now === 0 || (now >= 0 && now < was)) {
          n++;
          if (was > 0) {
            // The strike before is over, and what follows is a swing with its warning to run.
            expect(was).toBeGreaterThanOrEqual(ATTACKS[0].strike + CHIEF.flow - 5);
            expect(chief.state.cut).toBe(ATTACK.SWING);
            chains++;
          }
        }
        was = now;
      }
      expect(n).toBeGreaterThan(20);
      return chains / n;
    };
    const [full, low] = [chained(CHIEF.hp), chained(CHIEF.hp / 2)];
    expect(full).toBeGreaterThan(0.05);
    expect(low).toBeGreaterThan(full);
  });

  it('no single hit ends him, whatever its strength, but the glory kill of one near his end', () => {
    const { room, man, chief } = alone();
    for (const hp of [2 * NADE_HP, 20, 1000]) {
      chief.state.hp = CHIEF.hp;
      expect(room.harm(chief, hp, man)).toBe(false);
      expect(chief.state.hp).toBe(CHIEF.hp - CHIEF.most);
    }
    expect(room.harm(chief, Infinity, man)).toBe(true);
  });

  it('is thrown back and open to a parry, yet nothing but another makes him stumble before long', () => {
    const { room, man, chief } = alone(ROLE.NINJA);
    const face = () => {
      place(chief, 0, 0, Math.PI);
      place(man, 0, 1.8);
    };
    face();
    act(room, man);
    const cut = () => {
      face();
      const { hp } = chief.state;
      Object.assign(man.state, { blade: true, wield: true, cut: CUT.LEFT, heavy: false, guard: 0 });
      man.state.swing = CUTS[CUT.LEFT].ticks - CUTS[CUT.LEFT].strike;
      room.cut(man, room.ticks);
      man.state.swing = 0;
      return hp - chief.state.hp;
    };
    const parry = () => {
      face();
      Object.assign(man.state, { blade: true, wield: true, swing: 0, guard: GUARD_PARRY });
      Object.assign(chief.state, { cut: ATTACK.SWING, stun: 0 });
      chief.state.swing = ATTACKS[ATTACK.SWING].ticks - ATTACKS[ATTACK.SWING].strike;
      room.cut(chief, room.ticks);
    };
    parry();
    expect(chief.state.stun).toBeGreaterThan(0);
    expect(chief.state.swing).toBe(0);
    // Open, a cut takes twice as much.
    expect(cut()).toBe(CUTS[CUT.LEFT].hp * CHIEF.open);
    // It does not keep him there.
    chief.state.stun = 0;
    room.ticks += 40;
    cut();
    expect(chief.state.stun).toBe(0);
    // His own next attack can be parried all the same.
    parry();
    expect(chief.state.stun).toBeGreaterThan(0);
    // Left alone, a cut makes him stumble again.
    chief.state.stun = 0;
    room.ticks += 40 + CHIEF.firm;
    cut();
    expect(chief.state.stun).toBeGreaterThan(0);
  });

  it('is the last the ship waits for', () => {
    const { room, man, chief } = alone();
    expect(room.world.caves!.done).toBe(0);
    room.harm(chief, Infinity, man);
    act(room, man);
    expect(room.world.caves!.done).toBe(1);
    expect(room.world.caves!.diver).toBe(NOBODY);
  });
});
