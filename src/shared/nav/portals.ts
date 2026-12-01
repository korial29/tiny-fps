import { FALL_SAFE, PLAYER_H, STEP_H } from '../constants';
import { floorAt, gravity } from '../physics';
import { leap } from '../routes';
import { key } from '../world';
import type { World } from '../world';
import { PASS } from './types';
import type { Edge, Poly, Rect } from './types';
import {
  CELL,
  DROP,
  HOP,
  HOP_DEPTH,
  INSIDE,
  ONTO,
  PORTAL,
  PULL,
  PULL_COST,
  RUN_UP,
  SPAN,
} from './constants';
import { heightAt } from './geometry';

/** The cells a rectangle touches, `m` metres round it. */
export const cells = (q: Rect, m: number, f: (k: number) => void): void => {
  for (let cx = Math.floor((q[0] - m) / CELL); cx <= Math.floor((q[2] + m) / CELL); cx++) {
    for (let cz = Math.floor((q[1] - m) / CELL); cz <= Math.floor((q[3] + m) / CELL); cz++) {
      f(key(cx, cz));
    }
  }
};

/**
 * Joins the rectangles that touch, or face each other across a crack of PORTAL at most, along a
 * side: walked either way when their heights are a step apart, dropped down when the lower is a
 * fall that does not hurt, jumped up onto a box of HOP at most.
 */
export const portals = (w: World, polys: Poly[], grid: Map<number, number[]>): Edge[][] => {
  const out: Edge[][] = polys.map(() => []);
  const deep = (0.8 * FALL_SAFE) ** 2 / (2 * gravity(w));
  // The rectangle that last met each: one in several cells is met once.
  const met = new Int32Array(polys.length).fill(-1);
  polys.forEach((pa, i) => {
    cells(pa.q, PORTAL, k => {
      for (const j of grid.get(k) ?? []) {
        if (j <= i || met[j] === i) {
          continue;
        }
        met[j] = i;
        const [a, b] = [pa.q, polys[j].q];
        const gx = Math.max(b[0] - a[2], a[0] - b[2]);
        const gz = Math.max(b[1] - a[3], a[1] - b[3]);
        // Apart along one axis by a crack, overlapping along the other by a span.
        const alongZ = gx > -1e-3 && gx <= PORTAL && gz < -0.1;
        const alongX = gz > -1e-3 && gz <= PORTAL && gx < -0.1;
        if (!alongZ && !alongX) {
          continue;
        }
        // The line between them, and the span of the portal on it.
        const c = alongZ
          ? a[2] <= b[0] + 1e-3
            ? (a[2] + b[0]) / 2
            : (a[0] + b[2]) / 2
          : a[3] <= b[1] + 1e-3
            ? (a[3] + b[1]) / 2
            : (a[1] + b[3]) / 2;
        const [s0, s1] = alongZ
          ? [Math.max(a[1], b[1]), Math.min(a[3], b[3])]
          : [Math.max(a[0], b[0]), Math.min(a[2], b[2])];
        const m = (s0 + s1) / 2;
        const at = (s: number): [number, number] => (alongZ ? [c, s] : [s, c]);
        const at2 = (v: number): [number, number] => (alongZ ? [v, m] : [m, v]);
        const [mx, mz] = at(m);
        const [ha, hb] = [pa, polys[j]].map(p => heightAt(w, p, mx, mz));
        const dy = hb - ha;
        const [pa0, pa1] = [at(s0), at(s1)];
        const join = (from: number, to: number, pass: number) =>
          out[from].push({ to, a: pa0, b: pa1, pass, cost: 0 });
        if (Math.abs(dy) <= STEP_H + 0.05) {
          join(i, j, PASS.WALK);
          join(j, i, PASS.WALK);
        } else {
          const [up, down] = dy > 0 ? [j, i] : [i, j];
          const [hi, lo] = dy > 0 ? [hb, ha] : [ha, hb];
          const h = hi - lo;
          const [u, d] = [polys[up].q, polys[down].q];
          // A floor between the two, over the lower one at its edge, or a step up from the higher
          // (a deck over a deck, the next row of a wing over the sand): no way.
          const [lx, lz] = [0, 1].map(n =>
            Math.min(Math.max(n ? mz : mx, d[n] + INSIDE), d[n + 2] - INSIDE),
          );
          if (floorAt(w, lx, lz, hi + STEP_H + 0.1) > lo + STEP_H) {
            continue;
          }
          // How far a body goes on over each floor past the portal.
          const n = alongZ ? 0 : 1;
          const depth = (q: Rect) => q[n + 2] - q[n];
          const hop = h <= HOP && depth(u) >= HOP_DEPTH;
          // A jump and a pull up, where there is no hop, onto a top with floor and room to stand
          // ONTO past its edge (a rectangle may be a sliver of it): what is climbed is dropped off.
          const s = u[n] > d[n] ? 1 : -1;
          const e = u[s > 0 ? n : n + 2];
          const [f, t] = [-RUN_UP, ONTO].map(k => at2(e + s * k));
          const pull =
            !hop && h <= PULL && Math.abs(floorAt(w, t[0], t[1], hi + PLAYER_H) - hi) < 0.1;
          if (pull || h <= DROP || (h <= deep && depth(d) >= SPAN)) {
            join(up, down, PASS.DROP);
          }
          if (hop) {
            join(down, up, PASS.HOP);
          } else if (pull) {
            // Flown as a leg: from RUN_UP short of the edge to past it.
            out[down].push({
              to: up,
              from: [f[0], lo, f[1]],
              end: [t[0], hi, t[1]],
              legs: [leap(f, t, hi, { sprint: false })],
              route: -1,
              cost: PULL_COST,
            });
          }
        }
      }
    });
  });
  return out;
};
