// The guards a capital's boss sends before he fights (boss/wave.ts; the user, 2027-01-01): ordinary bots of his faction's
// class, in from beside him, still until his order, with the health of the Dictator's (boss/data.ts GUARD_HP).
import { lairOf } from '../../boss';
import { ACT, ATTACKERS, DICTATOR, GUARD_HP } from '../../boss/data';
import { GO, GUARD_TOUGH, ORDER, filmed } from '../../boss/wave';
import type { Kit } from '../../kit';
import { floorAt } from '../../physics';
import { spawn } from '../../physics/state';
import { classOf } from '../../rank';
import type { Room } from '../../room';
import type { Player } from '../shared';

/** Whether `p` is one of them, his boss not fighting yet. */
export const sent = (room: Room, p: Player): boolean => {
  const throne = room.ctf.boss;
  return !!throne?.waving() && throne.guards.includes(p.info.id);
};

const kits = new WeakMap<Kit, Map<number, Kit>>();

/** His kit over his class's, `kit`: his health, by the class of the first person met. */
export const sentKit = (room: Room, p: Player, kit: Kit): Kit => {
  if (!sent(room, p)) {
    return kit;
  }
  const [man] = room.humans();
  const hp = Math.round(GUARD_TOUGH * GUARD_HP[man ? classOf(room.kit(man)) : 'marine']);
  const own = kits.get(kit) ?? new Map<number, Kit>();
  const out = own.get(hp) ?? { ...kit, hp };
  kits.set(kit, own.set(hp, out));
  return out;
};

/** The `k`-th of them, just in, beside his boss. */
export const post = (room: Room, p: Player, k: number): void => {
  const { guards, arena } = lairOf(room.mapName, room.world.def, room.ctf.boss!.kind);
  const at = spawn(p.info.id, room.world, p.info.id, DICTATOR, room.kit(p));
  const [x, z] = (guards?.[k % guards.length] ?? [at.x, at.z]).map(Math.fround);
  const y = guards ? Math.fround(floorAt(room.world, x, z, arena[1] + 1)) : at.y;
  p.state = { ...at, x, y, z, yaw: Math.fround(arena[3]) };
  room.ctf.place(p.info.id, p.state);
};

/** Whether he still waits for the order: he does nothing. */
export const awaitsOrder = (room: Room, p: Player): boolean => {
  const throne = room.ctf.boss;
  return (
    !!throne &&
    !p.state.down &&
    sent(room, p) &&
    (filmed(throne) || (throne.act === ACT.ORDER && throne.t > ORDER - GO))
  );
};

/** The guards beaten, red has its health back: whoever stands meets the boss whole, as he did before there were guards. */
export const refresh = (room: Room): void => {
  for (const p of room.players()) {
    if (p.info.team === ATTACKERS && !p.state.down) {
      p.state.hp = room.kit(p).hp;
      p.halves = 0;
    }
  }
};
