// Test helper: the yards and the one-step drivers the gun tests share.
import { AMMO_MAX } from '../src/shared/constants/guns';
import { STRIKE, step } from '../src/shared/gun';
import { onWire } from '../src/shared/protocol/input';
import { KEY } from '../src/shared/types';
import type { PlayerState } from '../src/shared/types';
import { build } from '../src/shared/world';
import { loaded } from './loaded';
import { EAST, at, yard } from './yard';

export const { FORWARD, JUMP, FIRE, CROUCH, LEFT, RIGHT, BLADE, SPECIAL } = KEY;

/** A yard with a rack for red at (5, 0, 0) and a blue one at (-5, 0, 0). */
export const racked = build({
  ...yard.def,
  teams: [
    { ...yard.def.teams[0], rack: [5, 0, 0] },
    { ...yard.def.teams[1], rack: [-5, 0, 0] },
  ],
});

/** One input through the step, on the yard unless told: what struck. */
export const hit = (p: PlayerState, keys: number, yaw = EAST, pitch = 0, w = yard, team = 0) =>
  step(p, onWire({ keys, yaw, pitch, seq: 0 }), w, team);

/** The same, whether a shot went off. */
export const go = (
  p: PlayerState,
  keys: number,
  yaw = EAST,
  pitch = 0,
  w = yard,
  team = 0,
): boolean => hit(p, keys, yaw, pitch, w, team) === STRIKE.SHOT;

/** A tap of FIRE: pressed on one step, let go on the next (with `keys` on both); whether it fired, which the gun does on the press. */
export const tap = (
  p: PlayerState,
  keys = 0,
  yaw = EAST,
  pitch = 0,
  w = yard,
  team = 0,
): boolean => {
  const shot = hit(p, keys | FIRE, yaw, pitch, w, team) === STRIKE.SHOT;
  return hit(p, keys, yaw, pitch, w, team) === STRIKE.SHOT || shot;
};

/** `n` steps tapping FIRE every other step, from a press: the steps that fired. */
export const taps = (p: PlayerState, n: number, keys = 0, w = yard): number[] =>
  Array.from({ length: n }, (_, k) => go(p, keys | (k % 2 ? 0 : FIRE), EAST, 0, w)).flatMap(
    (f, k) => (f ? [k] : []),
  );

/** A red player standing at (x, z) on the yard with a full gun. */
export const armed = (x = 0, z = 0, over: Partial<PlayerState> = {}): PlayerState =>
  Object.assign(at(x, z, EAST).p, loaded({ ammo: AMMO_MAX, ...over }));
/** A yard with a katana rack for red at (5, 0, 3) and a blue one at (-5, 0, 3), beside the gun racks. */
export const bladed = build({
  ...yard.def,
  teams: [
    { ...yard.def.teams[0], rack: [5, 0, 0], blade: [5, 0, 3] },
    { ...yard.def.teams[1], rack: [-5, 0, 0], blade: [-5, 0, 3] },
  ],
});

/** A red player standing at (x, z) on the yard with the katana and no gun. */
export const sword = (x = 0, z = 0, over: Partial<PlayerState> = {}): PlayerState =>
  Object.assign(at(x, z, EAST).p, loaded({ blade: true, ...over }));
