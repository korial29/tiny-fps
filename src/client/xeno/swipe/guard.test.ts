import { describe, expect, it } from 'vitest';
import { EYE, TICK_HZ } from '../../../shared/constants/core';
import { BLOW, PUNCHES } from '../../../shared/constants/health';
import { STILL } from '../../../shared/physics';
import type { PlayerState } from '../../../shared/types';
import { createBody } from '../../body/create';
import { BEND_1_CURL, BEND_2_CURL, BEND_3_CURL } from '../../body/data/fingers';
import * as glove from '../../body/glove';
import { STRIDE } from '../../mesh';
import { JOINT as J, turn } from '../../rig';
import { GESTURES, GESTURE_CELL, GESTURE_PACE, GESTURE_WAVE } from './data';
import { gestureOf, guardHand } from './guard';

// The guard at rest (the user, 2026-12-22: "les doigts ont des petits mouvements saccadés au
// repos ?"): each finger smooth and on its own, and a larger gesture of one hand now and then.
const DT = 1 / TICK_HZ;
/** Radians a claw's last bone turns a unit of its curl. */
const REACH = BEND_1_CURL + BEND_2_CURL + BEND_3_CURL;
const beast = (): PlayerState => ({
  id: 1,
  x: 0,
  y: 0,
  z: 0,
  vy: 0,
  yaw: 0,
  pitch: 0,
  ground: true,
  ...STILL,
});
/** Each digit's curl on side `sd` over `n` frames from `t0`. */
const curls = (sd: number, calm: number, n: number, t0 = 0) =>
  Array.from({ length: n }, (_, i) => {
    const o = guardHand(
      t0 + i * DT,
      sd,
      calm,
      Array.from({ length: 8 }, () => 0),
    );
    return [3, 4, 5, 6, 7].map(d => o[2] + o[d]);
  });
const worst = (v: number[]) =>
  Math.max(...v.slice(2).map((x, i) => Math.abs(x - 2 * v[i + 1] + v[i]))) / DT ** 2;

