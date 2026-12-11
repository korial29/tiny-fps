import { describe, expect, it } from 'vitest';
import { SNAP_EVERY } from '../../shared/constants/core';
import type { Snapshot } from '../../shared/types';
import { STEP, snapPlayer, snapshot, world } from '../../../test/predict';
import { createPredictor } from './predict';

/** Player 1 runs along x at SPEED m/s; the frames come every FRAME ms. */
const SPEED = 6;
const FRAME = 1000 / 60;

/**
 * The host's snapshots of a run at constant speed and the (local) times they arrive at, in order:
 * a 40 ms trip ±30 ms of jitter, and a stall (a TCP resend, a host tick burst): nothing sent from
 * 3000 to 3150 ms (host time) arrives before 3070 ms, then the held ones come in a burst. Longer, it
 * would outlast INTERP_DELAY and freeze the others on any timeline.
 */
const jittered = (until: number) => {
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const out: { s: Snapshot; at: number }[] = [];
  let last = 0;
  for (let tick = 0; tick * STEP < until; tick += SNAP_EVERY) {
    const host = tick * STEP;
    let at = host + 40 + (random() * 2 - 1) * 30;
    if (host >= 3000 && host < 3150) {
      at = Math.max(at, 3070);
    }
    // One stream, in order (TCP, BroadcastChannel).
    last = Math.max(last, at);
    out.push({ s: snapshot(tick, snapPlayer(1, { x: (SPEED * host) / 1000 })), at: last });
  }
  return out;
};

/** The drawn x of player 1 and the view tick, each frame from `from` to `until` ms. */
const drawn = (from: number, until: number) => {
  const pred = createPredictor(world);
  pred.you(0);
  const feed = jittered(until + 200);
  const out: { x: number; view: number }[] = [];
  for (let now = 0; now < until; now += FRAME) {
    while (feed.length && feed[0].at <= now) {
      const { s, at } = feed.shift()!;
      pred.snapshot(s, at);
    }
    const p = pred.others(now).find(q => q.id === 1);
    if (now >= from && p) {
      out.push({ x: p.x, view: pred.viewTick(now)! });
    }
  }
  return out;
};

describe('the others, on the host clock', () => {
  it('run at an even speed through jittered and bunched snapshots', () => {
    // After a second to find the clock's floor.
    const frames = drawn(1000, 5000);
    const want = (SPEED * FRAME) / 1000;
    const steps = frames.slice(1).map((f, k) => f.x - frames[k].x);
    const worst = Math.max(...steps.map(d => Math.abs(d - want)));
    // On the arrival times (before 2026-12-11) the worst frame was off by 2.2 times a frame's
    // step (three in one frame after a near freeze); on the host clock by 0.24 (the clock taking
    // a less-delayed packet's floor).
    expect(worst).toBeLessThan(want * 0.35);
    const mean = steps.reduce((a, b) => a + b, 0) / steps.length;
    expect(mean).toBeCloseTo(want, 2);
  });

  it('sends a view tick that never goes back', () => {
    const frames = drawn(500, 5000);
    for (let k = 1; k < frames.length; k++) {
      expect(frames[k].view).toBeGreaterThanOrEqual(frames[k - 1].view);
    }
  });
});
