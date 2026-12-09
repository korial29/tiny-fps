import { describe, expect, it } from 'vitest';
import { GRAB_GAP } from '../../shared/constants/movement';
import { PLAYER_R } from '../../shared/constants/core';
import { PUNCH } from '../../shared/constants/health';
import { MODE, SIDE } from '../../shared/types';
import { createBody } from './create';
import type { Vec3 } from '../mesh';
import { JOINT as J } from '../rig';
import {
  DT,
  GLOVE,
  colored,
  dash,
  draw,
  hands,
  hang,
  local,
  man,
  pose,
  run,
  seen,
  slide,
  wall,
  watch,
} from '../../../test/body';

describe('body', () => {
  describe('arms', () => {
    it('throw a punch into the view: with no weapon and a swing, the left fist up to its middle at the strike, and down again after', () => {
      const p = man();
      const body = watch(p, 60);
      const rest = hands(p, body)[0];
      expect(seen(rest)).toBe(false);
      // The swing runs down a tick a frame, as the predictor gives it.
      const at: Vec3[] = [];
      for (let swing = PUNCH.ticks; swing >= 0; swing--) {
        body.update({ ...p, swing }, DT);
        at.push(hands(p, body)[0]);
      }
      const strike = at[PUNCH.strike];
      expect(seen(strike)).toBe(true);
      expect(Math.abs(strike[0])).toBeLessThan(0.12);
      expect(strike[1]).toBeGreaterThan(-0.3);
      expect(strike[2]).toBeGreaterThan(0.45);
      // Further out than as the swing starts and as it ends.
      expect(strike[2]).toBeGreaterThan(at[0][2] + 0.2);
      expect(strike[2]).toBeGreaterThan(at[PUNCH.ticks][2] + 0.2);
      // Over, it hangs again, out of the view.
      const after = hands(p, watch(p, 30, body))[0];
      expect(seen(after)).toBe(false);
      expect(after[1]).toBeLessThan(-0.55);
      // With a gun in hand a swing left over moves nothing.
      const armed = watch(man({ ammo: 5 }), 60);
      const [was] = hands(p, armed);
      armed.update({ ...man({ ammo: 5 }), swing: PUNCH.ticks - PUNCH.strike }, DT);
      expect(hands(p, armed)[0][2]).toBeCloseTo(was[2], 2);
    });

    it('hang along the body when idle, either side, out of the view', () => {
      const p = man();
      const [l, r] = hands(p, watch(p, 60));
      expect(l[0]).toBeLessThan(-0.15);
      expect(r[0]).toBeGreaterThan(0.15);
      for (const h of [l, r]) {
        expect(h[1]).toBeLessThan(-0.55);
        expect(seen(h)).toBe(false);
      }
      // No glove on the screen at all.
      expect(colored(draw(watch(p, 60), p), GLOVE).filter(g => seen(local(p, g.at)))).toHaveLength(
        0,
      );
    });

    it('swing like a pendulum with the stride: up into the lower view ahead, out of it behind, against each other', () => {
      for (const v of [6, 10]) {
        const body = createBody();
        const q = man({ vz: -v });
        const [gap, up, shown] = [[], [], []] as number[][];
        for (let i = 0; i < 150; i++) {
          q.z -= v * DT;
          body.update(q, DT);
          const [l, r] = hands(q, body);
          if (i > 60) {
            gap.push(l[2] - r[2]);
            up.push(r[1]);
            shown.push(
              colored(draw(body, q), GLOVE).filter(
                g => seen(local(q, g.at)) && local(q, g.at)[0] > 0,
              ).length,
            );
          }
        }
        // When one hand is forward the other is back, and then the other way round.
        expect(Math.max(...gap)).toBeGreaterThan(0.06);
        expect(Math.min(...gap)).toBeLessThan(-0.06);
        // It rises into the lower view, and drops below it again: in sight on some frames, out of it on others.
        expect(Math.max(...up)).toBeGreaterThan(-0.3);
        expect(Math.min(...up)).toBeLessThan(-0.5);
        expect(Math.max(...shown)).toBeGreaterThan(50);
        expect(Math.min(...shown)).toBe(0);
      }
    }, 30_000);

    it('swing higher and wider with the speed, a sprint the highest', () => {
      const range = (speed: number) => {
        const body = createBody();
        const q = man({ vz: -speed });
        const ys: number[] = [];
        for (let i = 0; i < 240; i++) {
          q.z -= speed * DT;
          body.update(q, DT);
          ys.push(hands(q, body)[1][1]);
        }
        return [Math.min(...ys), Math.max(...ys)];
      };
      const [walk, jog, sprint] = [range(1.5), range(5), range(10)];
      expect(jog[1]).toBeGreaterThan(walk[1] + 0.1);
      expect(sprint[1]).toBeGreaterThan(jog[1] + 0.03);
      expect(sprint[1] - sprint[0]).toBeGreaterThan(jog[1] - jog[0]);
    });

    it('pump with the stride, and stay still when standing', () => {
      const { body, p } = run(5, 90);
      p.vz = 0;
      watch(p, 120, body);
      const first = hands(p, body).flat();
      watch(p, 600, body);
      hands(p, body)
        .flat()
        .forEach((v, i) => expect(v).toBeCloseTo(first[i], 4));
    });

    it('swing wider on a sprint than on a jog', () => {
      const travel = (speed: number) => {
        const body = createBody();
        const q = man({ vz: -speed });
        let [lo, hi] = [Infinity, -Infinity];
        for (let i = 0; i < 240; i++) {
          q.z -= speed * DT;
          body.update(q, DT);
          const f = hands(q, body)[1][2];
          [lo, hi] = [Math.min(lo, f), Math.max(hi, f)];
        }
        return hi - lo;
      };
      expect(travel(9)).toBeGreaterThan(travel(3) * 1.4);
    });

    it('go up on a jump and out in a fall', () => {
      const idle = hands(man(), watch(man(), 60));
      const up = man({ mode: MODE.AIR, ground: false, y: 0.5, vy: 4 });
      const fall = { ...up, vy: -4 };
      const [rise, drop] = [up, fall].map(p => hands(p, watch(p, 40)));
      for (const i of [0, 1]) {
        expect(rise[i][1]).toBeGreaterThan(idle[i][1] + 0.12);
        expect(Math.abs(drop[i][0])).toBeGreaterThan(Math.abs(idle[i][0]) + 0.05);
      }
    });

    it('flail out and up in a stumble, swinging, and drop back when it is over', () => {
      const rest = man();
      const calm = hands(rest, watch(rest, 40));
      const p = man({ stun: 40 });
      const body = watch(p, 20);
      const swing = Array.from({ length: 12 }, () => hands(p, watch(p, 1, body)));
      for (const i of [0, 1]) {
        // Out to the sides and higher than at rest, and swinging: some frames on the hand is somewhere else.
        expect(Math.abs(swing[0][i][0])).toBeGreaterThan(Math.abs(calm[i][0]) + 0.1);
        const ys = swing.map(h => h[i][1]);
        expect(Math.max(...ys)).toBeGreaterThan(calm[i][1] + 0.1);
        expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(0.1);
      }
      hands(rest, watch(rest, 60, body)).forEach((h, i) => {
        expect(h[0]).toBeCloseTo(calm[i][0], 1);
        expect(h[1]).toBeCloseTo(calm[i][1], 1);
      });
    });

    it('drive straight forward on a dash', () => {
      for (const h of hands(dash, watch(dash, 20))) {
        expect(h[2]).toBeGreaterThan(0.3);
        expect(h[1]).toBeGreaterThan(-0.2);
        expect(Math.abs(h[0])).toBeLessThan(0.25);
        expect(seen(h)).toBe(true);
      }
    });

    it('reach for the ledge in a hang, wherever it is, a little wider than the shoulders', () => {
      for (const edge of [2.4, 3.1]) {
        const p = { ...hang, y: edge - 2, edge };
        const s = pose(watch(p, 40), p);
        const [l, r] = [J.HAND_L, J.HAND_R].map(j => s.pos[j]);
        for (const w of [l, r]) {
          // The wrist on the ledge's top, a hand short of its lip, the fingers over it.
          expect(w[1]).toBeGreaterThan(edge - 0.12);
          expect(w[1]).toBeLessThan(edge + 0.15);
          expect(p.z - w[2]).toBeGreaterThan(PLAYER_R + GRAB_GAP - 0.2);
          expect(p.z - w[2]).toBeLessThan(PLAYER_R + GRAB_GAP);
        }
        expect(r[0] - l[0]).toBeGreaterThan(0.38);
        expect(r[0] - l[0]).toBeLessThan(0.55);
      }
    });

    it('push down in the lower view as the body rises past the ledge in a climb', () => {
      const body = watch(hang, 30);
      const heights: number[] = [];
      for (const y of [0.4, 1, 1.6, 2.2, 2.4]) {
        const p = { ...hang, mode: MODE.CLIMB, y };
        watch(p, 8, body);
        heights.push(hands(p, body)[0][1]);
      }
      // The hands start above the eye and go down the view as it rises over them (and out of it,
      // the body over the top: clip/ledge.ts HAND_OFF).
      expect(heights[0]).toBeGreaterThan(0);
      expect(heights.at(-1)).toBeLessThan(-0.15);
      expect(heights.every((h, i) => !i || h <= heights[i - 1] + 1e-6)).toBe(true);
    });

    it('brush the wall with the hand on its side in a wall-run, once a stride', () => {
      for (const [side, yaw, toward] of [
        [SIDE.WEST, 0, -1],
        [SIDE.EAST, 0, 1],
        [SIDE.EAST, Math.PI, -1],
      ]) {
        const p = { ...wall, wall: side, yaw, vz: -8 * Math.cos(yaw) };
        // Over a stride (some 0.6 s at 8 m/s): out at the wall once, in view as it touches it,
        // in from it between.
        const out: number[] = [];
        let shown = false;
        for (let n = 60; n < 96; n += 6) {
          const [l, r] = hands(p, watch(p, n));
          const [near, far] = toward < 0 ? [l, r] : [r, l];
          expect(Math.sign(near[0])).toBe(toward);
          expect(Math.abs(near[0])).toBeGreaterThan(Math.abs(far[0]));
          shown ||= seen(near) && Math.abs(near[0]) > 0.38;
          out.push(Math.abs(near[0]));
        }
        expect(Math.max(...out)).toBeGreaterThan(0.38);
        expect(Math.min(...out)).toBeLessThan(0.36);
        expect(Math.min(...out)).toBeGreaterThan(0.28);
        expect(shown).toBe(true);
      }
    });

    it('trail one hand low and wide in a slide', () => {
      // The left hand goes down to the floor by the hip (2026-12-08, after Mirror's Edge).
      const [l, r] = hands(slide, watch(slide, 40));
      expect(l[1]).toBeLessThan(r[1]);
      expect(l[0]).toBeLessThan(-0.3);
    });
  });
});
