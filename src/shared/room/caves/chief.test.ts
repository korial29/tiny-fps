// The chief of the Dictator's guards (docs/CAVES.md "The chief"; the user, 2026-12-30: "he should hang back and send his
// troops, then be the boss to beat last").
import { describe, expect, it } from 'vitest';
import { act, die } from '../../../../test/caves';
import {
  alone,
  arena,
  chiefOf,
  clearing,
  gap,
  guards,
  men,
  place,
} from '../../../../test/caves-chief';
import { roster } from '../../../../test/room';
import type { peer } from '../../../../test/room';
import { CHIEF, GUARD } from '../../caves/data';
import { CUTS, GUARD_PARRY } from '../../constants/blade';
import { NADE_HP } from '../../constants/guns';
import { ATTACK, since } from '../../halberd';
import { ATTACKS } from '../../halberd/data';
import { ROLE } from '../../kit';
import { launch } from '../../plasma';
import { FRAG } from '../../protocol/text';
import { CUT, NOBODY } from '../../types';
import { hangsBack } from './ward';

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
    // Whoever comes later is told of the same one.
    expect(told()).toEqual([id]);
    die(room, man);
    act(room, man);
    expect(guards(room).filter(p => p.info.chief)).toHaveLength(1);
    expect(told()).toHaveLength(1);
    expect(chiefOf(room).state.hp).toBe(CHIEF.hp.marine);
  });
});

describe('his men first', () => {
  it('two attack, the other three stand round him till those are down', () => {
    const { room, man } = clearing();
    const [a, b, ...rest] = men(room);
    expect(rest).toHaveLength(3);
    const was = rest.map(g => [g.state.x, g.state.z]);
    place(man, 0, 12);
    for (let k = 0; k < 200; k++) {
      act(room, man);
      man.state.hp = 8;
    }
    // They are at him, the others where they were, their faces to him.
    expect(Math.max(gap(a.state, man.state), gap(b.state, man.state))).toBeLessThan(8);
    rest.forEach((g, i) => {
      expect(Math.hypot(g.state.x - was[i][0], g.state.z - was[i][1])).toBeLessThan(0.3);
      const to = Math.atan2(g.state.x - man.state.x, g.state.z - man.state.z);
      expect(Math.cos(to - g.state.yaw)).toBeGreaterThan(0.95);
    });
    room.harm(a, Infinity);
    act(room, man);
    act(room, man);
    expect(room.ctf.caves!.joined!.has(rest[0].info.id)).toBe(false);
    room.harm(b, Infinity);
    act(room, man);
    rest.forEach(g => expect(room.ctf.caves!.joined!.has(g.info.id)).toBe(true));
    expect(hangsBack(room, chiefOf(room))).toBe(true);
    rest.forEach(g => room.harm(g, Infinity));
    act(room, man);
    expect(hangsBack(room, chiefOf(room))).toBe(false);
  });

  it('one of them hurt, or whom he comes to, joins at once', () => {
    const { room, man } = clearing();
    const [, , c, d, e] = men(room);
    room.harm(c, 1, man);
    act(room, man);
    const { joined } = room.ctf.caves!;
    expect([c, d, e].map(g => joined!.has(g.info.id))).toEqual([true, false, false]);
    place(man, d.state.x, d.state.z + 3);
    act(room, man);
    expect(joined!.has(d.info.id)).toBe(true);
  });
});

describe('he holds the centre while one of them stands', () => {
  it('to the millimetre, whatever is done to him, his face to the player', () => {
    const { room, man } = clearing(ROLE.HUNTER);
    const chief = chiefOf(room);
    const [x, , z] = arena.at;
    for (let k = 0; k < 1200; k++) {
      man.state.hp = 8;
      place(man, x + 12 * Math.sin(k / 90), z + 12 * Math.cos(k / 90));
      if (k % 50 === 0) {
        room.boom([x + 0.5, 1.5, z], man.info.id, man.info.team);
        Object.assign(chief.state, { vx: 9, vz: 4 });
      }
      act(room, man);
      expect([chief.state.x, chief.state.z]).toEqual([x, z]);
      if (k > 90 && !chief.state.swing) {
        const to = Math.atan2(x - man.state.x, z - man.state.z);
        expect(Math.cos(to - chief.state.yaw)).toBeGreaterThan(0.8);
      }
    }
    expect(chief.state.hp).toBe(room.kit(chief).hp);
  });

  it('strikes one who stands within his reach, once, and stays there', () => {
    const { room, man } = clearing();
    const chief = chiefOf(room);
    const swings: number[] = [];
    let was = 0;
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
    }
    expect(swings.length).toBeGreaterThan(0);
    expect(swings.length).toBeLessThan(4);
    expect([chief.state.x, chief.state.z]).toEqual([arena.at[0], arena.at[2]]);
  });
});

