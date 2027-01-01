import { PLAYER_H, STEP_H } from '../constants/core';
import { floorAt } from '../physics';
import { clear } from '../physics/collision';
import { go } from '../routes/legs';
import type { World } from '../world';
import type { Nav, Vec3 } from './types';
import { DOWN, PACE } from './constants';
import { locate } from './locate';

/** Metres past a top's edge a body steps off it, nearest first, and the highest it steps off from. */
const PAST = [0.6, 0.9, 1.3];
const HIGHEST = 5;

/** The rectangles with a way to `to`. */
const reaching = (nav: Nav, to: number): Uint8Array => {
  const back: number[][] = nav.polys.map(() => []);
  nav.out.forEach((edges, i) => edges.forEach(e => back[e.to].push(i)));
  const met = new Uint8Array(nav.polys.length);
  met[to] = 1;
  const queue = [to];
  for (let i = queue.pop(); i !== undefined; i = queue.pop()) {
    for (const j of back[i]) {
      if (!met[j]) {
        met[j] = 1;
        queue.push(j);
      }
    }
  }
  return met;
};

/**
 * A step off every small top no portal leaves (a sign's post, a signal's head, a chair on a table): one a
 * hand may catch in passing, where a bot then stood for good. Straight off a side, down to a floor with a
 * way to `goal`, where a body has room to come down.
 */
export const stepOffs = (nav: Nav, w: World, goal: Vec3): void => {
  const [to] = locate(nav, w, goal);
  if (to < 0) {
    return;
  }
  const met = reaching(nav, to);
  nav.polys.forEach(({ q, y, r }, i) => {
    if (met[i] || r) {
      return;
    }
    const [cx, cz] = [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2];
    for (const d of PAST) {
      for (const [x, z] of [
        [q[2] + d, cz],
        [q[0] - d, cz],
        [cx, q[3] + d],
        [cx, q[1] - d],
      ]) {
        const floor = floorAt(w, x, z, y + 0.1);
        if (
          y - floor <= STEP_H ||
          y - floor > HIGHEST ||
          !clear(w, x, z, floor + 0.01, y + PLAYER_H)
        ) {
          continue;
        }
        const [j, on] = locate(nav, w, [x, floor, z]);
        if (j < 0 || !met[j] || Math.abs(on[1] - floor) > STEP_H) {
          continue;
        }
        const end: Vec3 = [x, floor, z];
        nav.out[i].push({
          to: j,
          from: [cx, y, cz],
          end,
          legs: [go(x, z, floor, false)],
          route: -1,
          cost: d / PACE + DOWN,
        });
        return;
      }
    }
  });
};
