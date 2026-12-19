// The zone's place on a map: host and test code only (it reads the nav, which the browser entry
// does not carry). The client gets the foot from the roster (protocol/text.ts) and draws from that.
import { floorAt } from '../physics/collision';
import { locate, navOf } from '../nav';
import type { World } from '../world';
import { ZONE_LOOK, ZONE_REACH } from './data';
import type { Vec3 } from '.';

const zones = new WeakMap<World, Vec3>();

/** The nav rectangles a body walking, jumping and dropping gets to from rectangle `from`. */
const reachedFrom = (w: World, from: number): Set<number> => {
  const nav = navOf(w);
  const seen = new Set([from]);
  const todo = [from];
  while (todo.length) {
    for (const e of nav.out[todo.pop()!]) {
      if (!seen.has(e.to)) {
        seen.add(e.to);
        todo.push(e.to);
      }
    }
  }
  return seen;
};

/**
 * The foot of the map's zone: the middle of its two flag stands, on the highest floor under it no
 * more than ZONE_LOOK over the higher stand (a roof or the relief's ground), above the water and
 * the void, and a floor both teams get to from their spawns. Failing that (a gap, a platform no
 * route reaches: some generated maps, zone.gen.test.ts), the nearest such floor within ZONE_REACH,
 * on rings a metre apart round the middle. With none reached, the nearest floor at all.
 */
export const zoneOf = (w: World): Vec3 => {
  let at = zones.get(w);
  if (!at) {
    const [a, b] = [w.def.teams[0].base, w.def.teams[1].base];
    const [x, z] = [(a[0] + b[0]) / 2, (a[2] + b[2]) / 2];
    const top = Math.max(a[1], b[1]) + ZONE_LOOK;
    const first: Vec3 = [x, floorAt(w, x, z, top), z];
    let shared: Set<number> | undefined;
    // Above the void and the water; `strict` adds the nav's word: a floor both spawns get to.
    const fair = (v: Vec3, strict: boolean): boolean => {
      if (!(v[1] > w.def.floor) || (w.def.water !== undefined && !(v[1] > w.def.water))) {
        return false;
      }
      if (!strict) {
        return true;
      }
      const nav = navOf(w);
      const [poly, onto] = locate(nav, w, v);
      if (poly < 0 || Math.hypot(onto[0] - v[0], onto[1] - v[1], onto[2] - v[2]) >= 0.5) {
        return false;
      }
      shared ??= w.def.teams
        .map(t =>
          reachedFrom(w, locate(nav, w, [t.spawns[0][0], t.spawns[0][1], t.spawns[0][2]])[0]),
        )
        .reduce((p, q) => new Set([...p].filter(i => q.has(i))));
      return shared.has(poly);
    };
    const find = (strict: boolean): Vec3 | undefined => {
      if (fair(first, strict)) {
        return first;
      }
      for (let r = 1; r <= ZONE_REACH; r++) {
        const n = Math.ceil(2 * Math.PI * r);
        for (let k = 0; k < n; k++) {
          const [px, pz] = [
            x + r * Math.sin((2 * Math.PI * k) / n),
            z - r * Math.cos((2 * Math.PI * k) / n),
          ];
          const v: Vec3 = [px, floorAt(w, px, pz, top), pz];
          if (fair(v, strict)) {
            return v;
          }
        }
      }
      return undefined;
    };
    at = find(true) ?? find(false) ?? first;
    zones.set(w, at);
  }
  return at;
};
