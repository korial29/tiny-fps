// Who hears the Jarl's cinematic as it is drawn: the page's clock of it (intro.ts, his model's chunk) tells his fight's sounds
// (sfx/boss/jarl/film.ts, his music's chunk) each frame, so that a foot is heard as it is seen.
import type { Vec3 } from '../../mesh';

/** Seconds into it, and where it is seen from. */
export interface Shown {
  t: number;
  eye: Vec3;
  yaw: number;
}
/** Hears the frame just placed; nothing: it plays no more, ended or skipped. */
export type Ear = (shown: Shown | undefined) => void;

let ear: Ear | undefined;

/** Sets who hears it, in place of the last. */
export const hearIntro = (e: Ear | undefined): void => {
  ear = e;
};
export const tellIntro = (shown: Shown | undefined): void => ear?.(shown);
