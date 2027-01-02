// The bots in the landing (mode 'assault', docs/ASSAULT.md "Bots"): what a bot knows of it, the
// roles the room deals each team once a tick (who mans each standing bunker's gun, who holds which
// zone, which gully each attacker climbs), the cover spots up each gully's lane, the spots in a
// zone, the way off a marked shell and a gunner's target. Pure: the bot goes by them (goal.ts).
import { inHold } from '../../assault';
import { GUN_DOWN, GUN_PITCH, GUN_RANGE, GUN_YAW, WIRE_PAST } from '../../assault/data';
import { gunSpot, gunsOf, holderOf } from '../../assault/gun';
import type { GunHeat, GunPlace } from '../../assault/gun';
import type { LaneState } from '../../assault/lanes';
import type { Assault } from '../../assault/match';
import type { AssaultDef, BunkerDef, HoldZone, Seat, WireRun } from '../../assault/types';
import { outOfWire, wireAt } from '../../assault/wire';
import { LOW_EYE } from '../../constants/movement';
import { canStand } from '../../physics/collision';
import { heightOf } from '../../physics/state';
import { locate, navOf } from '../../nav';
import type { Vec3 } from '../../nav';
import { NOBODY } from '../../types';
import type { PlayerState } from '../../types';
import { ground } from '../../relief';
import { hidden } from '../../world';
import type { World } from '../../world';
import { flat, toward, turn } from '../geometry';
import type { Role, Seen, Squad } from '../types';
import {
  ALARM_R,
  BACK,
  COVER_GRID,
  COVER_LANE,
  COVER_MAX,
  COVER_MIN,
  COVER_SIDE,
  COVER_STEP,
  DOOR_INNER,
  DOOR_OUT,
  DOOR_Y,
  FRONT,
  GUN_CHEST,
  GUN_LOW,
  HOLD_EDGE,
  HOLD_TRIES,
  HOLD_UP,
  EXIT_PAST,
  FLEE_TURNS,
  INSIDE_R,
  NEST_SIDE,
  RALLY_BACK,
  RALLY_FAN,
  SHELL_PAST,
  SHELL_SHY,
  WAIST,
} from './data';

/** What a bot knows of the landing this tick. */
export interface AssaultSight {
  def: AssaultDef;
  /** The team that lands this round. */
  attack: number;
  /** Each bunker fell this round. */
  fallen: readonly boolean[];
  /** Each gun of gunsOf(), the bunkers' then the nests': its gunner and heat. */
  guns: readonly GunHeat[];
  /** The marked spots of the shells announced (their warning on), on the ground. */
  shells: readonly Vec3[];
  /** Ticks into the round, and each lane's times (assault/lanes.ts). */
  t: number;
  lanes: readonly LaneState[];
}

/** The landing as its bots see it: the shells only once announced, as the snapshot tells it. */
export const landSight = (a: Assault): AssaultSight => {
  return {
    def: a.def,
    attack: a.attack,
    fallen: a.fallen,
    guns: a.guns,
    t: a.t,
    lanes: a.lanes,
    shells: a.announced().map(({ x, y, z }): Vec3 => [x, y, z]),
  };
};

/** The gunner's place of the gun on `seat`, as a point. */
export const gunAt = (seat: Seat): Vec3 => {
  const { x, y, z } = gunSpot(seat);
  return [x, y, z];
};

/** The bunkers that still hold, by index. */
export const standing = (a: AssaultSight): number[] => a.fallen.flatMap((f, k) => (f ? [] : [k]));

/** Whether an attacker up is short of the cliffs: on the beach or running in. */
export const onBeach = (a: AssaultSight, players: readonly Seen[]): boolean => {
  const wall = Math.min(...a.def.gullies.map(g => g[0]));
  return players.some(o => o.team === a.attack && !o.state.down && o.state.x < wall);
};

/** The standing bunkers an attacker up is at: in their zones, or ALARM_R metres off them at most. */
export const alarms = (a: AssaultSight, players: readonly Seen[]): number[] =>
  standing(a).filter(k => {
    const { at, r } = a.def.bunkers[k].zone;
    const near = { at, r: r + ALARM_R };
    return players.some(o => o.team === a.attack && !o.state.down && inHold(near, o.state));
  });

