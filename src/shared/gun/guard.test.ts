import { describe, expect, it } from 'vitest';
import { EAST, SWORD, match } from '../../../test/weapon';
import {
  CUTS,
  GUARD_DOWN,
  GUARD_FULL,
  GUARD_PARRY,
  GUARD_REST,
  OPEN_TICKS,
} from '../constants/blade';
import { HP_MAX } from '../constants/health';
import { CUT, KEY } from '../types';
import type { PlayerState } from '../types';
import { decodeSnapshot } from '../protocol/decode';
import { guard, guardKey } from './guard';

const { FIRE, FORWARD, SPRINT, BLADE, RAIL, RIFLE, GUARD } = KEY;
const WEST = Math.PI / 2;
const { strike } = CUTS[CUT.SLASH];

/** Cy cuts Bob, 1.8 m east, who has held his guard `up` ticks when it strikes, looking `yaw`. */
const cut = (up: number, yaw = WEST) => {
  const m = match();
  m.put(m.cy, 0, 0, SWORD);
  m.put(m.bob, 1.8, 0, { ...SWORD, yaw });
  m.ticks(4);
  for (let k = 0; k <= strike; k++) {
    m.send(m.cy, BLADE | (k ? 0 : FIRE));
    m.send(m.bob, k > strike - up ? GUARD : BLADE, { yaw });
    m.ticks(1);
  }
  return m;
};

describe('the katana’s guard (the user, 2026-12-26)', () => {
  it('stops a cut from ahead: no damage, no stun, a push back', () => {
    const m = cut(GUARD_PARRY + 4);
    expect(m.state(m.bob)).toMatchObject({ hp: HP_MAX, stun: 0 });
    expect(m.state(m.bob).vx).toBeGreaterThan(1);
    expect(m.state(m.cy)).toMatchObject({ hits: 0, stun: 0 });
  });

  it('raised just in time, parries: the attacker stumbles, open, his cut over', () => {
    const m = cut(4);
    expect(m.state(m.bob)).toMatchObject({ hp: HP_MAX, stun: 0 });
    expect(m.state(m.cy)).toMatchObject({ stun: OPEN_TICKS, swing: 0, zap: true });
    expect(m.state(m.cy).vx).toBeLessThan(0);
  });

  it('does not stop a cut without it, or from behind', () => {
    for (const m of [cut(0), cut(GUARD_PARRY + 4, EAST)]) {
      expect(m.state(m.bob).hp).toBeLessThan(HP_MAX);
      expect(m.state(m.cy).stun).toBe(0);
    }
  });

  it('is broken by a charged cut', () => {
    const m = match();
    m.put(m.cy, 0, 0, SWORD);
    m.put(m.bob, 1.8, 0, { ...SWORD, yaw: WEST });
    m.ticks(4);
    let heavy = false;
    for (let k = 0; k < 160; k++) {
      m.send(m.cy, BLADE | (k < 90 ? FIRE : 0));
      m.send(m.bob, GUARD, { yaw: WEST });
      m.ticks(1);
      heavy ||= !!m.state(m.cy).heavy;
    }
    expect(heavy).toBe(true);
    expect(m.state(m.bob).hp).toBeLessThan(HP_MAX);
  });

  it('walks slowly and does not sprint', () => {
    const run = (keys: number) => {
      const m = match();
      m.put(m.cy, 0, 0, SWORD);
      for (let k = 0; k < 60; k++) {
        m.send(m.cy, keys | FORWARD | SPRINT);
        m.ticks(1);
      }
      return Math.hypot(m.state(m.cy).vx, m.state(m.cy).vz);
    };
    expect(run(GUARD)).toBeLessThan(run(BLADE) * 0.45);
    expect(run(GUARD)).toBeGreaterThan(1);
  });

  it('gives way to a fresh cut, and tapped again at once does not parry', () => {
    const m = match();
    m.put(m.cy, 0, 0, SWORD);
    const go = (keys: number, n: number) => {
      for (let k = 0; k < n; k++) {
        m.send(m.cy, keys);
        m.ticks(1);
      }
      return m.state(m.cy);
    };
    expect(go(GUARD, 3).guard).toBe(3);
    expect(go(BLADE, 2).guard).toBeGreaterThan(GUARD_DOWN);
    expect(go(GUARD, 1).guard).toBe(GUARD_FULL);
    expect(go(BLADE, GUARD_REST + 1).guard).toBe(0);
    expect(go(GUARD, 1).guard).toBe(1);
    expect(go(GUARD | FIRE, 1)).toMatchObject({ cut: CUT.SLASH, guard: 0 });
    expect(m.state(m.cy).swing).toBeGreaterThan(0);
  });

  it('gives way to the arc of energy', () => {
    const m = match();
    m.put(m.cy, 0, 0, SWORD);
    for (const keys of [GUARD, GUARD, GUARD | KEY.SPECIAL]) {
      m.send(m.cy, keys);
      m.ticks(1);
    }
    expect(m.state(m.cy)).toMatchObject({ cut: CUT.ARC_R, guard: 0 });
    expect(m.state(m.cy).swing).toBeGreaterThan(0);
  });

  it('counts up while held, and reads no other weapon’s keys', () => {
    const p = { guard: 0 } as PlayerState;
    for (let k = 0; k < 100; k++) {
      guard(p, true, true);
    }
    expect(p.guard).toBe(GUARD_FULL);
    guard(p, true, false);
    expect(p.guard).toBe(0);
    expect([GUARD, BLADE, RIFLE, BLADE | RAIL, RAIL | RIFLE].map(guardKey)).toEqual([
      true,
      false,
      false,
      false,
      false,
    ]);
  });

  it('is in the snapshot, up and at rest', () => {
    const m = match();
    m.put(m.cy, 0, 0, SWORD);
    for (const keys of [GUARD, BLADE]) {
      for (let k = 0; k < 6; k++) {
        m.send(m.cy, keys);
        m.ticks(1);
      }
      m.even();
      const seen = decodeSnapshot(m.cy.bins.at(-1)!)!.players.find(p => p.id === 2)!;
      expect(seen.guard).toBe(m.state(m.cy).guard);
      expect([seen.guard! > 0, seen.charge]).toEqual([true, 0]);
    }
  });
});
