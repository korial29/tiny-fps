import { describe, expect, it } from 'vitest';
import { LEATHER } from '../armor/data/ninja';
import { SHINE, STRIDE } from '../mesh';
import { JOINT as J, axis, mul, rest, solve } from '../rig';
import { blades, drape } from './sash';
import { PANEL, POUCH_CLOTH, TABARD } from './data/cloth';
import { HIPS, SASH_Y } from './data/sash';

const RED = [0.9, 0.2, 0.1];
const rows = (v: number[]) =>
  Array.from({ length: v.length / STRIDE }, (_, i) => v.slice(i * STRIDE, i * STRIDE + STRIDE));
/** The tabard alone takes the player's colour (deathmatch). */
const red = (p: number[]) => Math.abs(p[7] / p[6] - RED[1] / RED[0]) < 1e-6;

describe("what hangs from the ninja's belt (the user, 2026-12-25: a plain tabard, two side panels bound in leather, a pouch)", () => {
  for (const build of [0, 1]) {
    const who = build ? 'on her' : 'on him';
    const pose = rest([0, 0, 0], 0, build);
    const s = solve(pose);
    const draw = (lod: number, t = 0, speed = 0, at = s) => {
      const v: number[] = [];
      drape(v, at, build, t, speed, RED, lod);
      return rows(v);
    };

    it(`has three blades tucked in at the right hip, polished, point down, ${who}`, () => {
      const out: number[] = [];
      blades(out, s.pos[J.PELVIS], s.rot[J.PELVIS], build);
      const all = rows(out);
      const steel = all.filter(p => p[8] == SHINE);
      expect(steel.length).toBeGreaterThan(0);
      expect(all.every(p => p[0] > 0.05)).toBe(true);
      // Three of them across the hip: their points, the lowest of each, apart.
      const low = Math.min(...steel.map(p => p[1]));
      const tips = steel.filter(p => p[1] < low + 0.012).map(p => Math.round(p[0] * 100));
      expect(new Set(tips).size).toBeGreaterThanOrEqual(3);
      // From over the belt's middle to under it, on the front of the body.
      expect(Math.max(...all.map(p => p[1]))).toBeGreaterThan(SASH_Y + 0.03);
      expect(Math.max(...all.map(p => p[1])) - low).toBeGreaterThan(0.1);
      expect(all.every(p => p[2] < 0)).toBe(true);
    });

    it(`hangs a plain tabard down the middle of the front, its end rounded, ${who}`, () => {
      for (const lod of [0, 1, 3]) {
        const all = draw(lod);
        expect(all.length % 3).toBe(0);
        expect(all.every(p => p.every(Number.isFinite))).toBe(true);
        const cloth = all.filter(red);
        const span = (ps: number[][], j: number) =>
          Math.max(...ps.map(p => p[j])) - Math.min(...ps.map(p => p[j]));
        expect(span(cloth, 0)).toBeCloseTo(TABARD.w, 3);
        expect(span(cloth, 1)).toBeGreaterThan(TABARD.len * 0.9);
        expect(cloth.every(p => p[2] < -0.1)).toBe(true);
        // Lower in the middle than at its sides.
        const low = (f: (x: number) => boolean) =>
          Math.min(...cloth.filter(p => f(Math.abs(p[0]))).map(p => p[1]));
        expect(low(x => x > TABARD.w / 2 - 1e-4)).toBeGreaterThan(low(x => x < 0.03) + 0.03);
      }
    });

    it(`hangs a panel bound in leather on each hip, open in front and behind, ${who}`, () => {
      const cloth = draw(3).filter(p => !red(p));
      expect(cloth.some(p => p[0] > 0.18) && cloth.some(p => p[0] < -0.18)).toBe(true);
      const low = Math.min(...cloth.map(p => p[1]));
      expect(s.pos[J.PELVIS][1] + HIPS.y - low).toBeGreaterThan(PANEL.len * 0.85);
      expect(cloth.some(p => Math.abs(p[0]) < 0.06)).toBe(false);
      const leather = cloth.filter(p => p[6] == LEATHER[0]);
      expect(leather.some(p => p[0] > 0.1) && leather.some(p => p[0] < -0.1)).toBe(true);
      // The pouch is on the right one alone.
      const pouch = cloth.filter(p => p[6] == POUCH_CLOTH[0]);
      expect(pouch.length).toBeGreaterThan(0);
      expect(pouch.every(p => p[0] > 0)).toBe(true);
    });

    it(`keeps the panels narrow at the sides, inside the hands that hang there, ${who}`, () => {
      // The user, 2026-11-24: the hands went through the skirt. A hand at rest hangs with its palm
      // 22.5 cm from the body's middle, on him and on her. The left panel: the right one has the pouch.
      for (const lod of [0, 1, 3]) {
        for (let t = 0; t < 3; t += 0.25) {
          const wide = Math.max(...draw(lod, t).map(p => -p[0]));
          expect(wide).toBeLessThan(0.225);
          expect(wide).toBeGreaterThan(HIPS.hips[build][0]);
        }
      }
    });

    it(`keeps the cloth out of a thigh that comes up, ${who}`, () => {
      // The left thigh raised forward, as in a stride.
      const up = rest([0, 0, 0], 0, build);
      up.rot[J.THIGH_L] = mul(up.rot[J.THIGH_L], axis([1, 0, 0], 1.1));
      const lifted = solve(up);
      const knee = lifted.pos[J.SHIN_L];
      expect(knee[2]).toBeLessThan(-0.3);
      const front = (ps: number[][]) => Math.min(...ps.filter(red).map(p => p[2]));
      const [still, raised] = [draw(3), draw(3, 0, 0, lifted)];
      expect(front(raised)).toBeLessThan(front(still) - 0.1);
      // No point of it inside the thigh: nearer its line than its thinnest radius.
      const hip = lifted.pos[J.THIGH_L];
      const e = knee.map((x, j) => x - hip[j]);
      const near = Math.min(
        ...raised.map(p => {
          const w = [p[0] - hip[0], p[1] - hip[1], p[2] - hip[2]];
          const t = Math.min(
            Math.max(
              (w[0] * e[0] + w[1] * e[1] + w[2] * e[2]) / (e[0] ** 2 + e[1] ** 2 + e[2] ** 2),
              0,
            ),
            1,
          );
          return Math.hypot(w[0] - e[0] * t, w[1] - e[1] * t, w[2] - e[2] * t);
        }),
      );
      expect(near).toBeGreaterThan(HIPS.thigh[1]);
    });

    it(`moves with time and trails as he runs, ${who}`, () => {
      const [still, later, fast] = [draw(3), draw(3, 0.7), draw(3, 0, 8)];
      expect(later.some((p, i) => Math.abs(p[2] - still[i][2]) > 1e-4)).toBe(true);
      // Running, the cloth's back flies out behind him.
      const back = (ps: number[][]) => Math.max(...ps.map(p => p[2]));
      expect(back(fast)).toBeGreaterThan(back(still) + 0.03);
    });

    it(`is a quarter of its vertices far away, ${who}`, () => {
      const [close, near, far] = [draw(3), draw(1), draw(0)];
      expect(near.length).toBeLessThanOrEqual(close.length);
      expect(far.length).toBeLessThan(close.length / 4);
      console.log(
        `drape ${who}: close ${close.length}, near ${near.length}, far ${far.length} vertices`,
      );
    });
  }
});