describe('the xeno’s guard at rest', () => {
  it('moves each finger smoothly: no jump in its speed', () => {
    for (const sd of [1, -1]) {
      const [calm, all] = [0, 1].map(k => curls(sd, k, 60 * 60));
      for (let d = 0; d < 5; d++) {
        // In steps of an eighth (body/grip-steps.ts), as drawn before: 2 812 rad/s² at the worst;
        // its curl unstepped, 9.5.
        expect(worst(calm.map(c => c[d])) * REACH).toBeLessThan(9.5 / 3);
        expect(worst(all.map(c => c[d])) * REACH).toBeLessThan(2812 / 30);
        // Alive, each on its own.
        const own = calm.map(c => c[d]);
        expect(Math.max(...own) - Math.min(...own)).toBeGreaterThan(0.01);
      }
      for (const c of all.flat()) {
        // Within what the claws are built for (body/claws.ts): never held at an end.
        expect(c).toBeGreaterThan(0);
        expect(c).toBeLessThan(0.6);
      }
    }
  });

  it('gestures with one hand at a time, 4 to 8 s apart, of every kind, calm between', () => {
    const seen = new Set<string>();
    let last = -Infinity;
    let kind = -1;
    for (let n = 0; n < 200; n++) {
      const [hand, k, from, , pace] = gestureOf(n, [0, 0, 0, 0, 0]);
      const { at } = GESTURES[k];
      const end = from + at[at.length - 1] * pace + Math.max(...GESTURE_WAVE) * pace;
      expect(pace).toBeLessThanOrEqual(GESTURE_PACE[0] + GESTURE_PACE[1]);
      // Over in its own cell: the next hand's never starts under it.
      expect(end).toBeLessThan((n + 1) * GESTURE_CELL);
      if (n) {
        expect(from - last).toBeGreaterThan(4);
        expect(from - last).toBeLessThan(8);
        expect(k).not.toBe(kind);
      }
      // The other hand keeps to its breath through it, this one does not.
      const mid = from + at[1] * pace;
      const moved = [1, -1].map(sd => {
        const [a, b] = [0, 1].map(w => curls(sd, w, 1, mid)[0]);
        return Math.max(...a.map((x, i) => Math.abs(x - b[i])));
      });
      expect(moved[hand]).toBeGreaterThan(0.02);
      expect(moved[1 - hand]).toBe(0);
      [last, kind] = [from, k];
      seen.add(`${hand} ${k}`);
    }
    expect(seen.size).toBe(2 * GESTURES.length);
  });

  it('gives a gesture up to a swipe started in its middle without a pop, the strike the same', () => {
    /** The striking claw tips of a right swipe started at `start` s; in a gesture or not. */
    const play = (start: number) => {
      const body = createBody();
      body.wear(0, undefined, false, true);
      const p = beast();
      const { ticks } = PUNCHES[BLOW.CLAW_R];
      p.cut = BLOW.CLAW_R;
      const first = Math.round(start / DT);
      const tips: number[][][] = [];
      for (let i = 0; i < first + ticks + 30; i++) {
        p.swing = i >= first ? Math.max(ticks - (i - first), 0) : 0;
        body.update(p, DT);
        if (i >= first - 2) {
          const s = body.pose([0, EYE, 0], 0, 0)!;
          tips.push(
            [J.HAND_L, J.HAND_R].map(j => {
              const f = turn(s.rot[j], [0, -0.18, 0]);
              return s.pos[j].map((x, k) => x + f[k]);
            }),
          );
        }
      }
      return tips;
    };
    const step = (t: number[][][], h: number) =>
      t.slice(1).map((x, i) => Math.hypot(...x[h].map((v, k) => v - t[i][h][k])));
    for (const hand of [0, 1]) {
      // The middle of the hand's first wrist roll, its widest; and a calm moment.
      let n = 0;
      while (gestureOf(n, [0, 0, 0, 0, 0])[0] != hand || gestureOf(n, [0, 0, 0, 0, 0])[1] != 1) {
        n++;
      }
      const [, , from] = gestureOf(n, [0, 0, 0, 0, 0]);
      const amid = play(from + 1);
      const calm = play(n * GESTURE_CELL + 5.8);
      // The other hand yields over some 12 frames: under 1 cm a frame more than from the calm.
      expect(Math.max(...step(amid, 0))).toBeLessThan(Math.max(...step(calm, 0)) + 0.01);
      // The striking one goes no faster than a swipe from the calm guard, give or take.
      expect(Math.max(...step(amid, 1))).toBeLessThan(1.25 * Math.max(...step(calm, 1)));
      // At the impact, both strikes the same but for the guard's own drift.
      const at = 2 + PUNCHES[BLOW.CLAW_R].strike;
      expect(Math.hypot(...amid[at][1].map((x, k) => x - calm[at][1][k]))).toBeLessThan(0.025);
      for (const t of amid) {
        // Facing -z, its right is +x: on its own side all through, clear of the other hand.
        expect(t[1][0]).toBeGreaterThan(0.02);
        expect(Math.hypot(...t[1].map((x, k) => x - t[0][k]))).toBeGreaterThan(0.08);
      }
    }
  }, 30_000);

  it('draws its hands smoothly too, and builds none in play', () => {
    const body = createBody();
    body.wear(0, undefined, false, true);
    const p = beast();
    const frame = () => {
      const out: number[] = [];
      body.update(p, DT);
      body.draw(out, [0, EYE, 0], 0, 0, 0, [1, 0, 0]);
      return out;
    };
    let [a, b] = [frame(), frame()];
    const before = glove.shaped;
    for (let i = 0; i < 120; i++) {
      const c = frame();
      let jerk = 0;
      for (let v = 0; v < c.length; v += STRIDE) {
        for (let k = 0; k < 3; k++) {
          jerk = Math.max(jerk, Math.abs(c[v + k] - 2 * b[v + k] + a[v + k]));
        }
      }
      // A step of the grip threw a claw's tip 2 cm in a frame.
      expect(jerk).toBeLessThan(0.0005);
      [a, b] = [b, c];
    }
    expect(glove.shaped).toBe(before);
  }, 30_000);
});
