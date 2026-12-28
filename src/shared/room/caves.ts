// The caves in the room (Rules.escape, caves/, docs/CAVES.md): the ambushes that bring the brood in place of
// the survival's waves, his return from a death, the scenes and the way out that wins. The brood itself, its
// acid, its leaps and its zombies are the survival's (room/waves.ts, survival/crawler/).
import { Bot } from '../bot';
import { BROOD_UP, CAVES_SKILL, SCENE_TICKS, SKIP_AFTER, SQUAD } from '../caves/data';
import { frozen, has, inZone, plus } from '../caves/state';
import { PART } from '../caves/types';
import type { Lair } from '../caves/types';
import { PLAYER_H, TICK_HZ } from '../constants/core';
import { respawn } from '../physics';
import { holdAt } from '../physics/probe';
import { enter } from '../physics/state';
import type { Room } from '../room';
import { NEUTRAL_COLOR, XENOS, XENO_ROT } from '../survival';
import { KIND, RISE, ZOMBIE_NAME } from '../survival/crawler/data';
import { isZombie } from '../survival/crawler/kits';
import { unmask } from '../survival/crawler/zombie';
import { EV, KEY, MODE } from '../types';
import type { Input, PlayerState } from '../types';
import type { Player } from './shared';

/** The keys that are a move of his own: not the weapon's choice, which his page sends from behind its menu. */
const PLAYED =
  KEY.FORWARD |
  KEY.BACK |
  KEY.LEFT |
  KEY.RIGHT |
  KEY.JUMP |
  KEY.SPRINT |
  KEY.DASH |
  KEY.CROUCH |
  KEY.FIRE |
  KEY.SPECIAL |
  KEY.RELOAD |
  KEY.USE;

/** A person's step came in: the first with a move of his own starts the caves (2026-12-28). */
export const rouse = (room: Room, keys: number): void => {
  const { caves } = room.ctf;
  if (caves && keys & PLAYED) {
    caves.awake = true;
  }
};

/**
 * An input during a cinematic (caves/state.ts frozen()): it moves nobody, and a person's key pressed
 * past SKIP_AFTER skips the scene. False when none plays: the step goes on.
 */
export const watching = (room: Room, p: Player, i: Input): boolean => {
  const { caves } = room.ctf;
  if (!caves || !frozen(caves.state)) {
    return false;
  }
  if (!p.bot) {
    caves.skip ||=
      caves.state.t >= SKIP_AFTER && caves.keys !== undefined && !!(i.keys & ~caves.keys);
    caves.keys = i.keys;
  }
  return true;
};

const cut = (room: Room): void => {
  const caves = room.ctf.caves!;
  [caves.state.scene, caves.state.t] = [-1, 0];
  [caves.skip, caves.keys] = [false, undefined];
};

/** One tick of the scene that plays, to its end. */
const play = (room: Room): void => {
  const { state, skip } = room.ctf.caves!;
  const scene = state.def.scenes[state.scene];
  if (scene && (skip || ++state.t >= SCENE_TICKS[scene.kind])) {
    cut(room);
  }
};

/** Whether the room stands still this tick: he has not played yet, or a cinematic plays, which goes on. */
export const waits = (room: Room): boolean => {
  const { caves } = room.ctf;
  if (!caves || room.ctf.over) {
    return false;
  }
  if (!caves.awake) {
    return true;
  }
  if (!frozen(caves.state)) {
    return false;
  }
  play(room);
  return true;
};

const broodOf = (room: Room): Player[] =>
  room.players().filter(p => p.bot && p.info.team === XENOS);

/** Whether it still fights, or waits to rise in a body. */
const alive = (p: Player): boolean => !p.state.down || !!p.grave;

const dismiss = (room: Room, out: readonly Player[]): void => {
  for (const p of out) {
    room.peers.delete(p.conn);
    room.ctf.leave(p.info.id);
    room.freed.add(p.info.id);
  }
};

/** The room's bots when someone joins or leaves, or a match starts (Room.fill()): none but an ambush's. */
export const tend = (room: Room): void => {
  const { runs } = room.ctf.caves!;
  if (!room.size || !runs.some(r => r.on)) {
    dismiss(room, broodOf(room));
  }
};

/** He is back from a death: the brood is gone, but the body that rose as his own. */
const recall = (room: Room, man: Player): void => {
  const caves = room.ctf.caves!;
  const his = (p: Player) =>
    alive(p) && (p.grave?.of === man.info.id || (isZombie(p.info) && p.info.of === man.info.id));
  dismiss(
    room,
    broodOf(room).filter(p => !his(p)),
  );
  caves.again();
  room.roster();
};

