import { beforeAll, describe, expect, it } from 'vitest';
import { BLOW, CLAW_HEAVY, PUNCHES } from '../../../shared/constants/health';
import { TICK_HZ } from '../../../shared/constants/core';
import { load, replay } from '../../pose/report/run';
import { JOINT as J } from '../../rig';
import type { Vec3 } from '../../mesh';
import { XENO, at, pit } from '../../../../test/xeno';
import { step } from '../../../shared/gun';
import { KEY } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import { HOOKED } from '../data/tail';
import { lashOf } from '../tail';
import { createSwiping, swipeOn } from './swipe';
import { rakeAt } from './view';
import { RAKE_BACK, RAKE_RISE, RAKE_STRIKE } from './data';

describe('the xeno swipes as a predator, not a boxer', () => {
  beforeAll(load);

  it('raises the striking hand over its head, then slashes it low across past the midline', () => {
    // The claw move: the left swipe, then the right; the right one read here (facing -z, its
    // right is +x).
    const seen: { t: number; hand: Vec3; head: Vec3; shoulder: Vec3; mid: number }[] = [];
    replay({ role: 'xeno', move: 'claw', frames: 80 }, ({ r, s }) => {
      if (r.swipe && r.swipe.side == 1 && r.swipe.t < 0.3) {
        seen.push({
          t: r.swipe.t,
          hand: s.pos[J.HAND_R],
          head: s.pos[J.HEAD],
          shoulder: s.pos[J.ARM_R],
          mid: s.pos[J.PELVIS][0],
        });
      }
    });
    const at = (t: number) =>
      seen.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a));
    const up = at(0.055);
    expect(up.hand[1]).toBeGreaterThan(up.head[1]);
    expect(up.hand[0]).toBeGreaterThan(up.mid);
    const past = at(0.13);
    expect(past.hand[1]).toBeLessThan(past.shoulder[1]);
    expect(past.hand[0]).toBeLessThan(past.mid);
  });

  it('drives the own view’s striking hand ahead and in, short of the midline (the user, 2026-12-22: the hands crossed)', () => {
    const h: Vec3 = [0.24, -0.66, 0.1];
    for (const sd of [1, -1]) {
      for (let t = 0; t <= RAKE_BACK; t += 1 / 240) {
        // On its own side all through: the other hand's corner never in its path.
        expect(rakeAt(t, h, [0, 0, 0], sd, 3.7)[0]).toBeGreaterThanOrEqual(0.02);
      }
      // Drawn back first, then reaching ahead at the impact, near the crosshair on its side.
      const w = rakeAt(RAKE_RISE, h, [0, 0, 0], sd);
      const v = rakeAt(RAKE_STRIKE, h, [0, 0, 0], sd);
      expect(v[2]).toBeGreaterThan(w[2] + 0.1);
      expect(v[0] / v[2]).toBeGreaterThan(0.05);
      expect(v[0] / v[2]).toBeLessThan(0.4);
      expect(Math.abs(v[1] / v[2])).toBeLessThan(0.15);
    }
    // The two swipes are not mirrored copies.
    expect(rakeAt(0.12, h, [0, 0, 0], 1)).not.toEqual(rakeAt(0.12, h, [0, 0, 0], -1));
    // Back at the hang at the end, and the hang itself out of one.
    expect(rakeAt(1, h, [0, 0, 0])).toEqual(h);
  });

  it('lingers at the impact in slow motion, under a fifth of its peak speed (the user, 2026-12-22)', () => {
    // The host's strike, read and not moved: the slow motion is drawn only.
    expect(RAKE_STRIKE).toBe(PUNCHES[BLOW.CLAW_R].strike / TICK_HZ);
    const h: Vec3 = [0.23, -0.13, 0.33];
    const dt = 1 / 600;
    for (const sd of [1, -1]) {
      const speed = (t: number) => {
        const [a, b] = [rakeAt(t, h, [0, 0, 0], sd), rakeAt(t + dt, h, [0, 0, 0], sd)];
        return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / dt;
      };
      let peak = 0;
      for (let t = 0; t < RAKE_BACK - dt; t += dt) {
        peak = Math.max(peak, speed(t));
      }
      // From the strike's tick, 80 ms at least of it all but still.
      for (let t = RAKE_STRIKE; t < RAKE_STRIKE + 0.08; t += dt) {
        expect(speed(t)).toBeLessThan(0.2 * peak);
      }
      // Driven into it fast, and raking on after it.
      expect(speed(RAKE_RISE + 0.005)).toBeGreaterThan(0.5 * peak);
      expect(Math.max(speed(0.2), speed(0.22))).toBeGreaterThan(3 * speed(RAKE_STRIKE + 0.04));
    }
  });
});

describe('the play head through a charge (the user, 2026-12-22)', () => {
  it('waits at the top of the wind-up while held, then plays one strike, never back nor restarted', () => {
    const p = { ...at(0, 0), cut: BLOW.CLAW_R } as PlayerState;
    const s = createSwiping();
    const seen: { t: number; heavy: boolean; left: number }[] = [];
    for (let k = 0; k < 110; k++) {
      step(p, { seq: 0, keys: k < 70 ? KEY.FIRE : 0, yaw: 0, pitch: 0 }, pit, 0, true, [], XENO);
      swipeOn(s, p, 1 / TICK_HZ);
      seen.push({ t: s.t, heavy: !!p.heavy, left: p.swing! });
      expect(lashOf(p)).toBe(HOOKED);
    }
    seen.slice(1).forEach(({ t }, k) => expect(t).toBeGreaterThanOrEqual(seen[k].t));
    const { strike, hold, ticks } = PUNCHES[BLOW.CLAW_L];
    expect(seen[60].t).toBeLessThanOrEqual((hold + 1) / TICK_HZ);
    // The clip's strike on the host's, a tick ahead at most.
    const hit = seen.find(e => e.heavy && CLAW_HEAVY.ticks - e.left === CLAW_HEAVY.strike)!;
    expect(hit.t).toBeGreaterThanOrEqual(strike / TICK_HZ - 1e-9);
    expect(hit.t).toBeLessThanOrEqual((strike + 1) / TICK_HZ + 1e-9);
    expect(seen.filter(e => e.heavy).at(-1)!.t).toBeLessThanOrEqual((ticks + 1) / TICK_HZ);
  });
});
