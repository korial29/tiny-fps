// The crawler's leap and latch on the host (the user, 2026-12-12). A crawler bot on the ground,
// within LEAP_FAR of a man up and in sight, leaps at his face (leap.ts); its keys do nothing until
// it lands. Reaching the face, it takes LEAP_HP from him and hops back off him, to leap at him again
// LEAP_COOL later, and again (the user: it harasses him), unless he has LATCH_HP or less: then it
// latches onto his head, a glory kill of the xenomorph's (room/duel.ts, GLORY_TICKS) that no shot
// stops; at its end he dies and his body rises as a zombie (zombie.ts). A leap that reaches no face
// leaves it stunned on the ground (LEAP_MISS). Its leap is its only attack: no claws, tail or dash.
import { GLORY_TICKS } from '../../constants/health';
import { felled } from '../../gun';
import { enter, gravity, stumble } from '../../physics/state';
import { FRAG } from '../../protocol/text';
import { FALL, KEY, MODE } from '../../types';
import { ray } from '../../world';
import { FREE } from '../../room/shared';
import type { Player } from '../../room/shared';
import type { Room } from '../../room';
import { XENOS } from '..';
import {
  BOUNCE_BACK,
  BOUNCE_UP,
  LATCH_HP,
  LATCH_NEAR,
  LEAP_BOUNCE,
  LEAP_COOL,
  LEAP_HP,
  LEAP_MISS,
  LEAP_SPARE,
} from './data';
import { arcTo, faceOf, midOf, onFace, steer } from './leap';

/**
 * Whether the bot `p`'s keys do nothing this tick: a crawler in a leap or stunned after one, or a
 * zombie rising from the body (zombie.ts).
 */
export const leaping = (p: Player): boolean => !!p.leap || !!p.state.rise;

/** The keys a crawler fights with: none of the xenomorph's claws, tail or dash. */
const ARMS = KEY.FIRE | KEY.BLADE | KEY.SPECIAL | KEY.DASH | KEY.USE;

/** The keys a zombie never presses: it only shambles (the user, 2026-12-13: slow, no burst of speed). */
const HASTE = KEY.DASH | KEY.SPRINT | KEY.USE;

/**
 * The keys the bot `p` presses of the `keys` its mind gave: a crawler's leap is its only attack, a
 * zombie neither dashes nor sprints.
 */
export const crawlerKeys = (room: Room, p: Player, keys: number): number => {
  if (leaping(p)) {
    return 0;
  }
  const { crawler, zombie } = room.kit(p);
  return keys & ~(crawler ? ARMS : zombie ? HASTE : 0);
};

/** The player `p` is locked with, if any. */
const partner = (room: Room, p: Player): Player | undefined =>
  p.state.lock ? room.players().find(q => q.info.id === p.state.foe) : undefined;

/**
 * Whether `foe` is in a crawler's latch, either side of it: no hit but one that goes through
 * everything (Infinity: the latch's own kill, the station's strike) touches him then (the user,
 * 2026-12-12: certain death, no rescue).
 */
export const shielded = (room: Room, foe: Player, hp: number): boolean => {
  if (!foe.state.lock || hp === Infinity) {
    return false;
  }
  const o = partner(room, foe);
  return !!o && (!!room.kit(foe).crawler || !!room.kit(o).crawler);
};

/**
 * The man `c` would leap at now: the one it last leapt at while he can be reached, else the nearest
 * up, free and in sight within its arc.
 */
const preyOf = (room: Room, c: Player, players: Player[]) => {
  let best: { p: Player; d: number; arc: NonNullable<ReturnType<typeof arcTo>> } | undefined;
  for (const p of players) {
    const q = p.state;
    if (p.info.team === XENOS || q.down || q.lock || q.mode === MODE.RIDE) {
      continue;
    }
    const arc = arcTo(c.state, q, gravity(room.world));
    // Its mark counts as the nearest.
    const d = p.info.id === c.mark ? -1 : Math.hypot(q.x - c.state.x, q.z - c.state.z);
    if (!arc || (best && best.d <= d)) {
      continue;
    }
    const [o, f] = [midOf(c.state), faceOf(q)];
    const dir = [f[0] - o[0], f[1] - o[1], f[2] - o[2]] as [number, number, number];
    const n = Math.hypot(...dir);
    if (ray(room.world, o, [dir[0] / n, dir[1] / n, dir[2] / n], n) < n) {
      continue;
    }
    best = { p, d, arc };
  }
  return best;
};