/** Where one of the brood starts from the lair `l`: on the floor, holding to its wall, or dropping off the ceiling. */
const settle = (room: Room, p: PlayerState, { at: [x, y, z], yaw, on }: Lair): void => {
  const f = Math.fround;
  Object.assign(p, { x: f(x), y: f(on === 'ceiling' ? y - PLAYER_H : y), z: f(z), yaw: f(yaw) });
  Object.assign(p, { vx: 0, vy: 0, vz: 0 });
  if (on === 'floor') {
    return;
  }
  const [side] = [1, 2, 3, 4]
    .flatMap(k => {
      const hold = on === 'wall' ? holdAt(p, room.world, k) : undefined;
      return hold ? [{ k, gap: hold.gap }] : [];
    })
    .sort((a, b) => a.gap - b.gap);
  enter(p, side ? MODE.CLING : MODE.AIR);
  p.wall = side?.k ?? 0;
};

/** A body for one more of the brood: a new one, else the longest fallen whose acid is gone; none while the room is full. */
const bodyFor = (room: Room): Player | undefined => {
  if (room.players().length < room.rules.maxPlayers) {
    room.enlist(room.players(), XENOS);
    return room.players().at(-1);
  }
  const lain = (p: Player) => room.rots.get(p.info.id) ?? 0;
  return broodOf(room)
    .filter(p => !alive(p) && lain(p) > XENO_ROT * TICK_HZ)
    .sort((a, b) => lain(b) - lain(a))[0];
};

/** One more of ambush `i` in, from its next lair: false when the room has no body for it. */
const bring = (room: Room, i: number): boolean => {
  const caves = room.ctf.caves!;
  const { kind, lairs } = caves.state.def.ambushes[i];
  const run = caves.runs[i];
  const p = bodyFor(room);
  if (!p) {
    return false;
  }
  unmask(room, p);
  if (kind === 'crawler') {
    p.info.kind = KIND.CRAWLER;
  } else if (kind === 'zombie') {
    Object.assign(p.info, SQUAD[run.sent % SQUAD.length]);
    Object.assign(p.info, { name: ZOMBIE_NAME, kind: KIND.ZOMBIE, color: NEUTRAL_COLOR });
  }
  respawn(p.state, room.world, XENOS, room.kit(p));
  settle(room, p.state, lairs[run.sent % lairs.length]);
  // A zombie of the squad gets up from the floor, as one of the latch's does.
  p.state.rise = kind === 'zombie' ? RISE * TICK_HZ : 0;
  p.bot = new Bot(p.info.id, room.rules.botSkill ?? CAVES_SKILL);
  room.rots.delete(p.info.id);
  caves.owner.set(p.info.id, i);
  run.sent++;
  return true;
};

/** The ambushes whose zone he steps into start, those under way send their next, and one all dead is over. */
const spring = (room: Room, man: PlayerState): void => {
  const caves = room.ctf.caves!;
  const { state, runs, owner } = caves;
  let came = false;
  state.def.ambushes.forEach((a, i) => {
    const run = runs[i];
    if (has(state.done, i)) {
      return;
    }
    if (!run.on && a.part <= state.part && inZone(a.on, man)) {
      Object.assign(run, { on: true, sent: 0, next: room.ticks });
    }
    if (!run.on) {
      return;
    }
    while (
      run.sent < a.count &&
      room.ticks >= run.next &&
      broodOf(room).filter(alive).length < BROOD_UP &&
      bring(room, i)
    ) {
      run.next = room.ticks + Math.round(a.every * TICK_HZ);
      came = true;
    }
    if (run.sent >= a.count && !broodOf(room).some(p => owner.get(p.info.id) === i && alive(p))) {
      state.done = plus(state.done, i);
    }
  });
  state.held = runs.some((r, i) => r.on && !!state.def.ambushes[i].hold && !has(state.done, i));
  if (came) {
    room.roster();
  }
};

/** The next scene whose zone he steps into starts: each once a match. */
const stage = (room: Room, man: PlayerState): void => {
  const caves = room.ctf.caves!;
  const { state } = caves;
  const k = state.def.scenes.findIndex(
    (c, i) => !has(caves.played, i) && c.part <= state.part && inZone(c.on, man),
  );
  if (k >= 0) {
    cut(room);
    state.scene = k;
    caves.played = plus(caves.played, k);
  }
};

/** One tick of the caves in place of the waves (room/waves.ts surge()), after the players' steps. */
export const prowl = (room: Room, players: readonly Player[]): void => {
  const caves = room.ctf.caves!;
  const { state } = caves;
  for (const p of players) {
    // One that fell off the map was put back at a spawn: it is dead. Not one risen in a body this tick.
    if (p.bot && !p.state.down && !p.state.rise && p.state.ev & EV.RESPAWN) {
      room.harm(p, Infinity);
    }
  }
  const man = players.find(p => !p.bot);
  if (!man) {
    return;
  }
  if (state.returns !== caves.seen) {
    caves.seen = state.returns;
    recall(room, man);
  }
  if (state.scene >= 0) {
    // One he plays on in: `latched`.
    play(room);
  }
  if (man.state.down || man.state.lock) {
    return;
  }
  if (state.part === PART.ASCENT && inZone(state.def.exit, man.state)) {
    room.ctf.survive();
    return;
  }
  if (state.scene < 0) {
    stage(room, man.state);
  }
  // A cinematic comes before what it shows.
  if (!frozen(state)) {
    spring(room, man.state);
  }
};
