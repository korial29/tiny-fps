// Two katanas face to face (cfg.duel): the page's runner by the page's keys, the foe by the duel's,
// both by the real physics and weapon step; a cut that strikes within reach meets the other's guard
// as the host has it (shared/room/melee.ts fend()) and is told as combat/fend.ts tells it.
import { GUARD_PUSH, OPEN_KNOCK, OPEN_TICKS } from '../src/shared/constants/blade';
import { STRIKE, step as weapon } from '../src/shared/gun';
import { parries, wards } from '../src/shared/gun/guard';
import { KITS } from '../src/shared/kit';
import { move, stumble } from '../src/shared/physics';
import { onWire } from '../src/shared/protocol/input';
import { KEY } from '../src/shared/types';
import type { PlayerState } from '../src/shared/types';
import type { build } from '../src/shared/world';

export type Script = [keyof typeof KEY, number, number][];
export const keysAt = (script: Script, t: number): number =>
  script.reduce((k, [name, a, b]) => (t >= a && t < b ? k | KEY[name] : k), 0);

const FAR = 3.2;
/** One tick of `p`; whether his cut struck on it. */
const go = (
  p: PlayerState,
  keys: number,
  seq: number,
  role: number,
  world: ReturnType<typeof build>,
) => {
  const i = onWire({ keys, yaw: p.yaw, pitch: 0, seq });
  move(p, i, world, 0, [], KITS[role]);
  return weapon(p, i, world, 0, true, [], KITS[role]) === STRIKE.CUT;
};

export const duelTick = (
  [me, foe]: [PlayerState, PlayerState],
  [mine, his]: [number, number],
  seq: number,
  [role, foeRole]: [number, number],
  world: ReturnType<typeof build>,
  /** The guard of `who` met a cut. */
  tell: (who: PlayerState, met: 'block' | 'parry') => void,
): void => {
  const cuts: [boolean, PlayerState, PlayerState][] = [
    [go(me, mine, seq, role, world), me, foe],
    [go(foe, his, seq, foeRole, world), foe, me],
  ];
  for (const [struck, p, q] of cuts) {
    const [dx, dz] = [q.x - p.x, q.z - p.z];
    const d = Math.hypot(dx, dz) || 1;
    if (!struck || d > FAR || !wards(q, p)) {
      continue;
    }
    const parry = parries(q);
    if (parry) {
      [p.swing, p.charge, p.chain] = [0, 0, false];
      stumble(p, -dx / d, -dz / d, OPEN_TICKS, OPEN_KNOCK);
      p.zap = true;
    } else {
      [q.vx, q.vz] = [(dx / d) * GUARD_PUSH, (dz / d) * GUARD_PUSH];
    }
    tell(q, parry ? 'parry' : 'block');
  }
};
