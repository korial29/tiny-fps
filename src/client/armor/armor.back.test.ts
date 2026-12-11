import { describe, expect, it, vi } from 'vitest';
import { armor } from './wear';
import { STRIDE } from '../mesh';
import { rest, solve } from '../rig';
import { body, skin } from '../skin/pose';
import { palette } from '../skin/head';

describe('the armour', () => {
  it("works out a corner shared by two or three triangles once: the eye's own body draws it every frame", () => {
    // Every corner's normal is normalised by a square root at least: done per triangle, the marine's
    // 73 000 corners took 3 ms of the own body's 4 a frame (2026-11-15).
    for (const ninja of [false, true]) {
      const out: number[] = [];
      const s = body(2);
      skin(out, s, solve(rest([0, 0, 0], 0)), palette([0.9, 0.2, 0.1], undefined, undefined, true));
      const n = out.length;
      armor(out, 0, s, true, [0.9, 0.2, 0.1], ninja);
      const corners = (out.length - n) / STRIDE;
      out.length = n;
      const root = vi.spyOn(Math, 'sqrt');
      armor(out, 0, s, true, [0.9, 0.2, 0.1], ninja);
      const roots = root.mock.calls.length;
      root.mockRestore();
      expect((out.length - n) / STRIDE).toBe(corners);
      expect(roots).toBeLessThan(corners * 1.5);
    }
  });

  it('has nothing standing off behind the back, where a front plate was cut in slivers (the user, 2026-11-13)', () => {
    // The middle of the back is +180 or -180 round the trunk by the sign of a hair: a moulded
    // plate's corners set off there flipped across it, and the clip took the jump for an edge.
    for (const ninja of [false, true]) {
      for (const build of [0, 1]) {
        for (const lod of [1, 3]) {
          const out: number[] = [];
          const s = body(lod, build);
          skin(
            out,
            s,
            solve(rest([0, 0, 0], 0, build)),
            palette([0.9, 0.2, 0.1], undefined, undefined, true),
          );
          const n = out.length;
          armor(out, 0, s, lod > 2, undefined, ninja);
          let back = 0;
          for (let i = 0; i < n; i += STRIDE) {
            if (Math.abs(out[i]) < 0.03 && out[i + 1] > 1.2 && out[i + 1] < 1.4) {
              back = Math.max(back, out[i + 2]);
            }
          }
          for (let i = n; i < out.length; i += STRIDE) {
            if (Math.abs(out[i]) < 0.03 && out[i + 1] > 1.2 && out[i + 1] < 1.4) {
              expect(out[i + 2]).toBeLessThan(back + 0.025);
            }
          }
        }
      }
    }
  });
});
