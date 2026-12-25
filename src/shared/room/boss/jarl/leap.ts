// The Jarl's leap and his pounce (docs/JARL.md): its mark on the floor from the start, where the red
// stood; in the air the host moves him (flight.ts aloft()), then he comes down on it.
import { LEAP, LEAP_HIT, LEAP_R, LEVEL, POUNCE } from '../../../boss/jarl/data';
import type { Leap } from '../../../boss/jarl/data';
import { landing } from '../../../boss/jarl/ground';
import { ACT, PHASE } from '../../../boss/data';
import type { Throne } from '../../../boss/match';
import { lairOf } from '../../../boss';
import { STUMBLE_KNOCK, STUMBLE_TICKS } from '../../../constants/movement';
import { FRAG } from '../../../protocol/text';
import type { PlayerState } from '../../../types';
import type { Room } from '../../../room';
import type { Player } from '../../shared';
import { apart, throwOff, wound } from '../body';

/** The leap of the phase `phase`. */
export const leapOf = (phase: number): Leap => (phase === PHASE.RAGE ? POUNCE : LEAP);

/** Tells a leap at where `foe` stands, when he can land there and the way is free; false when not. */
export const crouch = (room: Room, throne: Throne, p: PlayerState, foe: PlayerState): boolean => {
  const lair = lairOf(room.mapName, room.world.def, throne.kind);
  const l = leapOf(throne.phase);
  const y = landing(room.world, lair, [p.x, p.y, p.z], [foe.x, foe.y, foe.z], l.up);
  if (y === undefined) {
    return false;
  }
  throne.jarl.mark = { x: foe.x, y, z: foe.z, t: l.wind + l.air };
  throne.go(ACT.LEAP_WIND, l.wind);
  return true;
};

/** Off the floor. */
export const spring = (throne: Throne, p: PlayerState): void => {
  throne.jarl.from = [p.x, p.y, p.z];
  throne.air = true;
  throne.go(ACT.LEAP, leapOf(throne.phase).air);
};

/** Where he is `t` ticks before he lands. */
export const soar = (throne: Throne, t: number): [x: number, y: number, z: number] | undefined => {
  const { from, mark } = throne.jarl;
  if (!mark) {
    return undefined;
  }
  const { air, up } = leapOf(throne.phase);
  const u = Math.max(0, Math.min(1, 1 - t / air));
  return [
    from[0] + (mark.x - from[0]) * u,
    from[1] + (mark.y - from[1]) * u + up * 4 * u * (1 - u),
    from[2] + (mark.z - from[2]) * u,
  ];
};

/** He comes down on his mark: whoever is by it is hurt and stumbles. Whether it met one. */
export const crash = (room: Room, throne: Throne, boss: Player, up: readonly Player[]): boolean => {
  const { mark } = throne.jarl;
  throne.jarl.mark = undefined;
  if (!mark) {
    return false;
  }
  const p = boss.state;
  const met = up.filter(
    ({ state: q }) =>
      Math.hypot(q.x - mark.x, q.z - mark.z) <= LEAP_R && Math.abs(q.y - mark.y) < LEVEL,
  );
  for (const foe of met) {
    const q = foe.state;
    const d = apart(p, q) || 1;
    if (wound(room, boss, foe, LEAP_HIT, FRAG.BLADE, (q.x - p.x) / d, (q.z - p.z) / d)) {
      throwOff(p, q, STUMBLE_TICKS, STUMBLE_KNOCK);
      foe.by = boss.info.id;
    }
  }
  return met.length > 0;
};
