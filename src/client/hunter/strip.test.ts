// The strips and the tassets under the Hunter's belt against his thighs (the user, 2026-12-26: "the
// leather straps pass through the thighs", in the preview and running).
import { beforeAll, describe, expect, it } from 'vitest';
import { load } from '../pose/report/run';
import { drawn, strips, summary } from '../pose/report/strips';

beforeAll(load);

const degrees = (a: number) => (a * 180) / Math.PI;

describe("the strips under the Hunter's belt", () => {
  // [move, weapon, deepest allowed, the most a strip turned from one frame to the next before], metres
  // and degrees. Up to 66 mm deep before standing, 42 running, 40 at a sprint, 102 at a strafe, 32
  // crouched, 44 in a jump, 81 in a slide. The preview holds his blades out (hud/lobby.ts MENU_ARMS).
  it.each([
    ['idle', 'katana', 0.002, 1.5],
    ['run', 'kit', 0.002, 23],
    ['sprint', 'kit', 0.002, 38],
    ['strafe', 'kit', 0.002, 48],
    ['crouch', 'kit', 0.005, 1.5],
    ['jump', 'kit', 0.005, 23],
    ['slide', 'kit', 0.005, 69],
  ])(
    'lie on his thighs, not in them: %s, %s',
    (move, weapon, deep, step) => {
      const s = summary(strips({ role: 'hunter', move, weapon, fps: 60 }, drawn(), 4));
      expect(s.deep).toBeLessThan(deep);
      expect(degrees(s.step)).toBeLessThan(step);
      // There and back in two frames: no shiver.
      expect(degrees(s.shiver)).toBeLessThan(5);
    },
    30_000,
  );

  it('hang close on him standing: none held out more than his legs are apart', () => {
    const [frame] = strips({ role: 'hunter', move: 'idle', frames: 1 }, drawn());
    expect(degrees(Math.max(...frame.turned))).toBeLessThan(23);
    expect(frame.turned.filter(a => a < 0.05).length).toBeGreaterThan(8);
  });
});
