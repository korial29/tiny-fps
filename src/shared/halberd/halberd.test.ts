import { describe, expect, it } from 'vitest';
import { EAST, SWORD, match } from '../../../test/weapon';
import type { Peer } from '../../../test/weapon';
import { GUARD_PARRY, OPEN_TICKS } from '../constants/blade';
import { HP_MAX } from '../constants/health';
import { KITS } from '../kit';
import type { Kit } from '../kit';
import { ARM, armOf } from '../protocol/arm';
import { decodeSnapshot } from '../protocol/decode';
import { FRAG } from '../protocol/text';
import { KEY } from '../types';
import { UNLOCKS } from '../rank/data';
import { ATTACKS, COMMIT } from './data';
import { ATTACK } from './index';

const { FIRE, FORWARD, BACK, LEFT, RIGHT, BLADE, SPECIAL, GUARD, RIFLE, FISTS } = KEY;
const [THRUST, SWING] = [ATTACKS[ATTACK.THRUST], ATTACKS[ATTACK.SWING]];
const WEST = Math.PI / 2;
const HALBERDIER: Kit = { ...KITS[0], katana: true, halberd: true, racks: false };
const DEGREE = Math.PI / 180;

/** Cy with a halberd at (0, 0), looking east at Bob, `x` metres ahead and `z` aside. */
const duel = (x: number, z = 0) => {
  const m = match();
  const { room } = m;
  const kit = room.fierce.bind(room);
  room.fierce = p => (p.state.id === m.state(m.cy).id ? HALBERDIER : kit(p));
  m.put(m.cy, 0, 0, { ...SWORD, wield: true });
  m.put(m.bob, x, z);
  m.put(m.ann, 0, 60);
  m.put(m.dee, 0, -60);
  m.ticks(4);
  return m;
};
type Match = ReturnType<typeof duel>;
/** He starts an attack with `keys`; `each` tick `k` from its start, both may do more. The ticks after which Bob was hurt, or -1. */
const attack = (
  m: Match,
  keys: number,
  each: (k: number) => void = () => {},
  look: (k: number) => number = () => EAST,
): number => {
  let hurt = -1;
  for (let k = 0; k <= 70; k++) {
    m.send(m.cy, BLADE | (k ? 0 : FIRE | keys), { yaw: look(k) });
    each(k);
    m.ticks(1);
    if (hurt < 0 && m.state(m.bob).hp < HP_MAX) {
      hurt = k;
    }
  }
  return hurt;
};
const hp = (m: Match, c: Peer = m.bob) => m.state(c).hp;

