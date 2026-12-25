// Who hears the Dictator's shell as it is drawn (as storm/ear.ts for his storm): each frame the shell
// (shell.ts, the palace's chunk) hands its track to the fight's sounds (sfx/boss/blows/shell/, his
// music's chunk), so that a stone or a ball is heard as it is seen and neither works it out twice.
import type { Vec3 } from '../../mesh';
import type { Track } from './track';

/** What is heard: the track (`on` false out of his last phase), the arena's middle, how long ago the tick `born` was drawn, where stone `k` broke. */
export interface Heard {
  track: Track;
  arena: readonly [number, number, number];
  age(born: number): number;
  at(k: number): { readonly x: number; readonly y: number; readonly z: number };
}

/** Hears a frame, the drawn view's eye at `eye`. */
export type Ear = (h: Heard, eye: Vec3) => void;

let ear: Ear | undefined;

/** Sets who hears the shell, in place of the last. */
export const hearShell = (e: Ear | undefined): void => {
  ear = e;
};

export const tellShell = (h: Heard, eye: Vec3): void => ear?.(h, eye);
