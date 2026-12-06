// Where the xenomorphs of a wave come in (the user, 2026-11-29): far from the humans and out of their
// sight, anywhere on the map but the two bases, on a floor from which the bots can walk to them.
import { HUMANS, LAIR_CLEAR } from '.';
import { heightAt, locate, navOf } from '../nav';
import type { Vec3 } from '../nav';
import { eyeHeight } from '../physics';
import type { PlayerState } from '../types';
import { hidden } from '../world';
import type { World } from '../world';

/** Metres round each base where no xenomorph comes in: the humans' start and the old blue one. */
const BASE_CLEAR = 20;

/** The smallest floor a xenomorph comes in on, metres a side. */
const ROOM = 2;

const cache = new WeakMap<World, Vec3[]>();

/**
 * The middles of the bots' floors (nav.ts) of ROOM a side or more, away from the bases, from which a
 * path leads to the humans' base: a floor the walk cannot leave (a roof with no way down) is none.
 */
export const lairsOf = (w: World): Vec3[] => {
  const known = cache.get(w);
  if (known) {
    return known;
  }
  const nav = navOf(w);
  // Who can get to the humans' base: the base's floor, then back along every way out.
  const back: number[][] = nav.polys.map(() => []);
  nav.out.forEach((edges, i) => edges.forEach(e => back[e.to].push(i)));
  const [home] = locate(nav, w, w.def.teams[HUMANS].base);
  const reach = new Set(home < 0 ? [] : [home]);
  for (const i of reach) {
    back[i].forEach(j => reach.add(j));
  }
  const bases = w.def.teams.map(t => t.base);
  const lairs: Vec3[] = [];
  for (const i of reach) {
    const p = nav.polys[i];
    const [x0, z0, x1, z1] = p.q;
    const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2];
    // Not in the deep water (Poly.wet): it comes in on a floor.
    if (
      !p.wet &&
      x1 - x0 >= ROOM &&
      z1 - z0 >= ROOM &&
      bases.every(b => Math.hypot(b[0] - x, b[2] - z) >= BASE_CLEAR)
    ) {
      lairs.push([x, heightAt(w, p, x, z), z]);
    }
  }
  // In the order of the map, whatever order the walk found them in.
  lairs.sort((a, b) => a[0] - b[0] || a[2] - b[2] || a[1] - b[1]);
  cache.set(w, lairs);
  return lairs;
};

/**
 * The lair the `n`th xenomorph comes in at: one LAIR_CLEAR from every human and that none of them
 * sees, else the far ones alone, else the farthest. `n` walks the list with a large step so that a
 * wave spreads over the map. Undefined on a map whose bots have no floor.
 */
export const lairFor = (w: World, humans: PlayerState[], n: number): Vec3 | undefined => {
  const lairs = lairsOf(w);
  const near = (v: Vec3): number =>
    Math.min(...humans.map(h => Math.hypot(h.x - v[0], h.z - v[2])));
  const far = lairs.filter(v => near(v) >= LAIR_CLEAR);
  // From the `n`th far one on, the first none of them sees: a few sight lines, not one per lair.
  const start = (n * 7919) % Math.max(1, far.length);
  for (let k = 0; k < far.length; k++) {
    const v = far[(start + k) % far.length];
    if (humans.every(h => hidden(w, [h.x, h.y + eyeHeight(h), h.z], [v[0], v[1] + 1.2, v[2]]))) {
      return v;
    }
  }
  if (far.length) {
    return far[start];
  }
  return lairs.reduce<Vec3 | undefined>(
    (best, v) => (!best || near(v) > near(best) ? v : best),
    undefined,
  );
};
