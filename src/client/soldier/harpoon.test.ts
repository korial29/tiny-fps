// The Hunter's left arm on the harpoon does not tremble nor jump as he moves (issue #797), as
// another player sees him and in his own view, at a steady and at a varying time step.
import { beforeAll, describe, expect, it } from 'vitest';
import { RUN_SPEED } from '../../shared/constants/core';
import { SPRINT_SPEED } from '../../shared/constants/movement';
import { KEY } from '../../shared/types';
import { loadClasses } from '../classes/kit';
import { STEADY, UNEVEN, own, range, seen, slid, worst } from './harpoon.setup';
import type { Play } from './harpoon.setup';

const { FORWARD, SPRINT, CROUCH } = KEY;
const wave = (most: number, hz: number) => (k: number) =>
  most * Math.sin((2 * Math.PI * hz * k) / 60);

const MOVES: Record<string, Play> = {
  'set off and run': { secs: 2, keys: () => FORWARD },
  run: { secs: 2, speed: RUN_SPEED, keys: () => FORWARD },
  sprint: { secs: 2, speed: SPRINT_SPEED, keys: () => FORWARD | SPRINT },
  'run to sprint': {
    secs: 4,
    speed: RUN_SPEED,
    keys: k => (k % 80 < 40 ? FORWARD : FORWARD | SPRINT),
  },
  turn: { secs: 3, keys: () => FORWARD, yaw: wave(1.5, 0.5) },
  'start and stop': { secs: 4, keys: k => (k % 60 < 30 ? FORWARD : 0) },
  'look up and down': { secs: 3, keys: () => FORWARD, pitch: wave(1.3, 0.4) },
  'look down': { secs: 3, keys: () => FORWARD, pitch: () => -0.7 },
  crouch: { secs: 3, keys: k => (k % 80 < 40 ? FORWARD : FORWARD | CROUCH) },
};
const STEPS = { steady: STEADY, varying: UNEVEN };
const STRIDES = ['set off and run', 'run', 'sprint', 'run to sprint'];
const CASES = Object.keys(MOVES).flatMap(m => Object.keys(STEPS).map(s => [m, s] as const));

beforeAll(loadClasses);

// The limits are the moves' own, measured on 2026-12-14, and a margin: in brackets, then, what they
// were at the worst of the moves before the fix.
describe('the left arm on the harpoon, as the others see it', () => {
  it.each(CASES)('keeps its course: %s, %s time step', (m, s) => {
    const f = seen(MOVES[m], STEPS[s as keyof typeof STEPS]);
    // 0.40 m/s from one frame to the next at most, setting off; 0.19 the wrist (2.7 both).
    expect(worst(f, 'elbow').jolt).toBeLessThan(0.6);
    expect(worst(f, 'wrist').jolt).toBeLessThan(0.25);
    // 5 rad/s, with his turn (18).
    expect(worst(f, 'elbow').turns).toBeLessThan(8);
    // The palm stays where it is on the harpoon: under 1 mm (5 cm).
    expect(slid(f)).toBeLessThan(0.005);
  });

  it.each(STRIDES)('keeps the wrist and the elbow quiet over the strides: %s', m => {
    const f = seen(MOVES[m], STEADY);
    // 14° of twist at the wrist between a run and a sprint, 5° in a run (30 and 22).
    expect(range(f, x => x.wrung)).toBeLessThan(18);
    // Never straight: 137° at most, in a sprint (157).
    expect(Math.max(...f.map(x => x.open))).toBeLessThan(145);
  });

  it.each(Object.keys(STEPS))('comes up to aim and back over several frames, %s time step', s => {
    for (const keys of [0, FORWARD]) {
      const play = { secs: 4, keys: () => keys, shots: [30, 120] };
      const f = seen(play, STEPS[s as keyof typeof STEPS]);
      // 4.4 m/s (21: 36 cm in one frame).
      expect(worst(f, 'elbow').speed).toBeLessThan(7);
      expect(worst(f, 'wrist').speed).toBeLessThan(7);
      // The palm goes 3 cm up it as it levels, and back (6).
      expect(slid(f)).toBeLessThan(0.04);
    }
  });
});

describe('the left arm on the harpoon, in his own view', () => {
  it.each(CASES)('keeps its course: %s, %s time step', (m, s) => {
    const f = own(MOVES[m], STEPS[s as keyof typeof STEPS]);
    const walks = !['look up and down', 'look down', 'crouch'].includes(m);
    // The elbow, walking: 0.2 m/s (1.0, at each stride, as the arm bent from straight).
    expect(worst(f, 'elbow').jolt).toBeLessThan(walks ? 0.3 : 0.9);
    expect(worst(f, 'wrist').jolt).toBeLessThan(0.8);
    // The forearm never turns over: 5 rad/s (over 180, half a turn in a frame, looking down).
    expect(worst(f, 'elbow').turns).toBeLessThan(10);
    // The wrist where it is on the harpoon.
    expect(slid(f)).toBeLessThan(0.01);
  });

  it.each(STRIDES)('carries the arm with the harpoon over the strides: %s', m => {
    const f = own(MOVES[m], STEADY);
    // The elbow keeps its bend, under 1° (21: it went straight and bent again at each stride).
    expect(range(f, x => x.open)).toBeLessThan(5);
    // It goes across no more than 3 cm, with the hand's 3.6 in a sprint (5.8; in a run 1.5, from 4.6).
    expect(range(f, x => x.elbow[0])).toBeLessThan(0.04);
  });
});
