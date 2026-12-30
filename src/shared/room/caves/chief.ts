// Where the chief of the caves' guards hangs back while his men fight (docs/CAVES.md "The chief"; the user, 2026-12-30): the
// place he goes to, chosen again as the player comes on. How he goes and fights is the bot's (bot/halberd/chief.ts).
import { WATCH } from '../../caves/data';
import type { Vec3 } from '../../caves/types';
import type { Sight } from '../../bot/types';
import type { Room } from '../../room';
import type { PlayerState } from '../../types';
import type { Player } from '../shared';
import { hangsBack } from './ward';

type Spot = Pick<PlayerState, 'x' | 'z'>;

/** How near `man` is to the straight way from `p` to the place (x, z), metres. */
const passes = (p: Spot, x: number, z: number, man: Spot): number => {
  const [dx, dz] = [x - p.x, z - p.z];
  const along = ((man.x - p.x) * dx + (man.z - p.z) * dz) / (dx * dx + dz * dz || 1);
  const u = Math.max(0, Math.min(1, along));
  return Math.hypot(p.x + dx * u - man.x, p.z + dz * u - man.z);
};

/**
 * Which of `posts`, the furthest back first, is the best for the chief at `p` with the player at `man`: far from him, by a way
 * that does not pass near him, not a long one; `on` the one he is at or on his way to, kept unless another is clearly better.
 */
export const postFor = (posts: readonly Vec3[], p: Spot, man: Spot, on: number): number => {
  const worth = posts.map(([x, , z], k) => {
    const away = Math.min(Math.hypot(x - man.x, z - man.z), WATCH.far);
    const past = Math.min(passes(p, x, z, man), WATCH.wide);
    const way = Math.hypot(x - p.x, z - p.z);
    return away + past - WATCH.way * way - WATCH.back * k + (k === on ? WATCH.keep : 0);
  });
  return worth.indexOf(Math.max(...worth));
};

/** What the chief `p` is told as he thinks: whether he hangs back, and where. */
export const chiefSight = (
  room: Room,
  p: Player,
  players: readonly Player[],
): Pick<Sight, 'chief' | 'order'> => {
  if (!hangsBack(room, p)) {
    return { chief: { held: false } };
  }
  const caves = room.ctf.caves!;
  const { chief } = caves;
  const posts = caves.state.def.ambushes[caves.owner.get(p.info.id)!].posts;
  const man = players.find(q => !q.bot && !q.state.down)?.state;
  if (posts && man && (chief.post < 0 || room.ticks % WATCH.every === 0)) {
    chief.post = postFor(posts, p.state, man, chief.post);
  }
  const { x, y, z } = p.state;
  return { chief: { held: true }, order: { to: posts?.[chief.post] ?? [x, y, z] } };
};
