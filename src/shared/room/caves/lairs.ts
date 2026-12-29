// The lairs of the caves' brood (Ambush.lairs): where one of it starts, and those on a wall or a ceiling that
// it holds before he comes: still, until their ambush starts or one of them is hurt (docs/CAVES.md).
import { LAIN } from '../../caves/data';
import type { Caves } from '../../caves/match';
import { has } from '../../caves/state';
import type { Ambush, Lair } from '../../caves/types';
import { PLAYER_H } from '../../constants/core';
import { hold, underside } from '../../physics/mount';
import { holdAt } from '../../physics/probe';
import { enter } from '../../physics/state';
import type { Room } from '../../room';
import { MODE, SIDE } from '../../types';
import type { PlayerState } from '../../types';
import type { World } from '../../world';
import type { Player } from '../shared';

/** How far off its height a lair's ceiling may be, metres. */
const SLACK = 0.5;

/** Under the ceiling at (x, y, z), or in the air where there is none to hold. */
const under = (w: World, p: PlayerState, y: number): void => {
  const over = underside(w, p.x, p.z, y - SLACK);
  if (over !== undefined && over <= y + SLACK) {
    hold(p, over);
  } else {
    enter(p, MODE.AIR);
  }
};

/** Holding to the nearest wall, or in the air with none. */
const against = (w: World, p: PlayerState): void => {
  const [side] = [1, 2, 3, 4]
    .flatMap(k => {
      const wall = holdAt(p, w, k);
      return wall ? [{ k, gap: wall.gap }] : [];
    })
    .sort((a, b) => a.gap - b.gap);
  enter(p, side ? MODE.CLING : MODE.AIR);
  p.wall = side?.k ?? SIDE.NONE;
};

/** Where one of the brood starts from the lair `l`: on the floor, or a xenomorph on its wall or its ceiling, from which a crawler and a zombie fall. */
export const settle = (
  w: World,
  p: PlayerState,
  { at: [x, y, z], yaw, on }: Lair,
  kind: Ambush['kind'],
): void => {
  const f = Math.fround;
  Object.assign(p, { x: f(x), y: f(on === 'ceiling' ? y - PLAYER_H : y), z: f(z), yaw: f(yaw) });
  Object.assign(p, { vx: 0, vy: 0, vz: 0 });
  if (on === 'floor') {
    return;
  }
  if (kind !== 'xeno') {
    enter(p, MODE.AIR);
  } else if (on === 'ceiling') {
    under(w, p, y);
  } else {
    against(w, p);
  }
};

/** Whether `p` waits in its lair: it does not think, nor move. */
export const waiting = (room: Room, p: Player): boolean => !!room.ctf.caves?.waiting.has(p.info.id);

const hurt = (room: Room, p: Player): boolean => !!p.state.down || p.state.hp < room.kit(p).hp;

/** Whether one that waits for ambush `i` is hurt: the ambush starts wherever he is. */
export const roused = (room: Room, caves: Caves, i: number): boolean =>
  room
    .players()
    .some(p => caves.waiting.has(p.info.id) && caves.owner.get(p.info.id) === i && hurt(room, p));

/** One more of ambush `i`, under way, waits no more, if any did. */
export const wake = (caves: Caves, i: number): void => {
  for (const id of caves.waiting) {
    if (caves.owner.get(id) === i) {
      caves.waiting.delete(id);
      return;
    }
  }
};

/** Those hurt in their lairs wait no more, their ambush full or not. */
export const sting = (room: Room, caves: Caves): void => {
  for (const p of room.players()) {
    if (caves.waiting.has(p.info.id) && hurt(room, p)) {
      caves.waiting.delete(p.info.id);
    }
  }
};

/** The lair of ambush `i` that one should wait in now, its place, or -1: off the floor, near enough to him, the brood that waits under LAIN.MOST. */
export const vacant = (caves: Caves, i: number, man: PlayerState): number => {
  const { kind, lairs, count } = caves.state.def.ambushes[i];
  if (kind !== 'xeno' || caves.waiting.size >= LAIN.MOST) {
    return -1;
  }
  return lairs.findIndex(
    ({ on, at: [x, y, z] }, k) =>
      k < count &&
      on !== 'floor' &&
      !has(caves.runs[i].early, k) &&
      Math.hypot(x - man.x, y - man.y, z - man.z) < LAIN.NEAR,
  );
};
