// The bots in king of the hill (mode 'zone', zone/): who of a team goes into the zone and who
// covers it from outside, the covering posts round it, and the spots a bot moves between in it.
// Pure: the room deals the roles once a tick (room/bots.ts), the bot goes by them (goal.ts).
import { EYE } from '../../constants/core';
import { locate, navOf } from '../../nav';
import type { Vec3 } from '../../nav';
import { inZone } from '../../zone';
import { HOLD, ZONE_R } from '../../zone/data';
import { hidden } from '../../world';
import type { World } from '../../world';
import { KEEP } from '../constants';
import { flat } from '../geometry';
import type { Role, Seen, Squad } from '../types';
import { COVER_IN, COVER_OUT, COVER_RAYS, COVER_SHARE, SPOT_EDGE, SPOT_TRIES } from './data';

/** What a bot of a team knows of the zone: its foot and who held it at the last tick (HOLD). */
export interface ZoneSight {
  at: Vec3;
  holder: number;
}

/** Whether `team` must push into the zone with every bot: the other team is in it, alone or not. */
export const contested = (team: number, holder: number): boolean =>
  holder === 1 - team || holder === HOLD.CONTESTED;

/**
 * A team's roles in the zone this tick, the same in every bot's head: its bots up, the nearest to
 * the zone first, go in ('hold'); the farthest floor(n × COVER_SHARE) cover it from a post outside
 * ('cover'). A bot that had its role in `last` counts KEEP metres nearer to it, so that roles do not
 * flip between two bots at the same distance. While the other team is in the zone, all go in.
 */
export const zoneSquad = (
  team: number,
  players: readonly Seen[],
  zone: ZoneSight,
  last?: Squad,
): Squad => {
  const [x, , z] = zone.at;
  // Sorted by id, so a tie goes the same way in every head (the sort keeps the order).
  const free = players
    .filter(o => o.team === team && o.bot && !o.state.down)
    .sort((a, b) => a.id - b.id);
  const cover = contested(team, zone.holder) ? 0 : Math.floor(free.length * COVER_SHARE);
  const near = (o: Seen) =>
    flat(o.state.x, o.state.z, x, z) - (last?.roles.get(o.id) === 'hold' ? KEEP : 0);
  const order = free.map(o => ({ o, d: near(o) })).sort((a, b) => a.d - b.d);
  const roles = new Map<number, Role>();
  order.forEach(({ o }, k) => roles.set(o.id, k < free.length - cover ? 'hold' : 'cover'));
  return { roles };
};

const posts = new WeakMap<World, Vec3[]>();

/**
 * The covering posts round the zone at `at`: points of the mesh COVER_IN to COVER_OUT metres past
 * its edge, outside it, from which a standing body's eye sees the zone's middle. Worked out once a
 * world; ring by ring, nearest first, each ring from the -z side round by +x.
 */
export const coverPosts = (w: World, at: Vec3): Vec3[] => {
  let out = posts.get(w);
  if (!out) {
    out = [];
    const nav = navOf(w);
    const mid: Vec3 = [at[0], at[1] + 1, at[2]];
    for (let r = ZONE_R + COVER_IN; r <= ZONE_R + COVER_OUT; r++) {
      for (let k = 0; k < COVER_RAYS; k++) {
        const a = (2 * Math.PI * k) / COVER_RAYS;
        const v: Vec3 = [at[0] + r * Math.sin(a), at[1], at[2] - r * Math.cos(a)];
        const [i, on] = locate(nav, w, v);
        if (
          i >= 0 &&
          on[1] > w.def.floor &&
          flat(on[0], on[2], v[0], v[2]) < 0.5 &&
          !inZone(at, { x: on[0], y: on[1], z: on[2] }) &&
          !hidden(w, [on[0], on[1] + EYE, on[2]], mid)
        ) {
          out.push(on);
        }
      }
    }
    posts.set(w, out);
  }
  return out;
};

/**
 * A spot of the mesh in the zone at `at`, drawn with `rnd`: within ZONE_R - SPOT_EDGE of its middle
 * and inside the cylinder. After SPOT_TRIES draws off the floor or the mesh, the zone's middle.
 */
export const spotIn = (w: World, at: Vec3, rnd: () => number, climbs = false): Vec3 => {
  const nav = navOf(w, climbs);
  for (let k = 0; k < SPOT_TRIES; k++) {
    const r = (ZONE_R - SPOT_EDGE) * Math.sqrt(rnd());
    const a = 2 * Math.PI * rnd();
    const v: Vec3 = [at[0] + r * Math.sin(a), at[1], at[2] - r * Math.cos(a)];
    const [i, on] = locate(nav, w, v);
    if (
      i >= 0 &&
      flat(on[0], on[2], v[0], v[2]) < 0.5 &&
      inZone(at, { x: on[0], y: on[1], z: on[2] })
    ) {
      return on;
    }
  }
  return at;
};

const sides = new WeakMap<World, Vec3[][]>();

/**
 * The covering posts of `team`'s side (coverPosts()): those nearer its own flag stand than the
 * other's, in an order that a map mirrored between its bases gives both teams alike, the nearer
 * the zone first, then the nearer its own stand; so that the bots of the same place in each team
 * cover from mirrored posts. Both sides' posts when its side has none.
 */
export const sidePosts = (w: World, at: Vec3, team: number): Vec3[] => {
  let both = sides.get(w);
  if (!both) {
    const all = coverPosts(w, at);
    const d = (p: Vec3, q: Vec3) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    // To the decimetre: a mirror's rounding does not swap two posts.
    const key = (p: Vec3, base: Vec3) => [
      Math.round(10 * flat(p[0], p[2], at[0], at[2])),
      Math.round(10 * d(p, base)),
    ];
    both = [0, 1].map(t => {
      const [mine, theirs] = [w.def.teams[t].base, w.def.teams[1 - t].base];
      const own = all.filter(p => d(p, mine) < d(p, theirs));
      return (own.length ? own : [...all]).sort((p, q) => {
        const [a, b] = [key(p, mine), key(q, mine)];
        return a[0] - b[0] || a[1] - b[1];
      });
    });
    sides.set(w, both);
  }
  return both[team & 1];
};
