// The special attacks of the guards' chief (docs/CAVES.md "The chief"; the user, 2026-12-30: "do it like a boss with a
// visible health bar in yellow and special attacks").
import { describe, expect, it } from 'vitest';
import { act } from '../../../../test/caves';
import { alone, chiefOf, clearing, men, place } from '../../../../test/caves-chief';
import { snap } from '../../../../test/room';
import { ringR } from '../../boss/dread/ring';
import { GUARD as PARRY } from '../../bot/constants';
import { toward, turn } from '../../bot/geometry';
import { CRESCENT, EVERY, RING, SLAM, SPECIAL, WHIRL } from '../../caves/chief/data';
import { blowsOf, flown, lengthOf, opensAt } from '../../caves/chief/state';
import { CHIEF, GUARD } from '../../caves/data';
import { CUTS, GUARD_FULL, GUARD_PARRY } from '../../constants/blade';
import { HUNTER_LASER_HP } from '../../constants/guns';
import { TICK_HZ } from '../../constants/core';
import { ROLE } from '../../kit';
import type { Room } from '../../room';
import { FRAG } from '../../protocol/text';
import { CUT, KEY } from '../../types';
import type { Player } from '../shared';

const ROLES = [ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER];
const { FORWARD, JUMP } = KEY;
const { SLAM: LEAP, CRESCENT: BLADE, WHIRL: SPIN } = SPECIAL;
const FULL = 8;

/** He starts `special` at the player, from (x, z), that one at (px, pz) facing north. */
const starts = (
  special: number,
  { role, low = false }: { role?: number; low?: boolean },
  [x, z]: [number, number],
  [px, pz]: [number, number],
) => {
  const all = alone(role);
  const { room, man, chief } = all;
  act(room, man);
  const { duel, plan } = room.ctf.caves!;
  place(chief, x, z);
  place(man, px, pz);
  Object.assign(chief.state, { swing: 0, stun: 0 });
  man.state.hp = FULL;
  if (low) {
    chief.state.hp = duel!.of / 2 - 1;
  }
  Object.assign(duel!, { act: special, t: 0, low, hp: chief.state.hp });
  plan.last = special;
  plan.aim = toward(x, z, px, pz);
  return { ...all, duel: duel! };
};
/** On to the next snapshot. */
const sent = (room: Room, man: Player, { bins }: { bins: unknown[] }): void => {
  const n = bins.length;
  while (bins.length === n) {
    act(room, man);
  }
};
/** Through the special, `keys` each tick by its own ticks; the health he has lost. */
const through = (
  { room, man, duel }: ReturnType<typeof starts>,
  keys: (t: number) => number,
  more = 0,
): number => {
  const { act: special, low } = duel;
  for (let k = lengthOf(special, low) + more; k > 0; k--) {
    // No plain blow after it.
    room.ctf.caves!.plan.next = Infinity;
    act(room, man, man.state.down ? 0 : keys(duel.t));
  }
  return FULL - man.state.hp;
};
/** He jumps as each ring comes. */
const jumps =
  ({ duel, man }: ReturnType<typeof starts>) =>
  (): number =>
    duel.rings.some(r => {
      const due = Math.hypot(man.state.x - r.x, man.state.z - r.z) - ringR(r.t, RING);
      return due > 0 && due < 2;
    }) && man.state.ground
      ? JUMP
      : 0;
/** He runs off north, a third of a second after the start. */
const runs = (t: number): number => (t > 20 ? FORWARD : 0);

describe('their moments', () => {
  it('each is told 0.7 s or more ahead, hits for less than half his health, and leaves an opening', () => {
    for (const warn of [SLAM.warn, SLAM.gap, CRESCENT.warn, CRESCENT.gap, WHIRL.warn]) {
      expect(warn).toBeGreaterThanOrEqual(42);
    }
    for (const hit of [SLAM.hit, CRESCENT.hit, WHIRL.hit]) {
      expect(hit).toBeLessThan(FULL / 2);
    }
    for (const low of [false, true]) {
      for (const special of [LEAP, BLADE, SPIN]) {
        expect(lengthOf(special, low) - opensAt(special, low)).toBeGreaterThanOrEqual(45);
      }
    }
    expect(WHIRL.after).toBe(90);
  });
});

