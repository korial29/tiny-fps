// The caves in the room (Rules.escape, caves/, docs/CAVES.md): the ambushes that bring the brood in place of
// the survival's waves, his return from a death, the scenes and the way out that wins. The brood itself, its
// acid, its leaps and its zombies are the survival's (room/waves.ts, survival/crawler/).
import { SCENE_TICKS, SKIP_AFTER } from '../caves/data';
import { comes, open, settle } from '../caves/land';
import { frozen, has, inZone, plus } from '../caves/state';
import type { Caves } from '../caves/match';
import { PART } from '../caves/types';
import type { SceneDef } from '../caves/types';
import { TICK_HZ } from '../constants/core';
import type { Room } from '../room';
import { isGuard, isZombie } from '../survival/crawler/kits';
import { EV, KEY } from '../types';
import type { Input, PlayerState } from '../types';
import { warn } from './caves/aloft';
import { alive, broodOf, dismiss, enter, spare } from './caves/body';
import { muster, pen } from './caves/guards';
import { roused, sting, vacant, wake } from './caves/lairs';
import { quell } from './caves/eggs';
import { flees, vanish } from './caves/escape';
import { stray } from './caves/lost';
import { rise, risen } from './caves/riser';
import { fightOn } from './caves/specials';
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
    if (scene.kind === 'escape') {
      vanish(room);
    }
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
  risen(room);
  room.roster();
};

/** The `k`th of ambush `i` in, from its lair: undefined when the room has no body for it. */
const bring = (room: Room, i: number, k: number): Player | undefined => {
  const caves = room.ctf.caves!;
  const { kind, lairs } = caves.state.def.ambushes[i];
  const p = enter(room, kind, lairs[k % lairs.length], k);
  if (p) {
    caves.owner.set(p.info.id, i);
  }
  return p;
};

/** Whether each scene of `kind` has been played, none there included. */
const told = ({ state, played }: Caves, kind: SceneDef['kind']): boolean =>
  state.def.scenes.every((s, i) => s.kind !== kind || has(played, i));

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
    if (a.kind === 'guard') {
      came = muster(room, i, man, told(caves, 'threat')) || came;
      return;
    }
    if (!run.on && a.part <= state.part && (inZone(a.on, man) || roused(room, caves, i))) {
      Object.assign(run, { on: true, sent: 0, next: room.ticks });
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
    while (run.sent < a.count && room.ticks >= run.next && spare(room, a.kind)) {
      // One that waits there is in already: it leaves its lair in its turn, if a shot has not brought it out.
      if (has(run.early, run.sent)) {
        wake(caves, i);
      } else {
        if (!bring(room, i, run.sent)) {
          break;
        }
        came = true;
      }
      run.next = room.ticks + Math.round(a.every * TICK_HZ);
      run.sent++;
    }
    if (run.sent >= a.count && !broodOf(room).some(p => owner.get(p.info.id) === i && alive(p))) {
      state.done = plus(state.done, i);
    }
  });
  sting(room, caves);
  if (came) {
    room.roster();
  }
};

/** The rock comes down behind him: solid from this very tick, he stands well clear of it. What came after him through the gorge is under it. */
const bury = (room: Room): void => {
  room.world.caves!.fell = true;
  settle(room.world);
  const under = broodOf(room).filter(p => !isGuard(p.info));
  if (under.length) {
    dismiss(room, under);
    room.roster();
  }
};

/** The next scene whose zone he steps into starts: each once a match. `leave` is board()'s alone, which waits for the ship, `escape` the last blow's (caves/escape.ts). */
const stage = (room: Room, man: PlayerState): void => {
  const caves = room.ctf.caves!;
  const { state } = caves;
  const k = state.def.scenes.findIndex(
    (c, i) =>
      c.kind !== 'leave' &&
      c.kind !== 'escape' &&
      !has(caves.played, i) &&
      c.part <= state.part &&
      inZone(c.on, man),
  );
  if (k >= 0) {
    cut(room);
    state.scene = k;
    caves.played = plus(caves.played, k);
    const { back, seals } = state.def.scenes[k];
    state.back = back ?? state.back;
    if (seals) {
      bury(room);
    }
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
  room.balls = [];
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
  comes(room.world);
  warn(room, players);
  pen(room);
  if (state.returns !== caves.seen) {
    caves.seen = state.returns;
    recall(room, man);
  }
  if (rise(room, man.state)) {
    cut(room);
  }
  if (state.scene >= 0) {
    // One he plays on in: `latched`.
    play(room);
  }
  fightOn(room, players, man);
  if (flees(room, man)) {
    return;
  }
  if (man.state.down || man.state.lock) {
    return;
  }
  if (state.part === PART.ASCENT && open(state) && inZone(state.def.exit, man.state)) {
    board(room, man);
    return;
  }
  state.called ||= state.part === PART.ASCENT && inZone(state.def.call, man.state);
  if (state.scene < 0) {
    stage(room, man.state);
  }
  // A cinematic comes before what it shows.
  if (!frozen(state)) {
    quell(room);
    const gone = stray(room, man.state);
    if (gone.length) {
      dismiss(room, gone);
      room.roster();
    }
    spring(room, man.state);
  }
};
