// His axe and his dreadlocks, kneeling, stunned and executed: the one goes clear of the others (the user, 2027-01-01).
import { afterAll, beforeAll, expect, it } from 'vitest';
import { nearest } from '../../shared/maths/triangle';
import { ACT } from '../../shared/boss/data';
import { bodies, FLOATS } from '../guards/laser/shape';
import { STRIDE, add, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, turn } from '../rig';
import { load, replay } from '../pose/report/run';
import { axe } from './axe';
import { AXE, LIGHT } from './data/axe';
import { locks, mask } from './head';
import { inverse } from './rest';
import { bend, tailor } from './skin';
import { fist } from './stand';
import { ARMS, setJarl, toldOf } from './state';

beforeAll(load);
afterAll(() => setJarl(undefined));

/** How near they may come, metres. */
const CLEAR = 0.02;
/** The axe's corners in its own space, three a triangle: its metal, then its energy. */
const metal = axe(1);
const light = bodies(AXE, LIGHT);
const solid: number[] = [];
for (let i = 0; i < metal.length; i += STRIDE) {
  solid.push(metal[i], metal[i + 1], metal[i + 2]);
}
for (let i = 0; i < light.length; i += FLOATS) {
  solid.push(light[i + 2], light[i + 1], -light[i]);
}
const P = Float64Array.from([...solid, 0, 0, 0]);
const LAST = P.length - 3;
/** How far the place `p`, in the axe's own space, is from it, or `most`. */
const off = (p: Vec3, most: number, W = new Float64Array(3)) => {
  P.set(p, LAST);
  for (let t = 0; t < LAST; t += 9) {
    let apart = false;
    for (let c = 0; c < 3 && !apart; c++) {
      const [a, b, d] = [P[t + c], P[t + 3 + c], P[t + 6 + c]];
      apart = p[c] < Math.min(a, b, d) - most || p[c] > Math.max(a, b, d) + most;
    }
    if (!apart) {
      nearest(P, LAST, t, t + 3, t + 6, W);
      const q = [0, 1, 2].map(c => W[0] * P[t + c] + W[1] * P[t + 3 + c] + W[2] * P[t + 6 + c]);
      most = Math.min(most, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]));
    }
  }
  return most;
};

/**
 * The ticks of each act that hold it there: as he gets up, from 134 on the knee, the head of the axe is carried through his
 * own, which only the act's pose can mend (acts/).
 */
const HELD: Partial<Record<number, [number, number]>> = {
  [ACT.KNEEL]: [9, 130],
  [ACT.BROKEN]: [0, Infinity],
};

it.each(['jarlkneel', 'jarlbroken', 'jarlexec'])(
  'holds it 2 cm off his mask, his beard and his dreadlocks: %s',
  move => {
    const suit = [mask, locks].map(build => {
      const t = tailor();
      build(t, 1);
      return t.done();
    });
    let [was, tick, seen, least] = [-1, 0, 0, 2 * CLEAR];
    replay({ role: 'jarl', move, fps: 60 }, ({ s, r }) => {
      const act = toldOf()?.act ?? 0;
      tick = act === was ? tick + 1 : 0;
      was = act;
      const g = r.giant;
      const [from, to] = HELD[act] ?? [1, 0];
      if (!g || g.look.arms !== ARMS.AXE || tick < from || tick > to || tick % 4) {
        return;
      }
      seen++;
      const v: number[] = [];
      for (const { rigid, soft } of suit) {
        bend(v, soft, s.pos, s.rot);
        for (const [j, o] of rigid) {
          for (let i = 0; i < o.length; i += STRIDE) {
            v.push(
              ...add(s.pos[j], turn(s.rot[j], [o[i], o[i + 1], o[i + 2]])),
              0,
              0,
              0,
              0,
              0,
              0,
              0,
            );
          }
        }
      }
      // From the hand's frame to the axe's own (axe.ts inHand()).
      const back = inverse(s.rot[J.HAND_R]);
      const own = (i: number): Vec3 => {
        const h = turn(back, sub([v[i], v[i + 1], v[i + 2]], s.pos[J.HAND_R]));
        const [x, y, z] = sub(h, fist(0));
        return [x, -z - g.b.grip[2], y];
      };
      for (let i = 0; i < v.length; i += 3 * STRIDE) {
        const [a, b, c] = [0, 1, 2].map(k => own(i + k * STRIDE));
        for (const w of [0, 0.5]) {
          for (const [p, q] of [
            [a, b],
            [b, c],
            [c, a],
          ]) {
            least = off(p.map((x, k) => x + (q[k] - x) * w) as Vec3, least);
          }
        }
      }
    });
    expect(seen).toBeGreaterThan(20);
    expect(least).toBeGreaterThan(CLEAR);
  },
);
