import { describe, expect, it } from 'vitest';
import { Room } from '../../src/shared/room';
import { blocked, coverFor } from './cover';
import { COVER_GAP, COVER_R, EYE_UP, LOW_UP, STAND_UP } from './data';

const world = new Room({ map: 'highline' }).world;
/** An enemy north (-z) of red's spawn roof's east air-conditioning unit (42 to 45 by 222 to 225, 1.4 m). */
const THREAT: [number, number, number] = [43.5, 26, 200];
const eye: [number, number, number] = [THREAT[0], THREAT[1] + EYE_UP, THREAT[2]];

describe('cover', () => {
  it('puts each fighter behind the unit, out of the threat’s sight, crouched, apart from his mates', () => {
    const takers = [0, 1, 2].map(k => ({
      id: k,
      at: [40 + k, 26, 230] as [number, number, number],
    }));
    const { spots, low } = coverFor(world, takers, THREAT);
    expect(spots.size).toBe(3);
    const all = [...spots.values()];
    for (const [id, s] of spots) {
      // On the far side of the unit, on the roof's floor, within reach.
      expect(s[2]).toBeGreaterThan(225);
      expect(Math.abs(s[1] - 26)).toBeLessThan(0.6);
      expect(Math.hypot(s[0] - takers[id].at[0], s[2] - takers[id].at[2])).toBeLessThanOrEqual(
        COVER_R,
      );
      // A 1.4 m unit hides a man crouched, not standing.
      expect(low.has(id)).toBe(true);
      expect(blocked(world, eye, [s[0], s[1] + LOW_UP, s[2]])).toBe(true);
      expect(blocked(world, eye, [s[0], s[1] + STAND_UP, s[2]])).toBe(false);
    }
    for (let i = 0; i < all.length; i++) {
      for (let j = i + 1; j < all.length; j++) {
        expect(Math.hypot(all[i][0] - all[j][0], all[i][2] - all[j][2])).toBeGreaterThanOrEqual(
          COVER_GAP,
        );
      }
    }
  });

  it('finds none where no obstacle stands within reach: he stays put', () => {
    // The west end of the roof by the spawns, the nearest unit (19 to 22) over 10 m off.
    const { spots } = coverFor(world, [{ id: 5, at: [14, 26, 238] }], [14, 26, 200]);
    expect(spots.size).toBe(0);
  });

  it('sees the line meet a brush, and a clear one not', () => {
    expect(blocked(world, eye, [43.5, 26.7, 226])).toBe(true);
    expect(blocked(world, eye, [43.5, 27.6, 215])).toBe(false);
  });
});
