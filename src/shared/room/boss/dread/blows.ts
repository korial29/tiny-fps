// The Dreadnought's blows on the floor (docs/DREADNOUGHT.md): its missiles' marks, its stomp, the ring of
// its fist, and its charge.
import { lairOf } from '../../../boss';
import { DREAD_BOX, LEVEL, MISSILES, RAM, SLAM, STOMP } from '../../../boss/dread/data';
import { fronted, stands } from '../../../boss/dread/ground';
import { inside } from '../../../boss/jarl/ground';
import { RING_LIFE, ringMeets } from '../../../boss/dread/ring';
import type { Throne } from '../../../boss/match';
import { toward } from '../../../bot/geometry';
import { STEP_H, TICK_HZ } from '../../../constants/core';
import { STUMBLE_KNOCK, STUMBLE_TICKS } from '../../../constants/movement';
import { hash } from '../../../maths/hash';
import { floorAt, forward } from '../../../physics';
import { ARM } from '../../../protocol/arm';
import { FRAG } from '../../../protocol/text';
import type { PlayerState } from '../../../types';
import { hidden } from '../../../world';
import type { Room } from '../../../room';
import type { Player } from '../../shared';
import { apart, sees, knock, throwOff, wound } from '../body';

/** Tells its missiles: two at `foe`, where he stands and a second down his run, one at each other red, the rest round him. */
export const salvo = (room: Room, throne: Throne, foe: Player, up: readonly Player[]): void => {
  const lair = lairOf(room.mapName, room.world.def, throne.kind);
  const q = foe.state;
  const at: [x: number, z: number][] = [
    [q.x, q.z],
    [q.x + q.vx, q.z + q.vz],
    ...up.filter(r => r !== foe).map((r): [number, number] => [r.state.x, r.state.z]),
  ].slice(0, MISSILES.n) as [number, number][];
  // The rest: clear of the others, so that they fill the floor between the reds and stack on nobody.
  for (let k = 0; at.length < MISSILES.n && k < 40; k++) {
    const a = 2 * Math.PI * hash(throne.seed, throne.now, 100 + k);
    const r =
      MISSILES.near + (MISSILES.far - MISSILES.near) * hash(throne.seed, throne.now, 200 + k);
    const [x, z] = [q.x + Math.cos(a) * r, q.z + Math.sin(a) * r];
    if (inside(lair, x, z) && at.every(([u, v]) => Math.hypot(u - x, v - z) >= MISSILES.apart)) {
      at.push([x, z]);
    }
  }
  at.forEach(([x, z], k) => {
    const y = floorAt(room.world, x, z, q.y + STEP_H);
    // Off the roof: no floor to strike.
    if (Number.isFinite(y) && q.y - y < 4 * LEVEL) {
      throne.strikes.push({ x, y, z, t: MISSILES.wind + k * MISSILES.gap });
    }
  });
};

/** One tick of the missiles told: the ones due strike whoever is still by their mark, whatever it does by then. */
export const rain = (room: Room, throne: Throne, boss: Player, reds: readonly Player[]): void => {
  const due = throne.strikes.filter(s => --s.t <= 0);
  throne.strikes = throne.strikes.filter(s => s.t > 0);
  for (const s of due) {
    for (const foe of reds) {
      const q = foe.state;
      const d = Math.hypot(q.x - s.x, q.z - s.z);
      if (!q.down && d <= MISSILES.r && Math.abs(q.y - s.y) <= MISSILES.level) {
        const [dx, dz] = [(q.x - s.x) / (d || 1), (q.z - s.z) / (d || 1)];
        wound(room, boss, foe, MISSILES.hit, FRAG.ROCKET, dx, dz, ARM.ROCKET);
      }
    }
  }
};

/** The foot comes down: whoever is by it is hurt and thrown off. */
export const stomp = (room: Room, boss: Player, up: readonly Player[]): void => {
  const p = boss.state;
  for (const foe of up) {
    const q = foe.state;
    const d = apart(p, q);
    if (d <= STOMP.from && Math.abs(q.y - p.y) < LEVEL && sees(room, p, q)) {
      const [dx, dz] = [(q.x - p.x) / (d || 1), (q.z - p.z) / (d || 1)];
      if (wound(room, boss, foe, STOMP.hit, FRAG.FIST, dx, dz, ARM.FISTS)) {
        throwOff(boss, foe, STOMP.stun, STOMP.push);
      }
    }
  }
};