describe('he does them once alone', () => {
  it('never while his men stand', () => {
    const { room, man } = clearing();
    for (let k = 0; k < 600; k++) {
      men(room).forEach((g, i) => place(g, 40 + 3 * i, -45));
      man.state.hp = FULL;
      act(room, man);
      expect(room.ctf.caves!.duel).toBeUndefined();
    }
  });

  it('all three, never one twice running, with an opening and a blow or a while between', () => {
    const { room, man, chief } = alone();
    const seen: { special: number; at: number; end: number; struck: boolean }[] = [];
    let [was, struck] = [0, false];
    for (let k = 0; k < 60 * 100; k++) {
      [man.state.hp, chief.state.hp] = [FULL, CHIEF.hp.marine];
      if (k % 400 === 0) {
        // Off again: no crescent comes from beside him, and thrown off for so long he would end over the edge.
        place(chief, 0, 0);
        place(man, 0, 14);
      }
      act(room, man);
      const { act: special } = room.ctf.caves!.duel!;
      struck ||= !!chief.state.swing;
      if (special && !was) {
        seen.push({ special, at: k, end: 0, struck });
      } else if (!special && was) {
        seen.at(-1)!.end = k;
        struck = false;
      }
      was = special;
    }
    expect(new Set(seen.map(s => s.special)).size).toBe(3);
    expect(seen.length).toBeGreaterThan(10);
    for (let i = 1; i < seen.length; i++) {
      const [a, b] = [seen[i - 1], seen[i]];
      expect(b.special).not.toBe(a.special);
      expect(b.at - a.end).toBeGreaterThanOrEqual(EVERY.full[0] - 1);
      expect(b.struck || b.at - a.end >= EVERY.most - 1).toBe(true);
    }
  });

  it('on the wire whole, for a page that comes back in the middle of it, until he is down', () => {
    const f = starts(LEAP, {}, [0, 0], [0, 10]);
    while (f.duel.t < SLAM.strike + 5) {
      act(f.room, f.man);
    }
    f.conn.bins.length = 0;
    sent(f.room, f.man, f.conn);
    // Nothing before this frame is needed.
    const { chief } = snap(f.conn).caves!;
    expect(chief).toMatchObject({ act: LEAP, t: f.duel.t, of: CHIEF.hp.marine });
    expect(chief!.hp).toBe(f.chief.state.hp);
    expect(chief!.rings).toEqual(f.duel.rings);
    const again = alone();
    sent(again.room, again.man, again.conn);
    expect(snap(again.conn).caves!.chief).toBeDefined();
    again.room.harm(again.chief, Infinity, again.man, FRAG.GLORY);
    sent(again.room, again.man, again.conn);
    expect(snap(again.conn).caves!.chief).toBeUndefined();
  });

  it('nor while the player is down', () => {
    const f = starts(SPIN, {}, [0, 0], [0, 10]);
    f.room.harm(f.man, Infinity, f.chief);
    sent(f.room, f.man, f.conn);
    expect(f.room.ctf.caves!.duel).toBeUndefined();
    expect(snap(f.conn).caves!.chief).toBeUndefined();
  });
});

describe('the slam', () => {
  it('leaps, and its ring hits once who stands there, two below half his health', () => {
    for (const low of [false, true]) {
      const f = starts(LEAP, { low }, [0, 0], [0, 7]);
      let [most, n] = [0, 0];
      const lost = through(f, () => {
        most = Math.max(most, f.chief.state.y);
        n = Math.max(n, f.duel.rings.length);
        return 0;
      });
      expect(most).toBeGreaterThan(2);
      expect(n).toBe(low ? 2 : 1);
      expect(lost).toBe(SLAM.hit * (low ? 2 : 1));
      expect(blowsOf(LEAP, low)).toHaveLength(n);
    }
  });

  it('is jumped by every class, near, far and against a wall', () => {
    for (const role of ROLES) {
      for (const [from, to] of [
        [
          [0, 0],
          [0, 3],
        ],
        [
          [0, 0],
          [0, 11],
        ],
        [
          [42, 0],
          [45.5, 0],
        ],
      ] as [[number, number], [number, number]][]) {
        const f = starts(LEAP, { role, low: true }, from, to);
        expect(through(f, jumps(f))).toBe(0);
      }
    }
  });

  it('goes through no wall', () => {
    const f = starts(LEAP, {}, [44, 0], [48.5, 0]);
    expect(through(f, () => 0)).toBe(0);
  });
});

