// A shot bursting on the world heard by the material it struck (the user, 2026-12-09): stone,
// metal, wood, glass, cloth, sand, dust or the sea. Presentation only: the host never hears it.
import type { World } from '../../shared/world';
import type { Audio } from '../sfx/audio';
import type { Vec3 } from '../mesh';
import { IMPACT } from '../sfx/surface/data';
import { surfaceHit } from '../sfx/surface/hit';

/** When each material's impact was last heard (ms, by surfaceHit()'s answer), and how many were. */
export interface Struck {
  at: number[];
  n: number;
  /** When a rifle's round was last heard on a body (ms; bursts.ts). */
  body: number;
}

/** A Struck that has heard nothing yet. */
export const struck = (): Struck => ({ at: IMPACT.OF.map(() => -Infinity), n: 0, body: -Infinity });

/**
 * The impact of a burst on the face `hit` (melt's surface()), `db` added to its material's, at
 * `now` (ms): none within IMPACT.GAP of the last one of its material. Each a little off the last
 * one's pitch, so that they do not drone. Returns the material struck, heard or not.
 */
export const impact = (
  world: World,
  audio: Pick<Audio, 'play'>,
  hit: { p: Vec3; n: Vec3 },
  now: number,
  last: Struck,
  db = 0,
): number => {
  const m = surfaceHit(world, hit.p, hit.n);
  if (now - last.at[m] < IMPACT.GAP * 1000) {
    return m;
  }
  last.at[m] = now;
  const [id, gain, rate] = IMPACT.OF[m];
  const off = 2 * ((last.n++ * 0.618) % 1) - 1;
  audio.play(id, hit.p, gain + db, rate * (1 + IMPACT.PITCH * off));
  return m;
};
