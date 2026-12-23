// What an open tactics map must get right before it is played, whatever its setting (the user,
// 2026-12-22): most of it floor in one piece that is walked, three wide lanes, no tight passage, one
// raised level at most on a minority of it, direct ways, no jump, room for the vehicles and a clear
// sky. A draw that fails gives way to the next seed (index.ts). No DOM, no Node API.
import { far } from '../../maths/far';
import { navOf, path } from '../../nav';
import { LANDING } from '../../tactics/data';
import { build } from '../../world';
import type { World, WorldDef } from '../../world';
import { faults } from '../validate';
import {
  APART,
  CEILING,
  DETOUR,
  LANE_W,
  OPEN_LINES,
  PASSAGE,
  RAISE,
  RAISED,
  WALKABLE,
} from './data';
import { measure } from './measure';
import { poolCells } from './pools';
import { each } from './raster';
import { SOLID } from './types';
import type { Laid, Vec3 } from './types';

/** Where squads are sent from and to: the flags, the landing zones before them, A, B and C. */
export const stops = (plan: Laid, def: WorldDef): Vec3[] => {
  const [red, blue] = def.teams.map(t => t.base);
  const d = far(blue[0] - red[0], blue[2] - red[2]);
  const [ux, uz] = [(blue[0] - red[0]) / d, (blue[2] - red[2]) / d];
  const ground = def.open!.ground;
  const { w, raster } = plan;
  return [
    red,
    blue,
    [red[0] + ux * LANDING, red[1], red[2] + uz * LANDING],
    [blue[0] - ux * LANDING, blue[1], blue[2] - uz * LANDING],
    ...plan.points.map(([x, z]): Vec3 => [
      x,
      ground + raster.h[Math.floor(x) + Math.floor(z) * w],
      z,
    ]),
  ];
};

/** The worst way over its straight line between any two stops; Infinity when one is not reached or not walked. */
export const detour = (w: World, at: Vec3[]): number => {
  const nav = navOf(w);
  let worst = 1;
  for (const [i, a] of at.entries()) {
    for (const b of at.slice(i + 1)) {
      const line = far(a[0] - b[0], a[2] - b[2]);
      if (line < 10) {
        continue;
      }
      let [long, last] = [0, a];
      for (const { to, leg } of path(nav, w, a, b)) {
        if (leg) {
          return Infinity;
        }
        long += far(to[0] - last[0], to[2] - last[2]);
        last = [...to] as Vec3;
      }
      // A point's middle may be on its building (the pad's steps, the mat): its foot counts.
      if (far(last[0] - b[0], last[2] - b[2]) > 3) {
        return Infinity;
      }
      worst = Math.max(worst, long / line);
    }
  }
  return worst;
};

/** What is wrong with the plan and `def`, its map with the buildings on: one line each, none when it is fit to play. */
export const refuse = (plan: Laid, def: WorldDef): string[] => {
  const out: string[] = [];
  const say = (ok: boolean, what: string) => ok || out.push(what);
  const m = measure(plan);
  say(m.walkable >= WALKABLE, `walkable ${m.walkable.toFixed(2)}`);
  say(m.cut === 0, `${m.cut} m2 cut off`);
  say(m.raised <= RAISED, `raised ${m.raised.toFixed(2)}`);
  say(m.lane >= LANE_W, `lanes ${m.lane} m`);
  say(m.passage >= PASSAGE, `passage ${m.passage.toFixed(1)} m`);
  say(m.sight <= OPEN_LINES, `open lines ${m.sight.toFixed(2)}`);
  const [[ax, az], [bx, bz]] = plan.bases;
  const apart = far(ax - bx, az - bz);
  say(apart >= APART[0] && apart <= APART[1], `bases ${apart.toFixed(0)} m apart`);
  const { raster: r } = plan;
  say(
    r.h.every(h => Number.isNaN(h) || (h >= 0 && h <= RAISE)),
    'more than one raised level',
  );
  let pool = true;
  for (const q of poolCells(plan.bases[0])) {
    each(r, q, i => (pool &&= r.solid[i] === SOLID.FREE && r.h[i] === 0));
  }
  say(pool, 'no room for the motor pool');
  const { ground } = def.open!;
  say(
    (def.of ?? def).brushes.every(b => b.max[1] <= ground + CEILING),
    'a solid in the planes’ sky',
  );
  if (out.length) {
    return out;
  }
  const w = build(def);
  out.push(...faults(def, w));
  const ways = detour(w, stops(plan, def));
  say(ways <= DETOUR, `detour ${ways.toFixed(3)}`);
  return out;
};
