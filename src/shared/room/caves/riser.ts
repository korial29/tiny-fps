// The marine taken in the scene `latched` (docs/CAVES.md "Scenes"): once the crawler has killed him, he rises where he
// lies as a real zombie of the room, and comes for the player by the way round. He is of no ambush: no way on waits
// for his death.
import { TAKEN } from '../../caves/data';
import { PART } from '../../caves/types';
import type { SceneDef } from '../../caves/types';
import type { Room } from '../../room';
import { NOBODY } from '../../types';
import type { PlayerState } from '../../types';
import { alive, enter } from './body';

const sceneOf = (room: Room): SceneDef | undefined =>
  room.ctf.caves!.state.def.scenes.find(s => s.kind === 'latched');

/** Him in at his place, lying to rise, or `up` already; nothing while the room has no body for him. */
const bring = (room: Room, up: boolean): void => {
  const at = sceneOf(room)?.path[0];
  const p = at && enter(room, 'zombie', { at, yaw: TAKEN.yaw, on: 'floor' }, 0);
  if (p) {
    p.info.of = TAKEN.body;
    if (up) {
      p.state.rise = 0;
    }
    room.ctf.caves!.riser = p.info.id;
    room.roster();
  }
};

/**
 * Each tick, before the scene's own: he starts to rise at his time, or at once when the player `man` comes near
 * him first, for whom the scene is then over (true): nobody stands there whom he could not touch.
 */
export const rise = (room: Room, man: PlayerState): boolean => {
  const caves = room.ctf.caves!;
  const { riser, state } = caves;
  if (riser !== undefined) {
    if (riser !== NOBODY && !room.players().some(p => p.info.id === riser && alive(p))) {
      caves.riser = NOBODY;
    }
    return false;
  }
  const scene = state.def.scenes[state.scene];
  const at = scene?.kind === 'latched' && scene.path[0];
  if (!at) {
    return false;
  }
  const near = Math.hypot(man.x - at[0], man.y - at[1], man.z - at[2]) < TAKEN.near;
  if (near || state.t >= TAKEN.rise) {
    bring(room, false);
  }
  return near;
};

/** The player is back from a death, the brood gone: him too, back at his place, unless he was put down or left behind (Caves.again()). */
export const risen = (room: Room): void => {
  const caves = room.ctf.caves!;
  const { riser, state } = caves;
  if (riser === undefined || riser === NOBODY) {
    return;
  }
  caves.riser = NOBODY;
  if (state.part <= PART.TUNNELS) {
    bring(room, true);
  }
};
