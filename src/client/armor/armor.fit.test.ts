import { describe, expect, it, vi } from 'vitest';
import { armor } from './wear';
import { STRIDE } from '../mesh';
import { rest, solve } from '../rig';
import { body, skin } from '../skin/pose';
import { palette } from '../skin/head';
import { draw } from './armor.setup';

describe('the armour', () => {
  it('stands off the skin it is cut from, on the body: the chest, belly, thighs, knees, forearms', () => {
    const [, v] = draw(1);
    const hit = (f: (x: number, y: number, z: number) => boolean) => {
      for (let i = 0; i < v.length; i += STRIDE) {
        if (f(v[i], v[i + 1], v[i + 2])) {
          return true;
        }
      }
      return false;
    };
    expect(hit((x, y, z) => y > 1.3 && z < -0.12 && Math.abs(x) < 0.05)).toBe(true);
    expect(hit((_x, y, z) => y < 1.1 && y > 1.04 && z < -0.12)).toBe(true);
    for (const s of [-1, 1]) {
      expect(hit((x, y) => x * s > 0.05 && y > 0.65 && y < 0.8)).toBe(true);
      expect(hit((x, y) => x * s > 0.05 && y > 0.48 && y < 0.55)).toBe(true);
      expect(hit((x, y) => x * s > 0.24 && y > 1.03 && y < 1.12)).toBe(true);
    }
    // Nothing on the head, the back, the gloves or the boots.
    expect(hit((_x, y) => y > 1.56)).toBe(false);
    expect(hit((_x, y) => y < 0.44)).toBe(false);
  });

  it("stays on the body on every skin, the eye's own included, both builds", () => {
    // The user, 2026-11-12: on the eye's skin (body(2)), whose trunk ends in a cap over the
    // shoulders, the moulded chest plate rose over the head in two spikes ("the legs go up").
    for (const build of [0, 1]) {
      for (const lod of [0, 1, 2, 3]) {
        const out: number[] = [];
        const s = body(lod, build);
        skin(
          out,
          s,
          solve(rest([0, 0, 0], 0, build)),
          palette([0.9, 0.2, 0.1], undefined, undefined, true),
        );
        const n = out.length;
        armor(out, 0, s);
        let top = 0;
        for (let i = n; i < out.length; i += STRIDE) {
          top = Math.max(top, out[i + 1]);
        }
        expect(top).toBeLessThan(1.56);
      }
    }
  });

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
