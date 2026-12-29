// His own feet heard in the caves (docs/CAVES.md "Sound"; the user, 2026-12-29): louder than on any other map, the rock
// answering each step, jump and landing, longer in the big halls, and nothing in the clearing. The echo is in the samples:
// only which of them is chosen here, as one is played. Numbers in mix.ts.
import { HALLS } from '../../../shared/caves/map.data';
import type { Hall } from '../../../shared/caves/map.data';
import type { Vec3 } from '../../mesh';
import type { Audio } from '../audio';
import { SOUND } from '../sounds';
import { skyAt } from './beds';
import { FEET } from './mix';

/** The moves' sounds that have an echo of their own: [in a passage, in a big hall]. */
const ECHOED: Readonly<Record<number, readonly [number, number]>> = {
  [SOUND.STEP]: [SOUND.CAVES_STEP, SOUND.CAVES_STEP_HALL],
  [SOUND.WALLSTEP]: [SOUND.CAVES_STEP, SOUND.CAVES_STEP_HALL],
  [SOUND.WADE]: [SOUND.CAVES_WADE, SOUND.CAVES_WADE_HALL],
  [SOUND.JUMP]: [SOUND.CAVES_JUMP, SOUND.CAVES_JUMP_HALL],
  [SOUND.DOUBLE]: [SOUND.CAVES_DOUBLE, SOUND.CAVES_DOUBLE_HALL],
  [SOUND.LAND]: [SOUND.CAVES_FEET, SOUND.CAVES_FEET_HALL],
};

const BIG = (Object.values(HALLS) as Hall[]).filter(h => !h.open && h.h >= FEET.tall);

/** Whether a sound made at `at` rings as in a big hall. */
export const inHall = ([x, y, z]: Vec3): boolean =>
  BIG.some(
    ({ at, r, y: floor, h }) =>
      y > floor - 1 &&
      y < floor + h &&
      ((x - at[0]) / r[0]) ** 2 + ((z - at[1]) / r[1]) ** 2 < FEET.edge ** 2,
  );

/** `audio` as his feet play on it, he being at `where()`: what is placed, another's, goes through as it is. */
export const feetOn = (audio: Audio, where: () => Vec3): Audio =>
  Object.create(audio, {
    play: {
      value: ((id, at, db = 0, ...more) => {
        const pair = at ? undefined : ECHOED[id];
        if (!pair) {
          return audio.play(id, at, db, ...more);
        }
        const p = where();
        return skyAt(p) > 0.5
          ? audio.play(id, at, db + FEET.open, ...more)
          : audio.play(pair[+inHall(p)], at, db + FEET.rock, ...more);
      }) satisfies Audio['play'],
    },
  }) as Audio;
