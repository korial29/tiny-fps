// The sound of the chief gone (vanish.ts) rendered, for the caves alone to bank (sfx/caves/): he does not leave the palace so.
import { SOUND } from '../../sounds';
import { PEAK } from './curves';
import { fold } from './fold';
import { VANISH } from './vanish';

export const goneSamples = (): Float32Array => fold(VANISH, SOUND.CHIEF_VANISH * 9, PEAK);
