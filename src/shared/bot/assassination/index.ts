// The bots in assassination (mode 'assassination', assassination/): the roles of each team round
// the officer, the spots he holds round his base and those his guards and interceptors stand at.
// Pure: the room deals the roles once a tick (room/bots.ts), the bot goes by them
// (assassination/goal.ts).
import { DEFENDERS } from '../../assassination/data';
import { EYE } from '../../constants/core';
import { locate, navOf } from '../../nav';
import type { Vec3 } from '../../nav';
import { floorAt } from '../../physics';
import { hidden } from '../../world';
import type { World } from '../../world';
import { KEEP } from '../constants';
import { flat, toward } from '../geometry';
import type { Role, Seen, Squad } from '../types';
import {
  ENGAGE_SHARE,
  GUARDS,
  GUARD_SPREAD,
  REGROUP,
  SPOT_COVER,
  SPOT_IN,
  SPOT_OUT,
  SPOT_RAYS,
  SPOT_STEP,
} from './data';

/**
 * What a bot knows of the round: who the officer is (Hit.officer), -1 before he is chosen, and the
 * times he was downed this round (Hit.downs).
 */
export interface HitSight {
  officer: number;
  downs: number;
}

/** Where the officer is to be guarded or hunted: where he stands, or his base while he is down. */
export const placeOf = (w: World, officer: Seen | undefined): Vec3 =>
  officer && !officer.state.down
    ? [officer.state.x, officer.state.y, officer.state.z]
    : w.def.teams[DEFENDERS].base;

/**
 * A team's roles this tick, the same in every bot's head, by the bots' distance to the officer's
 * place (placeOf()); a tie goes to the lower id, and a bot that had the near role in `last` counts
 * KEEP metres nearer, so that roles do not flip between two bots at the same distance.
 * Defenders: the officer, when a bot, is 'officer'; the GUARDS nearest him 'bodyguard', the others
 * 'intercept'. Attackers: the farthest floor(n × ENGAGE_SHARE) 'engage', the others 'hunt'. No
 * role before the officer is chosen.
 */
export const hitSquad = (
  team: number,
  players: readonly Seen[],
  hit: HitSight,
  w: World,
  last?: Squad,
): Squad => {
  const roles = new Map<number, Role>();
  const officer = players.find(o => o.id === hit.officer);
  if (hit.officer < 0) {
    return { roles };
  }
  const [x, , z] = placeOf(w, officer);
  const guards = team === DEFENDERS;
  const near: Role = guards ? 'bodyguard' : 'hunt';
  // Sorted by id, so a tie goes the same way in every head (the sort keeps the order).
  const free = players
    .filter(o => o.team === team && o.bot && !o.state.down && o.id !== hit.officer)
    .sort((a, b) => a.id - b.id)
    .map(o => ({
      o,
      d: flat(o.state.x, o.state.z, x, z) - (last?.roles.get(o.id) === near ? KEEP : 0),
    }))
    .sort((a, b) => a.d - b.d);
  const n = guards
    ? Math.min(GUARDS, free.length)
    : free.length - Math.floor(free.length * ENGAGE_SHARE);
  free.forEach(({ o }, k) => roles.set(o.id, k < n ? near : guards ? 'intercept' : 'engage'));
  if (guards && officer?.bot) {
    roles.set(officer.id, 'officer');
  }
  return { roles };
};

/** The point `r` metres from `from` along the yaw `yaw` (yaw 0 faces -z). */
const along = (from: Vec3, yaw: number, r: number): Vec3 => [
  from[0] - r * Math.sin(yaw),
  from[1],
  from[2] - r * Math.cos(yaw),
];

/** `v` on the mesh when the mesh has a floor under it within half a metre, else undefined. */
const onMesh = (w: World, v: Vec3, climbs = false): Vec3 | undefined => {
  const [i, on] = locate(navOf(w, climbs), w, v);
  return i >= 0 && on[1] > w.def.floor && flat(on[0], on[2], v[0], v[2]) < 0.5 ? on : undefined;
};

/**
 * The spot `r` metres from the officer's place toward `threat` (else toward the attackers' base),
 * turned `side` × GUARD_SPREAD: a guard's at GUARD_R with side ±1, an interceptor's screen with
 * side 0. The place itself when the mesh has no floor there.
 */