/** The crawler `c` latches onto the head of `v`: the two locked as the xenomorph's glory kill. */
export const latch = (room: Room, c: Player, v: Player): void => {
  room.drop(v.info.id);
  for (const [a, b] of [
    [c, v],
    [v, c],
  ] as const) {
    Object.assign(a.state, { ...FREE, lock: GLORY_TICKS, foe: b.info.id, pressed: true });
    Object.assign(a.state, { swing: 0, charge: 0, stun: 0, zap: false, vx: 0, vy: 0, vz: 0 });
  }
  // It holds on in front of his face, where the clients draw it on his head.
  const [dx, dz] = [c.state.x - v.state.x, c.state.z - v.state.z];
  const d = Math.hypot(dx, dz) || 1;
  const f = Math.fround;
  Object.assign(c.state, {
    x: f(v.state.x + (dx / d) * LATCH_NEAR),
    y: v.state.y,
    z: f(v.state.z + (dz / d) * LATCH_NEAR),
    yaw: f(Math.atan2(dx, dz)),
  });
  c.leap = undefined;
  c.state.hits = (c.state.hits + 1) & 255;
};

/** The leap of `c` ends: on the face of `v`, or (none) on nothing. */
const land = (room: Room, c: Player, v: Player | undefined): void => {
  const q = c.state;
  if (v && v.state.hp <= LATCH_HP) {
    latch(room, c, v);
    return;
  }
  const s = Math.hypot(q.vx, q.vz) || 1;
  const [ux, uz] = [q.vx / s, q.vz / s];
  q.vy = Math.min(q.vy, 0);
  if (v) {
    q.hits = (q.hits + 1) & 255;
    room.harm(v, LEAP_HP, c, FRAG.CLAW, felled(FALL.STRUCK, ux, uz));
    // It hops back off his face, to leap again from there.
    const [bx, bz] = [q.x - v.state.x, q.z - v.state.z];
    const b = Math.hypot(bx, bz);
    const [wx, wz] = b > 1e-3 ? [bx / b, bz / b] : [-ux, -uz];
    stumble(q, wx, wz, LEAP_BOUNCE, BOUNCE_BACK);
    q.vy = BOUNCE_UP;
    enter(q, MODE.AIR);
    c.leap = { prey: -1, ticks: LEAP_BOUNCE };
  } else {
    stumble(q, 0, 0, LEAP_MISS, 0);
    c.leap = { prey: -1, ticks: LEAP_MISS };
  }
};

/**
 * One tick of survival's crawlers among `players`, after their moves: each in flight reaches a face
 * or misses; each on the ground and ready leaps at the man it can reach.
 */
export const crawl = (room: Room, players: Player[]): void => {
  for (const c of players) {
    const q = c.state;
    // What every hit on it meets (body.ts), kept in the history the hits are tested in.
    q.crawler = room.kit(c).crawler;
    if (!c.bot || c.info.team !== XENOS || !room.kit(c).crawler) {
      continue;
    }
    if (q.down || q.lock) {
      c.leap = undefined;
      continue;
    }
    const leap = c.leap;
    if (leap && leap.prey >= 0) {
      const v = players.find(p => p.info.id === leap.prey);
      const fair = v && !v.state.down && !v.state.lock;
      if (fair && onFace(q, v.state)) {
        land(room, c, v);
      } else if (--leap.ticks <= 0 || q.mode !== MODE.AIR) {
        land(room, c, undefined);
      } else if (fair) {
        steer(q, v.state, leap.ticks - LEAP_SPARE);
      }
      continue;
    }
    if (leap) {
      if (--leap.ticks <= 0) {
        c.leap = undefined;
        c.cool = room.ticks + LEAP_COOL;
      }
      continue;
    }
    if (q.mode !== MODE.GROUND || q.stun || room.ticks < (c.cool ?? 0)) {
      continue;
    }
    const prey = preyOf(room, c, players);
    if (!prey) {
      continue;
    }
    const { vx, vy, vz, ticks } = prey.arc;
    const s = Math.hypot(vx, vz);
    stumble(q, s ? vx / s : 0, s ? vz / s : 0, ticks, s);
    q.vy = vy;
    const [dx, dz] = [prey.p.state.x - q.x, prey.p.state.z - q.z];
    q.yaw = Math.fround(Math.atan2(-dx, -dz));
    enter(q, MODE.AIR);
    c.leap = { prey: prey.p.info.id, ticks };
    c.mark = prey.p.info.id;
  }
};
