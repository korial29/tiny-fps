// What the escape writes under the score (docs/ESCAPE.md "The player's screen"): the objective of each
// step, and the hints of the gestures it teaches, each with its key (KeyboardEvent.code, play/input.ts).
import { STEP } from '../../../shared/escape/types';
import type { Step } from '../../../shared/escape/types';
import type { ClassKey } from '../../../shared/rank';

/** The objective of each step, by STEP. */
export const OBJECTIVE: readonly string[] = [
  'Get out of the cell',
  'Follow the drain, unseen',
  'Take a weapon at the guard post',
  'Cross the yard to the armoury',
  'Take the weapon in the armoury',
  'Run for the shuttle',
];

/** The gestures taught, told done by hint.ts. */
export type Gesture = 'move' | 'crouch' | 'strike' | 'kill' | 'fire' | 'climb' | 'sprint';

export interface Hint {
  gesture: Gesture;
  step: Step;
  /** The gesture's keys (KeyboardEvent.code), absent for the mouse's. */
  codes?: readonly string[];
  /** What the key does, after its name. */
  text: string;
  /** Shown and learnt only this near the step's goal, metres. */
  near?: number;
  /** Shown once this find is taken. */
  after?: 'first' | 'second';
}

/** In the order they are taught: the first not done of the step shows. A weapon found comes to hand by itself. */
export const HINTS: readonly Hint[] = [
  {
    gesture: 'move',
    step: STEP.CELL,
    codes: ['KeyW', 'KeyA', 'KeyS', 'KeyD'],
    text: 'move (ZQSD on AZERTY)',
  },
  { gesture: 'crouch', step: STEP.CELL, codes: ['KeyC'], text: 'keep low' },
  { gesture: 'strike', step: STEP.CELL, text: 'Left click: strike the rusted grate', near: 6 },
  {
    gesture: 'kill',
    step: STEP.SEWER,
    codes: ['KeyE'],
    text: 'behind a guard who has not seen you: a silent kill',
  },
  { gesture: 'fire', step: STEP.POST, text: 'Left click: use it', after: 'first' },
  {
    gesture: 'climb',
    step: STEP.YARD,
    codes: ['Space'],
    text: 'at a ledge: climb. The lamps and the noise give you away',
  },
  { gesture: 'sprint', step: STEP.FLIGHT, codes: ['ShiftLeft'], text: 'sprint' },
];

/** What a first weapon is told to beware of, in place of the fire hint's text: a gun's shot is heard, a blade is not. */
export const FIRE_TEXT: Readonly<Record<ClassKey, string>> = {
  marine: 'Left click: fire. A shot is heard',
  ninja: 'Left click: cut. A blade is quiet',
  hunter: 'Left click: strike. The blades are quiet, the pistol is heard',
  xeno: 'Left click: strike',
};