export const besideOf = (
  w: World,
  place: Vec3,
  threat: Vec3 | undefined,
  r: number,
  side: number,
  climbs = false,
): Vec3 => {
  const to = threat ?? w.def.teams[1 - DEFENDERS].base;
  const yaw = toward(place[0], place[2], to[0], to[2]) + side * GUARD_SPREAD;
  return onMesh(w, along(place, yaw, r), climbs) ?? place;
};

/** A guard's flank (-1 or 1) by his place among the 'bodyguard' ids of `roles`, the lower first. */
export const flankOf = (roles: ReadonlyMap<number, Role>, id: number): number => {
  let below = 0;
  for (const [k, r] of roles) {
    if (r === 'bodyguard' && k < id) {
      below++;
    }
  }
  return below % 2 ? 1 : -1;
};

const spots = new WeakMap<World, Vec3[]>();

/**
 * The officer's spots: points of the mesh on rings SPOT_IN to SPOT_OUT metres round the defenders'
 * base, and the base. Worked out once a world; ring by ring, each from the -z side round by +x.
 */
export const holdSpots = (w: World): Vec3[] => {
  let out = spots.get(w);
  if (!out) {
    const base = w.def.teams[DEFENDERS].base;
    out = [base];
    for (let r = SPOT_IN; r <= SPOT_OUT; r += SPOT_STEP) {
      for (let k = 0; k < SPOT_RAYS; k++) {
        const on = onMesh(w, along(base, (2 * Math.PI * k) / SPOT_RAYS, r));
        if (on) {
          out.push(on);
        }
      }
    }
    spots.set(w, out);
  }
  return out;
};

const eye = (v: Vec3): Vec3 => [v[0], v[1] + EYE, v[2]];

/**
 * The spot of holdSpots() the officer at `me` holds against the attackers at `foes`: the farthest
 * from the nearest of them, less `walk` metres per metre of his way there, SPOT_COVER metres more
 * where that attacker's eye cannot see it. The defenders' base with no attacker.
 */
export const officerSpot = (w: World, me: Vec3, foes: readonly Vec3[], walk: number): Vec3 => {
  const all = holdSpots(w);
  if (!foes.length) {
    return all[0];
  }
  const scored = all.map(v => {
    let near = foes[0];
    let d = Infinity;
    for (const f of foes) {
      const e = Math.hypot(v[0] - f[0], v[1] - f[1], v[2] - f[2]);
      if (e < d) {
        [near, d] = [f, e];
      }
    }
    return { v, near, score: d - walk * flat(me[0], me[2], v[0], v[2]) };
  });
  // The best first, the lower index on a tie (the sort keeps the order); the cover is looked at only
  // while it can still win.
  scored.sort((a, b) => b.score - a.score);
  let best = scored[0];
  let top = -Infinity;
  for (const s of scored) {
    if (s.score + SPOT_COVER <= top) {
      break;
    }
    const total = s.score + (hidden(w, eye(s.v), eye(s.near)) ? SPOT_COVER : 0);
    if (total > top) {
      [best, top] = [s, total];
    }
  }
  return best.v;
};

const regroups = new WeakMap<World, Vec3>();

/**
 * Where the attackers regroup while the officer is down: the first point of the mesh, metre by
 * metre, from REGROUP metres off the defenders' base toward the attackers' base and back toward his,
 * on the floor under the line; the defenders' base when there is none. Worked out once a world.
 */
export const regroupOf = (w: World): Vec3 => {
  let out = regroups.get(w);
  if (!out) {
    const [from, to] = [w.def.teams[DEFENDERS].base, w.def.teams[1 - DEFENDERS].base];
    const yaw = toward(from[0], from[2], to[0], to[2]);
    out = from;
    for (let r = REGROUP; r > 0; r--) {
      const [x, , z] = along(from, yaw, r);
      const on = onMesh(w, [x, floorAt(w, x, z, from[1] + EYE), z]);
      if (on) {
        out = on;
        break;
      }
    }
    regroups.set(w, out);
  }
  return out;
};
