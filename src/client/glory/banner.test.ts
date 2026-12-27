import { describe, expect, it } from 'vitest';
import { EXEC } from '../../shared/constants/health';
import type { PlayerState } from '../../shared/types';
import { KILL, LED } from './data';
import { createGlory } from './glory';

const player = (o: Partial<PlayerState>) =>
  ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, hits: 0, wield: false, ...o }) as PlayerState;
type Kill = ReturnType<typeof createGlory>;
/** Plays a kill at 60 fps, the lock let go of at `off`. */
const play = (see: (g: Kill, e: number) => void, off: number = KILL) => {
  const g = createGlory();
  for (let e = 0; e <= LED.LIES; e++) {
    const lock = e < off ? EXEC.TICKS - e : 0;
    const me = player({ id: 1, z: 0.85, lock, foe: 2, exec: lock ? EXEC.KILLER : 0 });
    g.frame(me, [player({ id: 2, lock, foe: 1, down: e < KILL ? 0 : 300 })], 1 / 60);
    see(g, e);
  }
};

describe('the banner of a kill in its killer’s eyes', () => {
  /** The tick the kill of player `id`, told on `told`, is named on. */
  const named = (id: number, told: number, off?: number) => {
    let on = -1;
    let now = 0;
    play((g, e) => {
      now = e;
      if (e === told) {
        g.after(id, () => (on = now));
      }
    }, off);
    return on;
  };

  it('waits until the follow-through is over', () => {
    expect(named(2, KILL)).toBeGreaterThanOrEqual(LED.SAY - 1);
    expect(named(2, KILL)).toBeLessThan(LED.SAY + 3);
  });

  it('keeps the kill’s mark off the crosshair as long, both shown', () => {
    const told: string[] = [];
    let at = 0;
    play((g, e) => {
      if (e === KILL) {
        g.after(undefined, () => told.push('mark'));
        g.after(2, () => told.push('banner'));
        expect(told).toEqual([]);
      }
      at ||= told.length ? e : 0;
    });
    expect(told).toEqual(['mark', 'banner']);
    expect(at).toBeGreaterThanOrEqual(LED.SAY - 1);
    // Any other hit is marked at once.
    createGlory().after(undefined, () => told.push('hit'));
    expect(told).toHaveLength(3);
  });

  it('is still his at a few frames a second, the last ticks of the lock never seen', () => {
    const g = createGlory();
    let seen = false;
    for (let e = 0; e < LED.SAY; e += 13) {
      const lock = Math.max(EXEC.TICKS - e, 0);
      const me = player({ id: 1, z: 0.85, lock, foe: 2, exec: lock ? EXEC.KILLER : 0 });
      g.frame(me, [player({ id: 2, lock, foe: 1, down: lock ? 0 : 300 })], 0.1);
      if (!lock) {
        expect(g.mine(2)).toBe(true);
        seen ||= g.led;
      }
    }
    expect(seen).toBe(true);
  });

  it('names at once a kill that this view does not show', () => {
    expect(named(3, KILL)).toBe(KILL);
    expect(named(2, 60, 50)).toBe(60);
  });
});