/**
 * A team's roles in the landing this tick, the same in every bot's head. Attackers ('attack'): each
 * its gully, the bots of the team in the order of their ids (down ones too) spread over the
 * gullies in turn. Defenders: each gun of a standing bunker ('gunner'), the bunkers' own then the
 * nests', to the bot on it, else, when no one of the team holds it, to the bot up that had it in
 * `last`, else to the nearest bot up that has no gun, never a xeno (it mans none). A nest is manned
 * only while an attacker is on the beach (onBeach()), one bot staying on foot. The others ('hold')
 * split between the bunkers an attacker is at (alarms()), else between all that stand, in the order
 * of their ids while the summit is locked, then all hold the summit (post -1).
 */
export const landSquad = (
  team: number,
  players: readonly Seen[],
  a: AssaultSight,
  last?: Squad,
): Squad => {
  const roles = new Map<number, Role>();
  const posts = new Map<number, number>();
  // Sorted by id, so a tie goes the same way in every head (the sort keeps the order).
  const mine = players.filter(o => o.team === team && o.bot).sort((p, q) => p.id - q.id);
  if (team === a.attack) {
    const n = Math.max(1, a.def.gullies.length);
    mine.forEach((o, k) => {
      roles.set(o.id, 'attack');
      posts.set(o.id, k % n);
    });
    return { roles, posts };
  }
  const up = mine.filter(o => !o.state.down);
  const hands = up.filter(o => !o.xeno);
  const ids = new Set(players.filter(o => o.team === team).map(o => o.id));
  const held = new Set<number>();
  const places = gunsOf(a.def);
  const beach = onBeach(a, players);
  const open = places.flatMap((g, k) => (a.fallen[g.of] ? [] : [k]));
  // Whoever sits at a gun first: none is called off it to another.
  for (const k of open) {
    const by = a.guns[k].by;
    if (by !== NOBODY && ids.has(by) && holderOf(a.attack, false) === team) {
      held.add(by);
      if (up.some(o => o.id === by) && (beach || !places[k].nest)) {
        roles.set(by, 'gunner');
        posts.set(by, k);
      }
    }
  }
  for (const k of open.filter(j => a.guns[j].by === NOBODY || !held.has(a.guns[j].by))) {
    if (places[k].nest && (!beach || roles.size + 1 >= up.length)) {
      break;
    }
    // The bot that had it keeps it while it is up: two at the same distance do not swap it.
    const kept = hands.find(
      o => last?.roles.get(o.id) === 'gunner' && last.posts?.get(o.id) === k && !roles.has(o.id),
    );
    const at = gunAt(places[k].gun);
    const near = (o: Seen) => Math.hypot(o.state.x - at[0], o.state.y - at[1], o.state.z - at[2]);
    const pick = kept
      ? { o: kept }
      : hands
          .filter(o => !roles.has(o.id) && !held.has(o.id))
          .map(o => ({ o, d: near(o) }))
          .sort((p, q) => p.d - q.d)[0];
    if (pick) {
      roles.set(pick.o.id, 'gunner');
      posts.set(pick.o.id, k);
    }
  }
  const alarm = alarms(a, players);
  const zones = a.fallen.some(Boolean) ? [-1] : alarm.length ? alarm : standing(a);
  up.filter(o => !roles.has(o.id)).forEach((o, k) => {
    roles.set(o.id, 'hold');
    posts.set(o.id, zones[k % zones.length]);
  });
  return { roles, posts };
};

/** The zone of post `k`: bunker k's, or the summit's for -1. */
export const zoneOfPost = (def: AssaultDef, k: number): HoldZone =>
  k < 0 ? def.summit : def.bunkers[k].zone;

/** A spot of the grid a gully, and the guns (a bit each, by gunsOf()'s order) that see a man crouched there. */
interface Spot {
  at: Vec3;
  seen: number;
}

interface Covers {
  spots: Spot[][];
  /** The spots hidden from a set of guns, by its bits: a list a gully. */
  against: Map<number, Vec3[][]>;
}

const covers = new WeakMap<World, Covers>();

/** The guns that see a man crouched at `at` (feet), a bit each by gunsOf()'s order. */
export const seenBy = (w: World, def: AssaultDef, [x, y, z]: Vec3, guns = -1): number =>
  gunsOf(def).reduce(
    (m, { gun }, k) =>
      (guns >> k) & 1 && !hidden(w, [gun[0], gun[1], gun[2]], [x, y + LOW_EYE, z])
        ? m | (1 << k)
        : m,
    0,
  );