describe('his blade turns everything aside meanwhile', () => {
  it('a shot goes off to a side, never back at who fired it', () => {
    const { room, man } = clearing();
    const chief = chiefOf(room);
    for (let k = 0; k < 60; k++) {
      men(room).forEach((g, i) => place(g, 40 + 3 * i, -45));
      // From near and from far, his men away.
      const [x, , z] = arena.at;
      place(chief, x, z, Math.PI);
      chief.state.swing = 0;
      place(man, x, z + [1.2, 3, 14][k % 3]);
      man.state.hp = 8;
      room.shoot(man, room.ticks, { ...launch(man.state, man.info.team), id: k, power: 5 });
      for (let t = 0; t < 12; t++) {
        act(room, man);
      }
      expect(chief.state.hp).toBe(CHIEF.hp.marine);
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
      // At his place, whence nothing moves him.
      const [x, , z] = arena.at;
      place(chief, x, z, Math.PI);
      place(man, x, z + 1.6);
      Object.assign(chief.state, { swing: 0 });
      act(room, man);
      place(man, x, z + 1.6);
      room.ticks += CHIEF.tell;
      const from = conn.texts.length;
      const { hits } = man.state;
      hit();
      expect(fends(conn, from)).toEqual([{ t: 'fend', by: man.info.id, who: chief.info.id }]);
      expect(chief.state).toMatchObject({ hp: CHIEF.hp.ninja, stun: 0 });
      expect(man.state.hits).toBe(hits);
    }
  });
});

describe('then he is the boss', () => {
  it('comes at the player, faster than his men, from his place', () => {
    const { room, man, chief } = alone();
    expect(hangsBack(room, chief)).toBe(false);
    expect(room.kit(chief).run).toBeCloseTo(room.kit(man).run * CHIEF.pace);
    for (const cls of ['marine', 'ninja', 'hunter', 'xeno'] as const) {
      expect(CHIEF.hp[cls]).toBeGreaterThan(3 * GUARD.hp[cls]);
      // On the wire (protocol/chief.ts).
      expect(CHIEF.hp[cls]).toBeLessThan(256);
    }
    place(chief, 0, 0);
    // No special attack first, for which he keeps his place.
    act(room, man);
    room.ctf.caves!.plan.next = Infinity;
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
      for (let k = 0; k < 60 * 400; k++) {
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
        // His blows alone: no special (specials.test.ts).
        room.ctf.caves!.plan.next = Infinity;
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
    const [full, low] = [chained(CHIEF.hp.marine), chained(CHIEF.hp.marine / 2)];
    expect(full).toBeGreaterThan(0.02);
    expect(low).toBeGreaterThan(full);
  });

  it('no single hit ends him, whatever its strength', () => {
    const { room, man, chief } = alone();
    for (const [hp, how] of [
      [2 * NADE_HP, FRAG.GUN],
      [20, FRAG.GUN],
      [1000, FRAG.GUN],
      [Infinity, FRAG.GLORY],
    ]) {
      chief.state.hp = CHIEF.hp.marine;
      expect(room.harm(chief, hp, man, how)).toBe(false);
      expect(chief.state.hp).toBe(CHIEF.hp.marine - CHIEF.most);
    }
  });

  it('is hurt by a gunshot still after an arrow at full draw', () => {
    const { room, man, chief } = alone();
    room.shot(chief, Infinity, man, 1, 0);
    const { hp } = chief.state;
    expect(hp).toBe(CHIEF.hp.marine - CHIEF.most);
    room.shot(chief, 1, man, 1, 0);
    expect(chief.state.hp).toBe(hp - 1);
  });

  it('is thrown back and open to a parry, yet nothing but another makes him stumble before long', () => {
    const { room, man, chief } = alone(ROLE.NINJA);
    const face = () => {
      place(chief, 0, 0, Math.PI);
      place(man, 0, 1.8);
    };
    // Where each is seen by the other, this tick and the last.
    face();
    act(room, man);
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
    chief.state.hp = 1;
    room.harm(chief, 1, man);
    act(room, man);
    expect(room.world.caves!.done).toBe(1);
    expect(room.world.caves!.diver).toBe(NOBODY);
  });
});
