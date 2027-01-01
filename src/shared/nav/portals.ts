import { CLIMB_INSET } from '../constants/movement';
import { FALL_SAFE } from '../constants/health';
import { PLAYER_H, STEP_H } from '../constants/core';
import { floorAt, gravity } from '../physics';
import { clear } from '../physics/collision';
import { climbOf, leap } from '../routes/legs';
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
  PACE,
  PORTAL,
  PULL,
  PULL_COST,
  RUN_UP,
  SPAN,
} from './constants';
import { CLIMB_COST, CLIMB_MIN, FOOT, holds, roomy } from './climb';
import { heightAt } from './geometry';
import { SWIM_OFF, outOf } from './swim';
import { TICK_HZ } from '../constants/core';

/**
 * Metres apart two ways out of the water onto the same top start, at least, and the metres round a
 * start where none was found within which no other is looked for.
 */
const [EXIT_GAP, DEAD_GAP] = [2, 0.75];

/** Yaw from a toward b: yaw 0 looks toward -z. */
const toward = (a: [number, number], b: [number, number]): number =>
  Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]));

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
 * fall that does not hurt, jumped up onto a box of HOP at most. With `climbs` (the xeno's
 * mesh), a wall it climbs (climb.ts) is a link up whatever its height, in place of a pull up. Deep
 * water (Poly.wet) is jumped into from any top, and left onto a top where a swimmer of the class
 * climbs out with the real physics (swim.ts).
 */
export const portals = (
  w: World,
  polys: Poly[],
  grid: Map<number, number[]>,
  climbs = false,
): Edge[][] => {
  const out: Edge[][] = polys.map(() => []);
  // Where the ways out of the water tried so far start, the top each is onto and whether it is one.
  const exits: [x: number, z: number, top: number, ok: boolean][] = [];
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
          if (polys[up].wet || polys[down].wet) {
            if (polys[down].wet && !polys[up].wet) {
              join(up, down, PASS.DROP);
              // Out onto a box's top: swum at square to its face, from SWIM_OFF off it.
              const n = alongZ ? 0 : 1;
              const s = u[n] > d[n] ? 1 : -1;
              const e = u[s > 0 ? n : n + 2];
              const [f, t] = [at2(e - s * SWIM_OFF), at2(e + s * ONTO)];
              // A way out onto the same top from within EXIT_GAP is one already: the water's
              // rectangles, cut round an islet's strips, face its walls many times over.
              // A failed one close by fails here too.
              const known = exits.some(
                ([x, z, y, ok]) =>
                  y === hi && (x - f[0]) ** 2 + (z - f[1]) ** 2 < (ok ? EXIT_GAP : DEAD_GAP) ** 2,
              );
              const ticks =
                polys[up].r || known ? -1 : outOf(w, climbs, f[0], f[1], toward(f, t), hi);
              if (!polys[up].r && !known) {
                exits.push([f[0], f[1], hi, ticks > 0]);
              }
              if (ticks > 0) {
                out[down].push({
                  to: up,
                  from: [f[0], lo, f[1]],
                  end: [t[0], hi, t[1]],
                  legs: [climbOf(f, t, hi)],
                  route: -1,
                  cost: ticks / TICK_HZ,
                });
              }
            }
            continue;
          }
          // A floor between the two, over the lower one at its edge, or a step up from the higher
          // (a deck over a deck, the next row of a wing over the sand): no way.
          const [lx, lz] = [0, 1].map(n =>
            Math.min(Math.max(n ? mz : mx, d[n] + INSIDE), d[n + 2] - INSIDE),
          );
          if (floorAt(w, lx, lz, hi + STEP_H + 0.1) > lo + STEP_H) {
            continue;
          }
          // Under what goes on over it (a flight of hung steps, from one of them to the ground beneath): a body off
          // the edge has no room to come down by, a step above it, as it is looked for again on the way (clear). In the city's capture the flag alone: the other maps keep the mesh
          // their bots were judged on.
          if (w.def.lanes && !clear(w, lx, lz, hi + STEP_H, hi + STEP_H + PLAYER_H)) {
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
          const room = Math.abs(floorAt(w, t[0], t[1], hi + PLAYER_H) - hi) < 0.1;
          const pull = !hop && h <= PULL && room;
          if (pull || h <= DROP || (h <= deep && depth(d) >= SPAN)) {
            join(up, down, PASS.DROP);
          }
          // The xeno's climb: from FOOT off the face, square to it, onto the top.
          const foot = at2(e - s * FOOT);
          const side = n === 0 ? (s > 0 ? 1 : 2) : s > 0 ? 3 : 4;
          if (hop) {
            join(down, up, PASS.HOP);
          } else if (
            climbs &&
            h > CLIMB_MIN &&
            room &&
            roomy(w, at2(e + s * CLIMB_INSET), n, hi) &&
            clear(w, t[0], t[1], hi + 0.01, hi + PLAYER_H) &&
            holds(w, foot[0], foot[1], side, lo, hi)
          ) {
            out[down].push({
              to: up,
              from: [foot[0], lo, foot[1]],
              end: [t[0], hi, t[1]],
              legs: [climbOf(foot, t, hi)],
              route: -1,
              cost: h / PACE + CLIMB_COST,
            });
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
