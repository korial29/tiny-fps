// The Dictator's lightning in the room (docs/BOSS.md "STORM"): he hangs, casts a pattern
// (boss/storm.ts), sinks spent; each bolt told on the floor WARN ahead, then fallen on whoever still
// stands there. His flight is flight.ts's.
import { lairOf } from '../../boss';
import { BOLT_H, BOLT_HIT, BOLT_R, BOLT_STUN, CHAIN, CHAIN_LOW, SINK, WARN } from '../../boss/acts';
import { ACT } from '../../boss/data';
import type { Throne } from '../../boss/match';
import { cast, centreOf } from '../../boss/storm';
import { STEP_H, TICK_HZ } from '../../constants/core';
import { STUMBLE_SPEED } from '../../constants/movement';
import { floorAt } from '../../physics';
import { ARM } from '../../protocol/arm';
import { STRIKES_MAX } from '../../protocol/boss';
import { FRAG } from '../../protocol/text';
import type { Room } from '../../room';
import type { Player } from '../shared';
import { choose, take, throwOff, wound } from './body';

/** How far over the arena's floor the highest floor a pattern falls on is: the galleries'. */
const TOP = 3;

/** One tick of the bolts told: the ones due fall, whatever he does by then. */
export const fall = (room: Room, throne: Throne, boss: Player, reds: readonly Player[]): void => {
  if (!throne.strikes.length) {
    return;
  }
  const due = throne.strikes.filter(s => --s.t <= 0);
  throne.strikes = throne.strikes.filter(s => s.t > 0);
  for (const s of due) {
    for (const foe of reds) {
      const q = foe.state;
      const d = Math.hypot(q.x - s.x, q.z - s.z);
      if (q.down || d > BOLT_R || Math.abs(q.y - s.y) > BOLT_H) {
        continue;
      }
      const [dx, dz] = [(q.x - s.x) / (d || 1), (q.z - s.z) / (d || 1)];
      if (wound(room, boss, foe, BOLT_HIT, FRAG.RAIL, dx, dz, ARM.RAIL)) {
        throwOff(boss.state, q, BOLT_STUN, STUMBLE_SPEED);
        q.zap = !!q.stun;
      }
    }
  }
};

/** Tells the bolts of the cast whose tick has come, as many as a snapshot carries. */
const tell = (room: Room, throne: Throne, up: readonly Player[]): void => {
  const s = throne.spell;
  const y0 = lairOf(room.mapName, room.world.def).arena[1];
  const later: typeof s.bolts = [];
  for (const b of s.bolts) {
    if (b.at > s.t || throne.strikes.length >= STRIKES_MAX) {
      later.push(b);
      continue;
    }
    const q = b.id === undefined ? undefined : up.find(r => r.info.id === b.id)?.state;
    if (b.id !== undefined && !q) {
      continue;
    }
    const ahead = (b.lead ?? 0) / TICK_HZ;
    const [x, z] = q ? [q.x + q.vx * ahead, q.z + q.vz * ahead] : [b.x, b.z];
    const y = floorAt(room.world, x, z, q ? q.y + STEP_H : y0 + TOP);
    // Off the map: no floor to strike.
    if (Number.isFinite(y)) {
      throne.strikes.push({ x, y, z, t: WARN });
    }
  }
  s.bolts = later;
  s.t++;
};

/** One tick of the storm, `ended` the act that has just run out. */
export const storm = (
  room: Room,
  throne: Throne,
  boss: Player,
  reds: readonly Player[],
  ended: number | undefined,
): void => {
  const up = reds.filter(r => !r.state.down);
  if (ended === ACT.HOVER) {
    const foe = choose(throne, boss, up);
    take(throne, foe?.info.id ?? -1);
    const [ax, , az] = lairOf(room.mapName, room.world.def).arena;
    const mid = centreOf([ax, az], foe && [foe.state.x, foe.state.z]);
    const others = up.filter(r => r !== foe).map(r => r.info.id);
    const chain = throne.enraged() ? CHAIN_LOW : CHAIN;
    const ticks = cast(throne.spell, throne.seed, chain, mid, throne.foe, others);
    throne.go(ACT.CAST, ticks);
  } else if (ended === ACT.CAST) {
    take(throne, -1);
    throne.go(ACT.SINK, SINK);
  } else if (ended === ACT.SINK) {
    throne.resume();
  }
  if (throne.act === ACT.CAST) {
    tell(room, throne, up);
  }
};
