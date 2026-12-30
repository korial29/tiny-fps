// The Dictator's guards in the plain (docs/CAVES.md "The chief"; the user, 2026-12-30): all on their feet in their places before he can see
// them, still until he comes near; then two of them attack, the others stay round their chief till those are down, or till
// he comes to them or hurts them. And none of them ever leaves the ground they fight on.
import { outward } from '../../caves/arena';
import { KEEPS } from '../../caves/data';
import type { Caves } from '../../caves/match';
import { has, inZone, plus } from '../../caves/state';
import type { Ambush } from '../../caves/types';
import type { Room } from '../../room';
import type { PlayerState } from '../../types';
import { isGuard } from '../../survival/crawler/kits';
import type { Player } from '../shared';
import { broodOf, dismiss, enter } from './body';
import { hangsBack } from './ward';

/** Those of ambush `i` on their feet. */
const upOf = (room: Room, i: number): Player[] => {
  const { owner } = room.ctf.caves!;
  return broodOf(room).filter(p => owner.get(p.info.id) === i && !p.state.down);
};

/** All of them in at once, in their places; the brood behind him is over as far as the room lacks bodies for them. */
const places = (room: Room, i: number, { kind, count, lairs, chief }: Ambush): void => {
  const caves = room.ctf.caves!;
  const over = room.players().length + count - room.rules.maxPlayers;
  if (over > 0) {
    // The fallen first.
    const out = broodOf(room).sort((a, b) => +!a.state.down - +!b.state.down);
    dismiss(room, out.slice(0, over));
  }
  for (let k = 0; k < count; k++) {
    const p = enter(room, kind, lairs[k % lairs.length], k, chief && k === 0);
    if (p) {
      caves.owner.set(p.info.id, i);
      caves.posts.set(p.info.id, lairs[k % lairs.length].at);
      caves.waiting.add(p.info.id);
      // It takes no step: its spawn is not to be read each tick as a fall off the map.
      p.state.ev = 0;
    }
  }
};

/** Those who join the fight now. */
const joins = (room: Room, { joined }: Caves, up: readonly Player[], man: PlayerState): void => {
  const men = up.filter(p => !p.info.chief);
  const none = !men.some(p => joined!.has(p.info.id));
  for (const p of men) {
    const { x, z, hp } = p.state;
    if (none || hp < room.kit(p).hp || Math.hypot(x - man.x, z - man.z) < KEEPS.near) {
      joined!.add(p.info.id);
    }
  }
};

/** One tick of the ambush `i`, the guards', `ready` once their scene is over: whether anybody has come in or gone. */
export const muster = (room: Room, i: number, man: PlayerState, ready: boolean): boolean => {
  const caves = room.ctf.caves!;
  const { state, runs, waiting } = caves;
  const a = state.def.ambushes[i];
  if (!runs[i].on) {
    if (a.part > state.part || !inZone(a.on, man)) {
      return false;
    }
    places(room, i, a);
    Object.assign(runs[i], { on: true, sent: a.count });
    return true;
  }
  const up = upOf(room, i);
  if (!up.length) {
    state.done = plus(state.done, i);
    return false;
  }
  let came = false;
  const far = a.arena ? outward(a.arena, man) : 0;
  if (ready && far < KEEPS.heed) {
    // They turn to him.
    up.forEach(p => waiting.delete(p.info.id));
  }
  if (ready && far <= 1 && !caves.joined) {
    const men = up.filter(p => !p.info.chief);
    caves.joined = new Set(men.slice(0, a.first ?? men.length).map(p => p.info.id));
    // The brood that came after him this far is over.
    const rest = broodOf(room).filter(p => !isGuard(p.info));
    dismiss(room, rest);
    came = rest.length > 0;
  }
  if (caves.joined) {
    joins(room, caves, up, man);
  }
  return came;
};

/** After the steps: the chief where he stands while one of his men does, and none of them off their ground, whatever threw him. */
export const pen = (room: Room): void => {
  const { owner, posts, state } = room.ctf.caves!;
  for (const [id, i] of owner) {
    const { arena } = state.def.ambushes[i];
    const p = arena && !has(state.done, i) && room.players().find(q => q.info.id === id);
    if (!p || p.state.down || p.state.lock) {
      continue;
    }
    const at = posts.get(id);
    const { state: s } = p;
    const out = outward(arena, s);
    if (p.info.chief && at && hangsBack(room, p)) {
      Object.assign(s, { x: Math.fround(at[0]), z: Math.fround(at[2]), vx: 0, vz: 0 });
    } else if (out > KEEPS.hard) {
      const k = KEEPS.hard / out;
      s.x = Math.fround(arena.at[0] + (s.x - arena.at[0]) * k);
      s.z = Math.fround(arena.at[2] + (s.z - arena.at[2]) * k);
      [s.vx, s.vz] = [0, 0];
    }
  }
};
