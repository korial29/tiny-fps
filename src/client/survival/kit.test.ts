import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KITS, ROLE } from '../../shared/kit';
import { ROOFTOPS } from '../../shared/map';
import { STILL, spawn } from '../../shared/physics';
import { KIND } from '../../shared/survival/crawler/data';
import type { PlayerState } from '../../shared/types';
import { build } from '../../shared/world';
import type { Effects } from '../play/effects';
import { createFill } from '../render/fill';
import type { Programs } from '../render/programs';
import { BARE } from '../render/scene';
import { createSession } from '../render/state';
import { setKin } from './crawler/kin';
import { AGAIN, brood, broodReady, fillBrood, landed, loadBrood, withBrood } from './kit';
import type { Brood } from './survival';

/** Survival's code as the setup filled it, taken out of `brood`: the page before its chunk is in. */
let code: Partial<Brood>;
beforeEach(() => {
  code = { ...brood };
  Object.keys(brood).forEach(k => delete brood[k as keyof Brood]);
});
afterEach(() => {
  fillBrood(code);
  setKin([]);
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('survival’s chunk', () => {
  it('fills brood, loaded once', async () => {
    expect(broodReady()).toBe(false);
    expect(loadBrood()).toBe(loadBrood());
    await loadBrood();
    expect(broodReady()).toBe(true);
    const then = vi.fn();
    withBrood(then, () => true);
    expect(then).toHaveBeenCalledTimes(1);
  });

  it('starts the match without it when its load fails, and tries again until it is in', async () => {
    vi.useFakeTimers();
    const load = vi.fn().mockRejectedValue(new Error('offline'));
    const then = vi.fn();
    withBrood(then, () => true, load);
    await vi.advanceTimersByTimeAsync(0);
    expect(then).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(AGAIN[0] * 1000);
    expect(load).toHaveBeenCalledTimes(2);
    load.mockImplementation(() => Promise.resolve(fillBrood(code)));
    await vi.advanceTimersByTimeAsync(AGAIN[1] * 4000);
    expect(load).toHaveBeenCalledTimes(3);
    expect(broodReady()).toBe(true);
    expect(then).toHaveBeenCalledTimes(1);
  });

  it('stops trying once the page plays another game', async () => {
    vi.useFakeTimers();
    const load = vi.fn().mockRejectedValue(new Error('offline'));
    withBrood(
      () => {},
      () => false,
      load,
    );
    await vi.advanceTimersByTimeAsync(AGAIN[1] * 4000);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('makes what it gives only once the chunk is in, and keeps it', () => {
    const at = landed(() => brood.createLeapCries?.({ play: () => {} }));
    expect(at()).toBeUndefined();
    fillBrood(code);
    expect(at()).toBeDefined();
    expect(at()).toBe(at());
  });
});

describe('a survival frame before its chunk is in', () => {
  const world = build(ROOFTOPS);
  const [MAN, BUG, RISER] = [1, 2, 3];

  it.each([ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER])(
    'draws the runners of class %i without a throw, then the crawlers once it lands',
    role => {
      const pen = { fillStyle: '' };
      vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen }) });
      setKin([
        { id: BUG, kind: KIND.CRAWLER },
        { id: RISER, kind: KIND.ZOMBIE, of: MAN },
      ]);
      const S = createSession();
      S.looks = new Map([
        [MAN, { role }],
        [RISER, { role }],
        [BUG, { role: ROLE.XENO }],
      ]);
      const fill = createFill(world, BARE, S, { uni: () => {} } as unknown as Programs);
      const up = { ...STILL, ...spawn(MAN, world, 0, 0, KITS[role]), ground: true } as PlayerState;
      const draw = (...crowd: PlayerState[]) => {
        fill.v.length = fill.pieces.length = 0;
        const eye: [number, number, number] = [up.x, up.y + 1.6, up.z + 2];
        const fx = {} as Effects;
        const none = undefined;
        // Positional, as render.ts calls it: no body, no flags, no vehicles, no one's own player.
        fill.run(
          eye,
          eye,
          0,
          0,
          crowd,
          new Map(),
          fx,
          none,
          none,
          none,
          [],
          none,
          none,
          0,
          1 / 60,
          none,
          new Float32Array(16),
        );
        return fill.v.length;
      };
      const bug = { ...up, id: BUG, z: up.z - 2 };
      const man = { ...up, id: MAN };
      const held = { ...man, lock: 40, foe: BUG };
      const riser = { ...up, id: RISER, rise: 100 };
      draw(man);
      const bare = fill.pieces.length;
      // The crawler is the xenomorph it plays as, and its latch and the rise are drawn all the same.
      draw(man, bug);
      expect(fill.pieces.length).toBeGreaterThan(bare);
      for (let i = 0; i < 4; i++) {
        draw(held, { ...bug, lock: 40, foe: MAN });
      }
      draw({ ...man, hp: 0, down: 200 }, riser);
      draw({ ...man, hp: 0, down: 200 }, riser);
      fillBrood(code);
      // The crawler now, its thousands of vertices of its own, not a xenomorph's pieces.
      const there = draw(man);
      const pieces = fill.pieces.length;
      expect(draw(man, bug)).toBeGreaterThan(there + 10_000);
      expect(fill.pieces.length).toBe(pieces);
      draw(held, { ...bug, lock: 40, foe: MAN });
      draw({ ...man, hp: 0, down: 200 }, riser);
    },
  );
});
