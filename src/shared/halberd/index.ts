// The halberd of the Dictator's guards (Kit.halberd): a blade in hand, whose cuts are its two attacks
// (data.ts ATTACKS) and go the katana's way (gun.ts, blade.ts, room/melee.ts). Its own here: what the
// keys give, and the aim a thrust sets before it strikes. No DOM, no Node API.
import { CUT, KEY } from '../types';
import type { Input, PlayerState } from '../types';
import { ATTACKS, COMMIT } from './data';

/** PlayerState.cut of each attack: the base cuts nearest to them, whose shock and limb they take (knock(), limbOf()). */
export const ATTACK = { THRUST: CUT.THRUST, SWING: CUT.RIGHT } as const;

/** The attack the keys held as FIRE starts it give: LEFT or RIGHT swings, else it thrusts. */
export const attackOf = (keys: number): number =>
  keys & (KEY.LEFT | KEY.RIGHT) ? ATTACK.SWING : ATTACK.THRUST;

/** Ticks since the attack of `p` started, -1 out of one. */
export const since = (p: Pick<PlayerState, 'cut' | 'swing'>): number =>
  p.swing ? ATTACKS[p.cut ?? 0].ticks - p.swing : -1;

/** Whether `p` is in a thrust whose aim is set: COMMIT ticks in, until it has struck. */
export const committed = (p: Pick<PlayerState, 'halberd' | 'cut' | 'swing'>): boolean => {
  const t = since(p);
  return !!p.halberd && p.cut === ATTACK.THRUST && t >= COMMIT && t < ATTACKS[p.cut].strike;
};

/** The input `i` as `p` takes it: with the look he has, not the one it asks for, once his thrust is set. */
export const steady = (p: PlayerState, i: Input): Input =>
  committed(p) ? { ...i, yaw: p.yaw, pitch: p.pitch } : i;
