import { AMMO_MAX, AMMO_PACK, DOWN_TICKS } from '../src/shared/constants/guns';
import { RUN_SPEED, TICK_HZ } from '../src/shared/constants/core';
import { step } from '../src/shared/gun';
import { ROOFTOPS } from '../src/shared/map';
import { STILL } from '../src/shared/physics';
import { KEY } from '../src/shared/types';
import type { PlayerState, SnapPlayer, Snapshot } from '../src/shared/types';
import { build } from '../src/shared/world';
import { IDLE } from './teams';

export const STEP = 1000 / TICK_HZ;
export const world = build(ROOFTOPS);

/** A player on the start roof, running north at RUN_SPEED: a forward step is 0.1 m. */
export const snapPlayer = (id: number, over: Partial<SnapPlayer> = {}): SnapPlayer => ({
  id,
  x: 8,
  y: 10,
  z: 70,
  vy: 0,
  yaw: 0,
  pitch: 0,
  ground: true,
  ack: 0xffff,
  by: 0,
  ...STILL,
  vz: -RUN_SPEED,
  ...over,
});
export const snapshot = (tick: number, ...players: SnapPlayer[]): Snapshot => ({
  tick,
  players,
  ...IDLE,
});
export const fwd = { keys: KEY.FORWARD, yaw: 0, pitch: 0 };
/** What an ammo pack does on the host: 20 shots more up to the full gun, for a gun that is there. */
export const grant = (p: PlayerState): boolean => {
  const had = p.ammo;
  p.ammo = p.ammo < 0 ? p.ammo : Math.min(AMMO_MAX, p.ammo + AMMO_PACK);
  return p.ammo !== had;
};
/** What a hit on the host does to a player who has run out of health (harm() in room.ts): the charge's byte carries his fall then. */
export const fell = (p: PlayerState) =>
  Object.assign(p, {
    hp: 0,
    down: DOWN_TICKS,
    ammo: -1,
    cool: 0,
    charge: 0,
    blade: false,
    wield: false,
    swing: 0,
  });
/** The way a tackler of these tests goes: north-east. */
export const TACKLE_WAY = [0.6, -0.8];