describe('the crescent', () => {
  it('hits who stands in its way, once, and one more below half his health', () => {
    expect(through(starts(BLADE, {}, [0, 0], [0, 9]), () => 0, 40)).toBe(CRESCENT.hit);
    expect(through(starts(BLADE, { low: true }, [0, 0], [0, 9]), () => 0, 40)).toBe(
      2 * CRESCENT.hit,
    );
  });

  it('is left by a step aside, begun as it flies, or a jump, by every class, against a wall too', () => {
    for (const role of ROLES) {
      for (const [from, to] of [
        [0, 8],
        [38, 45.5],
      ]) {
        const aside = starts(BLADE, { role }, [from, 0], [to, 0]);
        expect(through(aside, t => (t > CRESCENT.warn + 5 ? FORWARD : 0), 40)).toBe(0);
        const over = starts(BLADE, { role }, [from, 0], [to, 0]);
        const jump = () =>
          over.duel.blades.some(c => to - from - flown(c.t, false) < 2.4) && over.man.state.ground
            ? JUMP
            : 0;
        expect(through(over, jump, 40)).toBe(0);
      }
    }
  });

  it('stops at a wall', () => {
    const f = starts(BLADE, {}, [40, 0], [48.5, 0]);
    expect(through(f, () => 0, 60)).toBe(0);
    expect(f.duel.blades).toHaveLength(0);
  });

  it.each([ROLE.NINJA, ROLE.MARINE])(
    'goes back at him from the blade class %i raises in time, throws him back and opens him; a guard up long since only stops it',
    role => {
      const met = (fresh: boolean) => {
        const f = starts(BLADE, { role }, [0, 0], [0, 8]);
        const { room, man, chief, conn } = f;
        const { hp } = chief.state;
        let [stun, back, open] = [0, false, 0];
        for (let k = 0; k < 160; k++) {
          room.ctf.caves!.plan.next = Infinity;
          Object.assign(man.state, {
            ...{ blade: true, wield: true, swing: 0, guard: fresh ? GUARD_PARRY - 2 : GUARD_FULL },
            yaw: 0,
          });
          act(room, man, PARRY);
          back ||= f.duel.blades.some(b => b.back);
          stun = Math.max(stun, chief.state.stun);
          open = Math.max(open, room.ctf.caves!.chief.open - room.ticks);
        }
        const told = conn.texts.filter(m => m.t === 'fend');
        return { lost: FULL - man.state.hp, took: hp - chief.state.hp, stun, back, open, told };
      };
      const parried = met(true);
      expect(parried).toMatchObject({ lost: 0, took: CRESCENT.returned, back: true });
      expect(parried.stun).toBeGreaterThan(0);
      expect(parried.open).toBeGreaterThan(20);
      expect(parried.told[0]).toMatchObject({ parry: true });
      expect(met(false)).toMatchObject({ lost: 0, took: 0, back: false, stun: 0 });
    },
  );
});

describe('the whirl', () => {
  it('comes at him and hits who stays, more than once, yet never his whole health', () => {
    const lost = through(starts(SPIN, {}, [0, 0], [0, 7]), () => 0);
    expect(lost).toBeGreaterThanOrEqual(WHIRL.hit);
    expect(lost).toBeLessThan(FULL);
  });

  it('is outrun by every class, from beside him and against a wall', () => {
    for (const role of ROLES) {
      for (const [from, to] of [
        [0, 2],
        [43.4, 45.5],
      ]) {
        const f = starts(SPIN, { role }, [from, 0], [to, 0]);
        expect(through(f, runs)).toBe(0);
        // His breath lost, he stands there.
        expect(f.duel.act).toBe(0);
      }
    }
  });

  it('leaves him out of breath, on the spot, and open to twice a cut', () => {
    const f = starts(SPIN, { role: ROLE.NINJA }, [0, 0], [0, 12]);
    const { room, man, chief, duel } = f;
    for (let k = 0; k < 400 && duel.t < WHIRL.warn + WHIRL.ticks + 15; k++) {
      act(room, man, runs(duel.t));
    }
    const { x, z } = chief.state;
    const cut = () => {
      place(man, chief.state.x, chief.state.z + 1.8);
      const { hp } = chief.state;
      Object.assign(man.state, { blade: true, wield: true, cut: CUT.LEFT, heavy: false, guard: 0 });
      man.state.swing = CUTS[CUT.LEFT].ticks - CUTS[CUT.LEFT].strike;
      room.cut(man, room.ticks);
      man.state.swing = 0;
      return hp - chief.state.hp;
    };
    expect(cut()).toBe(CUTS[CUT.LEFT].hp * CHIEF.open);
    chief.state.stun = 0;
    place(man, x, z + 14);
    for (let k = 0; k < 400 && duel.act; k++) {
      act(room, man);
    }
    expect(Math.hypot(chief.state.x - x, chief.state.z - z)).toBeLessThan(3);
  });

  it('is stopped by nothing meanwhile, while a shot takes from him what it takes from anyone', () => {
    const f = starts(SPIN, {}, [0, 0], [0, 12]);
    for (let k = 0; k < 400 && f.duel.t < WHIRL.warn + 30; k++) {
      act(f.room, f.man);
    }
    const { hp } = f.chief.state;
    shot(f.room, f.man, f.chief);
    expect(hp - f.chief.state.hp).toBe(1);
    expect(f.chief.state.stun).toBe(0);
    expect(f.duel.act).toBe(SPIN);
  });
});