const spotsOf = (w: World, def: AssaultDef): Spot[][] => {
  const nav = navOf(w);
  const shore = Math.min(...def.barges.map(b => b.to[0]));
  return def.gullies.map(([gx, gy, gz]) => {
    const out: Spot[] = [];
    for (let x = shore + COVER_GRID; x <= gx - COVER_MIN; x += COVER_GRID) {
      for (let z = gz - COVER_LANE; z <= gz + COVER_LANE; z += COVER_GRID) {
        const g = ground(w, x, z);
        const [i, on] = locate(nav, w, [x, g > -Infinity ? g : gy, z]);
        if (
          i < 0 ||
          flat(on[0], on[2], x, z) >= 0.5 ||
          !canStand({ x: on[0], y: on[1], z: on[2] }, w)
        ) {
          continue;
        }
        out.push({ at: on, seen: seenBy(w, def, on) });
      }
    }
    return out;
  });
};

/**
 * The cover spots up gully `g`'s lane (AssaultDef.gullies), in the order of x: points of the mesh
 * from the shore to COVER_MIN short of the gully's point, within COVER_LANE of its z, at which a
 * body stands (canStand()) and a crouched eye (LOW_EYE) is hidden from the guns of the bits `guns`
 * (gunsOf()'s order), every gun by default. Worked out once a world.
 */
export const coverOf = (w: World, def: AssaultDef, g: number, guns = -1): Vec3[] => {
  let all = covers.get(w);
  if (!all) {
    all = { spots: spotsOf(w, def), against: new Map() };
    covers.set(w, all);
  }
  let list = all.against.get(guns);
  if (!list) {
    list = all.spots.map(l => l.filter(s => !(s.seen & guns)).map(s => s.at));
    all.against.set(guns, list);
  }
  return list[g] ?? [];
};

/**
 * The cover spot a bot at `p` makes for next on its lane at z `lane`: of `spots` at least COVER_MIN
 * ahead of it along x, the nearest to the point COVER_STEP ahead on the lane (metres across
 * counting COVER_SIDE, and metres past COVER_MAX twice); none when there is none ahead.
 */
export const nextCover = (
  spots: readonly Vec3[],
  p: { x: number; z: number },
  lane: number,
): Vec3 | undefined => {
  let best: Vec3 | undefined;
  let score = Infinity;
  for (const s of spots) {
    const ahead = s[0] - p.x;
    if (ahead >= COVER_MIN) {
      const d =
        Math.abs(ahead - COVER_STEP) +
        Math.max(0, ahead - COVER_MAX) +
        COVER_SIDE * Math.abs(s[2] - lane);
      if (d < score) {
        [best, score] = [s, d];
      }
    }
  }
  return best;
};

/**
 * The bunker whose inside `v` (feet) is in, -1 for none: on its floor's level (within DOOR_Y of its
 * gunner's place), on the door's side of it (FRONT), within INSIDE_R of it and in sight of it at
 * WAIST, and not at its door (BunkerDef.door, DOOR_OUT). The mesh runs under the casemates' walls: a bot inside goes out by the door,
 * and none is sent in but to the gun.
 */
export const insideOf = (w: World, def: AssaultDef, v: Vec3): number =>
  def.bunkers.findIndex(b => {
    const g = gunAt(b.gun);
    return (
      Math.abs(v[1] - g[1]) <= DOOR_Y &&
      alongOf(b, v) >= FRONT &&
      alongOf(b, v) <= BACK &&
      flat(v[0], v[2], g[0], g[2]) <= INSIDE_R &&
      flat(v[0], v[2], b.door[0], b.door[2]) >= DOOR_OUT &&
      !hidden(w, [v[0], v[1] + WAIST, v[2]], [g[0], g[1] + WAIST, g[2]])
    );
  });

/** Whether `p` stands on the straight walk from nest `g`'s door to its gunner's place, or NEST_SIDE off it at most. */
export const inNest = (g: GunPlace, p: { x: number; y: number; z: number }): boolean => {
  const to = gunAt(g.gun);
  const [ax, az] = [to[0] - g.door[0], to[2] - g.door[2]];
  const k = ((p.x - g.door[0]) * ax + (p.z - g.door[2]) * az) / (ax * ax + az * az || 1);
  const u = Math.max(0, Math.min(1, k));
  return (
    Math.abs(p.y - to[1]) <= DOOR_Y &&
    flat(p.x, p.z, g.door[0] + ax * u, g.door[2] + az * u) <= NEST_SIDE
  );
};

/** How far along from bunker `b`'s gunner's place (0) to its door (1) the point `v` lies. */
export const alongOf = (b: BunkerDef, v: Vec3): number => {
  const g = gunAt(b.gun);
  const [ax, az] = [b.door[0] - g[0], b.door[2] - g[2]];
  return ((v[0] - g[0]) * ax + (v[2] - g[2]) * az) / (ax * ax + az * az || 1);
};

