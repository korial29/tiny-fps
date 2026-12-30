import { beforeAll, describe, expect, it } from 'vitest';
import { TICK_HZ } from '../../../shared/constants/core';
import { STILL } from '../../../shared/physics';
import { MODE } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import { createBody } from '../../body/create';
import { loadClasses } from '../../classes/kit';
import { JOINT as J } from '../../rig';
import { lope } from './lope';

// The guard yields to the bare hands' swing on the run (the user, 2026-12-30: "ne pas garder les mains
// à l'écran quand il court, faire comme pour le marine avec ses poings").
const DT = 1 / TICK_HZ;
const EYE_AT = 1.6;
const beast = (o: Partial<PlayerState> = {}): PlayerState => ({
  ...{ id: 1, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true },
  ...STILL,
  ...o,
});
beforeAll(loadClasses);

/** Its own body, moved on by a frame at `v` m/s ahead: where its hands are in the view (x right, y up, -z ahead). */
const eyes = (xeno = true) => {
  const body = createBody();
  body.wear(0, undefined, false, xeno);
  let z = 0;
  return (v: number, o: Partial<PlayerState> = {}) => {
    z -= v * DT;
    body.update(beast({ z, vz: -v, ...o }), DT);
    const q = body.pose([0, EYE_AT, z], 0, 0)!;
    return [J.HAND_L, J.HAND_R].map(j => {
      const [x, y, d] = q.pos[j];
      return [x, y - EYE_AT, d - z];
    });
  };
};
const gap = (a: number[], b: number[]) => Math.hypot(...a.map((x, i) => x - b[i]));
/** Metres under the eye a hand passes the view's lower edge at, at `ahead` metres (a 75° view). */
const shown = ([, y, d]: number[]) => d < -0.1 && y > d * Math.tan((75 / 2) * (Math.PI / 180));

describe('the xeno’s own hands on the run', () => {
  it('keep the guard whole at a stand, and a jump from it', () => {
    const l = { to: 0, pace: 0, w: [0, 0] as [number, number] };
    for (let i = 0; i < 120; i++) {
      lope(l, beast(), DT);
    }
    expect(l.w).toEqual([0, 0]);
    lope(l, beast({ mode: MODE.AIR, ground: false, vz: -7 }), DT);
    expect(l.w).toEqual([0, 0]);
    const at = eyes();
    for (let i = 0; i < 120; i++) {
      expect(at(0).every(shown)).toBe(true);
    }
  });

  it('swing on a run: each in the view then out of it, one after the other', () => {
    const at = eyes();
    for (let i = 0; i < 90; i++) {
      at(7);
    }
    const seen = Array.from({ length: 120 }, () => at(7).map(shown));
    for (const s of [0, 1]) {
      const share = seen.filter(f => f[s]).length / seen.length;
      expect(share).toBeGreaterThan(0.1);
      expect(share).toBeLessThan(0.7);
    }
    expect(seen.filter(f => f[0] && f[1]).length / seen.length).toBeLessThan(0.15);
  });

  it('swing as the marine’s bare fists do, a full run on', () => {
    const [its, his] = [eyes(), eyes(false)];
    let far = 0;
    for (let i = 0; i < 240; i++) {
      const [a, b] = [its(7), his(7)];
      far = i < 120 ? 0 : Math.max(far, ...a.map((h, s) => gap(h, b[s])));
    }
    expect(far).toBeLessThan(0.04);
  });

  it('go from one to the other and back with no pop, and end in the guard', () => {
    const at = eyes();
    const steps: number[] = [];
    let was = at(0);
    for (let i = 0; i < 420; i++) {
      const now = at(i > 60 && i < 240 ? 7 : 0);
      steps.push(Math.max(...now.map((h, s) => gap(h, was[s]))));
      was = now;
    }
    // Never faster than the steady swing itself.
    const swing = Math.max(...steps.slice(140, 240));
    expect(Math.max(...steps.slice(20, 140))).toBeLessThan(1.15 * swing);
    expect(Math.max(...steps.slice(240))).toBeLessThan(1.15 * swing);
    expect(was.every(shown)).toBe(true);
  });

  it('bring no guard back up in a jump from the run', () => {
    const l = { to: 0, pace: 0, w: [0, 0] as [number, number] };
    for (let i = 0; i < 120; i++) {
      lope(l, beast({ vz: -7 }), DT);
    }
    for (let i = 0; i < 60; i++) {
      lope(l, beast({ mode: MODE.AIR, ground: false, vz: -1 }), DT);
    }
    expect(Math.min(...l.w)).toBeGreaterThan(0.98);
  });
});
