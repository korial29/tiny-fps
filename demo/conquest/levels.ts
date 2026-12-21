// The conquest's four levels of difficulty (the user, 2026-12-21: four, stacked, each in a lettering
// of its own, as DOOM's skill menu). Each is one of the bots' eight levels (`Rules.botSkill`).
import { LEVELS } from '../lobby/labels';

export interface Difficulty {
  skill: number;
  name: string;
  /** What it means in a fight, one line. */
  feel: string;
}

export const DIFFICULTIES: readonly Difficulty[] = [
  { skill: 0, name: 'Rooftop tourist', feel: 'They are slow to react and aim badly.' },
  { skill: 2, name: 'Run and gun', feel: 'They react in time and aim fairly.' },
  {
    skill: 4,
    name: 'Blood on the banner',
    feel: 'They are quick and accurate, and often dash out of the way of a shot.',
  },
  {
    skill: 7,
    name: 'Dictator’s nightmare',
    feel: 'They react at once, aim true and dodge almost every shot.',
  },
];

/** The level picked when the screen opens: "Run and gun", a fight, not a wall. */
export const DEFAULT_LEVEL = 1;

/** A conquest's level by name; one saved when there were eight keeps the bots' own word. */
export const levelName = (skill: number): string =>
  DIFFICULTIES.find(d => d.skill == skill)?.name ?? `${LEVELS[skill]} bots`;

/** The level a key moves to from `at`, the ends joined, or undefined for another key. */
export const levelStep = (at: number, code: string): number | undefined => {
  const by = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[code];
  return by && (at + by + DIFFICULTIES.length) % DIFFICULTIES.length;
};