/**
 * The way out of bunker `b` from its inside: the point in line with its door, DOOR_INNER of the way
 * from the gunner's place to the door (a straight walk from anywhere inside), then the door, then
 * EXIT_PAST beyond it along the same line, on the ground (from there the mesh's ways keep off its
 * walls).
 */
export const exitOf = (w: World, b: BunkerDef): [inner: Vec3, door: Vec3, past: Vec3] => {
  const g = gunAt(b.gun);
  const [ax, az] = [b.door[0] - g[0], b.door[2] - g[2]];
  const l = Math.hypot(ax, az) || 1;
  const [x, z] = [b.door[0] + (ax / l) * EXIT_PAST, b.door[2] + (az / l) * EXIT_PAST];
  const h = ground(w, x, z);
  return [
    [g[0] + ax * DOOR_INNER, g[1], g[2] + az * DOOR_INNER],
    b.door,
    [x, h > -Infinity ? h : b.door[1], z],
  ];
};

/**
 * A spot of the mesh in zone `z`, drawn with `rnd` on the ground (or the zone's level where there is
 * none): within its radius less HOLD_EDGE of its middle,
 * in the zone (inHold()) and no more than HOLD_UP over its foot (off the casemates' roofs and
 * berms, where the mesh's ways run through their walls), where a body stands (canStand()), outside
 * every bunker (insideOf()). After HOLD_TRIES draws, the zone's foot,
 * or the door of the bunker it is inside.
 */
export const holdSpot = (
  w: World,
  def: AssaultDef,
  z: HoldZone,
  rnd: () => number,
  climbs = false,
): Vec3 => {
  const nav = navOf(w, climbs);
  for (let k = 0; k < HOLD_TRIES; k++) {
    const r = Math.max(0, z.r - HOLD_EDGE) * Math.sqrt(rnd());
    const a = 2 * Math.PI * rnd();
    const [x, y] = [z.at[0] + r * Math.sin(a), z.at[2] - r * Math.cos(a)];
    const g = ground(w, x, y);
    const v: Vec3 = [x, g > -Infinity ? g : z.at[1], y];
    const [i, on] = locate(nav, w, v);
    if (
      i >= 0 &&
      flat(on[0], on[2], v[0], v[2]) < 0.5 &&
      inHold(z, { x: on[0], y: on[1], z: on[2] }) &&
      on[1] <= z.at[1] + HOLD_UP &&
      canStand({ x: on[0], y: on[1], z: on[2] }, w) &&
      insideOf(w, def, on) < 0
    ) {
      return on;
    }
  }
  const k = insideOf(w, def, z.at);
  return k < 0 ? z.at : def.bunkers[k].door;
};

const rallies = new WeakMap<World, Vec3[][]>();

/**
 * Where the attackers gather before they go for the summit once a bunker fell (the first fallen),
 * one point a gully: RALLY_BACK short of the summit, on the line from the bunker's zone turned
 * RALLY_FAN a gully either way of the middle one, on the mesh; so that they come at it from
 * several sides at once. Worked out once a world.
 */
export const ralliesOf = (w: World, a: AssaultSight): Vec3[] => {
  let all = rallies.get(w);
  if (!all) {
    const [sx, sy, sz] = a.def.summit.at;
    const n = a.def.gullies.length;
    all = a.def.bunkers.map(({ zone }) => {
      const [bx, , bz] = zone.at;
      const d = Math.max(1, flat(sx, sz, bx, bz));
      const r = Math.min(d, RALLY_BACK);
      const base = Math.atan2(bz - sz, bx - sx);
      return a.def.gullies.map((_, g) => {
        const t = base + (g - (n - 1) / 2) * RALLY_FAN;
        const [x, z] = [sx + r * Math.cos(t), sz + r * Math.sin(t)];
        const h = ground(w, x, z);
        const [i, on] = locate(navOf(w), w, [x, h > -Infinity ? h : sy, z]);
        return i >= 0 ? on : ([x, sy, z] as Vec3);
      });
    });
    rallies.set(w, all);
  }
  return all[Math.max(0, a.fallen.indexOf(true))];
};