describe("the guards' halberd (the user, 2026-12-29)", () => {
  it('thrusts for 3 hp 0.6 s after its start, and is over at 1.05 s', () => {
    const m = duel(3);
    let over = 0;
    const hurt = attack(m, 0, k => {
      over = !over && k > 1 && !m.state(m.cy).swing ? k : over;
    });
    expect([hurt, over]).toEqual([36, 63]);
    expect(hp(m)).toBe(HP_MAX - 3);
  });

  it('swings for 4 hp 0.55 s after its start, and is over at 1.1 s', () => {
    const m = duel(2);
    let over = 0;
    const hurt = attack(m, RIGHT, k => {
      over = !over && k > 1 && !m.state(m.cy).swing ? k : over;
    });
    expect([hurt, over]).toEqual([33, 66]);
    expect(hp(m)).toBe(HP_MAX - 4);
  });

  it('reaches 3.2 m of a body with the thrust and 3 m with the swing', () => {
    for (const [keys, { reach }] of [
      [0, THRUST],
      [LEFT, SWING],
    ] as const) {
      // To the near side of a body 0.4 m thick.
      expect(attack(duel(reach + 0.35), keys)).toBeGreaterThan(0);
      expect(attack(duel(reach + 0.45), keys)).toBe(-1);
    }
  });

  it('hits a body whose edge is within 11 degrees of the look with the thrust, 75 with the swing', () => {
    for (const [keys, at, angle] of [
      [0, 3, 11],
      [RIGHT, 2, 75],
    ] as const) {
      const edge = angle * DEGREE + Math.asin(0.4 / at);
      for (const side of [1, -1]) {
        const place = (a: number) => duel(at * Math.cos(a), side * at * Math.sin(a));
        expect(attack(place(edge - 0.02), keys)).toBeGreaterThan(0);
        expect(attack(place(edge + 0.02), keys)).toBe(-1);
      }
    }
  });

  it('has no charge, chain, special, guard, step in nor bare hands', () => {
    const m = duel(3.9);
    for (let k = 0; k < THRUST.ticks; k++) {
      m.send(m.cy, BLADE | FIRE | SPECIAL);
      m.ticks(1);
      expect(m.state(m.cy)).toMatchObject({ cut: ATTACK.THRUST, x: 0 });
      expect([!!m.state(m.cy).heavy, !!m.state(m.cy).chain]).toEqual([false, false]);
    }
    const idle = duel(3);
    for (const keys of [SPECIAL | BLADE, GUARD, FISTS, RIFLE]) {
      idle.send(idle.cy, keys);
      idle.ticks(1);
      expect(idle.state(idle.cy)).toMatchObject({ swing: 0, guard: 0, wield: true, fists: false });
    }
  });

  it('sets the aim of a thrust COMMIT ticks in, until it strikes; a swing follows the look', () => {
    const turned = (keys: number, from: number) => {
      const m = duel(3);
      const seen: number[] = [];
      attack(
        m,
        keys,
        () => seen.push(m.state(m.cy).yaw),
        k => EAST + (k >= from ? 0.5 : 0),
      );
      return seen;
    };
    const thrust = turned(0, COMMIT + 1);
    expect(thrust.slice(0, THRUST.strike + 1).every(y => Math.abs(y - EAST) < 1e-3)).toBe(true);
    expect(thrust[THRUST.strike + 1] - EAST).toBeCloseTo(0.5, 2);
    expect(turned(0, COMMIT)[COMMIT] - EAST).toBeCloseTo(0.5, 2);
    expect(turned(RIGHT, COMMIT + 1)[COMMIT + 1] - EAST).toBeCloseTo(0.5, 2);
  });

  /** The look of one who follows Bob dead on, and Bob, from a stand, on the run with `keys` from the tick `from` on. */
  const flees = (x: number, keys: number, attackKeys: number, from: number): number => {
    const m = duel(x);
    return attack(
      m,
      attackKeys,
      k => m.send(m.bob, k >= from ? keys : 0, { yaw: WEST }),
      () => {
        const [p, q] = [m.state(m.cy), m.state(m.bob)];
        return Math.atan2(-(q.x - p.x), -(q.z - p.z));
      },
    );
  };

  it('misses with the thrust who runs aside within 0.3 s of its start, not who starts too late', () => {
    for (const side of [LEFT, RIGHT]) {
      for (const x of [2, 3, 3.55]) {
        expect(flees(x, side, 0, 18), `${x} m`).toBe(-1);
      }
      expect(flees(3.55, side, 0, 28)).toBeGreaterThan(0);
    }
  });

  it('misses with the swing who steps back in its wind-up, not who steps aside', () => {
    for (const x of [2, 2.6]) {
      expect(flees(x, BACK, RIGHT, 12), `${x} m`).toBe(-1);
      expect(flees(x, LEFT, RIGHT, 12), `${x} m`).toBeGreaterThan(0);
    }
  });

  it.each([
    ['thrust', 0, 36],
    ['swing', RIGHT, 33],
  ] as const)('is guarded and parried with the katana: the %s', (_, keys, strike) => {
    const met = (up: number) => {
      const m = duel(2);
      Object.assign(m.state(m.bob), SWORD);
      const seen = { stun: 0, swing: -1 };
      attack(m, keys, k => {
        if (k === strike) {
          Object.assign(seen, { stun: m.state(m.cy).stun, swing: m.state(m.cy).swing });
        }
        m.send(m.bob, k > strike - up ? GUARD : BLADE, { yaw: WEST });
      });
      return { ...seen, hp: hp(m) };
    };
    expect(met(GUARD_PARRY + 6)).toMatchObject({ hp: HP_MAX, stun: 0 });
    expect(met(4)).toEqual({ hp: HP_MAX, stun: OPEN_TICKS, swing: 0 });
    expect(met(0).hp).toBeLessThan(HP_MAX);
  });

  it('locks no blades: a cut that meets it hits', () => {
    const m = duel(2);
    Object.assign(m.state(m.bob), SWORD);
    // A slash strikes 14 ticks in: with the thrust.
    attack(m, 0, k => m.send(m.bob, BLADE | (k === THRUST.strike - 14 ? FIRE : 0), { yaw: WEST }));
    expect([m.state(m.bob).lock ?? 0, m.state(m.cy).lock ?? 0]).toEqual([0, 0]);
    expect(hp(m)).toBeLessThan(HP_MAX);
    expect(hp(m, m.cy)).toBeLessThan(HP_MAX);
  });

  it('takes no man in a glory kill', () => {
    const m = duel(1.5);
    m.state(m.bob).hp = 1;
    m.send(m.cy, KEY.USE);
    m.ticks(1);
    expect(m.state(m.cy).lock ?? 0).toBe(0);
  });

  it('goes over the wire with every tick of its swing', () => {
    const m = duel(3);
    const seen = new Set<number>();
    attack(m, RIGHT, () => {
      const p = decodeSnapshot(m.bob.bins.at(-1)!)!.players.find(q => q.id === m.state(m.cy).id)!;
      seen.add(p.swing!);
      expect(p.swing! <= 66 && (p.cut === ATTACK.SWING || !p.swing)).toBe(true);
    });
    expect(Math.max(...seen)).toBeGreaterThan(63);
  });

  it("is its own weapon in the kill feed, and no rank's nor rack's", () => {
    expect(armOf(FRAG.BLADE, HALBERDIER)).toBe(ARM.HALBERD);
    // The guards' alone (the user, 2026-12-29): the exemption from "a rank for every weapon".
    expect(Object.values(UNLOCKS).flatMap(u => Object.keys(u))).not.toContain('halberd');
    expect(KITS.every(k => !k.halberd)).toBe(true);
    const m = duel(3);
    // Over a rack of rifles with his kit: nothing.
    m.put(m.cy, -20, 49, { ...SWORD, wield: true });
    m.send(m.cy, FORWARD);
    m.ticks(1);
    expect(m.state(m.cy)).toMatchObject({ rifle: -1, wield: true });
  });
});