/** A hit of one hp by a gun of the player's. */
const shot = (room: Room, man: Player, chief: Player) => room.shot(chief, 1, man, 0, -1);

describe('the men and he, by the class met', () => {
  it('take more hits than they first did, and he no less than 13 of the hardest', () => {
    // Hits of the weapon each class has in hand there: the rifle's ball, a cut across, the wrist laser. 3 hp at first, 6 and 5 since 2026-12-30.
    for (const [cls, hp, before, now] of [
      ['marine', 1, 3, 6],
      ['ninja', CUTS[CUT.LEFT].hp, 2, 3],
      ['hunter', HUNTER_LASER_HP, 1, 2],
    ] as const) {
      expect(Math.ceil(3 / hp)).toBe(before);
      expect(Math.ceil(GUARD.hp[cls] / hp)).toBe(now);
      expect(CHIEF.hp[cls] / CHIEF.most).toBeGreaterThanOrEqual(13);
    }
  });

  it('have the health of it', () => {
    for (const [role, cls] of [
      [ROLE.MARINE, 'marine'],
      [ROLE.NINJA, 'ninja'],
      [ROLE.HUNTER, 'hunter'],
    ] as const) {
      expect(chiefOf(clearing(role).room).state.hp).toBe(CHIEF.hp[cls]);
    }
  });
});

describe('the end of the whirl', () => {
  it('turns him on, slowing down, to where the man is as his blade dies, and no further', () => {
    const over = WHIRL.warn + WHIRL.ticks;
    for (const [px, pz] of [
      [0, 7],
      [7, 0],
      [-5, -6],
      [3, -8],
    ]) {
      const f = starts(SPIN, {}, [0, 0], [px, pz]);
      const { room, man, chief, duel } = f;
      const step = () => {
        const was = chief.state.yaw;
        man.state.hp = FULL;
        act(room, man);
        return turn(was, chief.state.yaw);
      };
      // Off to another side of him as he comes.
      for (let k = 0; k < 400 && duel.t < over; k++) {
        step();
        place(man, chief.state.x + px / 2, chief.state.z - pz / 2);
      }
      expect(duel.t).toBe(over);
      const to = toward(chief.state.x, chief.state.z, man.state.x, man.state.z);
      let was = WHIRL.spin / TICK_HZ;
      for (let k = 0; k <= WHIRL.lands; k++) {
        const by = step();
        expect(Math.abs(by)).toBeLessThan((1.1 * WHIRL.spin) / TICK_HZ);
        expect(Math.abs(by - was)).toBeLessThan(0.08);
        was = by;
      }
      expect(Math.abs(turn(to, chief.state.yaw))).toBeLessThan(0.02);
      // Out of breath, he does not turn after one who walks round him.
      const { yaw } = chief.state;
      for (let k = 0; duel.t < lengthOf(SPIN, false) - 2; k++) {
        place(man, chief.state.x + 4 * Math.sin(k / 9), chief.state.z + 4 * Math.cos(k / 9));
        step();
        expect(chief.state.yaw).toBe(yaw);
      }
    }
  });
});