/** The marked spot of `shells` `p` stands within SHELL_SHY of, the nearest; none when clear of them all. */
export const underShell = (
  shells: readonly Vec3[],
  p: { x: number; z: number },
): Vec3 | undefined => {
  let [best, near]: [Vec3 | undefined, number] = [undefined, SHELL_SHY];
  for (const s of shells) {
    const d = flat(p.x, p.z, s[0], s[2]);
    if (d < near) {
      [best, near] = [s, d];
    }
  }
  return best;
};

/**
 * Where a bot at `p`, within SHELL_SHY of the marked spot `shell`, flees it to: SHELL_SHY +
 * SHELL_PAST from it, straight away from it (toward the hill, +x, when it stands on the spot), or turned
 * from there as little as clears the other `shells`, on the mesh; else that first point itself.
 */
export const fleeShell = (
  w: World,
  shell: Vec3,
  p: { x: number; y: number; z: number },
  shells: readonly Vec3[] = [shell],
): Vec3 => {
  const [dx, dz] = [p.x - shell[0], p.z - shell[2]];
  const away = Math.hypot(dx, dz) > 0.1 ? Math.atan2(dz, dx) : 0;
  const r = SHELL_SHY + SHELL_PAST;
  let first: Vec3 | undefined;
  for (const turned of FLEE_TURNS) {
    const a = away + turned;
    const v: Vec3 = [shell[0] + Math.cos(a) * r, p.y, shell[2] + Math.sin(a) * r];
    const [i, on] = locate(navOf(w), w, v);
    const at = i >= 0 ? on : v;
    first ??= at;
    if (i >= 0 && !underShell(shells, { x: at[0], z: at[2] })) {
      return at;
    }
  }
  return first!;
};

/**
 * Where a bot at `p`, caught in the wire `run`, walks out of it to: WIRE_PAST past its nearer side,
 * or past the other one where the mesh has no floor there or another run crosses it. In the corner
 * of two runs, aside along the run too: a bot there took one run's way, then the other's, by turns
 * and never got out (2026-12-22).
 */
export const outOf = (
  w: World,
  run: WireRun,
  p: { x: number; y: number; z: number },
  climbs = false,
): Vec3 => {
  const ways = outOfWire(run, p, WIRE_PAST);
  const long = flat(run.a[0], run.a[2], run.b[0], run.b[2]);
  const [ax, az] = [0, 2].map(k => ((run.b[k] - run.a[k]) / long) * WIRE_PAST);
  const aside = ways.flatMap(([x, y, z]) =>
    [0, 1, -1].map((k): Vec3 => [x + k * ax, y, z + k * az]),
  );
  const free = aside.find(
    v =>
      !wireAt(w, { x: v[0], y: v[1], z: v[2] }) && locate(navOf(w, climbs), w, v, 2, 0.5)[0] >= 0,
  );
  return free ?? ways[0];
};

/** The look [yaw, pitch] from the gun on `seat` at the point `to`. */
export const aimAt = (seat: Seat, to: Vec3): [yaw: number, pitch: number] => [
  toward(seat[0], seat[2], to[0], to[2]),
  Math.atan2(to[1] - seat[1], flat(seat[0], seat[2], to[0], to[2])),
];

/** Whether the point `to` lies in the arc of the gun on `seat`, within its range. */
export const inArc = (seat: Seat, to: Vec3): boolean => {
  const [yaw, pitch] = aimAt(seat, to);
  const d = Math.hypot(to[0] - seat[0], to[1] - seat[1], to[2] - seat[2]);
  return (
    d <= GUN_RANGE &&
    Math.abs(turn(seat[3], yaw)) <= GUN_YAW &&
    pitch <= GUN_PITCH &&
    pitch >= -GUN_DOWN
  );
};

/** Metres over the feet of `p` a gunner looks for him and aims: the chest, a crouched body's eye. */
export const chestOf = (p: Pick<PlayerState, 'mode'>): number =>
  Math.min(GUN_CHEST, heightOf(p) - GUN_LOW);

/** The enemy up a gunner on `seat` shoots at: the nearest whose chest it sees in its arc. */
export const gunTarget = (
  w: World,
  seat: Seat,
  team: number,
  others: readonly Seen[],
): Seen | undefined => {
  const from: Vec3 = [seat[0], seat[1], seat[2]];
  let best: Seen | undefined;
  let near = Infinity;
  for (const o of others) {
    if (o.team === team || o.state.down) {
      continue;
    }
    const to: Vec3 = [o.state.x, o.state.y + chestOf(o.state), o.state.z];
    const d = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    if (d < near && inArc(seat, to) && !hidden(w, from, to)) {
      [best, near] = [o, d];
    }
  }
  return best;
};
