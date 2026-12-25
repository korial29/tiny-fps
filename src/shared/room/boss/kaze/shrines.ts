// Kazehime's shrines in the room (docs/KAZEHIME.md "SUMMONING"): bodies that never move, each guarded by a priest
// at his post; a priest down, his shrine can be broken; the last one broken, she falls.
import { lairOf } from '../../../boss';
import { ACT, ATTACKERS, PHASE } from '../../../boss/data';
import type { Lair } from '../../../boss/data';
import { KAZE_BRUNT, SHRINE } from '../../../boss/kaze/data';
import type { Throne } from '../../../boss/match';
import { toward } from '../../../bot/geometry';
import { forward } from '../../../physics/maths';
import type { Shrine } from '../../../types';
import type { Room } from '../../../room';
import type { Player } from '../../shared';

/** Metres from the altar to each shrine on a map that has no place for them. */
const RING = 9;

/** Where shrine `k` stands. */
export const shrineAt = ({ shrines, arena }: Lair, k: number): readonly [x: number, z: number] => {
  const a = (2 * Math.PI * k) / SHRINE.n;
  return shrines?.[k] ?? [arena[0] + RING * Math.cos(a), arena[2] + RING * Math.sin(a)];
};

/** `lost` points `by` took from shrine `s`: none while its priest is up. */
export const broken = (s: Shrine, lost: number, by: Player | undefined): void => {
  if (by?.info.team === ATTACKERS && s.priest < 0 && lost > 0) {
    s.hp = Math.max(0, s.hp - (Number.isFinite(lost) ? lost : KAZE_BRUNT));
  }
};

/** One tick of her shrines: each held at its place, its priest put at his post once, the broken ones out of the room. */
export const tend = (room: Room, throne: Throne): void => {
  const k = throne.kaze;
  if (!k.shrines.length) {
    return;
  }
  const lair = lairOf(room.mapName, room.world.def, throne.kind);
  const [ax, y, az] = lair.arena;
  const players = room.players();
  let fell = false;
  k.shrines.forEach((s, i) => {
    const [x, z] = shrineAt(lair, i);
    const yaw = Math.fround(toward(x, z, ax, az));
    const priest = players.find(p => p.info.id === s.priest);
    if (!priest || priest.state.down) {
      s.priest = -1;
    } else if (!k.posted.has(s.priest)) {
      const [fx, fz] = forward(yaw);
      const at = { x: x + fx * SHRINE.post, y, z: z + fz * SHRINE.post };
      k.posted.add(s.priest);
      Object.assign(priest.state, {
        ...{ x: Math.fround(at.x), y: Math.fround(at.y), z: Math.fround(at.z) },
        ...{ yaw, vx: 0, vy: 0, vz: 0 },
      });
      room.ctf.place(s.priest, priest.state);
    }
    const body = players.find(p => p.info.id === s.id);
    if (s.id >= 0 && (!body || s.hp <= 0)) {
      throne.guards = throne.guards.filter(id => id !== s.id);
      [s.id, s.priest, s.hp, fell] = [-1, -1, 0, true];
    } else if (body) {
      Object.assign(body.state, {
        ...{ x: Math.fround(x), y: Math.fround(y), z: Math.fround(z), yaw },
        ...{ vx: 0, vy: 0, vz: 0, stun: 0, daze: 0, slow: 0, lock: 0, zap: false, armor: 0 },
        ...{ hp: Math.max(1, Math.ceil(s.hp)), down: 0, ground: true, shrine: true },
      });
    }
  });
  if (fell) {
    // Its body has no place in the room any more (room/boss.ts levy()).
    room.fill();
    room.roster();
  }
  if (
    throne.phase === PHASE.SUMMONING &&
    throne.act !== ACT.FALLEN &&
    k.shrines.every(s => s.id < 0)
  ) {
    throne.topple();
  }
};
