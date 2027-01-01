import { BEACH, HULL, ZED } from '../beach';
import { HIGHLINE } from '../map';
import { MOON, MOON_SURVIVAL, hops } from '../moon';
import { KITS, ROLE } from '../kit';
import { ground } from '../relief';
import { CROWN, ISLETS, WAYS, twin } from '../routes/seraph';
import { LAGOON } from '../routes/lagoon';
import { UP, flip } from '../routes/highline';
import { leap, mirror } from '../routes/legs';
import type { Leg } from '../routes/legs';
import { SERAPH, ZED as SERAPH_ZED } from '../seraph';
import { whileOpen } from '../weak';
import { ownOf } from '../world';
import type { World } from '../world';
import type { Nav, Vec3 } from './types';
import { HIGH_ROAD, LEAP, PACE, PORTAL, TRICK } from './constants';
import { ACROSS, CROSSINGS, ROUTES, end } from './crossings';
import { flat, floors } from './geometry';
import { cells, portals } from './portals';
import { locate } from './locate';
import { stepOffs } from './off';

/**
 * Adds a route's legs from `start` as links: a jump with the run up to it, a slide; the runs
 * between are the mesh's. With `toll`, the first is a crossing's (see Edge.toll). With `drops`, a
 * run from one floor onto another is a link too: a drop the mesh has no portal for.
 */
const links = (
  nav: Nav,
  w: World,
  start: Vec3,
  legs: Leg[],
  route = -1,
  toll = false,
  drops = false,
): void => {
  let at = start;
  legs.forEach((l, k) => {
    const next = legs[k + 1];
    if (l.k === 'go' && ((next?.k === 'leap' && next.sprint) || l.bend)) {
      return;
    }
    const run = legs[k - 1]?.k === 'go' && l.k === 'leap' && l.sprint;
    // The run-up: the run before the jump and the corners (Leg.bend) before that run.
    let first = run ? k - 1 : k;
    const bends = (b: Leg | undefined) => b?.k === 'go' && !!b.bend;
    while (run && bends(legs[first - 1])) {
      first--;
    }
    // A run-up's start: the run before the jump left `at` where it was.
    const from = at;
    if (l.k !== 'go' || drops) {
      const [i] = locate(nav, w, from);
      const [j] = locate(nav, w, end(l));
      if (i >= 0 && j >= 0 && (l.k !== 'go' || i !== j)) {
        const tricky =
          l.k === 'hang' ||
          (l.k === 'leap' &&
            (l.dash !== undefined || l.double !== undefined || l.run || !!l.kicks));
        const pts = [from, ...legs.slice(first, k + 1).map(end)];
        let len = 0;
        for (let n = 1; n < pts.length; n++) {
          len += flat(pts[n - 1][0], pts[n - 1][2], pts[n][0], pts[n][2]);
        }
        nav.out[i].push({
          to: j,
          from,
          end: end(l),
          legs: legs.slice(first, k + 1),
          route,
          cost: len / PACE + (tricky ? TRICK : LEAP),
          ...(toll && k === 0 ? { toll } : {}),
        });
      }
    }
    at = end(l);
  });
};

