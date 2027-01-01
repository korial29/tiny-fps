import { describe, expect, it, vi } from 'vitest';
import { ROLE } from '../../../shared/kit';
import { FALLEN, PIECE } from '../../../shared/revolt/data';
import { STRIDE } from '../../mesh';
import { Verts } from '../../verts';
import { arms } from '../../weapons/kit';
import { siteOf } from '../kit';
import { figureOf } from './data';
import type { LEVELS } from './data';
import { modelOf } from './model';
import { statue } from './statue';

/** How far a player's body is held off what he sees: bent arms, a blade's end, a tuft may pass it. */
const OFF = 0.3;

const built = (role?: number, as?: keyof typeof LEVELS) => {
  const out: number[] = [];
  const steps = statue(siteOf(out, [], undefined, as === 'far'), role, as);
  while (!steps.next().done) {
    // A step at a time, as the level loads.
  }
  return out;
};

describe('the statue on the insurgent city’s square', () => {
  const seen = new Map<number, string>();

  it.each([
    ['Terrans’ marine', ROLE.MARINE],
    ['Hyoko’s ninja', ROLE.NINJA],
    ['Krigare’s Hunter', ROLE.HUNTER],
  ])(
    'is the %s, where its boxes stop a body',
    (_, role) => {
      expect(figureOf(role).role).toBe(role);
      for (const as of ['near', 'far', 'shade'] as const) {
        const v = built(role, as);
        expect(v.length % (STRIDE * 3)).toBe(0);
        expect(v.findIndex(n => !Number.isFinite(n))).toBe(-1);
        let [n, off] = [0, 0];
        for (let i = 0; i < v.length; i += STRIDE) {
          const [x, y, z] = [v[i], v[i + 1], v[i + 2]];
          // Stones, splinters, ropes: under what a foot steps over.
          if (y < 0.3) {
            continue;
          }
          n++;
          off += +[...FALLEN, PIECE].every(
            ([x0, x1, y0, y1, z0, z1]) =>
              Math.max(x0 - x, x - x1, y0 - y, y - y1, z0 - z, z - z1) > OFF,
          );
        }
        // The Hunter's claws are held up over his box, the marine's rifle out of it over one's head.
        expect(off / n, `${as}: ${off} of ${n}`).toBeLessThan(0.12);
        seen.set(role, `${seen.get(role) ?? ''} ${v.length}`);
      }
    },
    60_000,
  );

  // A plain array through soldier() once, as the map loaded, and the own hands, skin and armour took 12 ms of
  // every frame (docs/PERFORMANCE.md, rule 10; 2027-01-01).
  it('is modelled into a Verts, never a plain array', () => {
    const drawn = vi.spyOn(arms, 'soldier');
    const v = modelOf(figureOf(), 1);
    expect(drawn.mock.calls.map(c => c[0] instanceof Verts)).toEqual([true]);
    expect(Array.isArray(v)).toBe(true);
    drawn.mockRestore();
  });

  it('is each faction’s own, and the Terrans’ when nobody’s', () => {
    expect(new Set(seen.values()).size).toBe(3);
    expect(figureOf().role).toBe(ROLE.MARINE);
    expect(figureOf(ROLE.XENO).role).toBe(ROLE.MARINE);
  });
});
