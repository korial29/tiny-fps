// The caves' scenes heard (docs/CAVES.md "Scenes"): each sound at its moment, where the cast then has who makes it
// (caves/cast/). Numbers in mix.ts.
import type { CavesDef } from '../../../shared/caves/types';
import { BROOD } from '../../caves/cast/ceiling.data';
import { MAN, RUN, SHOTS, T } from '../../caves/cast/latched.data';
import { through } from '../../caves/cast/track';
import type { Vec3 } from '../../mesh';
import { SOUND } from '../sounds';
import { CEILING, LATCHED, LEECH_AT, MAN_AT, RIFLE } from './mix';
import type { Cue } from './mix';

/** A scene's cues in order, and where the one numbered `who` is at `t`. */
export interface Part {
  cues: readonly Cue[];
  at(who: number, t: number): Vec3;
}

const L = LATCHED;
const latched: Part = {
  cues: (
    [
      ...SHOTS.map((t, i): Cue => [
        t,
        SOUND.CAVES_SHOT,
        MAN_AT,
        RIFLE.db,
        1 + RIFLE.stray * Math.sin(2.4 * i),
      ]),
      [T.leap, SOUND.CAVES_LEAP, LEECH_AT, L.leap.db, L.leap.rate],
      [T.grab + L.yell.late, SOUND.CAVES_YELL, MAN_AT, L.yell.db, 1],
      [T.drop + L.clatter.late, SOUND.CAVES_CLATTER, MAN_AT, L.clatter.db, 1],
      [T.latch - L.scream.early, SOUND.CAVES_SCREAM, MAN_AT, L.scream.db, 1],
      [L.knees.at, SOUND.CAVES_THUD, MAN_AT, L.knees.db, L.knees.rate],
      [T.dead + L.fall.late, SOUND.CAVES_THUD, MAN_AT, L.fall.db, L.fall.rate],
      [T.rise + L.gurgle.late, SOUND.CAVES_GURGLE, MAN_AT, L.gurgle.db, L.gurgle.rate],
      [T.rise + L.up.late, SOUND.CAVES_GURGLE, MAN_AT, L.up.db, L.up.rate],
    ] as Cue[]
  ).sort((a, b) => a[0] - b[0]),
  at(who, t) {
    const [x, y, z] = through(who === LEECH_AT ? RUN : MAN, t);
    return [x, y + 1, z];
  },
};

const ceiling = (def: Pick<CavesDef, 'scenes'>): Part => {
  // Under the roof its camera looks up at.
  const y = def.scenes.find(s => s.kind === 'ceiling')?.camera?.to[1] ?? 0;
  return {
    cues: CEILING,
    at(who, t) {
      const [x, z] = through(BROOD[who].way, t);
      return [x, y, z];
    },
  };
};

/** Each scene's part, by its kind: none for one heard elsewhere (`leave`, ship.ts). */
export const partsOf = (
  def: Pick<CavesDef, 'scenes'>,
): Partial<Record<string, Part>> & Record<'latched' | 'ceiling', Part> => ({
  latched,
  ceiling: ceiling(def),
});
