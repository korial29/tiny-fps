import { beforeAll, describe, expect, it } from 'vitest';
import { lames } from './lames';
import { load, replay } from './run';

// The user, 2026-12-25: the ninja's pads too. They took 55 % of the arm's turn: his shoulder came
// 2 cm through them on the katana's guard and 4 cm with the bow drawn, and their inner corners stood
// up to 7 cm off his neck. Smaller, bent from the collarbone to the arm, their inner ends turned down
// onto the jacket: within 8 mm of it standing and running, 9 crouched, but under an arm raised to draw (the padding under them shows there).
describe("the ninja's shoulder pads over a move", () => {
  beforeAll(load);
  for (const [move, weapon] of [
    ['idle', 'katana'],
    ['idle', 'drawn'],
    ['sprint', 'katana'],
    ['crouch', 'katana'],
    ['climb', 'katana'],
    ['wallrun', 'katana'],
    ['shoot', 'bow'],
  ]) {
    it(`keep the shoulder under them, their inner ends on it and their lames stacked: ${move}, ${weapon}`, () => {
      for (const build of [0, 1]) {
        for (const side of [1, -1]) {
          const read = lames(side, build);
          replay({ role: 'ninja', move, weapon, build, fps: 4 }, ({ s }) => {
            const r = read(s);
            expect(Math.min(r.arm, r.trunk)).toBeGreaterThanOrEqual(0);
            expect(r.inner).toBeLessThan(weapon == 'katana' ? 0.009 : 0.035);
            expect(r.stack[0]).toBeGreaterThan(0.001);
            expect(r.stack[1]).toBeLessThan(0.014);
          });
        }
      }
    });
  }
});
