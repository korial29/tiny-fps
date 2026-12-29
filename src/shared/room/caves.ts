// The caves in the room (Rules.escape, caves/, docs/CAVES.md): the ambushes that bring the brood in place of
// the survival's waves, his return from a death, the scenes and the way out that wins. The brood itself, its
// acid, its leaps and its zombies are the survival's (room/waves.ts, survival/crawler/).
import { Bot } from '../bot';
import { Stalk } from '../bot/caves/stalk';
import { BROOD_UP, CAVES_SKILL, SCENE_TICKS, SKIP_AFTER, SQUAD } from '../caves/data';
import { frozen, has, inZone, plus } from '../caves/state';
import { PART } from '../caves/types';
import { TICK_HZ } from '../constants/core';
import { respawn } from '../physics';
import type { Room } from '../room';
import { NEUTRAL_COLOR, XENOS, XENO_ROT } from '../survival';
import { KIND, RISE, ZOMBIE_NAME } from '../survival/crawler/data';
import { isZombie } from '../survival/crawler/kits';
import { unmask } from '../survival/crawler/zombie';
import { EV, KEY } from '../types';
import type { Input, PlayerState } from '../types';
import { warn } from './caves/aloft';
import { roused, settle, vacant, wake } from './caves/lairs';
import type { ServerText } from '../protocol/text';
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
  if (!scene || (!skip && ++state.t < SCENE_TICKS[scene.kind])) {
    return;
  }
  if (scene.kind === 'leave') {
    // The ship is gone, and his page stays on what it left behind until the end screen's time is over.
    state.t = SCENE_TICKS.leave;
    room.ctf.survive();
  } else {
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
  // The ship has left with him: the match ends in this very tick.
  return !room.ctf.survived;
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
  const caves = room.ctf.caves!;
  const { runs } = caves;
  if (!room.size || !runs.some(r => r.on)) {
    dismiss(room, broodOf(room));
    caves.forget();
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

/** The `k`th of ambush `i` in, from its lair: undefined when the room has no body for it. */
const bring = (room: Room, i: number, k: number): Player | undefined => {
  const caves = room.ctf.caves!;
  const { kind, lairs } = caves.state.def.ambushes[i];
  const p = bodyFor(room);
  if (!p) {
    return undefined;
  }
  unmask(room, p);
  if (kind === 'crawler') {
    p.info.kind = KIND.CRAWLER;
  } else if (kind === 'zombie') {
    Object.assign(p.info, SQUAD[k % SQUAD.length]);
    Object.assign(p.info, { name: ZOMBIE_NAME, kind: KIND.ZOMBIE, color: NEUTRAL_COLOR });
  }
  respawn(p.state, room.world, XENOS, room.kit(p));
  settle(room.world, p.state, lairs[k % lairs.length], kind);
  // A zombie of the squad gets up from the floor, as one of the latch's does.
  p.state.rise = kind === 'zombie' ? RISE * TICK_HZ : 0;
  p.bot = new Bot(p.info.id, room.rules.botSkill ?? CAVES_SKILL);
  p.bot.stalk = new Stalk();
  room.rots.delete(p.info.id);
  caves.owner.set(p.info.id, i);
  return p;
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
    if (!run.on && a.part <= state.part && (inZone(a.on, man) || roused(room, caves, i))) {
      Object.assign(run, { on: true, sent: 0, next: room.ticks });
      wake(caves, i);
    }
    if (!run.on) {
      const k = a.part <= state.part ? vacant(caves, i, man) : -1;
      const p = k >= 0 && bring(room, i, k);
      if (p) {
        caves.waiting.add(p.info.id);
        // It takes no step: its spawn is not to be read each tick as a fall off the map.
        p.state.ev = 0;
        run.early = plus(run.early, k);
        came = true;
      }
      return;
    }
    while (run.sent < a.count) {
      // One that waited there is in already.
      if (!has(run.early, run.sent)) {
        const free = broodOf(room).filter(alive).length < BROOD_UP;
        if (room.ticks < run.next || !free || !bring(room, i, run.sent)) {
          break;
        }
        run.next = room.ticks + Math.round(a.every * TICK_HZ);
        came = true;
      }
      run.sent++;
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

/**
 * He is in the ship's bay: nothing can hurt him any more. The brood and its acid are gone, his page is told
 * (the win counts from here, whatever becomes of the scene), and the ship leaves with him.
 */
const board = (room: Room, man: Player): void => {
  const caves = room.ctf.caves!;
  const { state } = caves;
  dismiss(room, broodOf(room));
  caves.forget();
  [room.balls, state.held] = [[], false];
  room.roster();
  man.conn.send(JSON.stringify({ t: 'aboard' } satisfies ServerText));
  cut(room);
  state.scene = state.def.scenes.findIndex(c => c.kind === 'leave');
  if (state.scene < 0) {
    room.ctf.survive();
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
  if (!man || room.ctf.survived) {
    return;
  }
  warn(room, players);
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
    board(room, man);
    return;
  }
  state.called ||= state.part === PART.ASCENT && inZone(state.def.call, man.state);
  if (state.scene < 0) {
    stage(room, man.state);
  }
  // A cinematic comes before what it shows.
  if (!frozen(state)) {
    spring(room, man.state);
  }
};
