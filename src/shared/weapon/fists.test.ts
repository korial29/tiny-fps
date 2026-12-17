import { describe, expect, it } from 'vitest';
import { loaded } from '../../../test/loaded';
import { EAST, GUN, SWORD, match } from '../../../test/weapon';
import type { Look, Peer } from '../../../test/weapon';
import { CUTS } from '../constants/blade';
import {
  HP_MAX,
  BLOW,
  PUNCH,
  PUNCHES,
  PUNCH_HITS,
  PUNCH_MEMORY,
  PUNCH_STUN,
} from '../constants/health';
import { PLAYER_R, SNAP_EVERY } from '../constants/core';
import { STUMBLE_KNOCK, STUMBLE_TICKS as REEL } from '../constants/movement';
import { felled } from '../gun';
import { CUT, FALL, FLAG, KEY, MODE } from '../types';
import type { PlayerState } from '../types';

const { FORWARD, FIRE, SPRINT } = KEY;

describe('a punch (the user, 2026-11-11: hit with the fists; half a point, the third stuns)', () => {
  const BARE = { ammo: -1 };
  /** One punch of the player: a click of FIRE and the swing to its strike. */
  const punch = (m: ReturnType<typeof match>, c: Peer, look: Look = {}) => {
    m.cut(c, PUNCH.strike + 1, 0, look);
    // The rest of the swing, the hands back.
    m.hold(c, PUNCH.ticks - PUNCH.strike, 0, look);
  };
  const facing = () => {
    const m = match();
    m.put(m.cy, 0, 0, BARE);
    m.put(m.bob, 1.2);
    m.ticks(SNAP_EVERY);
    return m;
  };

  it('starts on FIRE with no weapon at all, strikes PUNCH.strike ticks in and is over in PUNCH.ticks', () => {
    const m = facing();
    m.send(m.cy, FIRE);
    expect(m.state(m.cy)).toMatchObject({ swing: PUNCH.ticks, wield: false, shots: 0 });
    m.hold(m.cy, PUNCH.strike - 1, 0);
    expect(m.state(m.cy).hits).toBe(0);
    m.hold(m.cy, 1, 0);
    expect(m.state(m.cy).hits).toBe(1);
    m.hold(m.cy, PUNCH.ticks - PUNCH.strike - 1, 0);
    expect(m.state(m.cy).swing).toBe(1);
    m.hold(m.cy, 1, 0);
    expect(m.state(m.cy).swing).toBe(0);
    // Held, FIRE punches again and again: three in three swings.
    m.hold(m.cy, 3 * PUNCH.ticks, FIRE);
    expect(m.state(m.cy).hits).toBe(4);
    // It shows in the snapshot as a swing with no blade.
    m.send(m.cy, FIRE);
    m.ticks(SNAP_EVERY);
    expect(m.snap(m.ann).players.find(p => p.id === 2)).toMatchObject({
      blade: false,
      wield: false,
    });
    expect(m.snap(m.ann).players.find(p => p.id === 2)!.swing).toBeGreaterThan(0);
  });

  it('takes half a point: nothing at the first, 1 hp at the second, and so on, down at the last', () => {
    const m = facing();
    expect(PUNCH_HITS).toBe(2);
    const hp: number[] = [];
    for (let k = 0; k < 2 * HP_MAX; k++) {
      punch(m, m.cy);
      hp.push(m.state(m.bob).hp);
      // Bob stays where he is: his stumbles are not played here.
      Object.assign(m.state(m.bob), { x: 1.2, z: 0, vx: 0, vz: 0 });
      m.ticks(SNAP_EVERY);
    }
    expect(hp).toEqual(hp.map((_, k) => HP_MAX - Math.floor((k + 1) / 2)));
    expect(m.state(m.bob).down).toBeGreaterThan(0);
    // Struck by the fists, the way Cy faces: east.
    expect(m.state(m.bob).fell).toBe(felled(FALL.STRUCK, 1, 0));
    expect(m.state(m.cy).hits).toBe(2 * HP_MAX);
    // Nobody else paid, and the puncher neither.
    expect([m.state(m.ann).hp, m.state(m.dee).hp, m.state(m.cy).hp]).toEqual([
      HP_MAX,
      HP_MAX,
      HP_MAX,
    ]);
  });

  it('stuns at the third punch in a row: a stumble as a tackle’s, thrown the way the puncher faces, the flag dropped', () => {
    const m = facing();
    expect(PUNCH_STUN).toBe(3);
    m.carry(m.bob);
    punch(m, m.cy);
    punch(m, m.cy);
    expect(m.state(m.bob).stun).toBe(0);
    expect(m.flag(1 - 0).state === FLAG.CARRIED || m.flag(0).state === FLAG.CARRIED).toBe(true);
    m.cut(m.cy, PUNCH.strike + 1, 0);
    expect(m.state(m.bob)).toMatchObject({ stun: REEL, zap: false });
    // Thrown east, the way Cy faces.
    expect(m.state(m.bob).vx).toBeGreaterThan(3);
    expect([m.flag(0).state, m.flag(1).state]).not.toContain(FLAG.CARRIED);
    m.ticks(SNAP_EVERY);
    expect(m.snap(m.ann).players.find(p => p.id === 1)).toMatchObject({ by: 2, zap: false });
    // The count starts again: the next two do not stun.
    Object.assign(m.state(m.bob), { x: 1.2, z: 0, vx: 0, vz: 0, stun: 0 });
    m.hold(m.cy, PUNCH.ticks, 0);
    m.ticks(SNAP_EVERY);
    punch(m, m.cy);
    punch(m, m.cy);
    expect(m.state(m.bob).stun).toBe(0);
  });

  it('forgets the punches a player took after PUNCH_MEMORY ticks without one: the third is then a first', () => {
    const m = facing();
    punch(m, m.cy);
    punch(m, m.cy);
    m.ticks(PUNCH_MEMORY + 2);
    punch(m, m.cy);
    expect(m.state(m.bob).stun).toBe(0);
    // The half points are not forgotten: three punches, one hp.
    expect(m.state(m.bob).hp).toBe(HP_MAX - 1);
    punch(m, m.cy);
    expect(m.state(m.bob).hp).toBe(HP_MAX - 2);
    expect(m.state(m.bob).stun).toBe(0);
    punch(m, m.cy);
    expect(m.state(m.bob).stun).toBe(REEL);
  });

  it('reaches an arm’s length ahead, an enemy only: not behind, not a teammate, not past 1.4 m, not through a wall of air', () => {
    const tried = (x: number, z = 0, yaw = EAST, who: 'bob' | 'ann' = 'bob') => {
      const m = match();
      m.put(m.cy, 0, 0, BARE);
      m.put(m[who], x, z);
      m.ticks(SNAP_EVERY);
      m.cut(m.cy, PUNCH.strike + 1, 0, { yaw });
      return m.state(m.cy).hits;
    };
    expect(tried(1.2)).toBe(1);
    expect(tried(PUNCH.reach + PLAYER_R - 0.05)).toBe(1);
    expect(tried(PUNCH.reach + PLAYER_R + 0.05)).toBe(0);
    expect(tried(-1.2)).toBe(0);
    expect(tried(0, 1.2)).toBe(0);
    // Ann is of his team (the first and the third to join).
    expect(tried(1.2, 0, EAST, 'ann')).toBe(0);
  });

  it('is for bare hands: with the gun FIRE charges it, with the katana it cuts, and neither punches', () => {
    const m = facing();
    Object.assign(m.state(m.cy), loaded(GUN));
    m.hold(m.cy, PUNCH.ticks, FIRE);
    expect([m.state(m.cy).swing ?? 0, m.state(m.cy).hits]).toEqual([0, 1]);
    // The hit is the press's ball.
    expect(m.state(m.cy).charge).toBeGreaterThan(0);
    const n = facing();
    Object.assign(n.state(n.cy), SWORD);
    n.send(n.cy, FIRE);
    expect(n.state(n.cy)).toMatchObject({ wield: true, swing: CUTS[CUT.SLASH].ticks });
    // Hanging from a ledge, the hands are busy.
    const h = facing();
    Object.assign(h.state(h.cy), { mode: MODE.HANG, ground: false });
    h.send(h.cy, FIRE);
    expect(h.state(h.cy).swing ?? 0).toBe(0);
    // Down, nobody punches.
    const d = facing();
    Object.assign(d.state(d.cy), { down: 60, hp: 0 });
    d.send(d.cy, FIRE);
    expect(d.state(d.cy).swing ?? 0).toBe(0);
  });
});

