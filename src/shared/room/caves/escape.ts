// The guards' chief beaten (docs/CAVES.md "He gets away"; the user, 2026-12-31: "the chief at the end of the caves teleports away when
// he is beaten, in a cinematic, with a last line of defiance", so that he is met again in the Dictator's palace): he does not die here.
// The last blow leaves him standing (ward.ts yields()); the scene `escape` starts in that tick, and he is out of the room at its end.
import { has, plus } from '../../caves/state';
import { STILL } from '../../physics';
import { floorAt } from '../../physics/collision';
import type { Room } from '../../room';
import type { PlayerState } from '../../types';
import { toward } from '../../bot/geometry';
import { FREE } from '../shared';
import type { Player } from '../shared';
import { broodOf, dismiss } from './body';

/** On his feet on the ground under him, whatever the blow stopped him in, his face to `man`. */
const stands = (room: Room, p: PlayerState, man: PlayerState): void => {
  const { vx, vz, mode, t, dash, stun, tuck, held } = STILL;
  Object.assign(p, {
    ...{ vx, vy: 0, vz, mode, t, dash, stun, tuck, held, ...FREE },
    ...{ swing: 0, charge: 0, zap: false, daze: 0, ev: 0, ground: true, pitch: 0 },
    y: Math.fround(floorAt(room.world, p.x, p.z, p.y)),
    yaw: Math.fround(toward(p.x, p.z, man.x, man.z)),
  });
};

/** He has gone: no body, his ambush is over, and the ship may come (caves/state.ts beaten()). */
export const vanish = (room: Room): void => {
  const { state } = room.ctf.caves!;
  dismiss(
    room,
    broodOf(room).filter(p => p.info.chief),
  );
  const i = state.def.ambushes.findIndex(a => a.chief);
  state.done = i < 0 ? state.done : plus(state.done, i);
  room.roster();
};

/** After the steps: whether the last blow has fallen and his scene starts in this tick; at a level without it he goes at once. */
export const flees = (room: Room, man: Player): boolean => {
  const caves = room.ctf.caves!;
  const { state } = caves;
  if (!caves.yielded) {
    return false;
  }
  caves.yielded = false;
  const chief = broodOf(room).find(p => p.info.chief && !p.state.down);
  // Both fell in the same tick: it starts afresh as after any death of his (room/caves.ts recall()).
  if (!chief || man.state.down) {
    return false;
  }
  if (man.state.lock) {
    Object.assign(man.state, FREE);
  }
  stands(room, chief.state, man.state);
  caves.duel = undefined;
  // Nothing hangs in the air over them, nor goes off once he is gone.
  [room.balls, room.clouds] = [[], []];
  const k = state.def.scenes.findIndex(s => s.kind === 'escape');
  if (k < 0 || has(caves.played, k)) {
    vanish(room);
    return true;
  }
  [state.scene, state.t] = [k, 0];
  [caves.skip, caves.keys] = [false, undefined];
  caves.played = plus(caves.played, k);
  return true;
};
