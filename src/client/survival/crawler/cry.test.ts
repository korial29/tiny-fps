import { afterEach, describe, expect, it, vi } from 'vitest';
import { TICK_HZ } from '../../../shared/constants/core';
import { ROLE } from '../../../shared/kit';
import { ROOFTOPS } from '../../../shared/map';
import { Room } from '../../../shared/room';
import type { Player } from '../../../shared/room/shared';
import { HUMANS, WAVE_BREAK, XENOS } from '../../../shared/survival';
import { CRAWLER_HP, KIND, LATCH_HP } from '../../../shared/survival/crawler/data';
import { MODE } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import { ray } from '../../../shared/world';
import { player } from '../../combat/testing';
import { CRY_PITCH } from '../../sfx/cry/data';
import { SOUND } from '../../sfx/sounds';
import { createLeapCries, leapt, pitchOf } from './cry';
import { setKin } from './kin';

afterEach(() => setKin([]));

/** A survival room with one man of `hp` and one crawler 3 m off him, the rest of the wave down. */
const arena = (hp: number) => {
  const r = new Room({ mode: 'survival', bots: 0, botSkill: 2 }, ROOFTOPS);
  const c = { send: () => undefined };
  r.connect(c);
  r.receive(c, JSON.stringify({ t: 'join', name: 'p', role: ROLE.NINJA, tone: 2 }));
  for (let k = 0; k < WAVE_BREAK * TICK_HZ; k++) {
    r.tick();
  }
  const man = r.players().find(p => p.info.team === HUMANS) as Player;
  const [bug, ...rest] = r.players().filter(p => p.info.team === XENOS);
  rest.forEach(p => r.harm(p, Infinity));
  bug.info.kind = KIND.CRAWLER;
  const { x, y, z } = man.state;
  const [dx, dz] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ].find(
    ([a, b]) =>
      ray(r.world, [x, y + 0.5, z], [a, 0, b], 3.5) >= 3.5 &&
      ray(r.world, [x + a * 3, y + 0.5, z + b * 3], [0, -1, 0], 1) < 1,
  )!;
  Object.assign(man.state, { hp });
  Object.assign(bug.state, {
    ...{ x: x + dx * 3, y, z: z + dz * 3, vx: 0, vy: 0, vz: 0 },
    ...{ mode: MODE.GROUND, stun: 0, hp: CRAWLER_HP },
  });
  setKin(r.players().map(p => p.info));
  return { r, man, bug };
};

/**
 * Runs the room `ticks` on, the others given to the cries as each snapshot (one tick in two) has
 * them: the leaps the host counted, and the cries played.
 */
const watch = ({ r, man, bug }: ReturnType<typeof arena>, ticks: number) => {
  const play = vi.fn();
  const cries = createLeapCries({ play }, () => 0.5);
  const show = () =>
    cries(
      r
        .players()
        .filter(p => p !== man)
        .map(p => ({ ...p.state })),
    );
  let leaps = 0;
  let flying = false;
  show();
  for (let k = 1; k <= ticks; k++) {
    r.tick();
    const now = !!bug.leap && bug.leap.prey >= 0;
    leaps += +(now && !flying);
    flying = now;
    if (k % 2 === 0) {
      show();
    }
  }
  return { leaps, play, show };
};

describe('a crawler’s leap cry', () => {
  it('is heard once a leap where it takes off, not on its hops back, over many leaps', () => {
    const a = arena(8);
    const { leaps, play } = watch(a, 5 * TICK_HZ);
    expect(leaps).toBeGreaterThanOrEqual(2);
    expect(play).toHaveBeenCalledTimes(leaps);
    const [id, at, db, rate] = play.mock.calls[0];
    expect([id, db, rate]).toEqual([SOUND.CRAWLER_LEAP, 0, pitchOf(a.bug.info.id, 0.5)]);
    expect(Math.hypot(at[0] - a.man.state.x, at[2] - a.man.state.z)).toBeLessThan(5);
  });

  it('is not heard again as it latches, nor from a latched crawler', () => {
    const a = arena(LATCH_HP);
    const { leaps, play, show } = watch(a, TICK_HZ);
    expect(a.bug.state.lock).toBeGreaterThan(0);
    expect(leaps).toBe(1);
    expect(play).toHaveBeenCalledTimes(1);
    for (let k = 0; k < TICK_HZ / 2; k++) {
      a.r.tick();
      show();
    }
    expect(a.bug.state.lock).toBeGreaterThan(0);
    expect(play).toHaveBeenCalledTimes(1);
  });

  it('is a take-off only: no miss, hop, blow, shock nor latch', () => {
    const was = player({ mode: MODE.GROUND, stun: 0, hits: 3, vy: 0 });
    const up: PlayerState = { ...was, mode: MODE.AIR, stun: 30, vy: 4 };
    expect(leapt(was, up)).toBe(true);
    // Down from a ledge at a face under it.
    expect(leapt(was, { ...up, vy: -3 })).toBe(true);
    expect(leapt(up, { ...up, stun: 28 })).toBe(false);
    expect(leapt({ ...up, stun: 5 }, { ...up, hits: 4, vy: 3 })).toBe(false);
    expect(leapt({ ...up, stun: 2 }, { ...up, stun: 60, vy: 0 })).toBe(false);
    expect(leapt(was, { ...was, stun: 30 })).toBe(false);
    expect(leapt(was, { ...up, zap: true })).toBe(false);
    expect(leapt(was, { ...up, lock: 100 })).toBe(false);
  });

  it('is no xenomorph’s nor a zombie’s, and none for one first seen in the air', () => {
    const play = vi.fn();
    const cries = createLeapCries({ play });
    const was = player({ id: 1, mode: MODE.GROUND });
    const up = { ...was, mode: MODE.AIR, stun: 30, vy: 4 };
    for (const kind of [undefined, KIND.ZOMBIE]) {
      setKin([{ id: 1, kind }] as never);
      cries([was]);
      cries([up]);
    }
    setKin([{ id: 1, kind: KIND.CRAWLER }] as never);
    cries([up]);
    expect(play).not.toHaveBeenCalled();
  });

  it('is each crawler’s own pitch, a little off from leap to leap', () => {
    const ids = [1, 2, 3, 4, 5, 6];
    const pitches = ids.map(id => pitchOf(id, 0.5));
    expect(new Set(pitches.map(p => p.toFixed(2))).size).toBe(ids.length);
    const [low, high, off] = CRY_PITCH;
    expect(Math.min(...pitches)).toBeGreaterThanOrEqual(low);
    expect(Math.max(...pitches)).toBeLessThanOrEqual(high);
    expect(pitchOf(1, 1) / pitchOf(1, 0.5)).toBeCloseTo(1 + off);
  });
});