describe('the fists’ blows (the user, 2026-11-13: a combo, a running punch; the ninja has none, ninja/arsenal.test.ts)', () => {
  const BARE = { ammo: -1 };
  const facing = (role?: number) => {
    const m = match();
    if (role !== undefined) {
      m.room.receive(m.cy, JSON.stringify({ t: 'body', body: 0, role }));
    }
    m.put(m.cy, 0, 0, BARE);
    m.put(m.bob, 1.2);
    m.ticks(SNAP_EVERY);
    return m;
  };
  /** Bob back where he stood, his stumble over. */
  const still = (m: ReturnType<typeof match>) =>
    Object.assign(m.state(m.bob), { x: 1.2, z: 0, vx: 0, vz: 0, stun: 0 });
  /** Steps until the player's swing is past its strike: one with FIRE (a press), the rest without. */
  const until = (m: ReturnType<typeof match>, past: (p: PlayerState) => boolean, keys = 0) => {
    let n = 0;
    for (; n < 64 && !past(m.state(m.cy)); n++) {
      m.hold(m.cy, 1, keys);
    }
    return n;
  };
  const struckOf = (p: PlayerState) => {
    const b = PUNCHES[p.cut ?? 0];
    return b.ticks - (p.swing ?? 0) > b.strike;
  };

  it('chains a jab, a cross and a hook on fresh presses after each strike, and the hook ends the chain', () => {
    const m = facing();
    m.send(m.cy, FIRE);
    expect(m.state(m.cy)).toMatchObject({ cut: BLOW.JAB, swing: PUNCH.ticks });
    // A press before the strike chains nothing.
    m.hold(m.cy, 2, 0);
    m.send(m.cy, FIRE);
    expect(m.state(m.cy).cut).toBe(BLOW.JAB);
    until(m, struckOf);
    m.send(m.cy, FIRE);
    expect(m.state(m.cy)).toMatchObject({ cut: BLOW.CROSS, swing: PUNCHES[BLOW.CROSS].ticks });
    until(m, struckOf);
    m.send(m.cy, FIRE);
    expect(m.state(m.cy)).toMatchObject({ cut: BLOW.HOOK, swing: PUNCHES[BLOW.HOOK].ticks });
    expect(m.state(m.cy).hits).toBe(2);
    until(m, struckOf);
    expect(m.state(m.cy).hits).toBe(3);
    // After the hook a press waits for its end, and starts over with a jab.
    m.send(m.cy, FIRE);
    expect(m.state(m.cy).cut).toBe(BLOW.HOOK);
    until(m, p => !p.swing);
    m.send(m.cy, FIRE);
    expect(m.state(m.cy).cut).toBe(BLOW.JAB);
  });

  it('does not chain on FIRE held: held, the fists throw jab after jab', () => {
    const m = facing();
    const cuts = new Set<number>();
    for (let k = 0; k < 4 * PUNCH.ticks; k++) {
      m.hold(m.cy, 1, FIRE);
      cuts.add(m.state(m.cy).cut ?? 0);
    }
    expect([...cuts]).toEqual([BLOW.JAB]);
    expect(m.state(m.cy).hits).toBe(4);
  });

  it('hooks for a whole point and throws harder than a tackle, the flag dropped', () => {
    const m = facing();
    m.carry(m.bob);
    m.send(m.cy, FIRE);
    // The jab and the cross miss: Bob steps out of reach and back in for the hook.
    m.state(m.bob).x = 5;
    until(m, struckOf);
    m.send(m.cy, FIRE);
    until(m, struckOf);
    expect(m.state(m.cy).hits).toBe(0);
    m.send(m.cy, FIRE);
    still(m);
    m.ticks(SNAP_EVERY);
    until(m, struckOf);
    expect(m.state(m.cy).hits).toBe(1);
    expect(m.state(m.bob)).toMatchObject({ hp: HP_MAX - 1, stun: REEL, zap: false });
    expect(m.state(m.bob).vx).toBeGreaterThan(STUMBLE_KNOCK * 1.2);
    expect([m.flag(0).state, m.flag(1).state]).not.toContain(FLAG.CARRIED);
  });

  it('lunges on a sprint: a long straight that reaches 2.2 m, a whole point, a throw and the flag', () => {
    const tried = (x: number, keys: number) => {
      const m = match();
      m.put(m.cy, -10, 0, BARE);
      m.put(m.bob, 50);
      m.ticks(SNAP_EVERY);
      // Up to speed toward the east, then Bob put x m ahead.
      m.hold(m.cy, 60, FORWARD | keys);
      const at = m.state(m.cy).x;
      Object.assign(m.state(m.bob), { x: at + x, vx: 0 });
      m.carry(m.bob);
      m.ticks(SNAP_EVERY);
      m.send(m.cy, FORWARD | keys | FIRE);
      const cut = m.state(m.cy).cut;
      // Bob kept in front, the distance the same, until the strike.
      for (let k = 0; k < 10; k++) {
        Object.assign(m.state(m.bob), { x: m.state(m.cy).x + x, vx: 0, z: 0 });
        m.ticks(SNAP_EVERY);
        m.hold(m.cy, 1, FORWARD | keys);
      }
      return { cut, hits: m.state(m.cy).hits, bob: m.state(m.bob), flag: m.flag(0).state };
    };
    const run = tried(2, SPRINT);
    expect(run).toMatchObject({ cut: BLOW.LUNGE, hits: 1 });
    expect(run.bob).toMatchObject({ hp: HP_MAX - 1, stun: REEL });
    expect(run.flag).not.toBe(FLAG.CARRIED);
    // A run is no sprint: a jab, which does not reach so far.
    expect(tried(2, 0)).toMatchObject({ cut: BLOW.JAB, hits: 0 });
    expect(PUNCHES[BLOW.LUNGE].reach).toBeGreaterThan(PUNCH.reach + 0.5);
  });
});