/** How long each red has stood by it, and whether one has for long enough. */
export const crowded = (throne: Throne, p: PlayerState, up: readonly Player[]): boolean => {
  const was = throne.dread.dwell;
  throne.dread.dwell = new Map(
    up
      .filter(({ state: q }) => apart(p, q) <= STOMP.from && Math.abs(q.y - p.y) < LEVEL)
      .map(({ info }) => [info.id, (was.get(info.id) ?? 0) + 1]),
  );
  return [...throne.dread.dwell.values()].some(t => t >= STOMP.dwell);
};

/** The fist strikes: a ring leaves its feet. */
export const pound = (throne: Throne, { x, y, z }: PlayerState): void => {
  throne.dread.rings.push({ x, y, z, t: 0, met: new Set() });
};

/** One tick of its rings: whoever one passes with his feet in it is hurt, once a ring, unless a wall or a cover stops it. */
export const run = (room: Room, throne: Throne, boss: Player, up: readonly Player[]): void => {
  const d = throne.dread;
  for (const r of d.rings) {
    r.t++;
    for (const foe of up) {
      const q = foe.state;
      if (r.met.has(foe.info.id) || !ringMeets(r, r.t, q)) {
        continue;
      }
      const low = r.y + SLAM.h / 2;
      if (hidden(room.world, [r.x, low, r.z], [q.x, low, q.z])) {
        continue;
      }
      r.met.add(foe.info.id);
      const far = Math.hypot(q.x - r.x, q.z - r.z) || 1;
      wound(room, boss, foe, SLAM.hit, FRAG.FIST, (q.x - r.x) / far, (q.z - r.z) / far, ARM.FISTS);
    }
  }
  d.rings = d.rings.filter(r => r.t < RING_LIFE);
};

/** Its charge starts, down the line told: the ticks it takes at most. */
export const rush = (throne: Throne, p: PlayerState, foe: PlayerState | undefined): number => {
  const far = (foe ? Math.min(RAM.to, apart(p, foe)) : RAM.to) + RAM.past;
  throne.dread.from = [p.x, p.z, far];
  return Math.ceil((far / RAM.pace) * TICK_HZ) + TICK_HZ / 2;
};

/** A tick of its charge, whoever it meets thrown aside: 'wall' when one stops it, 'done' at its length or before an edge. */
export const ram = (
  room: Room,
  throne: Throne,
  boss: Player,
  up: readonly Player[],
): 'on' | 'wall' | 'done' => {
  const [p, way] = [boss.state, forward(throne.aim)];
  const [fx, fz] = way;
  for (const foe of up) {
    const q = foe.state;
    const [dx, dz] = [q.x - p.x, q.z - p.z];
    if (
      Math.hypot(dx, dz) > RAM.r ||
      Math.abs(q.y - p.y) >= LEVEL ||
      dx * fx + dz * fz < -DREAD_BOX[0] / 2
    ) {
      continue;
    }
    // Aside, on the side he stands, so that it does not run him over.
    const side = dx * fz - dz * fx >= 0 ? 1 : -1;
    const [sx, sz] = [(fx + fz * side) / Math.SQRT2, (fz - fx * side) / Math.SQRT2];
    if (wound(room, boss, foe, RAM.hit, FRAG.VEHICLE, sx, sz, ARM.FISTS)) {
      knock(boss, foe, sx, sz, STUMBLE_TICKS, STUMBLE_KNOCK * 1.3);
      q.zap = false;
    }
  }
  if (fronted(room.world, p, way, RAM.feel)) {
    return 'wall';
  }
  const [x, z, far] = throne.dread.from;
  const lair = lairOf(room.mapName, room.world.def, throne.kind);
  const edge = !stands(room.world, lair, p.x + fx * RAM.feel, p.z + fz * RAM.feel, p.y);
  return edge || Math.hypot(p.x - x, p.z - z) >= far ? 'done' : 'on';
};

/** The bearing of `q` from its axis. */
export const bearing = (p: PlayerState, q: PlayerState): number => toward(p.x, p.z, q.x, q.z);