const build = (w: World, climbs: boolean): Nav => {
  const polys = floors(w);
  const grid = new Map<number, number[]>();
  polys.forEach((p, i) =>
    cells(p.q, PORTAL, k => {
      const list = grid.get(k);
      if (list) {
        list.push(i);
      } else {
        grid.set(k, [i]);
      }
    }),
  );
  const route = new Int8Array(polys.length).fill(-1);
  const nav: Nav = {
    polys,
    out: portals(w, polys, grid, climbs),
    grid,
    route,
    ways: ROUTES.length,
    // A metre swum, against one run at PACE: the class's swim (kit.ts).
    swim: Math.max(1, PACE / KITS[climbs ? ROLE.XENO : ROLE.MARINE].swim),
  };
  // A generated map's jumps (gen/): no route's, each flown from its run-up as a route's leap.
  for (const { from, legs } of w.def.jumps ?? []) {
    links(nav, w, from, legs);
  }
  // The xeno's own, up to the tops no wall leads to.
  for (const { from, legs } of climbs ? (w.def.perches ?? []) : []) {
    links(nav, w, from, legs);
  }
  // The insurgent city's ways in capture the flag (revolt/ctf.ts): the floors each crosses the middle by.
  const lanes = w.def.lanes ?? [];
  if (lanes.length) {
    nav.ways = lanes.length;
    polys.forEach(({ q, y }, i) => {
      route[i] = lanes.findIndex(boxes =>
        boxes.some(
          ([x0, x1, y0, y1, z0, z1]) =>
            q[0] <= 0 &&
            q[2] >= 0 &&
            q[0] >= x0 &&
            q[2] <= x1 &&
            y >= y0 &&
            y <= y1 &&
            q[1] >= z0 &&
            q[3] <= z1,
        ),
      );
    });
  }
  // A generated map's routes (gen/): each chain's legs its route's, a run onto another floor a
  // link too (the crossings between its roofs are runs, its jumps leaps).
  const routes = w.def.routes ?? [];
  if (routes.length) {
    nav.ways = routes.length;
    routes.forEach((chains, k) => {
      for (const { from, legs } of chains) {
        links(nav, w, from, legs, k, false, true);
      }
    });
  }
  if (lanes.length) {
    stepOffs(nav, w, w.def.teams[0].base);
  }
  if (ownOf(w.def) === HIGHLINE) {
    const [red] = w.def.teams;
    for (const f of [(l: Leg) => l, flip]) {
      const z = (p: Vec3): Vec3 => (f === flip ? [p[0], p[1], 240 - p[2]] : p);
      ROUTES.forEach((r, k) => {
        const [sx, sy, sz] = red.spawns[r.start];
        links(nav, w, z([sx, sy, sz]), r.out.map(f), k);
        if (r.flag.length) {
          links(nav, w, z(red.base), [...r.flag, ...r.out].map(f), k);
        }
        links(nav, w, z(r.mid), r.in.map(f), k);
      });
      for (const u of Object.values(UP)) {
        links(nav, w, z(u.from), u.legs.map(f));
      }
    }
  }
  // A definition built on the moon's own (WorldDef.of: the tactics' with its buildings) is the moon's too.
  const own = ownOf(w.def);
  if (own === MOON || own === MOON_SURVIVAL) {
    // A rectangle across the rille's middle line, within one of them.
    polys.forEach(({ q }, i) => {
      const a = ACROSS.find(([x0, x1]) => q[0] < x1 && q[2] > x0 && q[1] < 140 && q[3] > 140);
      if (a) {
        route[i] = a[2];
      }
    });
    // The jumps between the rift's islands, both ways and both sides: a run-up of 6 m, then the leap.
    for (const { from, to, sprint } of hops()) {
      for (const [a, b] of [
        [from, to],
        [to, from],
      ]) {
        for (const side of [1, -1]) {
          const [ax, az, bx, bz] = [a[0], 140 + side * a[1], b[0], 140 + side * b[1]];
          const l = Math.hypot(bx - ax, bz - az);
          const [sx, sz] = [ax - (6 * (bx - ax)) / l, az - (6 * (bz - az)) / l];
          const y = Math.max(ground(w, bx, bz), 0);
          links(
            nav,
            w,
            [sx, Math.max(ground(w, sx, sz), 0), sz],
            [leap([ax, az], [bx, bz], y, { sprint })],
          );
        }
      }
    }
    for (const [k, [x, y, z], legs] of CROSSINGS) {
      links(nav, w, [x, y, z], legs, k, true);
      links(
        nav,
        w,
        [x, y, 280 - z],
        legs.map(l => mirror(l, 280)),
        k,
        true,
      );
    }
  }
  if (w.def === BEACH) {
    // Landfall's five ways across the wreck's line, a route each: the high road (up a wing and
    // through the gallery, or any floor over the hold), the hold, the west gap with the tail's
    // inside, the east gap with the nose's, and round the tail by the lagoon. A team's bots
    // take them by their place in it (Bot.mate modulo the ways).
    const [[tail], [west, east]] = HULL.sections;
    nav.ways = 5;
    polys.forEach(({ q, y, r }, i) => {
      if (q[1] <= ZED / 2 && q[3] >= ZED / 2) {
        const x = (q[0] + q[2]) / 2;
        route[i] = !r && y > HIGH_ROAD ? 0 : x < tail ? 4 : x < west ? 2 : x < east ? 1 : 3;
      }
    });
    const [x, z] = LAGOON.start;
    for (const blue of [false, true]) {
      const legs = [...LAGOON.out, ...LAGOON.in.map(l => mirror(l, ZED))];
      const sz = blue ? ZED - z : z;
      links(
        nav,
        w,
        [x, ground(w, x, sz), sz],
        blue ? legs.map(l => mirror(l, ZED)) : legs,
        4,
        true,
      );
    }
  }
  // The tactics' Seraphfall with its buildings (WorldDef.of) is Seraphfall's too (the Seraphfall lot, 2026-12-20).
  if (own === SERAPH) {
    // Seraphfall's three routes (routes/seraph.ts), an index each as HIGHLINE's: the Halo over the
    // back, the Ribs through the chest, the Chains under it. The Chains' stair and its walk round
    // are the mesh's own, so a bot always has a way; the links are the fast lines. The floors on
    // the centre line are each route's crossing.
    nav.ways = WAYS.length;
    const [red] = w.def.teams;
    const line = SERAPH_ZED / 2;
    polys.forEach(({ q, y }, i) => {
      if (q[1] <= line && q[3] >= line) {
        route[i] = WAYS.findIndex(r => r.mid[1] === y);
      }
    });
    for (const f of [(l: Leg) => l, twin]) {
      const z = (p: Vec3): Vec3 => (f === twin ? [p[0], p[1], SERAPH_ZED - p[2]] : p);
      WAYS.forEach((r, k) => {
        const [sx, sy, sz] = red.spawns[r.start];
        links(nav, w, z([sx, sy, sz]), r.out.map(f), k);
        links(nav, w, z(r.mid), r.in.map(f), k);
      });
      // The spur up to the ring and its double damage, and down from it: nobody's route. The drop
      // off the crown's arc onto the skull has no portal (the arc does not touch it), and without
      // it a bot on the ring had no way off (#713). So are Hell's islets and their pickups; the
      // crust's stair back up is the mesh's own.
      links(nav, w, z(CROWN.from), CROWN.up.map(f));
      links(nav, w, z(end(CROWN.up.at(-1)!)), CROWN.down.map(f), -1, false, true);
      for (const { from, legs } of ISLETS) {
        links(nav, w, z(from), legs.map(f));
      }
    }
  }
  return nav;
};

const built = new WeakMap<World, Nav>();
const climbed = new WeakMap<World, Nav>();

/** Whether the bots' map of a world is built. */
export const navBuilt = (w: World, climbs = false): boolean => (climbs ? climbed : built).has(w);

/**
 * The bots' map of a world, built once per world: with `climbs`, the xeno's, where it climbs
 * the walls it holds instead of jumping up the low ones (climb.ts).
 */
export const navOf = (w: World, climbs = false): Nav => {
  const maps = climbs ? climbed : built;
  let nav = maps.get(w);
  if (!nav) {
    // Every weak spot open: a closed one bars its own floors (geometry.ts).
    nav = whileOpen(w, () => build(w, climbs));
    maps.set(w, nav);
  }
  return nav;
};
