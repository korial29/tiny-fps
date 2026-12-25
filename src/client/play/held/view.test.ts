import { describe, expect, it } from 'vitest';
import type { Stood } from '../../jarl/state';
import type { Vec3 } from '../../mesh';
import { LOOK, MOST } from './data';
import { createHeldView } from './view';

const DT = 1 / 60;
const EYE: Vec3 = [0, 2.4, 0];
const FEET = { x: 0, y: 0, z: -0.9 };
/** The Jarl ahead of him on -z, facing him (yaw pi looks down +z), his fist at his throat. */
const fist = (t: number): Stood => ({
  grip: [0.05, 2.2, -0.1],
  wrist: [0.05, 2.2, -0.2],
  elbow: [0.15, 2.1, -0.5],
  yaw: Math.PI,
  t,
});

/** `n` frames held, then `after` let go of, from the look `yaw`: each frame's eye, roll and look. */
const play = (yaw: number, n = 150, after = 60) => {
  const view = createHeldView();
  const ctl = { yaw, pitch: 0 };
  return Array.from({ length: n + after }, (_, i) => {
    const v = view.frame(i < n ? fist(i * DT) : undefined, FEET, EYE, ctl, DT, 3);
    return { ...v, yaw: ctl.yaw, pitch: ctl.pitch };
  });
};

describe('the view of the red in the Jarl’s fist', () => {
  it('leaves the eye and the look alone while nobody holds him', () => {
    const view = createHeldView();
    const ctl = { yaw: 2, pitch: 0.3 };
    expect(view.frame(undefined, undefined, EYE, ctl, DT).off.map(Math.abs)).toEqual([0, 0, 0]);
    expect(ctl).toEqual({ yaw: 2, pitch: 0.3 });
  });

  it('looks at him within half a second, whichever way he looked, never faster than a player turns', () => {
    for (const yaw of [0, 1, -2, 3.1, 6.2]) {
      const seen = play(yaw);
      const off = seen.map(f => Math.atan2(Math.sin(f.yaw), Math.cos(f.yaw)));
      expect(Math.abs(off[45]), `from ${yaw}`).toBeLessThan(LOOK.yaw + 0.1);
      seen.slice(1).forEach((f, i) => {
        expect(Math.abs(f.yaw - seen[i].yaw)).toBeLessThanOrEqual(LOOK.most * DT + 1e-9);
      });
      // Down a little: the fist and the forearm under his face.
      expect(seen[140].pitch).toBeLessThan(-0.15);
    }
  });

  it('sways a little and never jumps: no nausea', () => {
    const seen = play(0);
    const step = (a: Vec3, b: Vec3) => Math.hypot(...a.map((v, i) => v - b[i]));
    seen.slice(1).forEach((f, i) => {
      expect(step(f.off, seen[i].off)).toBeLessThan(0.045);
      expect(Math.abs(f.roll)).toBeLessThan(0.045);
      expect(Math.hypot(...f.off)).toBeLessThan(MOST);
    });
    // Alive once it hangs there, under 25 cm a second but at a squeeze.
    const hung = seen.slice(60, 150);
    expect(new Set(hung.map(f => f.off[1].toFixed(4))).size).toBeGreaterThan(40);
    const steps = hung.slice(1).map((f, i) => step(f.off, hung[i].off) / DT);
    expect([...steps].sort((a, b) => a - b)[Math.floor(steps.length / 2)]).toBeLessThan(0.1);
    // Given back to his own eyes as he falls.
    expect(Math.hypot(...seen.at(-1)!.off)).toBeLessThan(0.01);
  });
});
