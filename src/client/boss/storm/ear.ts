// Who hears the Dictator's storm as it is drawn: the storm (storm.ts, the palace's chunk) tells what
// its track (track.ts) read of a snapshot to the fight's sounds (sfx/boss/blows/, his music's
// chunk), so that a bolt is heard as it is seen and neither works it out twice.
import type { Vec3 } from '../../mesh';
import type { News } from './track';

/** Hears what a snapshot brought, the drawn view's eye at `eye`. */
export type Ear = (news: News, eye: Vec3) => void;

let ear: Ear | undefined;

/** Sets who hears the storm, in place of the last. */
export const hearStorm = (e: Ear | undefined): void => {
  ear = e;
};

export const tellStorm = (news: News, eye: Vec3): void => ear?.(news, eye);
