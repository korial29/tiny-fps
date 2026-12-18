// The zombie (the user, 2026-12-12). The crawler that killed a man with its latch goes into his body:
// the bot leaves the field at once and, ZOMBIE_RISE later, the same bot lies where he fell as a
// zombie of the xenomorphs' side, in his look (class, body, skin, haircut, colour), the crawler on
// its head, and rises over RISE seconds (state.rise). So a zombie takes the crawler's place in the room and in the wave's horde: the room never
// holds more players for it. It stays until killed; a shot in the head kills it at once. A man has
// at most one zombie up at a time: a second latch on him while it lives leaves the crawler down.
// The next wave brings a fallen zombie back as a plain xenomorph, and a new match all of them.
import { TICK_HZ } from '../../constants/core';
import { LIMB } from '../../types';
import { respawn } from '../../physics';
import { ROLE } from '../../kit';
import { unique } from '../../room/shared';
import type { Player } from '../../room/shared';
import type { Room } from '../../room';
import { Bot } from '../../bot';
import { XENOS, XENO_COLOR, XENO_ROT, isSurvival, waveSkill } from '..';
import { KIND, RISE, ZOMBIE_NAME, ZOMBIE_RISE } from './data';
import { crawlersOf, isCrawler, isZombie } from './kits';
import { SKILL } from '../../bot/constants';

/** The zombie of the man `id` that is up, if any. */
const zombieOf = (room: Room, id: number): Player | undefined =>
  room.players().find(p => isZombie(p.info) && p.info.of === id && !p.state.down);

/**
 * The latch of the crawler `c` on `v` has just killed him (room/duel.ts): his head stays, the
 * crawler on it, and the crawler lies out of sight at a lair until it rises in his body.
 */
export const infest = (room: Room, c: Player, v: Player): void => {
  v.state.lost = LIMB.NONE;
  const { x, y, z, yaw } = v.state;
  const { body, tone, hair, role, color } = v.info;
  room.harm(c, Infinity);
  Object.assign(c.state, room.lair(c.info.id));
  // Its body leaves no pool of acid (waves.ts sear()).
  room.rots.set(c.info.id, XENO_ROT * TICK_HZ + 1);
  c.grave = zombieOf(room, v.info.id)
    ? undefined
    : {
        ticks: ZOMBIE_RISE * TICK_HZ,
        x,
        y,
        z,
        yaw,
        of: v.info.id,
        look: { body, tone, hair, role, color },
      };
};

/** The bot `p` as a plain survival xenomorph again: no kind, no victim's look. */
export const unmask = (room: Room, p: Player): void => {
  const info = p.info;
  if (isZombie(info)) {
    const names = room
      .players()
      .filter(q => q !== p)
      .map(q => q.info.name);
    info.name = unique('Xeno', names);
  }
  for (const k of ['kind', 'of', 'body', 'tone', 'hair'] as const) {
    delete info[k];
  }
  Object.assign(info, { role: ROLE.XENO, color: XENO_COLOR });
  p.grave = undefined;
  p.leap = undefined;
};

/** The crawler `c` stands up in its victim's body, where he fell (`grave`). */
const rise = (room: Room, c: Player): void => {
  const g = c.grave!;
  c.grave = undefined;
  if (zombieOf(room, g.of)) {
    return;
  }
  // His class, body and colours (the user, 2026-12-12, round 5: his own armour's, not red), and
  // the name Zombie wherever a name shows; the clients write that name in the xenomorphs' red.
  Object.assign(c.info, { ...g.look, name: ZOMBIE_NAME, kind: KIND.ZOMBIE, of: g.of });
  respawn(c.state, room.world, XENOS, room.kit(c));
  const f = Math.fround;
  Object.assign(c.state, { x: f(g.x), y: f(g.y), z: f(g.z), yaw: f(g.yaw), vx: 0, vy: 0, vz: 0 });
  // Lying in the body's place, it rises (RISE).
  c.state.rise = RISE * TICK_HZ;
  room.rots.delete(c.info.id);
  c.bot = new Bot(c.info.id, waveSkill(room.wave, room.rules.botSkill ?? SKILL));
  room.roster();
};

/** One tick of the graves: each crawler's victim whose wait is over rises as its zombie. */
export const haunt = (room: Room, xenos: Player[]): void => {
  for (const c of xenos) {
    if (c.state.rise) {
      c.state.rise = c.state.down ? 0 : c.state.rise - 1;
    }
    if (c.grave && --c.grave.ticks <= 0) {
      rise(room, c);
    }
  }
};

/** Whether the zombie `p` is still rising from the body: it neither moves nor strikes. */
export const rising = (p: Player): boolean => !!p.state.rise;

/** The zombies among the room's players, up or down: their places are the horde's. */
export const zombies = (room: Room): number => room.players().filter(p => isZombie(p.info)).length;

/**
 * Before wave `n` brings its xenomorphs back: each fallen zombie is a plain one again (unmask()).
 * After: of the plain ones, those coming back (down, not waiting to rise) or new (not in `before`)
 * are the crawlers the wave still lacks (crawlersOf()), the others plain xenomorphs.
 */
export const cast = (room: Room, n: number, before?: ReadonlySet<number>): void => {
  const xenos = room.players().filter(p => p.bot && p.info.team === XENOS);
  if (!before) {
    xenos.filter(p => isZombie(p.info) && p.state.down).forEach(p => unmask(room, p));
    return;
  }
  const plain = xenos.filter(p => !isZombie(p.info));
  const fresh = plain.filter(p => (p.state.down && !p.grave) || !before.has(p.info.id));
  const staying = plain.filter(p => !fresh.includes(p));
  // The debug switch (Rules.crawlers, the demo's ?crawlers=only): crawlers only, from wave 1.
  const all = room.rules.crawlers === 'only' ? plain.length : crawlersOf(n, plain.length);
  let want = all - staying.filter(p => isCrawler(p.info)).length;
  for (const p of fresh) {
    if (want-- > 0) {
      p.info.kind = KIND.CRAWLER;
    } else {
      delete p.info.kind;
    }
  }
};

/**
 * A new match, or a room that empties: every zombie and crawler a plain xenomorph again. Survival
 * only: in the team modes XENOS is blue's number, and blue's bots came out of each match end all
 * xenomorphs (found by the zone bots' bench, 2026-12-19: red held the zone 173 s a match to blue's 109).
 */
export const calmAll = (room: Room): void => {
  if (!isSurvival(room.rules)) {
    return;
  }
  room
    .players()
    .filter(p => p.bot && p.info.team === XENOS)
    .forEach(p => unmask(room, p));
};
