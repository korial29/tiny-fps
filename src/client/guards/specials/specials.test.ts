// The special attacks of the guards' chief on the page: his moves and what flies, by the clock run between two snapshots.
import { afterEach, describe, expect, it } from 'vitest';
import { CRESCENT, RING, SLAM, SPECIAL, WHIRL } from '../../../shared/caves/chief/data';
import { crescentAt, flown, lengthOf, ringAt } from '../../../shared/caves/chief/state';
import type { Duel } from '../../../shared/caves/chief/state';
import { ringR } from '../../../shared/boss/dread/ring';
import { STILL } from '../../../shared/physics';
import { STRIDE } from '../../mesh';
import { attackOn, specialOn } from '../attack';
import { setGuards } from '../state';
import { special, tellDuel } from './clock';
import { drawSpecials } from './draw';

const duel = (over: Partial<Duel> = {}): Duel => ({
  ...{ hp: 50, of: 100, act: 0, t: 0, low: false, rings: [], blades: [] },
  ...over,
});
afterEach(() => {
  tellDuel(undefined, 0);
  setGuards();
});

describe('the clock', () => {
  it('goes on between two snapshots and is over with the fight', () => {
    tellDuel(duel({ act: SPECIAL.SLAM, t: 10 }), 0.016);
    expect(special()).toMatchObject({ act: SPECIAL.SLAM, t: 10 });
    tellDuel(duel({ act: SPECIAL.SLAM, t: 10 }), 0.05);
    expect(special().t).toBeCloseTo(13);
    tellDuel(duel({ act: SPECIAL.WHIRL, t: 2 }), 0.016);
    expect(special().t).toBe(2);
    tellDuel(undefined, 0.016);
    expect(special().act).toBe(0);
  });
});

describe('his moves', () => {
  it('strike as each blow falls, run on without a jump, and the three warnings are not alike', () => {
    for (const low of [false, true]) {
      for (const act of [SPECIAL.SLAM, SPECIAL.CRESCENT, SPECIAL.WHIRL]) {
        let was = specialOn(act, 0, low)!.at;
        for (let t = 1; t <= lengthOf(act, low); t++) {
          const { at } = specialOn(act, t, low)!;
          expect(Math.abs(at - was)).toBeLessThan(0.1);
          was = at;
        }
        expect(was).toBeCloseTo(1);
      }
    }
    for (const [act, at] of [
      [SPECIAL.SLAM, SLAM.strike],
      [SPECIAL.CRESCENT, CRESCENT.warn],
      [SPECIAL.WHIRL, WHIRL.warn],
    ]) {
      const a = specialOn(act, at, false)!;
      expect(a.at).toBeCloseTo(a.strike);
    }
  });

  it('are the chief’s alone', () => {
    setGuards([3, 4], [4]);
    tellDuel(duel({ act: SPECIAL.CRESCENT, t: 20 }), 0);
    const p = {
      ...STILL,
      x: 0,
      y: 0,
      z: 0,
      vy: 0,
      yaw: 0,
      pitch: 0,
      ground: true,
      halberd: true,
      wield: true,
    };
    expect(attackOn(undefined, { ...p, id: 4 }, 0)?.kind).toBe('swing');
    expect(attackOn(undefined, { ...p, id: 3 }, 0)).toBeUndefined();
  });
});

describe('what flies', () => {
  const drawn = (d: Duel) => {
    tellDuel(d, 0);
    const out: number[] = [];
    drawSpecials(out as never);
    const at = (o: number) =>
      Array.from({ length: out.length / STRIDE }, (_, i) => out[i * STRIDE + o]);
    return { n: out.length / STRIDE, x: at(0), y: at(1), z: at(2) };
  };

  it('is where and as big as it hurts', () => {
    const ring = drawn(duel({ rings: [{ ...ringAt({ x: 5, y: 1, z: 5 }), t: 40 }] }));
    const far = Math.max(...ring.x.map((x, i) => Math.hypot(x - 5, ring.z[i] - 5)));
    expect(far).toBeCloseTo(ringR(40, RING) + RING.half, 2);
    expect(Math.max(...ring.y)).toBeLessThanOrEqual(1 + RING.h + 0.04);
    const blade = drawn(duel({ blades: [{ ...crescentAt({ x: 0, y: 1, z: 0 }, 0), t: 30 }] }));
    expect(Math.min(...blade.z)).toBeCloseTo(-flown(30, false), 1);
    expect(Math.max(...blade.x)).toBeCloseTo(CRESCENT.half, 2);
    expect(Math.max(...blade.y)).toBeLessThanOrEqual(1 + CRESCENT.h + 0.01);
  });

  it('is nothing without a fight, nor with neither', () => {
    expect(drawn(duel()).n).toBe(0);
  });
});
