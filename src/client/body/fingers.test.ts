import { describe, expect, it } from 'vitest';
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { FINGER_SIDES, STRAP, finger, phalanges } from './fingers';
import { hand } from './glove';
import type { Body } from './types';
import { STRIDE, dot } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, rest, solve, turn } from '../rig';
import { CUFF, CUFF_SIDES } from '../skin/lofts';
import { body as skinOf } from '../skin/pose';
import {
  FINGER,
  FLESH,
  GLOVE,
  HAND,
  MOUND,
  NAIL,
  PALM,
  THUMB,
  WEBS,
  WELD,
  away,
  colored,
  draw,
  eyeOf,
  hang,
  man,
  pose,
  run,
  slide,
  wall,
  watch,
} from '../../../test/body';
import type { Vert } from '../../../test/body';

describe('body', () => {
  describe('hands', () => {
    /** How far the right hand's fingers go past the wrist, and how wide they spread there. */
    const fingers = (p: PlayerState, body: Body) => {
      const s = pose(body, p);
      const [wrist, f, thumb] = [
        s.pos[J.HAND_R],
        turn(s.rot[J.HAND_R], [0, -1, 0]),
        turn(s.rot[J.HAND_R], [0, 0, -1]),
      ];
      const along = (v: Vert, a: Vec3) =>
        (v.at[0] - wrist[0]) * a[0] + (v.at[1] - wrist[1]) * a[1] + (v.at[2] - wrist[2]) * a[2];
      // The glove and the bare tips round the right wrist, not the left hand's.
      const drawn = draw(body, p);
      const glove = [...colored(drawn, GLOVE), ...colored(drawn, FLESH)].filter(
        v => away(v.at, wrist) < 0.25 && v.at[0] > eyeOf(p)[0],
      );
      const tips = glove.filter(v => along(v, f) > 0.1).map(v => along(v, thumb));
      return {
        reach: Math.max(...glove.map(v => along(v, f))),
        spread: Math.max(...tips) - Math.min(...tips),
      };
    };
    const running = (v: number) => {
      const { body, p } = run(v, 120);
      return fingers(p, body);
    };

    it('close into a loose fist on a run, tighter on a sprint', () => {
      const [idle, jog, fast] = [fingers(man(), watch(man(), 60)), running(5.5), running(10)];
      for (const fist of [idle, jog]) {
        expect(fist.reach).toBeLessThan(0.14);
      }
      expect(fast.reach).toBeLessThan(jog.reach);
      expect(fast.spread).toBeLessThan(jog.spread);
    });

    it('open and spread on a ledge, against a wall, in the air and flat in a slide', () => {
      const fist = running(5.5);
      for (const p of [hang, wall, slide, man({ mode: MODE.AIR, ground: false, y: 1, vy: -3 })]) {
        const open = fingers(p, watch(p, 90));
        expect(open.reach).toBeGreaterThan(fist.reach + 0.04);
        expect(open.spread).toBeGreaterThan(fist.spread);
      }
    });

    it('are a palm, four fingers and a thumb in the glove colour, on a thinner wrist', () => {
      const p = man();
      const v = draw(watch(p, 60), p);
      // The palm and most of each finger in the glove colour (the tips bare, the gear darker); the
      // sleeve's cuff too, a few dozen vertices.
      const glove = colored(v, GLOVE).length;
      expect(glove).toBeGreaterThanOrEqual(2 * (PALM + 5 * FINGER * 0.4));
      expect(glove).toBeLessThan(2 * (PALM + 5 * FINGER) + 33 * CUFF_SIDES);
    });

    describe('as meshes', () => {
      /** The vertices of a tube as it is drawn: the first and last are its root ring and its tip. */
      const edgeKey = (a: Vec3, b: Vec3) => {
        const k = (v: Vec3) => v.map(c => Math.round(c * 1e6)).join();
        return [k(a), k(b)].sort().join('|');
      };
      /** The tubes of a hand at `curl` in its own space: the palm, then the four fingers and the thumb. */
      const tubes = (curl: number) => {
        const out: number[] = [];
        hand(out, [0, 0, 0], [0, 0, 1], [0, 1, 0], [1, 0, 0], curl, [1, 1, 1]);
        const v = Array.from({ length: out.length / STRIDE }, (_, i) => ({
          at: out.slice(i * STRIDE, i * STRIDE + 3) as Vec3,
          n: out.slice(i * STRIDE + 3, i * STRIDE + 6) as Vec3,
        }));
        expect(v).toHaveLength(HAND);
        const thumb = PALM + 4 * (FINGER + NAIL) + WELD + WEBS;
        return [
          v.slice(0, PALM),
          ...Array.from({ length: 4 }, (_, i) =>
            v.slice(PALM + i * (FINGER + NAIL), PALM + i * (FINGER + NAIL) + FINGER),
          ),
          v.slice(thumb, thumb + THUMB),
        ];
      };
      it("wears a fine strap round the wrist, with the marine's lit buttons on it (the user, 2026-11-14)", () => {
        expect(STRAP.w).toBeLessThan(0.012);
        const lit = (lights: boolean) => {
          const out: number[] = [];
          hand(
            out,
            [0, 0, 0],
            [0, 0, 1],
            [0, 1, 0],
            [1, 0, 0],
            0.9,
            [1, 1, 1],
            0,
            0,
            undefined,
            [1, 1, 1],
            0,
            false,
            lights,
          );
          const at: number[][] = [];
          for (let i = 0; i < out.length; i += STRIDE) {
            if (out[i + 8] == -2) {
              at.push(out.slice(i, i + 3));
            }
          }
          return [at, out.length] as const;
        };
        /** The vertices in the buckle's near-black. */
        const shell = (lights: boolean) => {
          const out: number[] = [];
          hand(
            out,
            [0, 0, 0],
            [0, 0, 1],
            [0, 1, 0],
            [1, 0, 0],
            0.9,
            [1, 1, 1],
            0,
            0,
            undefined,
            [1, 1, 1],
            0,
            false,
            lights,
          );
          let k = 0;
          for (let i = 0; i < out.length; i += STRIDE) {
            k += +(out[i + 6] == 0.09 && out[i + 7] == 0.09 && out[i + 9] == 0.1);
          }
          return k;
        };
        const [on, n] = lit(true);
        const [off, m] = lit(false);
        expect(off).toEqual([]);
        expect(n).toBeGreaterThan(m);
        // On the back of the wrist, in place of the buckle: no black box with them.
        expect(on.length).toBeGreaterThan(0);
        for (const [x, y, z] of on) {
          expect(Math.abs(x)).toBeLessThan(0.008);
          expect(y).toBeGreaterThan(0);
          expect(z).toBeLessThan(0.035);
        }
        expect(shell(true)).toBeLessThan(shell(false));
        // A near runner's hand has none of the small parts.
        const out: number[] = [];
        hand(
          out,
          [0, 0, 0],
          [0, 0, 1],
          [0, 1, 0],
          [1, 0, 0],
          0.9,
          [1, 1, 1],
          0,
          0,
          undefined,
          [1, 1, 1],
          0,
          true,
          true,
        );
        for (let i = 0; i < out.length; i += STRIDE) {
          expect(out[i + 8]).not.toBe(-2);
        }
      });
      /** The weld and the thumb's mound. */
      const welds = (curl: number) => {
        const out: number[] = [];
        hand(out, [0, 0, 0], [0, 0, 1], [0, 1, 0], [1, 0, 0], curl, [1, 1, 1]);
        const v = Array.from(
          { length: out.length / STRIDE },
          (_, i) => out.slice(i * STRIDE, i * STRIDE + 3) as Vec3,
        );
        const w = PALM + 4 * (FINGER + NAIL);
        const m = w + WELD + WEBS + THUMB + NAIL;
        return [v.slice(w, w + WELD), v.slice(m, m + MOUND)];
      };
      // 0.9, every grip's.
      const curls = [0, 0.4, 0.75, 0.9, 1];

      it('are fingerless tactical gloves: bare tips with a nail each, a shell over the knuckles, a stitched plate, a strap', () => {
        const out: number[] = [];
        const bare = [0.8, 0.6, 0.5];
        hand(
          out,
          [0, 0, 0],
          [0, 0, 1],
          [0, 1, 0],
          [1, 0, 0],
          0,
          [0.4, 0.4, 0.4],
          0,
          0,
          undefined,
          bare,
        );
        const v = Array.from({ length: out.length / STRIDE }, (_, i) => ({
          at: out.slice(i * STRIDE, i * STRIDE + 3) as Vec3,
          c: [out[i * STRIDE + 6], out[i * STRIDE + 7], out[i * STRIDE + 9]],
        }));
        const of = (c: number[]) => v.filter(q => q.c.every((n, i) => Math.abs(n - c[i]) < 1e-6));
        // The tips bare, past the glove's end, halfway along the middle phalanx (an open hand: z out along the fingers).
        const tips = of(bare);
        expect(tips.length).toBeGreaterThan(5 * 200);
        expect(
          Math.min(...tips.filter(q => Math.abs(q.at[0]) < 0.04).map(q => q.at[2])),
        ).toBeGreaterThan(0.13);
        // A nail on each, in a paler pink, on the back (+y).
        const nails = v.filter(q => q.c[0] > 0.8 && q.c[0] < 0.9 && q.c[1] > 0.65);
        expect(nails).toHaveLength(5 * NAIL);
        // The shell stands out of the glove over the knuckles; the plate's stitching is lighter than the glove.
        const shell = of([0.09, 0.09, 0.1]);
        expect(shell.length).toBeGreaterThan(500);
        expect(Math.max(...shell.map(q => q.at[1]))).toBeGreaterThan(0.015);
        expect(of([0.58, 0.58, 0.58]).length).toBe(28 * 6);
        // The strap, darker, round the wrist.
        expect(of([0.2, 0.2, 0.2]).length).toBeGreaterThan(100);
      });

      it('stay under 8700 vertices a hand, smooth fingers, nails and the glove’s gear', () => {
        // 6000 until the fingers took four rings round each joint to close on a grip (the user, 2026-11-09);
        // 7200 until the hand took its knuckles, webs, palm's flesh and finer mound (the user, 2026-11-26:
        // a more real hand, and the budget may go up for it).
        expect(HAND).toBeLessThanOrEqual(8700);
      });

      it('make each finger and the thumb one closed surface: no cap or face between its phalanges', () => {
        for (const curl of curls) {
          for (const t of tubes(curl).slice(1)) {
            const uses = new Map<string, number>();
            for (let i = 0; i < t.length; i += 3) {
              for (let j = 0; j < 3; j++) {
                const k = edgeKey(t[i + j].at, t[i + ((j + 1) % 3)].at);
                uses.set(k, (uses.get(k) ?? 0) + 1);
              }
            }
            const open = [...uses.values()].filter(n => n != 2);
            // Every edge joins two triangles but those of the root ring, which the palm closes.
            expect(open).toHaveLength(FINGER_SIDES);
            expect(open.every(n => n == 1)).toBe(true);
          }
        }
      });

      it('are one piece: the weld meets the palm’s last ring and the fingers’ roots vertex for vertex, in a fist and open', () => {
        const key = (p: Vec3) => p.map(c => Math.round(c * 1e6)).join();
        for (const curl of curls) {
          const [palm, ...digits] = tubes(curl);
          const [weld] = welds(curl);
          const front = Math.max(...palm.map(v => v.at[2]));
          const ring = new Set(palm.filter(v => v.at[2] > front - 1e-9).map(v => key(v.at)));
          const roots = new Set(digits.slice(0, 4).flatMap(t => t.map(v => key(v.at))));
          const seen = new Set<string>();
          for (const p of weld) {
            seen.add(key(p));
          }
          // Every vertex of the palm's last ring is welded.
          for (const k of ring) {
            expect(seen.has(k)).toBe(true);
          }
          // The weld's vertices are the palm's, the fingers' or one of the six low points of the webs.
          const own = [...seen].filter(k => !ring.has(k) && !roots.has(k));
          expect(own).toHaveLength(6);
        }
      });

      it('swell the thumb out of the palm: its mound starts on the palm and ends on the thumb’s first ring', () => {
        const key = (p: Vec3) => p.map(c => Math.round(c * 1e6)).join();
        for (const curl of curls) {
          const thumb = tubes(curl)[5];
          const [, mound] = welds(curl);
          const ring = new Set(thumb.map(v => key(v.at)));
          // On the thumb: its first ring.
          expect(mound.filter(p => ring.has(key(p))).length).toBeGreaterThan(0);
          // Its foot on the palm, by the thumb's root and within the palm's width: the near edge
          // of its first strip (two triangles a side, the first, second and fourth corners on it).
          const foot = mound
            .slice(0, 2 * FINGER_SIDES * 6)
            .filter((_, i) => [0, 1, 3].includes(i % 6));
          expect(foot.length).toBeGreaterThan(0);
          expect(Math.min(...foot.map(p => p[2]))).toBeGreaterThan(0);
          expect(Math.max(...foot.map(p => Math.abs(p[0])))).toBeLessThan(0.05);
        }
      });

      it('share their vertices smoothly: one normal where triangles meet, turning gently along a finger', () => {
        for (const curl of curls) {
          for (const t of tubes(curl)) {
            const at = new Map<string, Vec3>();
            for (const { at: a, n } of t) {
              expect(Math.hypot(...n)).toBeCloseTo(1);
              const k = a.map(c => Math.round(c * 1e6)).join();
              const was = at.get(k);
              if (was) {
                expect(away(was, n)).toBeLessThan(1e-5);
              }
              at.set(k, n);
            }
            // Along a finger's edge the normal never turns more than 80 degrees, the knuckle of a fist included;
            // the palm's side, a flat edge of the few-sided ring, 110.
            const most = t.length == PALM ? 110 : 80;
            for (let i = 0; i < t.length; i += 3) {
              for (let j = 0; j < 3; j++) {
                expect(dot(t[i + j].n, t[i + ((j + 1) % 3)].n)).toBeGreaterThan(
                  Math.cos((most * Math.PI) / 180),
                );
              }
            }
          }
        }
      });

      it('keep the length of the fingers from an open hand to a fist, the thumb too', () => {
        const length = (curl: number, i: number) => {
          // From its root at the palm's front, past the ring sunk in the palm.
          const rings = finger([0, 0, 0], ...phalanges(curl, i), 0.04, 0.01, [0, 0, 1]).slice(1);
          return rings.slice(1).reduce((n, [c], k) => n + away(c, rings[k][0]), 0);
        };
        for (let i = 0; i < 4; i++) {
          const open = length(0, i);
          expect(open).toBeCloseTo(0.086, 2);
          // The knuckle is a curve, which takes a little of the length.
          expect(length(1, i)).toBeLessThan(open);
          expect(length(1, i)).toBeGreaterThan(open * 0.82);
        }
      });

      it('start at the sleeve: the palm begins on the ring of the cuff, vertex for vertex', () => {
        const [rim, wrist] = [skinOf(2).v, solve(rest()).pos[J.HAND_R]];
        const cuff: Vec3[] = [];
        for (let i = 0; i < rim.length; i += 6) {
          // The right arm's ring at y = 0.925 (the sleeve ends there), in the hand's space.
          if (rim[i] > 0 && Math.abs(rim[i + 1] - CUFF[0]) < 1e-6) {
            cuff.push([-rim[i + 2], rim[i] - wrist[0], wrist[1] - rim[i + 1]]);
          }
        }
        expect(cuff).toHaveLength(CUFF_SIDES);
        const [palm] = tubes(0.5);
        const ring = palm
          .filter(v => Math.abs(v.at[2] - (wrist[1] - CUFF[0])) < 1e-6)
          .map(v => v.at);
        for (const c of cuff) {
          expect(Math.min(...ring.map(r => away(r, c)))).toBeLessThan(1e-4);
        }
      });
    });
  });
});
