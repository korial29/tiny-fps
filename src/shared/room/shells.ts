// Shell fire on the landing's beach in the room (issue #964, docs/ASSAULT.md "Shell fire"): the shells
// drawn a little ahead of their warning (assault/shells.ts), several announced at once, from the round's start while every bunker
// holds; its blast on whoever stands near, both teams, a brush between hiding him as from a
// grenade; the fire over for the round once a bunker falls. Assault keeps the state.
import {
  cm,
  coverBoxes,
  drawShell,
  keepOut,
  shellHp,
  shellShare,
  WARN_TICKS,
} from '../assault/shells';
import type { Shell } from '../assault/shells';
import { SHELL_KNOCK, SHELL_LIFT, SHELL_STUN, SHELL_UP } from '../assault/data';
import type { Assault } from '../assault/match';
import { felled } from '../gun/maths';
import { enter, stumble } from '../physics/state';
import { floorAt } from '../physics/collision';
import { tallOf } from '../survival/crawler/body';
import { FRAG } from '../protocol/text';
import { ground } from '../relief';
import { FALL, MODE } from '../types';
import type { Room } from '../room';
import { hidden } from '../world';
import type { World } from '../world';
import type { Player } from './shared';

type Vec3 = [number, number, number];

/** The ground under (x, z): the sand's relief, else the highest floor there (a map with no relief). */
const groundAt = (w: World, x: number, z: number): number => {
  const g = ground(w, x, z);
  const y = Number.isFinite(g) ? g : floorAt(w, x, z, 1e3);
  return Number.isFinite(y) ? y : 0;
};

/**
 * Draws the round's shells ahead into `a.shells`, their spots on the ground: each one before it is
 * announced, the first announced as the round starts at the soonest. A shell with no spot is
 * skipped, its time passes.
 */
const draw = (room: Room, a: Assault): void => {
  if (a.shots && a.last > a.t + WARN_TICKS) {
    return;
  }
  const keep = keepOut(
    a.def,
    room.world.def.teams.flatMap(t => t.spawns),
  );
  const cover = coverBoxes(room.world, a.def);
  // A run of shells with no spot (a band all near the groundings and the covers) gives up rather than loop.
  for (let n = 0; n < 8 && (!a.shots || a.last <= a.t + WARN_TICKS); n++) {
    const after = a.shots ? a.last : WARN_TICKS;
    const s = drawShell(a.def, keep, cover, a.seed, a.game, a.round, a.shots++, after, a.shells);
    a.last = s.hit;
    if (s.spot) {
      a.shells.push({ x: s.x, y: cm(groundAt(room.world, s.x, s.z)), z: s.z, hit: s.hit });
    }
  }
};

/**
 * The blast of the shell `s`: each body up and on his feet within its reach loses shellHp() of the
 * distance from the burst to the nearest point of his axis (feet to head), unless a brush hides
 * both that point and his chest; who stays up is thrown away and up by the same share.
 */
const burst = (room: Room, s: Shell, players: readonly Player[]): void => {
  const c: Vec3 = [s.x, s.y + SHELL_UP, s.z];
  for (const q of players) {
    const p = q.state;
    if (p.down || p.mode === MODE.RIDE) {
      continue;
    }
    const h = tallOf(p);
    const near: Vec3 = [p.x, Math.max(p.y, Math.min(p.y + h, c[1])), p.z];
    const d = Math.hypot(near[0] - c[0], near[1] - c[1], near[2] - c[2]);
    const hp = shellHp(d);
    if (!hp || (hidden(room.world, c, near) && hidden(room.world, c, [p.x, p.y + 0.7 * h, p.z]))) {
      continue;
    }
    const [dx, dz] = [p.x - c[0], p.z - c[2]];
    const flat = Math.hypot(dx, dz);
    const [ux, uz] = flat > 1e-3 ? [dx / flat, dz / flat] : [0, 0];
    if (room.harm(q, hp, undefined, FRAG.NADE, felled(FALL.SHOT, ux, uz))) {
      continue;
    }
    const k = shellShare(d);
    stumble(p, ux, uz, SHELL_STUN, SHELL_KNOCK * k);
    if (p.mode === MODE.GROUND) {
      enter(p, MODE.AIR);
    }
    if (p.mode === MODE.AIR) {
      p.vy = Math.fround(Math.max(p.vy, SHELL_LIFT * k));
    }
  }
};

/**
 * One tick of the shell fire, after the landing's (Assault.tick): the shell due bursts, the next ones
 * are drawn while every bunker holds; a bunker fallen drops those not yet announced, and no other
 * comes this round. Nothing before the round's first tick.
 */
export const shell = (room: Room, a: Assault, players: readonly Player[]): void => {
  if (a.t <= 0) {
    return;
  }
  while (a.shells.length && a.t >= a.shells[0].hit) {
    burst(room, a.shells.shift()!, players);
  }
  if (a.locked()) {
    draw(room, a);
  } else if (a.shells.length) {
    a.shells = a.announced();
  }
};
