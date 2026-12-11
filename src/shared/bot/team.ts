import { locate, navOf, path } from '../nav';
import type { Vec3 } from '../nav';
import { FLAG } from '../types';
import type { FlagState } from '../types';
import type { World } from '../world';
import { ENTRY, HELP, KEEP, LOW, NEAR, POSTS, ROUND } from './constants';
import { flat, toward, turn } from './geometry';
import type { Role, Seen, Squad } from './types';

/**
 * A guard's round about `base`: up to POSTS points on the flag's own floor, each with the yaw it
 * watches from there. That is the way in nearest its side: where the ways from the enemy's base,
 * one by each route, come within ENTRY of the flag.
 */
export const round = (w: World, base: Vec3, from: Vec3): { at: Vec3; look: number }[] => {
  const nav = navOf(w);
  const ins = Array.from({ length: nav.ways + 1 }, (_, k) => k - 1).map(r => {
    const pts = [from, ...path(nav, w, from, base, r).map(st => st.to)];
    return pts.reverse().find(q => flat(q[0], q[2], base[0], base[2]) > ENTRY) ?? from;
  });
  const out: { at: Vec3; look: number }[] = [];
  // From the point that faces the enemy's base, first to the side of greater x: the maps' twin
  // bases mirror across z, so both teams' rounds start and turn alike (#690).
  const a0 = Math.atan2(from[0] - base[0], from[2] - base[2]);
  const turns = Math.cos(a0) < 0 ? -1 : 1;
  for (let k = 0; k < POSTS; k++) {
    const a = a0 + (turns * k * 2 * Math.PI) / POSTS;
    const v: Vec3 = [base[0] + ROUND * Math.sin(a), base[1], base[2] + ROUND * Math.cos(a)];
    const [i, on] = locate(nav, w, v);
    if (i >= 0 && Math.abs(on[1] - base[1] + 1) < 1.6 && flat(on[0], on[2], v[0], v[2]) < 0.5) {
      const away = toward(base[0], base[2], on[0], on[2]);
      const side = (q: Vec3) => Math.abs(turn(away, toward(base[0], base[2], q[0], q[2])));
      const q = ins.reduce((m, c) => (side(c) < side(m) ? c : m));
      out.push({ at: on, look: toward(on[0], on[2], q[0], q[2]) });
    }
  }
  // On the flag's own floor (within 0.6 m of it); failing that (a flag up on a dais narrower than
  // the round, as on Tranquility), on the floor round the dais, up to 2.6 m below the flag.
  const own = out.filter(p => p.at[1] > base[1] - 0.6);
  return own.length ? own : out;
};

/**
 * The roles of a team's bots this tick, the same in every bot's head (they see the same team):
 * the nearest to each job takes it, the most pressing jobs first. Half the team or more chase the
 * enemy who has the flag (all but an escort when ours has theirs too: no capture till ours is
 * home), one or two return a lying flag, two escort the carrier, one goes to a teammate an enemy
 * is on while he is low, one guards home in a squad of three or more, and the rest attack. A bot
 * that had a job in `last` (the team's roles last tick) counts KEEP metres nearer to it.
 */
export const squad = (
  team: number,
  players: readonly Seen[],
  flags: readonly FlagState[],
  world: World,
  last?: Squad,
): Squad => {
  const [mine, theirs] = [flags[team], flags[1 - team]];
  const roles = new Map<number, Role>();
  const up = players.filter(o => !o.state.down);
  const by = (id: number) => up.find(o => o.id === id);
  const ours = theirs.state === FLAG.CARRIED ? by(theirs.by) : undefined;
  const enemy = mine.state === FLAG.CARRIED ? by(mine.by) : undefined;
  // When our flag is out, even a wounded bot may be needed to recover it.
  let trouble: Seen | undefined;
  for (const o of up) {
    if (
      mine.state === FLAG.HOME &&
      o.team === team &&
      o.state.hp <= LOW &&
      (!trouble || o.state.hp < trouble.state.hp) &&
      up.some(f => f.team !== team && flat(f.state.x, f.state.z, o.state.x, o.state.z) < NEAR)
    ) {
      trouble = o;
    }
  }
  // Sorted by id, so a tie goes the same way in every head (the sort keeps the order).
  const free = up
    .filter(o => o.team === team && o.bot && o !== ours && o !== trouble)
    .sort((a, b) => a.id - b.id);
  const n = free.length;
  const take = (role: Role, count: number, x: number, z: number, far = Infinity) => {
    while (count-- > 0) {
      let nearest: Seen | undefined;
      let distance = far;
      for (const o of free) {
        if (!roles.has(o.id)) {
          const d = flat(o.state.x, o.state.z, x, z) - (last?.roles.get(o.id) === role ? KEEP : 0);
          if (d < distance) {
            nearest = o;
            distance = d;
          }
        }
      }
      if (!nearest) {
        break;
      }
      roles.set(nearest.id, role);
    }
  };
  if (enemy) {
    take('chase', ours ? Math.max(1, n - 1) : Math.ceil(n / 2), enemy.state.x, enemy.state.z);
  }
  if (mine.state === FLAG.DROPPED) {
    take('return', n >= 4 ? 2 : 1, mine.x, mine.z);
  }
  if (ours) {
    take('escort', 2, ours.state.x, ours.state.z);
  }
  if (trouble) {
    take('help', 1, trouble.state.x, trouble.state.z, HELP);
  }
  if (n >= 3 && !enemy) {
    const [x, , z] = world.def.teams[team].base;
    take('guard', 1, x, z);
  }
  free.forEach(o => roles.has(o.id) || roles.set(o.id, 'attack'));
  return { roles, trouble };
};
