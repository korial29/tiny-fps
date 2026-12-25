// What the Dictator keeps of his shell (docs/BOSS.md "SHELL"): its stones and the damage toward the
// next one, his attack, the balls in the hall. No room here: room/boss/shell.ts plays it.
import type { Burst } from '../types';
import { STONE_BURST } from './acts';
import { barrage } from './attack';
import type { Barrage } from './attack';
import type { Flight } from './flights';
import { STONES, WHOLE, struckStone } from './stones';

export interface Shell {
  /** The stones in place, a bit each (stones.ts stoneAt()). */
  stones: number;
  /** The damage a stone is worth, and that taken toward the next one. */
  worth: number;
  taken: number;
  attack: Barrage;
  /** The bursts told and not over, the oldest first. */
  flights: Flight[];
  /** Ticks before the shell may shove again. */
  shoved: number;
  /** Where each red stood at the last tick, by id: a ball is swept from there. */
  were: Map<number, readonly [x: number, y: number, z: number]>;
}

/** A whole shell round a bar of `hp`: the damage and the splinters empty it as the last stone goes. */
export const shell = (hp: number): Shell => ({
  stones: WHOLE,
  worth: Math.max(1, hp / STONES - STONE_BURST),
  taken: 0,
  attack: barrage(),
  flights: [],
  shoved: 0,
  were: new Map(),
});

/** `n` points of damage taken by the shell from the bearing `yaw` at the snapshots' `tick`: the stones it breaks, how many. */
export const chip = (s: Shell, n: number, yaw: number, tick: number): number => {
  s.taken += n;
  let broken = 0;
  // A crumb of slack: the last stone must not wait for a rounding.
  while (s.stones && s.taken >= s.worth - 1e-6) {
    s.taken -= s.worth;
    s.stones &= ~(1 << struckStone(s.stones, yaw, tick));
    broken++;
  }
  return broken;
};

/** Nothing more thrown, and no ball left. */
export const hush = (s: Shell): void => {
  [s.attack.shots, s.flights] = [[], []];
};

/** The bursts as a snapshot carries them. */
export const bursts = (s: Shell): Burst[] => s.flights.map(f => ({ ...f.burst }));
